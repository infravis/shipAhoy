import shp from "../lib/shp.esm.js";

import {annotations} from "./annotations.js";
import {t} from "./i18n.js";

const leaflet = window.L;

class MapView {
    constructor(elementId) {
        const element = document.getElementById(elementId);
        this.fullyLoaded = false;
        this.pendingAnnotation = undefined;

        // Use https://github.com/uber/h3-js to make grid and heatmap?
        this.map = leaflet.map(elementId, {
            renderer: leaflet.canvas(),
            minZoom: 5,
            zoomControl: false
        });
        this.zoomControl = leaflet.control.zoom({
            zoomInTitle: t("map.zoomIn"),
            zoomOutTitle: t("map.zoomOut")
        }).addTo(this.map);
        this.attributionPrefix = this.map.attributionControl.options.prefix;
        this.map.setView([59.0, 17.0], 5);

        // Translatable layer names and credits: layer -> translation keys
        this.layerTexts = new Map();

        const baseMap = leaflet.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
            maxZoom: 19,
            attribution: t("map.credits.openStreetMap")
        }).addTo(this.map);
        this.layerTexts.set(baseMap, {attribution: "map.credits.openStreetMap"});

        const seaMap = leaflet.tileLayer("https://tiles.openseamap.org/seamark/{z}/{x}/{y}.png", {
            attribution: t("map.credits.openSeaMap")
        }).addTo(this.map);
        this.layerTexts.set(seaMap, {attribution: "map.credits.openSeaMap", name: () => t("map.seaMap")});

        this.layerControl = leaflet.control.layers(
            {"OpenStreetMap": baseMap},
            {[t("map.seaMap")]: seaMap}
        ).addTo(this.map);
        this.translateControls();
        window.addEventListener("i18nchange", () => this.translate());

        this.loadMarineAreas("./resources/HELCOM_marine_area.latlng.zip");

        this.loadHeatmaps("../resources/data.avro");

        this.addLegend();

        // Setup annotations to toggle corresponding heatmaps
        for (const annotation of annotations) {
            annotation.onSelect = () => {
                this.pendingAnnotation = annotation;
                if (!this.fullyLoaded) {
                    element.style.display = "none";
                    return;
                }

                this.showAnnotation(annotation);
            };
        }
    }

    /**
     * Texts that are only set on the Leaflet controls' elements
     */
    translateControls() {
        const zoom = this.zoomControl.getContainer();
        for (const [selector, key] of [[".leaflet-control-zoom-in", "map.zoomIn"], [".leaflet-control-zoom-out", "map.zoomOut"]]) {
            const button = zoom.querySelector(selector);
            if (button) {
                button.title = t(key);
                button.setAttribute("aria-label", t(key));
            }
        }
        const layersToggle = this.layerControl.getContainer().querySelector(".leaflet-control-layers-toggle");
        if (layersToggle) layersToggle.title = t("map.layers");
        if (typeof this.attributionPrefix === "string") {
            this.map.attributionControl.setPrefix(this.attributionPrefix
                .replace("A JavaScript library for interactive maps", t("map.libraryDescription"))
                .replace(/Leaflet<\/a>$/, `${t("map.libraryName")}</a>`));
        }
        if (this.legendTitle) this.legendTitle.innerHTML = t("map.intensity");
    }

    /**
     * Redraw all map texts in the current language
     */
    translate() {
        this.translateControls();
        const attribution = this.map.attributionControl;
        for (const [layer, texts] of this.layerTexts) {
            if (texts.attribution) {
                const old = layer.options.attribution;
                layer.options.attribution = t(texts.attribution);
                if (this.map.hasLayer(layer)) {
                    attribution.removeAttribution(old);
                    attribution.addAttribution(layer.options.attribution);
                }
            }
        }
        // Layer names live in the layers control's own list
        for (const entry of this.layerControl._layers ?? []) {
            const name = this.layerTexts.get(entry.layer)?.name;
            if (name) entry.name = name();
        }
        this.layerControl._update?.();
    }

    showAnnotation(annotation) {
        const element = this.map.getContainer();
        for (const key of this.propertyNames) {
            if (annotation.spec.mapLayer === key) {
                this.heatmaps[key].addTo(this.map);
            } else {
                this.heatmaps[key].removeFrom(this.map);
            }
        }
        element.style.display = annotation.spec.mapLayer === undefined ? "none" : "block";
    }

    clearSelection() {
        this.pendingAnnotation = undefined;
        this.map.getContainer().style.display = "none";
    }

    /**
     * Load marine area geojson to map
     * @param {string} path Path to a geoJSON zip file
     */
    loadMarineAreas(path) {
        // From https://sdi.eea.europa.eu/catalogue/srv/eng/catalog.search#/metadata/5a8c5848-e131-4196-a14d-85197f284033
        // then converted with py/toLatLong.py and zipped
        shp(path).then(geojson => {
            const helcomLayer = leaflet.geoJSON(geojson, {
                attribution: t("map.credits.eea")
            });
            this.layerTexts.set(helcomLayer, {attribution: "map.credits.eea", name: () => t("map.marineAreas")});
            this.layerControl.addOverlay(helcomLayer, t("map.marineAreas"));
        });
    }

    /**
     * Load data and create heatmaps. This is done through workers to not
     * keep the main thread waiting.
     * @param {string} heatmapDataPath path to AVRO file with heatmap data
     * @param {number} scaleFactor // Number of pixels per grid cell
     */
    loadHeatmaps(heatmapDataPath, scaleFactor = 4) {

        this.heatmaps = {};

        const avscWorkerPath = "src/avscWorker.js";
        const heatmapWorkerPath = "src/heatmapWorker.js";
        const avscWorker = new Worker(avscWorkerPath, {type: "module"});
        avscWorker.addEventListener("message", e => {
            avscWorker.terminate();

            this.propertyNames = e.data.propertyNames;

            // Convert latlngs to pixel coordinates (needed in heatmapWorker)
            for (const val of e.data.data) {
                let localXY = this.map.latLngToLayerPoint([val.latitude, val.longitude]);
                localXY = this.map.layerPointToContainerPoint(localXY);
                val.localXY = localXY;

                val.distXY = {x: 1, y: 1};
                if (val.nextLat !== undefined && val.nextLng !== undefined) {
                    let localXY2 = this.map.latLngToLayerPoint([val.nextLat, val.nextLng]);
                    localXY2 = this.map.layerPointToContainerPoint(localXY2);
                    val.distXY = {
                        x: Math.min(10, Math.abs(localXY2.x - localXY.x)),
                        y: Math.min(10, Math.abs(localXY2.y - localXY.y))
                    };
                }
            }

            // Create offscreen canvas to draw on
            const size = this.map.getSize();
            const canvas = document.createElement("canvas");
            canvas.width = size.x * scaleFactor;
            canvas.height = size.y * scaleFactor;
            const offscreen  = canvas.transferControlToOffscreen();

            const heatmapWorker = new Worker(heatmapWorkerPath, {
                type: "module"
            });

            heatmapWorker.postMessage({
                ...e.data,
                scaleFactor,
                mapSize: this.map.getSize(),
                canvas: offscreen
            }, [offscreen]);

            heatmapWorker.addEventListener("message", e=>{
                heatmapWorker.terminate();
                for (const prop of this.propertyNames.values()) {
                    const heatmap = leaflet.imageOverlay(
                        e.data[prop],
                        this.map.getBounds(), {
                            attribution: t("map.credits.dischargeData")
                        }
                    );
                    this.heatmaps[prop] = heatmap;
                    this.layerTexts.set(heatmap, {attribution: "map.credits.dischargeData", name: () => layerName(prop)});
                    this.layerControl.addOverlay(heatmap, layerName(prop));
                }
                this.fullyLoaded = true;
                if (this.pendingAnnotation) this.showAnnotation(this.pendingAnnotation);
            });
        });
        avscWorker.postMessage(heatmapDataPath);
    }

    addLegend() {
        const legend = leaflet.control({ position: "bottomright" });

        legend.onAdd = () => {
            const div = leaflet.DomUtil.create("div", "info legend");

            // Create a color gradient for heatmap scale
            const grades = [0, 0.2, 0.4, 0.6, 0.8, 1.0];
            //TODO : Add color gradient from heatmapWorker
            const colors = [
                "#fef0d9",
                "#fdcc8a",
                "#fc8d59",
                "#e34a33",
                "#b30000"
            ];
            this.legendTitle = leaflet.DomUtil.create("h4", "", div);
            this.legendTitle.innerHTML = t("map.intensity");
            for (let i = 0; i < grades.length; i++) {
                div.insertAdjacentHTML("beforeend",
                    `<i style="background:${colors[i]}; width: 30px; height: 20px; float: left; margin-right: 8px; opacity: 0.7;"></i>` +
                    `${grades[i]}${grades[i + 1] ? `&ndash;${grades[i + 1]}<br>` : "+"}`);
            }

            return div;
        };

        legend.addTo(this.map);
    }
}

/**
 * Display name for a heatmap layer, falling back to the data property name
 * @param {string} prop
 */
function layerName(prop) {
    const key = `map.layer.${prop}`;
    const name = t(key);
    return name === key ? prop : name;
}

export {MapView};
