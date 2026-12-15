import { language, lookupEnglish, t } from "./i18n.js";

const {DeckGL, H3HexagonLayer, _GlobeView} = deck;
const GLOBE_FILL_ZOOM = 1.5;

class ShipDensityMap {
    constructor(
        bgMapContainer,
        mapStylePath,
        shipTypes = ["Cargo", "Passenger", "Tanker"],
        highPrecision=true,
    ) {
        this.shipTypes = shipTypes;
        this.shipType = shipTypes[0];
        // Only do map work while the map is actually shown
        this.active = false;
        this.highPrecision = highPrecision;
        this.container = bgMapContainer;
        this.containerSize = Math.min(bgMapContainer.clientWidth, bgMapContainer.clientHeight) || 500;
        this.viewState = {
            longitude: 11.126,
            latitude: 55.244,
            zoom: GLOBE_FILL_ZOOM + Math.log2(this.containerSize / 500)
        };
        this.deckGL = new DeckGL({
            container: bgMapContainer,
            views: new _GlobeView(),
            //mapStyle: mapStylePath, // Edit with https://maplibre.org/maputnik/
            viewState: this.viewState,
            onViewStateChange: ({viewState}) => {
                this.viewState = viewState;
                this.deckGL.setProps({viewState});
            },
            parameters: {
                cull: true
            },
            controller: true,
            getTooltip: ({object: d}) => {
                const s = this.shipType;
                // Cells this ship type never visited are transparent: no tooltip
                if (!d || !(d[`count${s}`] > 0)) return null;

                // Use temporal API for pretty printing if available,
                // Otherwise just use minutes
                let duration = t("map.durationMinutes", { count: d[`count${s}`] });
                if (typeof Temporal !== "undefined") {
                    duration = Temporal.Duration.from({
                        minutes: d[`count${s}`]
                    }).round({
                        largestUnit:"years",
                        relativeTo: Temporal.Now.plainDateTimeISO()
                    }).toLocaleString(language);
                    const parts = duration.split(", ");
                    if (parts.length === 4) duration = parts.slice(0, -1).join(", ");
                }
                return t("map.shipDuration", { shipType: this.shipTypeLabel(s), duration });
            }
        });
    }
    /**
     * Translated label for a data ship type, e.g. "Cargo"
     * @param {string} shipType
     */
    shipTypeLabel(shipType) {
        const ships = lookupEnglish("ships") ?? {};
        const key = Object.keys(ships).find(k => ships[k].shipDensityDataName === shipType);
        return key ? t(`ships.${key}.shipDensityDataName`) : shipType;
    }
    resize() {
        const size = Math.min(this.container.clientWidth, this.container.clientHeight);
        if (!size || size === this.containerSize) return;

        this.viewState = {
            ...this.viewState,
            zoom: this.viewState.zoom + Math.log2(size / this.containerSize)
        };
        this.containerSize = size;
        this.deckGL.setProps({viewState: this.viewState});
    }
    async setData(path) {
        this.dataMap = await loadData(path, this.shipTypes);
        if (this.active) this.renderLayer();
    }
    updateShipType(shipType) {
        this.shipType = shipType;
        if (this.active) this.renderLayer();
    }
    updateHighPrecision(highPrecision) {
        this.highPrecision = highPrecision;
        if (this.active) this.renderLayer();
    }
    /**
     * Call when the map is shown or hidden
     * @param {boolean} active
     */
    setActive(active) {
        this.active = active;
        if (active) this.renderLayer();
    }
    /**
     * Draw a provided ship type layer
     * @param {string} shipType
     */
    renderLayer() {
        if (this.dataMap === undefined) {
            return;
        }
        const shipType = this.shipType;
        const maxLog = Math.log(this.dataMap.maxVal);
        // One layer for all ship types: the hexagon shapes (~250k cells, the
        // slow part) are built once, and switching ship type only recolours
        // them. Cells this ship type never visited are transparent.
        const layer = new H3HexagonLayer({
            id: "shipDensity",
            data: this.dataMap.all,
            extruded: false,
            getHexagon: d => d.id,
            opacity: 0.3,
            filled: true,
            getFillColor: d => {
                const count = d[`count${shipType}`];
                if (!(count > 0)) return [0, 0, 0, 0];
                return [255, (1 - Math.log(count) / maxLog) * 255, 0, 255];
            },
            updateTriggers: {getFillColor: shipType},
            pickable: true,
            highPrecision: this.highPrecision
        });
        this.deckGL.setProps({
            layers: [layer]
        });
    }
}

/**
 * Load data from CSV
 * @param {string} path URL to CSV file
 * @param {string[]} shipTypes List of ship types
 * @returns
 */
async function loadData(path, shipTypes) {
    // Read csv file
    const allCounts = await parseCSVPath(path);
    const dataMap = new Map();
    shipTypes.forEach(s=>dataMap.set(s, []));
    // Every cell that any ship type visited (used by the single map layer)
    dataMap.all = [];
    dataMap.maxVal = -Infinity;
    // Parse values as floats and calculate max value
    allCounts.forEach(d=>{
        for (const s of shipTypes) {
            const k = `count${s}`;
            d[k] = parseFloat(d[k]);
            dataMap.maxVal = Math.max(dataMap.maxVal, d[k]);
            if (d[k] > 0) {
                dataMap.get(s).push(d);
            }
        }
        if (shipTypes.some(s => d[`count${s}`] > 0)) dataMap.all.push(d);
    });
    return dataMap
}

/**
 * Parse CSV path with header, if you need to do anything fancier,
 * just use PapaParse instead (https://www.papaparse.com/)
 * @param {string} path URL
 * @param {string} sep Separator (defaults to comma)
 * @returns
 */
async function parseCSVPath(path, sep=",") {
    const text = await textFileFromPath(path);
    return parseCSV(text, sep);
}

/**
 * Parse CSV with header, if you need to do anything fancier,
 * just use PapaParse instead (https://www.papaparse.com/)
 * @param {string} csvStr String representing the CSV content
 * @param {string} sep Separator (defaults to comma)
 * @returns
 */
function parseCSV(csvStr, sep=",") {
    // Split on newlines
    let lines = csvStr.split("\n");

    // Separate header from following lines
    const header = lines[0].split(sep).map(v=>v.trim());
    lines = lines.slice(1);
    lines = lines.filter(l=>l!=="");

    return lines.map(line => {
        const values = line.split(sep).map(v=>v.trim());
        const e = {};
        header.forEach((key, i) =>
            e[key] = values[i]
        );
        return e;
    });
}

async function textFileFromPath(path) {
    const res = await fetch(path);
    if (!res.ok) throw new Error(`Unable to load ${path}: ${res.status}`);
    const text = await res.text();
    return text;
}

export {ShipDensityMap}
