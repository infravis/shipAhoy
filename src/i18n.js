/**
 * Minimal translation support.
 *
 * Strings live in translations/<lang>.json. English is always loaded and used
 * as a fallback for anything missing from the selected language.
 *
 * The language is picked from (in order): ?lang= in the URL, the last choice
 * saved in localStorage, the browser language, and finally English.
 *
 * Changing language doesn't reload the page: setLanguage() swaps the strings,
 * re-translates data-i18n elements and fires an "i18nchange" event on window
 * so each module can redraw the texts it built from code.
 */

// Languages offered in the switcher. Add a code here once its
// translations/<code>.json is ready (it.json is still incomplete).
const LANGUAGES = {
    en: "English",
    fi: "Suomi"
};

const DEFAULT_LANGUAGE = "en";
const STORAGE_KEY = "shipAhoy.language";
const translationsDir = new URL("../translations/", import.meta.url);

function storedLanguage() {
    try {
        return localStorage.getItem(STORAGE_KEY);
    } catch {
        return null;
    }
}

function detectLanguage() {
    const candidates = [
        new URLSearchParams(window.location.search).get("lang"),
        storedLanguage(),
        ...(navigator.languages ?? [navigator.language])
    ];
    for (const candidate of candidates) {
        const code = candidate?.toLowerCase().split("-")[0];
        if (code && code in LANGUAGES) return code;
    }
    return DEFAULT_LANGUAGE;
}

const loadedTranslations = new Map();

async function loadTranslations(code) {
    if (loadedTranslations.has(code)) return loadedTranslations.get(code);
    const response = await fetch(new URL(`${code}.json`, translationsDir));
    if (!response.ok) {
        throw new Error(`Unable to load translations for ${code}: ${response.status}`);
    }
    const translations = await response.json();
    loadedTranslations.set(code, translations);
    return translations;
}

function isObject(v) {
    return v !== null && typeof v === "object" && !Array.isArray(v);
}

function deepMerge(base, override) {
    const out = {...base};
    for (const [key, value] of Object.entries(override ?? {})) {
        out[key] = isObject(value) && isObject(base?.[key]) ?
            deepMerge(base[key], value) : value;
    }
    return out;
}

const english = await loadTranslations(DEFAULT_LANGUAGE);
let language = DEFAULT_LANGUAGE;
let strings = english;

/**
 * Load a language and make it the current one (strings only, no DOM changes)
 * @param {string} code
 */
async function useLanguage(code) {
    let merged = english;
    if (code !== DEFAULT_LANGUAGE) {
        try {
            merged = deepMerge(english, await loadTranslations(code));
        } catch (error) {
            console.warn(error);
            return false;
        }
    }
    language = code;
    strings = merged;
    return true;
}

await useLanguage(detectLanguage());

function resolve(source, key) {
    return key.split(".").reduce((node, part) => node?.[part], source);
}

/**
 * Look up a translation in the current language (any type: string or object)
 * @param {string} key Dot-separated path, e.g. "controls.close"
 */
function lookup(key) {
    return resolve(strings, key);
}

/**
 * Look up the English source text for a key
 * @param {string} key Dot-separated path
 */
function lookupEnglish(key) {
    return resolve(english, key);
}

/**
 * Translate a key, replacing {placeholders} with values from params.
 * Falls back to the key itself so missing strings are easy to spot.
 * @param {string} key Dot-separated path, e.g. "map.durationMinutes"
 * @param {Object<string, string|number>} [params]
 */
function t(key, params = {}) {
    const value = lookup(key);
    if (typeof value !== "string") return key;
    return value.replace(/\{(\w+)\}/g, (match, name) =>
        name in params ? String(params[name]) : match
    );
}

/**
 * Translate elements marked up with data-i18n attributes:
 *   data-i18n="key"            -> innerHTML
 *   data-i18n-title="key"      -> title attribute
 *   data-i18n-aria-label="key" -> aria-label attribute
 *   data-i18n-alt="key"        -> alt attribute
 * @param {ParentNode} root
 */
function translateDom(root = document) {
    for (const el of root.querySelectorAll("[data-i18n]")) {
        el.innerHTML = t(el.dataset.i18n);
    }
    const attributes = {
        i18nTitle: "title",
        i18nAriaLabel: "aria-label",
        i18nAlt: "alt"
    };
    for (const [dataKey, attribute] of Object.entries(attributes)) {
        const selector = `[data-${dataKey.replace(/[A-Z]/g, c => "-" + c.toLowerCase())}]`;
        for (const el of root.querySelectorAll(selector)) {
            el.setAttribute(attribute, t(el.dataset[dataKey]));
        }
    }
}

/**
 * Update the page-level texts for the current language
 */
function applyLanguage() {
    document.documentElement.lang = language;
    document.title = t("app.name");
    translateDom();
    const select = document.getElementById("languageSelect");
    if (select) select.value = language;
}

/**
 * Switch language in place: the rest of the app listens for "i18nchange"
 * and redraws its own texts, so the user stays where they are.
 * @param {string} code
 */
async function setLanguage(code) {
    if (!(code in LANGUAGES) || code === language) return;
    if (!await useLanguage(code)) {
        applyLanguage(); // put the switcher back to the current language
        return;
    }
    try {
        localStorage.setItem(STORAGE_KEY, code);
    } catch {
        // Storage can be unavailable (e.g. private mode)
    }
    // Keep the URL in step, so a shared link or a reload keeps the language
    const url = new URL(window.location.href);
    url.searchParams.set("lang", code);
    history.replaceState(history.state, "", url);

    applyLanguage();
    window.dispatchEvent(new CustomEvent("i18nchange", {detail: {language}}));
}

function setupLanguageSelect(select) {
    if (!select) return;
    select.innerHTML = "";
    for (const [code, name] of Object.entries(LANGUAGES)) {
        const option = document.createElement("option");
        option.value = code;
        option.textContent = name;
        option.lang = code;
        select.appendChild(option);
    }
    select.value = language;
    select.addEventListener("change", () => setLanguage(select.value));
}

applyLanguage();
setupLanguageSelect(document.getElementById("languageSelect"));

export {LANGUAGES, language, t, lookup, lookupEnglish, translateDom, setLanguage};
