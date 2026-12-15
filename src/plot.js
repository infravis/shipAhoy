
/*global vegaEmbed */
import {t} from "./i18n.js";

class PlotView {
    constructor(elementId) {
        this.elementId = elementId;
        this.requestId = 0;
        const avscWorkerPath = "src/avscWorker.js";
        const heatmapDataPath = "../resources/timeSeries.avro";
        const avscWorker = new Worker(avscWorkerPath, {type: "module"});
        this.dataReady = new Promise(resolve => {
            avscWorker.addEventListener("message", e => {
                avscWorker.terminate();
                this.data = e.data.data.map(v => ({
                    ...v,
                    date: new Date(v.date)
                }));
                resolve();
            });
        });
        avscWorker.postMessage(heatmapDataPath);
    }

    async plot(annotation) {
        const requestId = ++this.requestId;
        const spec = annotation.spec.plotSpec;
        const element = document.getElementById(this.elementId);
        if (spec === undefined) {
            // Hide plot element if no plot is specified
            element.style.display = "none";
            return;
        }
        element.style.display = "block";
        let embedSpec = spec;
        if (spec.data === undefined) {
            await this.dataReady;
            if (requestId !== this.requestId) return;
            // Not stored on the spec: it is re-translated on language change
            embedSpec = {...spec, data: {values: this.data}};
        }
        // Embed the visualization in the container with id `vis`
        vegaEmbed("#"+this.elementId, embedSpec, {i18n: chartActionLabels()}).then(res => {
            this.view = res.view;
            res.view.run();
        });
    }
}

/**
 * Labels for the vega-embed actions menu
 */
function chartActionLabels() {
    return {
        CLICK_TO_VIEW_ACTIONS: t("charts.actions.viewActions"),
        COMPILED_ACTION: t("charts.actions.viewCompiled"),
        EDITOR_ACTION: t("charts.actions.openEditor"),
        PNG_ACTION: t("charts.actions.savePng"),
        SOURCE_ACTION: t("charts.actions.viewSource"),
        SVG_ACTION: t("charts.actions.saveSvg")
    };
}

export {PlotView};
