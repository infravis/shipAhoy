import {t} from "./i18n.js";

class Annotation {
    /**
     *
     * @param {Vector3} labelPosition
     * @param {number | string} id
     * @param {string} heading
     * @param {string} content
     * @param {string} dataKey
     */
    constructor(spec) {
        this.setSpec(spec);
        this.onSelect = ()=>{};
    }

    /**
     * Set the (translated) spec and rebuild the panel HTML from it
     * @param {Object} spec
     */
    setSpec(spec) {
        this.spec = spec;

        this.content = "";

        if (spec.description) {
            this.content += spec.description;
        }

        if (spec.sdgIcons) {
            this.content += `<h3>${t("annotationSections.sdgsAtRisk")}</h3>`;
            this.content += "<div>";
            for (const idx of spec.sdgIcons) {
                this.content += `
                    <img
                        width=100
                        src="resources/sdg_icons/E_SDG_PRINT-${idx.toString().padStart(2, "0")}.jpg"
                        title="${t(`sdg.goal${idx}`)}"
                    >
                `;
            }
            this.content += "</div>";
        }

        if (spec.environmentalImpact) {
            this.content += `<h3>${t("annotationSections.environmentalImpact")}</h3>${spec.environmentalImpact}`;
        }

        if (spec.humanImpact) {
            this.content += `<h3>${t("annotationSections.humanImpact")}</h3>${spec.humanImpact}`;
        }

        if (spec.images) {
            this.content += `<h3>${t("annotationSections.images")}</h3>`;
            for (const i of spec.images) {
                const imageDom = `
                <article>
                    <img
                        src="${i.path}"
                        title="${escapeAttribute(i.description)}"
                        onclick="populateImageModal(${[i.header, i.path, i.description, i.attribution].map(jsStringAttribute).join(",")}); document.getElementById('imageModal').open = true"
                        style="cursor: pointer"
                    >
                    <footer>${i.header}</footer>
                </article>
                `;
                this.content += imageDom;
            }
        }

        if (spec.references) {
            this.content += `<h3>${t("annotationSections.references")}</h3>${spec.references}`;
        }
    }
}

/**
 * Escape text for use inside a double-quoted HTML attribute
 * @param {string} text
 */
function escapeAttribute(text = "") {
    return String(text)
        .replace(/&/g, "&amp;")
        .replace(/"/g, "&quot;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");
}

/**
 * Encode a string as a JavaScript string literal that is safe inside a
 * double-quoted HTML attribute (translations often contain apostrophes)
 * @param {string} text
 */
function jsStringAttribute(text = "") {
    return escapeAttribute(JSON.stringify(String(text)));
}

function mdToHTMLLink(markdown) {
    const re = /\[(.+)\]\((.*)\)/;
    return markdown.replace(re, `<a target="_blank" href="$2">$1</a>`)
}

window.populateImageModal = (header, path, description, attribution) => {
    document.getElementById("imageModalHeader").innerHTML = header;
    document.getElementById("imageModalImage").src = path;
    document.getElementById("imageModalDescription").innerHTML = mdToHTMLLink(description);
    document.getElementById("imageModalAttribution").innerHTML = mdToHTMLLink(attribution);
};

export {Annotation}
