import * as THREE from "three";
import { color, pass, objectPosition, screenUV, uniform } from "three/tsl";
import { gaussianBlur } from "three/addons/tsl/display/GaussianBlurNode.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { WaterMesh } from "three/addons/objects/WaterMesh.js";
import { SkyMesh } from "three/addons/objects/SkyMesh.js";
import Stats from "three/addons/libs/stats.module.js";
import { MapView } from "./map.js";
import { PlotView } from "./plot.js";
import { annotations } from "./annotations.js";
import CameraControls from "../lib/camera-controls.module.min.js";
import { ParticleSystem } from "./particles.js";
import { OutputFlow } from "./outputFlow.js";
import { createCameraAnimation, exportDomeVideo } from "./domeExport.js";
import { language, lookup, t } from "./i18n.js";

window.exportDomeVideo = (
    resolution = 800, duration = 5, framerate = 60, preview = false, eyeSep = 0.064, tilt = 27
) => {
    scene.remove(water);

    exportDomeVideo(
        resolution, duration, framerate, eyeSep, tilt, renderer, scene,
        annotations, ships, mixers, preview,
        (timestamp, delta) => {
            const t = timestamp / 1000;

            smoke.update(delta);

            if (modelGroup) {
                modelGroup.position.y = Math.sin(t) * 0.01;
                const e = new THREE.Euler(
                    Math.sin(t) * .001,
                    0,
                    Math.cos(t) * .001
                );
                modelGroup.quaternion.setFromEuler(e);

                for (const mixer of mixers) {
                    mixer.update(delta);
                }
            }
        }
    )
};

CameraControls.install({ THREE: THREE });

let camera, scene, labelScene, renderer;
const modelGroup = new THREE.Group();
let currentShip;
let detailModel, detailMixer;
let detailModelRequestId = 0;
let controls;
let stats;
let water, sun, smoke;
let mapView, plotView;
let postProcessing;
let outputFlow;
let annotationSprites = new THREE.Group();
let highlightedAnnotation, selectedAnnotation;
let loadShipRequestId = 0;

const mixers = [];

const threeContainer = document.getElementById("threeContainer");
const annotationLabel = document.getElementById("annotationLabel");
const annotationSizeDefault = 0.03;
const annotationSizeHighlight = 0.035;
const annotationVisitedColor = '#f00';
const clock = new THREE.Clock();
const seaTime = uniform(0);
let seaMovementEnabled = true;
const seaMovementButton = document.getElementById("seaMovementButton");
function updateSeaMovementButtonTitle() {
    seaMovementButton.title = t(seaMovementEnabled ? "controls.pauseSeaMovement" : "controls.resumeSeaMovement");
}
seaMovementButton.addEventListener("click", () => {
    seaMovementEnabled = !seaMovementEnabled;
    updateSeaMovementButtonTitle();
    seaMovementButton.setAttribute("aria-pressed", String(seaMovementEnabled));
});

function updateSeaMovementButtonVisibility() {
    const startScreenVisible = document.getElementById("startScreen").style.display !== "none";
    const annotationOpen = document.getElementById("infobox").style.display !== "none";
    seaMovementButton.style.display = !startScreenVisible && !annotationOpen ? "inline-flex" : "none";
    // The annotation panel's close button sits in the same corner
    document.getElementById("languageSwitcher").style.display = annotationOpen ? "none" : "";
}

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
const gltfLoader = new GLTFLoader();
const textureLoader = new THREE.TextureLoader();
const dummyModel = new Promise(resolve =>
    gltfLoader.load("resources/dummy.glb", gltf => resolve(gltf.scene))
);
const backBtn = document.getElementById("backButton");
const oceanOnlyLookAt = [80, 80, 180, -20, 14, 20];

const merchantFleetSource = `
    <div class="stat-citation">IMO register analytics by Marine Benchmark using source data from S&P Global</div>
`;

const shipSources = [
    {
        name: "container",
        displayName: "Container ship",
        shipDensityDataName: "Cargo",
        path: "resources/cargoship.glb",
        dummyPosition: new THREE.Vector3(0.03046760852235187, 19.541751861572273, 110.10362384348201),
        smokeStackPos: new THREE.Vector3(0.5, 45, -57),
        defaultLookat: [
            80, 50, 160, // Position
            -20, 5, 20   // Target
        ],
        description: "Container vessels transport all types of goods around the world. In 2026, there were 6767 container vessels registered at the International Maritime Organization.",
        descriptionSource: merchantFleetSource,
        stats: {
            length: { value: "190 m", labelInfo: "HELCOM maritime assessment 2018" },
            width: { value: "32 m", labelInfo: "Gaythwaite, John W.. (2016). Design of Marine Facilities - Engineering for Port and Harbor Structures (3rd Edition). American Society of Civil Engineers (ASCE). Retrieved from https://app.knovel.com/hotlink/toc/id:kpDMFEPHS4/design-marine-facilities/design-marine-facilities", valueInfo: "Most commercial merchant vessels have L/B ratios in the range of 5.5 to 7.0. Assume L/B of 6 for container vessels which results in 32 m." },
            tonnage: { value: "36100 GT", labelInfo: "HELCOM maritime assessment 2018" },
            crew: { value: 24, labelInfo: "INSIGHTS INTO SEAFARER TRAINING AND SKILLS NEEDED TO SUPPORT A DECARBONIZED SHIPPING INDUSTRY, DNV, 2022 https://www.ics-shipping.org/wp-content/uploads/2022/11/LINK-2-document-DNV-Report-Insights-into-Seafarer-Training-and-Skills-for-Decarbonized-Shipping-Nov-2022.pdf" },
            passenger: { value: "N/A", labelInfo: "HELCOM maritime assessment 2018 (Note that the original source that is cited in the report is several years older)" },
            speed: { value: "25 kn", labelInfo: "Regulated Slow Steaming in Maritime Transport An Assessment of Options, Costs and Benefits, CE Delft, 2012 https://theicct.org/wp-content/uploads/2021/06/CEDelft_slow_steaming_2012.pdf (Note: original source from 2009)" },
            fuel: { value: "N/A" },
            propellers: { value: 1, labelInfo: "Basic principles of ship propulsion, MAN energy solutions https://www.man-es.com/docs/default-source/document-sync/basic-principles-of-ship-propulsion-eng.pdf" },
            propellerSize: { value: "N/A" },
        }
    },
    {
        name: "cruise",
        displayName: "Cruise ship",
        shipDensityDataName: "Passenger",
        path: "resources/cruiseship.1k.glb",
        dummyPosition: new THREE.Vector3(-0.7476845712329316, 25.5747184753418, 138.30462720218242),
        defaultLookat: [
            75, 70, 230, // Position
            -20, 5, 20   // Target
        ],
        description: "Cruise ships can be compared to small floating towns, sometimes carrying many thousand passengers. In 2026, there were 1137 cruise ships registered at the International Maritime Organization.",
        descriptionSource: merchantFleetSource,
        stats: {
            length: { value: "110 m", labelInfo: "HELCOM maritime assessment 2018" },
            width: { value: "40 m", labelInfo: "Gianni, M., Pietra, A., Coraddu, A., & Taccani, R. (2022). Impact of SOFC Power Generation Plant on Carbon Intensity Index (CII) Calculation for Cruise Ships. https://doi.org/10.3390/jmse10101478", valueInfo: "In the article the authors model a reference ship and the same width is assumed here. Note that the authors assumed a much longer vessel (350 m) so the ratio might not be correct as two different sources were used for the length and width." },
            tonnage: { value: "17300 GT", labelInfo: "HELCOM maritime assessment 2018" },
            crew: { value: 35, labelInfo: "INSIGHTS INTO SEAFARER TRAINING AND SKILLS NEEDED TO SUPPORT A DECARBONIZED SHIPPING INDUSTRY, DNV, 2022 https://www.ics-shipping.org/wp-content/uploads/2022/11/LINK-2-document-DNV-Report-Insights-into-Seafarer-Training-and-Skills-for-Decarbonized-Shipping-Nov-2022.pdf" },
            passenger: { value: 1865, labelInfo: "HELCOM maritime assessment 2018 (Note that the original source that is cited in the report is several years older)", valueInfo: "In 2014, cruise ships had a median capacity of ca 1900 people including staff and passengers" },
            speed: { value: "22 kn", labelInfo: "Gianni, M., Pietra, A., Coraddu, A., & Taccani, R. (2022). Impact of SOFC Power Generation Plant on Carbon Intensity Index (CII) Calculation for Cruise Ships. https://doi.org/10.3390/jmse10101478 In the article the authors model" },
            fuel: { value: "N/A" },
            propellers: { value: 2, labelInfo: "Basic principles of ship propulsion, MAN energy solutions https://www.man-es.com/docs/default-source/document-sync/basic-principles-of-ship-propulsion-eng.pdf" },
            propellerSize: { value: "N/A" },
        }
    },
    {
        name: "tanker",
        displayName: "Chemical tanker",
        shipDensityDataName: "Tanker",
        path: "resources/chemtanker.glb",
        dummyPosition: new THREE.Vector3(-0.046705809572519456, 17.849744992083682, 72.862765165738),
        defaultLookat: [
            80, 50, 160, // Position
            -20, 5, 20   // Target
        ],
        description: "Chemical tankers transport liquid substances, chemical products and biofuels. In 2026, there were 7687 vessels registered at the International Maritime Organization as pure chemical or product/chemical tankers.",
        descriptionSource: merchantFleetSource,
        stats: {
            length: { value: "164 m", labelInfo: "HELCOM maritime assessment 2018" },
            width: { value: "27 m", labelInfo: "Gaythwaite, John W.. (2016). Design of Marine Facilities - Engineering for Port and Harbor Structures (3rd Edition). American Society of Civil Engineers (ASCE). Retrieved from https://app.knovel.com/hotlink/toc/id:kpDMFEPHS4/design-marine-facilities/design-marine-facilities", valueInfo: "Tankers vary considerably in their dimensional ratios, but the larger vessels tend to have a moderate L∕B in the range of 5.5 to 6.5”. Assume an L/B ratio of 6, which gives 27 m." },
            tonnage: { value: "25500 GT", labelInfo: "HELCOM maritime assessment 2018" },
            crew: { value: 27, labelInfo: "INSIGHTS INTO SEAFARER TRAINING AND SKILLS NEEDED TO SUPPORT A DECARBONIZED SHIPPING INDUSTRY, DNV, 2022 https://www.ics-shipping.org/wp-content/uploads/2022/11/LINK-2-document-DNV-Report-Insights-into-Seafarer-Training-and-Skills-for-Decarbonized-Shipping-Nov-2022.pdf" },
            passenger: { value: "N/A", labelInfo: "HELCOM maritime assessment 2018 (Note that the original source that is cited in the report is several years older)" },
            speed: { value: "14 kn", labelInfo: "Regulated Slow Steaming in Maritime Transport An Assessment of Options, Costs and Benefits, CE Delft, 2012 https://theicct.org/wp-content/uploads/2021/06/CEDelft_slow_steaming_2012.pdf (Note: original source from 2009)" },
            fuel: { value: "N/A" },
            propellers: { value: 1, labelInfo: "Basic principles of ship propulsion, MAN energy solutions https://www.man-es.com/docs/default-source/document-sync/basic-principles-of-ship-propulsion-eng.pdf" },
            propellerSize: { value: "N/A" },
        },
        statInfoLabel: { crew: "Crew headcount incl. officers" },

    }
];

// Working copies of the ships, translated. They are updated in place on a
// language change because other code keeps references to them (and loadShip
// stores the 3D model on them).
const ships = shipSources.map(ship => ({ ...ship, ...localizeShip(ship) }));

/**
 * Apply translations/<lang>.json to a ship. English uses the texts above.
 * shipDensityDataName is left alone: it is a column name in the data.
 */
function localizeShip(ship) {
    if (language === "en") return ship;
    const tr = lookup(`ships.${ship.name}`);
    if (!tr) return ship;

    const out = { ...ship };
    for (const field of ["displayName", "description", "descriptionSource"]) {
        if (typeof tr[field] === "string") out[field] = tr[field];
    }
    out.stats = Object.fromEntries(Object.entries(ship.stats ?? {}).map(([key, stat]) => {
        const trStat = tr.stats?.[key];
        if (!trStat || typeof stat !== "object") return [key, stat];
        const localized = { ...stat };
        for (const field of ["value", "labelInfo", "valueInfo"]) {
            if (field in stat && trStat[field] !== undefined) localized[field] = trStat[field];
        }
        return [key, localized];
    }));
    if (ship.statInfoLabel && tr.statInfoLabel) {
        out.statInfoLabel = { ...ship.statInfoLabel, ...tr.statInfoLabel };
    }
    return out;
}

function advanceShip(step) {
    const name = currentShip ? currentShip.name : ships[0].name;
    const i = ships.findIndex(s => s.name === name);
    const iNew = mod(i + step, ships.length);
    loadShip(ships[iNew].name);
}

function loadShip(name, onLoad, onError) {
    const requestId = ++loadShipRequestId;
    const ship = ships.find(s => s.name === name);
    if (!ship) {
        onError?.(new Error(`Unknown ship: ${name}`));
        return;
    }

    const loaderElement = document.getElementById("loader");

    // This is called either when a model has been loaded,
    // or one already found in "ship.model"
    const setModel = (model, animations) => {
        if (requestId !== loadShipRequestId) return;

        detailModelRequestId++;
        clearDetailModel();
        if (currentShip?.model) modelGroup.remove(currentShip.model);
        currentShip = ship;
        currentShip.model = model;
        currentShip.animations = animations;
        modelGroup.add(currentShip.model);
        modelGroup.name = name;
        currentShip.model.name = name;

        if (!model.getObjectByName("dummy")) {
            const dummy = new THREE.Group();
            dummy.name = "dummy";
            dummy.position.copy(ship.dummyPosition);
            model.add(dummy);
            dummyModel.then(source => {
                const person = source.clone();
                person.scale.setScalar(0.2);
                person.position.y = 1.154;
                dummy.add(person);
            });
        }

        currentShip.model.traverse(child => {
            if (child.isMesh) {
                child.castShadow = true;
                child.receiveShadow = true;
            }
        });

        if (animations.length > 0 && !ship.mixer) {
            ship.mixer = new THREE.AnimationMixer(model);
            for (const a of animations) {
                ship.mixer.clipAction(a).play();
            }
            mixers.push(ship.mixer);
        }

        // Setup annotations
        const spriteTexture = loadShip._labelTexture ??= (() => { const t = textureLoader.load("resources/label.png"); t.colorSpace = THREE.SRGBColorSpace; return t; })();

        // Position smoke
        if (ship.smokeStackPos !== undefined) {
            smoke.visible = true;
            smoke.position.copy(ship.smokeStackPos);
        } else {
            smoke.visible = false;
        }

        // Clear old annotations
        labelScene.remove(annotationSprites);
        annotationSprites = new THREE.Group();

        for (const annotation of annotations) {
            if (annotation.spec.shipTypes === undefined ||
                annotation.spec.shipTypes[name] === undefined ||
                annotation.spec.shipTypes[name].labelPos === undefined
            ) {
                continue;
            }
            annotation.sprite = new THREE.Sprite(
                new THREE.SpriteMaterial({
                    map: spriteTexture,
                    color: 0xFFFFFF,
                    transparent: true,
                    sizeAttenuation: false,
                    alphaTest: 0.5
                }
                ));
            annotation.sprite.annotation = annotation;
            annotation.sprite.position.copy(annotation.spec.shipTypes[name].labelPos);
            annotation.sprite.scale.setScalar(annotationSizeDefault);
            annotationSprites.add(annotation.sprite);
        }
        labelScene.add(annotationSprites);
        loaderElement.style.display = "none";
        updateSeaMovementButtonVisibility();

        // If we have a selected annotation, keep it open for the
        // new ship model if the annotation is present there too.
        // Otherwise, clear selection.
        if (selectedAnnotation === undefined) {
            controls.setLookAt(...currentShip.defaultLookat, true);
        } else {
            const a = selectedAnnotation.annotation;
            const p = a.spec.shipTypes?.[name];

            if (p?.cameraPos && p?.labelPos) {
                controls.setLookAt(
                    ...p.cameraPos.toArray(),
                    ...p.labelPos.toArray(),
                    true
                );
            } else {
                clearAnnotationSelection();
            }
        }
        onLoad?.();
    };

    if (ship.model !== undefined) {
        // Use model already loaded
        setModel(ship.model, ship.animations)
    } else {
        // Make loader element visible
        loaderElement.style.display = "";
        // Load model (only needs to run once)
        gltfLoader.load(
            ship.path,
            gltf => setModel(gltf.scene, gltf.animations),
            xhr => {
                if (requestId !== loadShipRequestId) return;
                if (xhr.total) {
                    document.getElementById("loaderProgress").value = xhr.loaded / xhr.total * 100;
                }
            },
            error => {
                if (requestId !== loadShipRequestId) return;
                loaderElement.style.display = "none";
                console.error(error);
                onError?.(error);
            },
        );
    }
}


// Registers a service worker (to cache content offline)
async function registerSW() {
    if ('serviceWorker' in navigator) {
        try {
            await navigator.serviceWorker.register("./src/sw.js");
            console.log("Service worker registered")
        } catch (error) {
            console.warn("Error while registering service worker: " + error.message);
        }
    } else {
        console.warn("Service workers API not available");
    }
};

function init() {
    const waterLevel = 8;

    // Setup map
    mapView = new MapView("map");

    // Setup plot
    plotView = new PlotView("plot");

    // renderer

    renderer = new THREE.WebGPURenderer();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    renderer.setSize(
        threeContainer.offsetWidth,
        threeContainer.offsetHeight
    );
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1;
    renderer.setAnimationLoop(animate);
    threeContainer.appendChild(renderer.domElement);

    // Setup scene
    camera = new THREE.PerspectiveCamera(50, threeContainer.offsetWidth / threeContainer.offsetHeight, 0.25, 5000);

    scene = new THREE.Scene();
    labelScene = new THREE.Scene();

    scene.add(modelGroup);

    sun = new THREE.Vector3();

    smoke = new ParticleSystem(10, 25, undefined, new THREE.Vector3(0, 1, -0.5), textureLoader);
    smoke.visible = false;
    scene.add(smoke);

    const waterGeometry = new THREE.CircleGeometry(5000, 3);
    const waterNormals = textureLoader.load("resources/waternormals.jpg");
    waterNormals.wrapS = waterNormals.wrapT = THREE.RepeatWrapping;

    water = new THREE.Group();
    const waterMesh = new WaterMesh(
        waterGeometry,
        {
            waterNormals: waterNormals,
            timeNode: seaTime,
            sunDirection: new THREE.Vector3(),
            sunColor: 0xffffff,
            waterColor: 0x001e0f,
            distortionScale: 3,
            size: 1,
        }
    );
    waterMesh.rotation.x = - Math.PI / 2;
    waterMesh.position.y = waterLevel;
    water.add(waterMesh);

    const waterUnderside = new THREE.Mesh(
        waterGeometry,
        new THREE.MeshPhysicalMaterial({
            color: 0xFFFFFF,
            normalMap: waterNormals,
            transmission: 1,
            opacity: 1,
            thickness: 1,
            metalness: 0,
            roughness: 0,
            ior: 1.3,
            transparent: true
        })
    );
    waterUnderside.rotation.x = Math.PI / 2;
    waterUnderside.position.y = waterLevel - 0.001;
    water.add(waterUnderside);

    scene.add(water);

    const sky = new SkyMesh();
    sky.scale.setScalar(10000);
    scene.add(sky);

    sky.turbidity.value = 10;
    sky.rayleigh.value = 2;
    sky.mieCoefficient.value = 0.005;
    sky.mieDirectionalG.value = 0.8;

    const parameters = {
        elevation: 2,
        azimuth: 180
    };

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const sceneEnv = new THREE.Scene();

    let renderTarget;

    function updateSun() {
        const phi = THREE.MathUtils.degToRad(90 - parameters.elevation);
        const theta = THREE.MathUtils.degToRad(parameters.azimuth);

        sun.setFromSphericalCoords(1, phi, theta);

        sky.sunPosition.value.copy(sun);
        waterMesh.sunDirection.value.copy(sun).normalize();

        if (renderTarget !== undefined) renderTarget.dispose();

        sceneEnv.add(sky);
        renderTarget = pmremGenerator.fromScene(sceneEnv);
        scene.add(sky);

        scene.environment = renderTarget.texture;
    }
    renderer.init().then(updateSun);


    // post processing

    const labelPass = pass(labelScene, camera);
    const scenePass = pass(scene, camera);
    const scenePassColor = scenePass.getTextureNode();
    const scenePassDepth = scenePass.getLinearDepthNode().remapClamp(.3, .5);

    const waterMask = objectPosition(camera).y.greaterThan(screenUV.y.mul(camera.near).add(waterLevel));

    const scenePassColorBlurred = gaussianBlur(scenePassColor);
    scenePassColorBlurred.directionNode = waterMask.select(scenePassDepth, scenePass.getLinearDepthNode().mul(5));

    const vignette = screenUV.distance(.5).mul(1.35).oneMinus();

    postProcessing = new THREE.PostProcessing(renderer);
    postProcessing.outputNode = waterMask.select(scenePassColorBlurred, scenePassColorBlurred.mul(color(0x7E95A5)).mul(vignette)).add(labelPass);

    // Camera controls
    controls = new CameraControls(camera, renderer.domElement);

    // Don't move the camera further than 500 m away
    controls.maxDistance = 500;

    // Restrict camera angles
    controls.minAzimuthAngle = 0;
    controls.maxAzimuthAngle = Math.PI;

    // Load ship
    // loadShip("container");

    // Set initial camera view
    // controls.setLookAt(...currentShip.defaultLookat);
    controls.setLookAt(...oceanOnlyLookAt, false);

    window.controls = controls;

    // Setup overview button
    document.getElementById("overviewReturnButton").addEventListener("click", clearAnnotationSelection);

    // Hide infobox until an annotation is clicked
    const infobox = document.getElementById("infobox");
    infobox.style.display = "none";
    infobox.style.visibility = "";

    // Handle resizing

    window.addEventListener("resize", onWindowResize);

    document.addEventListener("pointermove", onPointerMove);
    renderer.domElement.addEventListener("click", event => {
        if (highlightedAnnotation) {
            const a = highlightedAnnotation.annotation;
            selectedAnnotation = highlightedAnnotation;
            selectAnnotation(a);

            // Neccesary in case we have a touch device
            // where pointer is never moved.
            highlightedAnnotation.material.color.set(highlightedAnnotation.visited ? annotationVisitedColor : '#ffffff');
            highlightedAnnotation.scale.setScalar(annotationSizeDefault);
            renderer.domElement.style.cursor = "";
            annotationLabel.style.display = "none";
            highlightedAnnotation = undefined;
        } else {
            // Neccesary in case we have a touch device
            // where pointer is never moved.
            onPointerMove(event);
        }
    });

    // Sometimes, the user might click the label itself, rather
    // than the sprite, so this makes sure the label is clickable
    // too. (useful on mobile in particular)
    annotationLabel.addEventListener("click", () => {
        if (highlightedAnnotation) selectAnnotation(highlightedAnnotation.annotation);
        annotationLabel.style.display = "none";
    })

    document.addEventListener("keydown", event => {
        if (document.getElementById("startScreen").style.display !== "none") return;

        switch (event.key) {
            case "c": animateCamera(); break;
            case "q":
                // FPS stats shown in upper-left corner
                // Only relevant for debugging
                if (stats) {
                    document.body.removeChild(stats.dom);
                    stats = undefined;
                } else {
                    stats = new Stats();
                    document.body.appendChild(stats.dom);
                }
                break;
            case "Backspace": clearAnnotationSelection(); break;
            case "ArrowLeft": advanceAnnotation(-1); break;
            case "ArrowRight": advanceAnnotation(1); break;
            case "ArrowUp": advanceShip(-1); break;
            case "ArrowDown": advanceShip(1); break;
            case "PageUp": advanceShip(-1); break;
            case "PageDown": advanceShip(1); break;
        }
    });
}

/**
 * Mathematically correct modulus function
 * @param {number} n
 * @param {number} m
 * @returns {number} n % m
 */
function mod(n, m) {
    return ((n % m) + m) % m;
}

function animateCamera() {
    const cameraAnimation = createCameraAnimation(annotations, ships, 1);
    const mixer = new THREE.AnimationMixer(camera);
    const action = mixer.clipAction(cameraAnimation);
    action.play();
    mixers.push(mixer);
}

/**
 * Step (either forward or backward) through the annotations
 * @param {number} step
 */
function advanceAnnotation(step) {
    const as = annotationSprites.children;
    if (!currentShip || as.length === 0) return;

    if (selectedAnnotation === undefined) {
        selectedAnnotation = as[0];
    } else {
        const currentIdx = as.findIndex(v => v === selectedAnnotation);
        selectedAnnotation = as[mod(Math.max(currentIdx, 0) + step, as.length)];
    }
    selectAnnotation(selectedAnnotation.annotation);
}

window.selectAnnotationByName = (annotationName) => {
    const sprite = annotationSprites.children.find(
        a => a.annotation.spec.name === annotationName
    );
    if (sprite) selectAnnotation(sprite.annotation);
}

/**
 * Fill the annotation panel's texts (title, body and chart caption)
 */
function showAnnotationText(a) {
    document.getElementById("textbox").innerHTML =
        `<h2>${a.spec.title ?? a.spec.name}</h2>` + `<div id="body-text">${a.content}</div>`;

    const legend = document.getElementById("plotCaption");
    if (a.spec.plotCaption) {
        legend.style.display = "block";
        legend.innerHTML = a.spec.plotCaption;
    } else {
        legend.style.display = "none";
    }
}

function selectAnnotation(a) {
    if (!currentShip || !a) return;

    const requestId = ++detailModelRequestId;
    const shipName = currentShip.name;
    const p = a.spec.shipTypes?.[currentShip.name];

    if (!p?.cameraPos || !p?.labelPos) {
        console.warn("Missing cameraPos/labelPos for shipType", currentShip.name, a.spec?.name);
        clearAnnotationSelection();
        return;
    }

    if (a.sprite && document.getElementById("startScreen").style.display === "none") {
        a.sprite.visited = true;
        a.sprite.material.color.set(annotationVisitedColor);
    }

    controls.maxDistance = p.cameraPos.distanceTo(p.labelPos);

    controls.setLookAt(
        ...p.cameraPos.toArray(),
        ...p.labelPos.toArray(),
        true
    );

    showAnnotationText(a);
    document.getElementById("infobox").style.display = "flex";
    updateSeaMovementButtonVisibility();

    a.onSelect();

    plotView.plot(a);

    clearDetailModel();
    if (a.spec.model !== undefined) {
        loadDetailModel(a.spec.model).then(gltf => {
            if (requestId !== detailModelRequestId || currentShip?.name !== shipName) return;

            detailModel = gltf.scene;
            detailModel.position.copy(detailModel.userData.basePosition);
            if (a.spec.shipTypes?.[currentShip.name]?.modelTranslation) {
                detailModel.position.add(
                    a.spec.shipTypes[currentShip.name].modelTranslation
                );
            }
            detailModel.scale.multiplyScalar(1);
            modelGroup.add(detailModel);

            if (gltf.animations.length > 0) {
                detailMixer = new THREE.AnimationMixer(gltf.scene);
                for (const a of gltf.animations) {
                    detailMixer.clipAction(a).play();
                }
                mixers.push(detailMixer);
            }
        }).catch(error => console.error(error));
    }

    water.visible = !a.spec.hideWater;

    modelGroup.remove(outputFlow);
    if (a.spec.shipTypes[currentShip.name].outletPos) {
        outputFlow = new OutputFlow();
        outputFlow.position.copy(a.spec.shipTypes[currentShip.name].outletPos);
        modelGroup.add(outputFlow);
    }

    setTimeout(() => mapView?.map?.invalidateSize(), 0);

    const style = document.getElementById("threeContainer").style;
    const smallScreen = window.matchMedia("(max-width: 768px)").matches;

    if (smallScreen) {
        style.height = "60vh";
        style.position = "static";
        onWindowResize();
        controls.setFocalOffset(0, 0, 0);
    } else {
        style.height = "100%";
        style.position = "absolute";
        const p = a.spec.shipTypes[currentShip.name];
        const dist = p.cameraPos.distanceTo(p.labelPos);
        controls.setFocalOffset(0.25 * dist, 0, 0);
    }

    if (mapView?.map) {
        setTimeout(() => mapView.map.invalidateSize(), 0);
    }
}

function clearAnnotationSelection() {
    if (!currentShip) return;

    detailModelRequestId++;
    controls.maxDistance = 500;
    controls.setLookAt(...currentShip.defaultLookat, true);
    document.getElementById("infobox").style.display = "none";
    updateSeaMovementButtonVisibility();
    selectedAnnotation = undefined;
    mapView.clearSelection();

    clearDetailModel();
    modelGroup.remove(outputFlow);
    water.visible = true;

    controls.setFocalOffset(0, 0, 0);
    const style = document.getElementById("threeContainer").style;
    style.height = "100%";
    style.position = "absolute";
    onWindowResize();
}

// Detail models (anchor, container, ...) are loaded once and reused.
// Loading them again on every click kept piling up GPU memory.
const detailModelCache = new Map();
function loadDetailModel(path) {
    if (!detailModelCache.has(path)) {
        const promise = gltfLoader.loadAsync(path).then(gltf => {
            gltf.scene.userData.basePosition = gltf.scene.position.clone();
            return gltf;
        });
        promise.catch(() => detailModelCache.delete(path));
        detailModelCache.set(path, promise);
    }
    return detailModelCache.get(path);
}

function clearDetailModel() {
    modelGroup.remove(detailModel);
    detailModel = undefined;

    if (detailMixer) {
        detailMixer.stopAllAction();
        detailMixer.uncacheRoot(detailMixer.getRoot());
        const mixerIndex = mixers.indexOf(detailMixer);
        if (mixerIndex !== -1) mixers.splice(mixerIndex, 1);
        detailMixer = undefined;
    }
}

function onPointerMove(event) {
    if (document.getElementById("startScreen").style.display !== "none") return;

    if (highlightedAnnotation) {
        highlightedAnnotation.material.color.set(highlightedAnnotation.visited ? annotationVisitedColor : '#ffffff');
        highlightedAnnotation.scale.setScalar(annotationSizeDefault);
        renderer.domElement.style.cursor = "";
        annotationLabel.style.display = "none";
        highlightedAnnotation = undefined;
    }

    pointer.x = (event.clientX / threeContainer.offsetWidth) * 2 - 1;
    pointer.y = - (event.clientY / threeContainer.offsetHeight) * 2 + 1;

    raycaster.setFromCamera(pointer, camera);

    const intersects = raycaster.intersectObject(annotationSprites, true);

    if (intersects.length > 0) {
        const res = intersects.filter(res => res && res.object)[0];

        if (res && res.object) {
            renderer.domElement.style.cursor = "pointer"
            highlightedAnnotation = res.object;
            highlightedAnnotation.scale.setScalar(annotationSizeHighlight);
            highlightedAnnotation.material.color.set('#f00');

            annotationLabel.innerHTML = highlightedAnnotation.annotation.spec.title ?? highlightedAnnotation.annotation.spec.name;
            annotationLabel.style.display = "block";

            const p = highlightedAnnotation.position.clone().project(camera);

            const w = renderer.domElement.clientWidth;
            const h = renderer.domElement.clientHeight;
            p.x = Math.round((0.5 + p.x / 2) * w);
            p.y = Math.round((0.5 - p.y / 2) * h);

            // Do not draw the label outside the canvas
            if (p.x + annotationLabel.offsetWidth > w) {
                p.x -= annotationLabel.offsetWidth
            }
            if (p.y + annotationLabel.offsetHeight > h) {
                p.y -= annotationLabel.offsetHeight
            }

            annotationLabel.style.top = `${p.y}px`;
            annotationLabel.style.left = `${p.x}px`;
        }
    }
}

function onWindowResize() {
    camera.aspect = threeContainer.offsetWidth / threeContainer.offsetHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(threeContainer.offsetWidth, threeContainer.offsetHeight);
    mapView.map.invalidateSize();
}

/**
 * Animation loop
 * @param {number} timestamp Timestamp in milliseconds (not used here)
 * @param {number} delta Time delta in seconds since last frame
 */
// While the ship selector covers the scene, the ocean behind it is only
// redrawn at a low frame rate instead of keeping the GPU busy at full speed
const COVERED_FRAME_MS = 1000 / 15;
let lastFrameTime = -Infinity;

function animate(timestamp, delta) {
    // delta is only passed in when exporting video frames (domare.js)
    if (delta === undefined) {
        const covered = document.getElementById("startScreen").style.display !== "none";
        if (covered && timestamp - lastFrameTime < COVERED_FRAME_MS) return;
        lastFrameTime = timestamp;
        delta = clock.getDelta();
    }

    if (seaMovementEnabled) seaTime.value += delta;

    if (stats) {
        stats.update();
    }

    controls.update(delta);

    smoke.update(delta);

    if (modelGroup) {
        const t = timestamp / 1000;
        modelGroup.position.y = Math.sin(t) * 0.01;
        const e = new THREE.Euler(
            Math.sin(t) * .001,
            0,
            Math.cos(t) * .001
        );
        modelGroup.quaternion.setFromEuler(e);

        for (const mixer of mixers) {
            mixer.update(delta);
        }

        //Render scene
        if (water.visible) {
            postProcessing.render();
        } else {
            renderer.render(scene, camera);
        }
    }
}

// Language changed: translate the ships again and redraw open texts
window.addEventListener("i18nchange", () => {
    shipSources.forEach((source, i) => Object.assign(ships[i], localizeShip(source)));
    updateSeaMovementButtonTitle();
    annotationLabel.style.display = "none";
    if (selectedAnnotation && document.getElementById("infobox").style.display !== "none") {
        showAnnotationText(selectedAnnotation.annotation);
        plotView.plot(selectedAnnotation.annotation);
    }
});

backBtn.addEventListener("click", () => {
    loadShipRequestId++;
    detailModelRequestId++;
    clearDetailModel();
    document.getElementById("loader").style.display = "none";
    backBtn.style.display = "none";
    seaMovementButton.style.display = "none";
    document.getElementById("acknowledgementButton").style.display = "none";
    document.getElementById("titleboxWrapper").style.display = "none";

    if (currentShip?.model) {
        modelGroup.remove(currentShip.model);
        currentShip = undefined;
    }
    labelScene.remove(annotationSprites);
    annotationSprites = new THREE.Group();
    selectedAnnotation = undefined;
    highlightedAnnotation = undefined;
    document.getElementById("infobox").style.display = "none";
    mapView.clearSelection();
    annotationLabel.style.display = "none";
    smoke.visible = false;
    water.visible = true;
    controls.setLookAt(...oceanOnlyLookAt, false);

    document.getElementById("startScreen").style.display = "flex";
    updateSeaMovementButtonVisibility();
    window.dispatchEvent(new Event("shipselectoropen"));
});

//reset page afte 5 minutes of inactivity
(() => {
    const IDLE_MS = 5 * 60 * 1000; //5 minutes
    let timer;

    const refresh = () => location.reload();

    const reset = () => {
        clearTimeout(timer);
        timer = setTimeout(refresh, IDLE_MS);
    };

    ["pointermove", "pointerdown", "click", "keydown", "wheel", "touchstart"].forEach(ev =>
        addEventListener(ev, reset, { passive: true })
    );

    addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible") reset();
        else clearTimeout(timer);
    });

    reset();
})();

export { ships, init, loadShip, registerSW };
