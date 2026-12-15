import {Vector3} from "three";
import {Annotation} from "./annotation.js"
import {language, lookup, lookupEnglish} from "./i18n.js";


/**
 * Edit this to update the impact data
 */
// English annotation name -> key in translations/*.json
const annotationKeys = Object.fromEntries(
    Object.entries(lookupEnglish("annotations") ?? {}).map(([key, a]) => [a.name, key])
);

const annotations = [
    {name: "Anchorage",
        model: "resources/anchor.glb",
        environmentalImpact: "Underwater noise, destruction of seabed habitat",
        humanImpact: "Damage to underwater infrastructure (e.g. cables)",
        // At anchor:
        shipTypes: {
            tanker: {
                labelPos: new Vector3(10, 13.3, 94.8),
                cameraPos: new Vector3(20, 20, 95),
                modelTranslation: new Vector3(-2, -5, -14.7)
            },
            container: {
                labelPos: new Vector3(12, 19, 110),
                cameraPos: new Vector3(20, 20, 110)
            }
        },
        sdgIcons: [12, 14, 15]
    },
    {name: "Propulsion momentum",
        sdgIcons: [14, 15],
        description: "In 2023, the north-western Mediterranean Sea was designated a Particularly Sensitive Sea Area by the International Maritime Organization (IMO) with associated protective measures to reduce the number of ship strikes of whales (MEPC 380(80)).",
        environmentalImpact: `Ship strikes of marine mammals, groundings. For more information about ship strikes, see the <a target="_blank" href="https://iwc.int/management-and-conservation/ship-strikes">International Whaling Commision</a>`,
        images: [
            {
                header: "A near-miss between a whale and a container vessel. Picture: CINMS/NOAA",
                path: "resources/images/ship_strike_2.jpeg",
                description: "A near-miss between a whale and a container vessel.",
                attribution: `CINMS/NOAA, [International Whaling Commision](https://iwc.int/management-and-conservation/ship-strikes)`
            },
            {
                header: "A struck whale can be carried unnoticed, far from the site of the collision. ",
                path: "resources/images/ship_strikes_bow_-_kalli_de_meyer.jpeg",
                description: "A struck whale can be carried unnoticed, far from the site of the collision.",
                attribution: `CINMS/NOAA, [International Whaling Commision](https://iwc.int/management-and-conservation/ship-strikes)`
            },
            {
                header: "A ship struck humpback. Picture: NOAA ",
                path: "resources/images/ship_struck_humpback,_Hawaiit._Picture_from_NOAA.jpeg",
                description: "A ship struck humpback",
                attribution: `CINMS/NOAA, [International Whaling Commision](https://iwc.int/management-and-conservation/ship-strikes)`
            },
            {
                header: "Any type of vessel and species of cetacean can be involved. Picture: Fabian Ritter, MEER e.V.",
                path: "resources/images/ship_strike_yacht_-_fabian_meer.jpeg",
                description: "Any type of vessel and species of cetacean can be involved",
                attribution: `CINMS/NOAA, [International Whaling Commision](https://iwc.int/management-and-conservation/ship-strikes)`
            }
        ],
        plotCaption: `Ship strikes per ocean. Data from a 2022 analysis by the IWC. https://iwc.int/management-and-conservation/ship-strikes`,
        plotSpec: {
            $schema: "https://vega.github.io/schema/vega-lite/v5.json",
            description: "Ship strikes per ocean by assessment class",
            data: {
                values: [
                    { ocean: "Atlantic", status: "Definite", count: 374 },
                    { ocean: "Atlantic", status: "Probable", count: 99 },
                    { ocean: "Atlantic", status: "Possible", count: 110 },
                    { ocean: "Pacific", status: "Definite", count: 193 },
                    { ocean: "Pacific", status: "Probable", count: 36 },
                    { ocean: "Pacific", status: "Possible", count: 39 },
                    { ocean: "Indian", status: "Definite", count: 14 },
                    { ocean: "Indian", status: "Probable", count: 7 },
                    { ocean: "Indian", status: "Possible", count: 13 },
                    { ocean: "Southern", status: "Definite", count: 8 },
                    { ocean: "Southern", status: "Probable", count: 3 },
                    { ocean: "Southern", status: "Possible", count: 7 },
                    { ocean: "Arctic", status: "Definite", count: 2 },
                    { ocean: "Arctic", status: "Probable", count: 0 },
                    { ocean: "Arctic", status: "Possible", count: 2 }
                ]
            },
            height: 200,
            width: "container",
            mark: { type: "bar" },
            encoding: {
                y: {
                    field: "ocean",
                    type: "ordinal",
                    title: "Ocean",
                    sort: { field: "count", op: "sum", order: "descending" }
                },
                x: {
                    aggregate: "sum",
                    field: "count",
                    type: "quantitative",
                    title: "Cases"
                },
                color: {
                    field: "status",
                    type: "nominal",
                    title: "Assessment",
                    sort: ["Definite", "Probable", "Possible"]
                },
                tooltip: [
                    { field: "ocean", type: "nominal", title: "Ocean" },
                    { field: "status", type: "nominal", title: "Assessment" },
                    { aggregate: "sum", field: "count", type: "quantitative", title: "Cases" }
                ]
            }
        },
        // At the (bulbous) bow:
        shipTypes: {
            tanker: {
                labelPos: new Vector3(0, 5, 100),
                cameraPos: new Vector3(5.94, 6.95, 122.69)
            },
            cruise: {
                labelPos: new Vector3(0, -2, 140),
                cameraPos: new Vector3(10, 2, 160)
            },
            container: {
                labelPos: new Vector3(0, 5, 119),
                cameraPos: new Vector3(10, 7, 140)
            }
        }
    },
    {name: "Biofouling",
        description: `
        <p>
            All structures in the marine environment are exposed to fouling pressure, where the ship hull, piping, and sea chests are subject to biological growth. The usual ecological succession order starts with microbial films, followed by algal mats and subsequent growth of barnacles, worms, and mussels that in turn can act as shelters for other species.
        <p>
            Biofouling results in the spread of invasive species and also a higher climate footprint due to the fuel penalty from increased roughness of the hull.
        </p>
        <p>
            Measures against biofouling involves antifouling paints (see <a onclick="selectAnnotationByName('Antifouling')">Antifouling</a>), ballast water treatment systems (see <a onclick="selectAnnotationByName('Ballast water')">Ballast water</a>), and antifouling agents in sea chests (see <a onclick="selectAnnotationByName('Cooling water')">Cooling water</a>).
        </p>
        `,
        environmentalImpact: "Spreading of invasive species and increased emissions of e.g. green house gases, particles and NOx due to higher fuel consumption resulting from increased drag, friction and manouverability. Increased air emissions impact air quality and global warming.",
        humanImpact: "Higher emissions can reduce air quality and increase the risk of respiratory complications and adverse health effects.",

        images: [
            {
                header: "Biofouling 1 - Australian tubeworm",
                path: "resources/images/biofouling_1.jpg",
                description: "Australian tubeworm (Ficopomatus enigmaticus) is a well-known alien species that is mainly spread via ship hulls. The Australian tubeworm is widespread on the South English coast, Californa and South America and the photo shows the first specimen that was detected in Sweden (in 2013) in Malmö., CHANGE-project.",
                attribution: "Photo: Magnus Dahlström"
            },
            {
                header: "Biofouling 2 - Australian tubeworm",
                path: "resources/images/biofouling_2.jpg",
                description: "Australian tubeworm (Ficopomatus enigmaticus) is a well-known alien species that is mainly spread via ship hulls. The Australian tubeworm is widespread on the South English coast, Californa and South America and the photo shows the first specimen that was detected in Sweden (in 2013) in Malmö., CHANGE-project.",
                attribution: "Photo: Magnus Dahlström"
            },
            {
                header: "Biofouling 3 - Australian tubeworm",
                path: "resources/images/biofouling_3.jpg",
                description: "Australian tubeworm (Ficopomatus enigmaticus) is a well-known alien species that is mainly spread via ship hulls. The Australian tubeworm is widespread on the South English coast, Californa and South America and the photo shows the first specimen that was detected in Sweden (in 2013) in Malmö., CHANGE-project.",
                attribution: "Photo: Magnus Dahlström"
            }
        ],
        // Somewhere on the immersed part of the hull
        shipTypes: {
            tanker: {
                labelPos: new Vector3(16, 5, -60),
                cameraPos: new Vector3(47.05, 6.32, -58.12)
            },
            cruise: {
                labelPos: new Vector3(15, 0, 80),
                cameraPos: new Vector3(50, 5, 70)
            },
            container: {
                labelPos: new Vector3(12, 3, -20),
                cameraPos: new Vector3(40, 15, -20)
            }
        }
    },
    {name: "Antifouling",
        description: `
        <p>
            Antifouling coatings are applied to the ship hull to avoid attachment and growth of sessile species (see <a onclick="selectAnnotationByName('Biofouling')">Biofouling</a>) and reduce the fuel penalty, of increased surface roughness, to secure manoeuvring capabilities and also to prevent spreading of invasive species. Antifouling coatings are often biocide based, releasing toxic compounds (often copper) to the marine environment. Today, biocide free alternatives are also available on the market.
        </p>
        <p>
            Inefficient antifouling performance, where the ship hull gets covered by a thin layer of slime, can increase the fuel consumption by 30% and contribute to the spreading of invasive species. However, anti-fouling coatings that leak biocides will contribute to an increased contaminant load of copper and other biocides with potential toxic effects in the marine environment.
        </p>`,
        environmentalImpact: `Release of chemicals and paint particles (including (micro)plastics) from antifouling coating may adversely impact marine life. In-water hull cleaning can also result in release of fouling organisms (see <a onclick="selectAnnotationByName('Biofouling')">Biofouling</a>) and contribute to the spreading of invasive species.`,
        humanImpact: "Trophic transfer by the bioaccumulation of chemicals risk to adversely affect human health. The application and maintenance of antifouling coatings involves a potential risk of chemical exposure to workers.",
        hazardIcons: [
            "Health hazard",
            "Harmful",
            "Harmful to the environment"
        ],
        images: [
            {
                header: "Inert coating",
                path: "resources/images/antifouling_1_inertcoating.jpg",
                description: "Fouling on static idle panels. Panel painted with inert coating. Submerged 250 days in Tjärnö, Skagerrak on the Swedish Westcoast. Salinity 26 psu.",
                attribution: `D.R. Oliveira, M. Lagerström, L. Granhag, S. Werner, A.I. Larsson, E. Ytreberg, [A novel tool for cost and emission reduction related to ship underwater hull maintenance](http://dx.doi.org/10.1016/j.jclepro.2022.131882), J. Clean. Prod. 356 (2022), 131882.`
            },
            {
                header: "Biocidal copper coating",
                path: "resources/images/antifouling_2_biocidal_copper_coating.jpg",
                description: "Fouling on static idle panels. Panel painted with biocidal copper coating. Submerged 250 days in Tjärnö, Skagerrak on the Swedish Westcoast. Salinity 26 psu.",
                attribution: `D.R. Oliveira, M. Lagerström, L. Granhag, S. Werner, A.I. Larsson, E. Ytreberg, [A novel tool for cost and emission reduction related to ship underwater hull maintenance](http://dx.doi.org/10.1016/j.jclepro.2022.131882), J. Clean. Prod. 356 (2022), 131882.`
            },
            {
                header: "Biocidefree silicon coating",
                path: "resources/images/antifouling_3_foulrelease_biocidefree_silicon_coating.jpg",
                description: "Fouling on static idle panels. Panel painted with foul-release biocide-free silicone coating. Submerged 250 days in Tjärnö, Skagerrak on the Swedish Westcoast. Salinity 26 psu.",
                attribution: `D.R. Oliveira, M. Lagerström, L. Granhag, S. Werner, A.I. Larsson, E. Ytreberg, [A novel tool for cost and emission reduction related to ship underwater hull maintenance](http://dx.doi.org/10.1016/j.jclepro.2022.131882), J. Clean. Prod. 356 (2022), 131882.`
            },
            {
                header: "HullMASTER",
                path: "resources/images/antifouling_hullmaster.png",
                description: "Illustration showing the HullMASTER tool.",
                attribution: `D.R. Oliveira, M. Lagerström, L. Granhag, S. Werner, A.I. Larsson, E. Ytreberg, [A novel tool for cost and emission reduction related to ship underwater hull maintenance](http://dx.doi.org/10.1016/j.jclepro.2022.131882), J. Clean. Prod. 356 (2022), 131882.`
            }
        ],
        // Somewhere on the immersed part of the hull
        shipTypes: {
            tanker: {
                labelPos: new Vector3(16, 5, 20),
                cameraPos: new Vector3(55.07, 7.27, 18.50)
            },
            cruise: {
                labelPos: new Vector3(12, 0, 90),
                cameraPos: new Vector3(50, 5, 120)
            },
            container: {
                labelPos: new Vector3(12, 3, 20),
                cameraPos: new Vector3(40, 15, 40)
            }
        },
        mapLayer: "AFP_CuO",
        sdgIcons: [3, 6, 9, 14]
    },
    {name: "Echo"
    },
    {name: "Ballast water",
        description: `
        <p>
            Ballast water is used to ensure vessels stability and optimal vessel trim. Ballast water is pumped into ballast tanks when a ship has delivered cargo to a port and is departing with less cargo or no cargo. Ballast water is then transported and released at the next port-of-call where the ship picks up more cargo. When a ship is receiving or delivering cargo to a number of ports, it may release or take on a portion of ballast water at each port and the ship’s ballast water can contain a mix of waters from multiple ports.
        </p>
        <p>
            Ballast water discharge has been identified as a main vector in spreading of non-indigenous species that under some circumstances may become invasive causing disruptive changes of local ecosystems. Since 2017 the Ballast Water Management Convention entered into force, implying that ships today must install ballast water treatment systems to reduce the risk of spreading invasive species across the globe. One example is shore crabs, and while the European shore crab is posing a problem in Asia and the American west coast, the Asian shore crab is posing a problem in European waters.
        </p>
        <p>
            The recent global requirements to treat the water at ballasting and/or de-ballasting can contribute to contaminant load of (often halogenated) disinfection by-products.
        </p>
        `,
        images: [
            {
                header: "Ballast water discharge hotspots in the EU 2018",
                path: "resources/images/BalW_discharge_hotspot_EU_2018.png",
                description: "Ballast water discharge in European seas in 2018. Bar height indicate the magnitude of discharge. Bars are calculated for 0.5×0.5 deg grid cells. [Dataset metadata](https://metadata.helcom.fi/geonetwork/srv/eng/catalog.search#/metadata/df0b81ff-824a-4550-8948-fb71221baacd).",
                attribution: ""
            },
            {
                header: "Female Asian shore crab with newly hatched larvae in a glass beaker. Foto: Björn Källström. Reproduced with permission from Granhag et al. 2026.",
                path: "resources/images/penselkrabba.png",
                description: "Female Asian shore crab with newly hatched larvae in a glass beaker.",
                attribution: "Foto: Björn Källström. Reproduced with permission from [Granhag et al. 2026](https://www.naturvardsverket.se/4a1e5d/globalassets/media/publikationer-pdf/7200/978-91-620-7214-8.pdf)."
            }
        ],
        references: `
        <p>
            Granhag, L., Källström, B., Fredriksson, S., Gren, I.-M., Brunnabend, S.-E. and Arneborg, L. (2026). <a target="_blank" href="https://www.naturvardsverket.se/4a1e5d/globalassets/media/publikationer-pdf/7200/978-91-620-7214-8.pdf">Handlingsplan för invasiva arter i akvatisk miljö</a>. Rapport 7412. 79 pp. ISBN: 978-91-620-7214-8.
        </p>
        <p>
            Bailey, S. A., Brown, L., Campbell, M. L., Canning-Clode, J., Carlton, J. T., Castro, N., Chainho, P., Chan, F. T., Creed, J. C., Curd, A., Darling, J., Fofonoff, P., Galil, B. S., Hewitt, C. L., Inglis, G. J., Keith, I., Mandrak, N. E., Marchini, A., McKenzie, C. H.,…Zhan, A. B. (2020). <a target="_blank" href="https://doi.org/10.1111/ddi.13167">Trends in the detection of aquatic non-indigenous species across global marine, estuarine and freshwater ecosystems: A 50-year perspective</a>. Diversity and Distributions, 26(12), 1780-1797.
        </p>
        <p>
            Bailey, S. A., Henein, C. M., Gorgula, S., Barton, D. P., Hayes, B., Abeysekara, S., Drake, L. A., Hernandez, M. R., MacIsaac, H. J., Merksamer, M., Omura, T., Outinen, O., Reavie, E. D., Riggio, M., Subramanian, M., Takahashi, N., Wang, Z., Lee, K., &amp; Shon, M. (2025). <a target="_blank" href="https://doi.org/10.3391/mbi.2025.16.3.02">Implementation of the Ballast Water Management Convention: taking stock of progress and remaining challenges</a>. Management of Biological Invasions, 16(3), 601-614.
        </p>
        `,
        shipTypes: {
            tanker: {
                labelPos: new Vector3(16, 11, -86),
                cameraPos: new Vector3(33.56, 12.07, -86.14),
                outletPos: new Vector3(16, 10.65, -86)
            },
            cruise: {
                outletPos: new Vector3(21.7601, 3.64208, -85.8984),
                labelPos: new Vector3(21.7601, 3.64208, -85.8984),
                cameraPos: new Vector3(30, 4, -86)
            },
            container: {
                outletPos: new Vector3(13.479, 14.411, 91.698),
                labelPos: new Vector3(13, 14, 92),
                cameraPos: new Vector3(20, 14, 92)
            }
        },
        sdgIcons: [14, 15]
    },
    {name: "Sewage",
        description: `
        <p>
            The generation of sewage onboard will depend on the number of persons onboard, both crew and passengers. Large cruise vessels can be compared to small floating towns and often have sewage treatment plants onboard, to be able to meet discharge limits that may apply in sensitive sea areas, such as the Baltic Sea. Analogous with sewage generated from households and public facilities, the onboard generated sewage contains organic matter and nutrients such as nitrogen and phosphorus that contribute to eutrophication. In severely eutrophied areas, the excess nutrients cause intensive algal blooms, and subsequently spreading of anoxic zones in the bottom water during degradation of the large volumes of algal biomass. Eutrophication and anoxic zones may in turn reduce the possibilities for e.g. commercially important fish to reproduce (Moldanova et al. 2021). In addition to nutrients, sewage may also contain pharmaceutical residues that may affect marine organisms negatively. Sewage discharges are regulated through MARPOL Annex IV.
        </p>
        `,
        images: [
            {
                header: "Figure reproduced with permission from Jalkanen et al. 2021.",
                path: "resources/images/sewage.png",
                description: "Sewage discharges from shipping.",
                attribution: "Figure reproduced with permission from [Jalkanen et al. 2021](https://doi.org/10.5194/os-17-699-2021)."
            }
        ],
        references: `
        <p>
            Jalkanen, J. P., Johansson, L., Wilewska-Bien, M., Granhag, L., Ytreberg, E., Eriksson, K. M., Yngsell, D., Hassellöv, I.-M., Magnusson, K., Raudsepp, U., Maljutenko, I., Winnes, H., &amp; Moldanova, J. (2021). <a target="_blank" href="https://doi.org/10.5194/os-17-699-2021">Modelling of discharges from Baltic Sea shipping</a>. <em>Ocean Science, 17</em>(3), 699-728.
        </p>
        <p>
            Moldanová, J., Hassellöv, I.-M., Matthias, V., Fridell, E., Jalkanen, J.-P., Ytreberg, E., Quante, M., Tröltzsch, J., Maljutenko, I., Raudsepp, U., &amp; Eriksson, K. M. (2021). <a target="_blank" href="https://doi.org/10.1007/s13280-021-01597-9">Framework for the environmental impact assessment of operational shipping</a>. <em>Ambio</em>.
        </p>
        `,
        sdgIcons: [6, 14, 15],
        shipTypes: {
            cruise: {
                labelPos: new Vector3(21.816, -0.749, 0.909),
                outletPos: new Vector3(21.816, -0.749, 0.909),
                cameraPos: new Vector3(31.816, 3.251, 0.909)
            },
            container: {
                labelPos: new Vector3(12.31, 4.667, -37.304),
                outletPos: new Vector3(12.229, 4.857, -37.272),
                cameraPos: new Vector3(22.31, 6.667, -37.304)
            },
            tanker: {
                labelPos: new Vector3(16.127, 6.934, -34.903),
                outletPos: new Vector3(16.02, 6.867, -35.203),
                cameraPos: new Vector3(30.127, 7.5, -35.203)
            }
        }
    },
    {name: "Grey water",
        description: `
        <p>
            The volume of grey water, i.e. effluents from laundry, galley (kitchen), sinks and showers, will depend on the number of persons, both crew and passengers, onboard the ship. Grey water is generally produced in large volumes per day, yet there is no regulation in place with respect to discharge. Sampling of grey water onboard ships is challenging, and different ships may have different solutions for how to handle the grey water: as separate waste streams for laundry, galley etc., partly mixed with sewage, and there are ships that discharge grey water in port reception facilities. An increasing number of reports have pointed at grey water as a source of microplastics to the marine environment.
        </p>
        `,
        images: [
            {
                header: "Samples of grey water from one vessel, for continued chemical analysis in lab. Photo reproduced with permission from Mujingni et al. 2024.",
                path: "resources/images/greywater1.png",
                description: "Samples of grey water from one vessel, for continued chemical analysis in lab.",
                attribution: "Photo reproduced with permission from [Mujingni et al. 2024](https://doi.org/10.1016/j.marpolbul.2024.116993)."
            },
            {
                header: "Sampling grey water. Photo reproduced with permission from Mujingni et al. 2024.",
                path: "resources/images/greywater2.png",
                description: "Sampling grey water.",
                attribution: "Photo reproduced with permission from [Mujingni et al. 2024](https://doi.org/10.1016/j.marpolbul.2024.116993)."
            },
            {
                header: "Photo reproduced with permission from Mujingni et al. 2026.",
                path: "resources/images/greywater3.png",
                description: "Photo reproduced with permission from Mujingni et al. 2026.",
                attribution: "Photo reproduced with permission from [Mujingni et al. 2026](https://doi.org/10.1016/j.envpol.2026.127810)."
            }
        ],
        references: `
        <p>
            Mujingni, J. T., Ytreberg, E., Hassellöv, I. M., Rathnamali, G. B. M., Hassellöv, M., &amp; Salo, K. (2024). <a target="_blank" href="https://doi.org/10.1016/j.marpolbul.2024.116993">Sampling strategy, quantification, characterization and hazard potential assessment of greywater from ships in the Baltic Sea</a>. <em>Marine Pollution Bulletin, 208</em>, 116993.
        </p>
        <p>
            Mujingni, J. T., Ytreberg, E., Hassellöv, I. M., Rathnamali, G. B. M., Hassellöv, M., &amp; Salo, K. (2026). <a target="_blank" href="https://doi.org/10.1016/j.envpol.2026.127810">Quantification of microplastics in ship-generated greywater and their contribution to Baltic marine pollution</a>. <em>Environmental Pollution, 395</em>, 127810.
        </p>
        `,
        sdgIcons: [6, 14, 15],
        shipTypes: {
            cruise: {
                labelPos: new Vector3(21.816, -0.765, -0.964),
                outletPos: new Vector3(21.816, -0.765, -0.964),
                cameraPos: new Vector3(31.816, 3.235, -0.964)
            },
            container: {
                labelPos: new Vector3(14.472, 5.873, 4.888),
                outletPos: new Vector3(14.472, 5.873, 4.888),
                cameraPos: new Vector3(24.472, 7.873, 4.888)
            },
            tanker: {
                labelPos: new Vector3(16.125, 5.93, -71.661),
                outletPos: new Vector3(16, 5.664, -71.747),
                cameraPos: new Vector3(26.125, 7.93, -71.661)
            }
        }
    },
    {name: "Grey water"
    },
    {name: "Tank cleaning",
        description: `
        <p>
            Discharges of tank cleaning residues to the marine environment stem from chemical tankers washing their tanks to avoid cross contamination between cargos. Current regulations on liquid bulk products (excluding mineral oils) often allow discharge of these cargo residues to sea. Common substances transported in the Baltic Sea entail sodium hydroxide, methanol and biofuels such as fatty acid methyl esters and tall oil.
        </p>
        `,
        environmentalImpact: "The environmental impact of tank cleaning effluents is challenging to assess, partly due to the large heterogeneities among the discharged substances, but mainly because lack of available data on when, where, what products and how large volumes that are discharged. It is, however, evident that these effluents are regularly discharged to marine protected areas (Larsson et al., 2024). Moreover, there are indications that tank cleaning residues from some of these liquid bulk products may exceed levels that are considered safe for the marine environment (Lunde Hermansson & Hassellöv, 2022).",
        images: [
            {
                header: "Underwater outlet. Courtesy of the Swedish Coastguard.",
                path: "resources/images/Under water outlet .jpg",
                description: "Underwater outlet",
                attribution: ""
            },
            {
                header: "Tall oil tanker tank cleaning operation. Courtesy of the Swedish Coastguard.",
                path: "resources/images/Tall Oil tanker Tank Cleaning Operation.jpg",
                description: "Tall oil tanker tank cleaning operation",
                attribution: ""
            },
            {
                header: "Tall oil tank cleaning operation. Courtesy of the Swedish Coastguard.",
                path: "resources/images/Tall Oil Tank Cleaning Operation.jpg",
                description: "Tall oil tank cleaning operation",
                attribution: ""
            }
        ],
        references: `
        <p>
            Larsson, K., Carlson, U., &amp; Stålnacke, E. (2024). Recurrent discharges of non-petroleum substances from chemical tankers in Swedish marine Natura 2000 sites are against the aims of EU Directives. <em>Ambio</em>. <a target="_blank" href="https://doi.org/10.1007/s13280-024-02103-7">https://doi.org/10.1007/s13280-024-02103-7</a>
        </p>
        <p>
            Lunde Hermansson, A., &amp; Hassellöv, I.-M. (2022). <em>Tank cleaning and its impact on the marine environment. Report No. 2022:06. Swedish Institute for the Marine Environment</em>. <a target="_blank" href="https://havsmiljoinstitutet.se/publikationer/rapportserie/2022/2022-6-tank-cleaning-and-its-impact-on-the-marine-environment">https://havsmiljoinstitutet.se/publikationer/rapportserie/2022/2022-6-tank-cleaning-and-its-impact-on-the-marine-environment</a>
        </p>
        `,
        // Discharge point/tank
        shipTypes: {
            tanker: {
                labelPos: new Vector3(-4, 18, -10),
                cameraPos: new Vector3(3.82, 23.10, -24.08),
            }
        }
    },
    {name: "Cooling water",
        sdgIcons: [9, 14],
        description: `
        <p>
            Most vessels are dependent on water for cooling when the propulsion of ship generates excess heat in for example the engines, generators and compressors that must be diverted. Seawater is mostly used as cooling agent, being relatively low-tempered and constantly available.
        </p>
        <p>
            To prevent biological growth in sea chest and piping, most cooling systems are connected to a marine growth protection system, where the most common systems release copper ions as a result of electrolysis.
        </p>
        <p>
            There is limited data on how much copper that is being consumed and discharged to the marine environment, but recent findings suggest that effective dosages need to be 2-3 orders of magnitude higher than manufacturer recommendations. Effective dosages have been reported to be in the range 156-1740 μg L-1, compared to the 2 μg L-1 recommended by the manufacturers” <a target="_blank" href="https://www.sciencedirect.com/science/article/abs/pii/S0025326X25002462">[1]</a>.
        </p>
        `,
        // Seachest inlet
        shipTypes: {
            tanker: {
                outletPos: new Vector3(16, 4.5, -43.6),
                labelPos: new Vector3(16, 4, -44),
                cameraPos: new Vector3(33.91, 5.82, -41.95)
            },
            cruise: {
                outletPos: new Vector3(21.6058, -1.9977, 31.9649),
                labelPos: new Vector3(22.3, -1.9977, 31.9649),
                cameraPos: new Vector3(30, 2, 32)
            },
            container: {
                outletPos: new Vector3(13.3245, 4.58666, -26.1653),
                labelPos: new Vector3(13.3245, 4.58666, -26.1653),
                cameraPos: new Vector3(15, 7, -26.1653)
            }
        }
    },
    {name: "Scrubber water",
        description: `
        <p>
            Scrubbers are installed on ships to enable the vessel to continue to run on conventional high sulfur fuels while still being compliant to stricter regulations limiting the sulfur oxide content in ships exhaust. In a scrubber, water is sprayed over the exhaust, reducing the concentration of SOx in the exhaust to compliant levels. The scrubber water is not only taking upp SOx, forming sulfuric acid and becoming highly acidic, but also scavenges other contaminants (e.g. metals and organic substances) that are instead discharged directly to the marine environment.
        </p>
        <p>
            The use of scrubbers introduces a new contamination source to the marine environment with substantial adverse effects on marine organisms at very low concentrations. The use of a scrubber also implies a fuel penalty with 2-3%, with higher climate footprint compared to a ship without a scrubber.
        </p>
        `,
        environmentalImpact: "The discharge of scrubber water result in increased contaminant load of metals, polycyclic aromatic hydrocarbons (PAHs) and alkylated PAHs to the marine environment. The addition of a strong acid (sulfuric acid) may contribute to reduced buffer capacity (i.e. alkalinity) of the seas that can affect the carbon cycle. Increased emissions of green house gases will contribute to global warming.",
        humanImpact: "Reducing SOx and particles in the exhaust can be positive with respect to human health. However, recent findings suggest that the scrubber produces higher numbers of the smaller particles with the largest damaging effects on the respiratory system.",
        hazardIcons: [
            "Health hazard",
            "Harmful",
            "Harmful to the environment",
            "Corrosive"
        ],
        images: [
            {
                header: "Open vs closed loop scrubber system",
                path: "resources/images/scrubber_system.svg",
                description: "Illustration of two different scrubber system, open and closed loop, where the open loop (A) continuously pump in and discharge seawater while the closed loop (B) recirculates most water with addition of an alkaline solution. Hybrid systems can run in open and closed loop mode., EMERGE-project",
                attribution: "Illustration: Anna Lunde Hermansson"
            },
            {
                header: "Sea urchin exposure",
                path: "resources/images/scrubber_seaurchin_exposed.jpg",
                description: "Some abnormalities observed in Psammechinus miliaris (sea urchin) larvae at 72 h exposure to scrubber water. The adverse effects on fertilization success and larvae development were observed even at the lowest dilutions of scrubber water, confirming that scrubber water could present adverse effects on the whole life cycle of the marine organisms.",
                attribution: "Zapata-Restrepo,L., Williams,I., (2025) [Mytilus edulis and Psammechinus miliaris as bioindicators of ecotoxicological risk by maritime exhaust gas scrubber water](https://doi.org/10.1016/j.marenvres.2025.107157), Marine Environmental Research."
            },
            {
                header: "Mussel exposure",
                path: "resources/images/scrubber_mussel_exposure.jpg",
                description: "Some abnormalities observed in Mytilus edulis (mussel) larvae at 72 h exposure to scrubber water. Arrows: hypertrophy of the mantle. Arrowhead: hinge abnormality. The adverse effects on fertilization success and larvae development were observed even at the lowest dilutions of scrubber water, confirming that scrubber water could present adverse effects on the whole life cycle of the marine organisms.",
                attribution: "Zapata-Restrepo,L., Williams,I., (2025) [Mytilus edulis and Psammechinus miliaris as bioindicators of ecotoxicological risk by maritime exhaust gas scrubber water](https://doi.org/10.1016/j.marenvres.2025.107157), Marine Environmental Research."
            },
            {
                header: "Estimated vanadium input 2018",
                path: "resources/images/ytreberg_2022_Vanadin.png",
                description: "Estimated input of vanadium to the Swedish Exclusive Economic Zone in 2018, open loop scrubber water discharge is a significant source. In 2018, only 178 vessels had scrubbers in the Baltic Sea",
                attribution: " Ytreberg, E., Hansson, K., Lunde Hermansson, A., Parsmo, R., Lagerström, M., Jalkanen, J.P., Hassellöv, I.M., 2022. [Metal and PAH loads from ships and boats, relative other sources, in the Baltic Sea](https://doi.org/10.1016/j.marpolbul.2022.113904). Mar. Pollut. Bull. 182, 113904."
            }
        ],
        mapLayer: "SCRUB_W_CLOSED",
        plotCaption: `Plot showing number of ships that have installed (or opted to install) scrubbers from 2007-2028. Data is collected from <a target="_blank" href="https://afi.dnvgl.com/Statistics">Alternative Fuels Insights - DNV</a> (Accessed May 20259.`,
        plotSpec: {
            $schema: "https://vega.github.io/schema/vega-lite/v5.json",
            description: "Scrubber installed DNV AFI",
            data: {
                values: [
                    { year: new Date("2007"), nShips: 2 },
                    { year: new Date("2008"), nShips: 0 },
                    { year: new Date("2009"), nShips: 5 },
                    { year: new Date("2011"), nShips: 11 },
                    { year: new Date("2012"), nShips: 24 },
                    { year: new Date("2013"), nShips: 46 },
                    { year: new Date("2014"), nShips: 122 },
                    { year: new Date("2015"), nShips: 250 },
                    { year: new Date("2016"), nShips: 321 },
                    { year: new Date("2017"), nShips: 388 },
                    { year: new Date("2018"), nShips: 693 },
                    { year: new Date("2019"), nShips: 3139 },
                    { year: new Date("2020"), nShips: 4337 },
                    { year: new Date("2021"), nShips: 4564 },
                    { year: new Date("2022"), nShips: 4859 },
                    { year: new Date("2023"), nShips: 5353 },
                    { year: new Date("2024"), nShips: 5998 },
                    { year: new Date("2025"), nShips: 6456 },
                    { year: new Date("2026"), nShips: 6585 },
                    { year: new Date("2027"), nShips: 6633 },
                    { year: new Date("2028"), nShips: 6634 },
                ]
            },
            height: 200,
            width: "container",
            mark: "bar",
            encoding: {
                x: { field: "year", type: "temporal", title: "Year", timeUnit: "year" },
                y: { field: "nShips", type: "quantitative", title: "Nr of ships (Data collected May 2025)" },
                tooltip: [
                    { field: "nShips", type: "quantitative", title: "Number of ships" },
                    { field: "year", type: "temporal", title: "Year", timeUnit: "year" }
                ]
            }
        },
        // Smokestack (end engine)
        shipTypes: {
            tanker: {
                labelPos: new Vector3(0, 35, -105),
                cameraPos: new Vector3(8.92, 46.55, -129.72)
            },
            cruise: {
                labelPos: new Vector3(0.5, 45, -85),
                cameraPos: new Vector3(45, 45, -85)
            },
            container: {
                labelPos: new Vector3(0.5, 30, -57),
                cameraPos: new Vector3(25, 30, -57)
            }
        },
        sdgIcons: [3, 7, 9, 11, 12, 13, 14]
    },
    {name: "Bilge water",
        description: `
        <p>
            Bilge water is a mixture of water, oily fluids, lubricants and grease, cleaning fluids and other waste that accumulate in the lowest part of the vessel. The different onboard sources include engines, piping and other constructions throughout the machinery space. The discharge of bilge water is generally allowed as long as the oily content has been reduced to compliant levels in accordance with MARPOL Annex I.
        </p>
        `,
        // discharge point/aft
        shipTypes: {
            tanker: {
                labelPos: undefined,
                cameraPos: undefined
            },
            cruise: {
                labelPos: undefined,
                cameraPos: undefined
            },
            container: {
                labelPos: undefined,
                cameraPos: undefined
            }
        }
    },
    {name: "Propeller shaft lubricants",
        sdgIcons: [14, 15],
        description: `
        <p>
            The propeller shaft connects the main engine and the propeller through the stern tube. The stern tube goes through the ship hull and contains bearings, sealing and a lubrication system that may leak due to imperfect sealing and/or damage.
        </p>
        `,
        shipTypes: {
            tanker: {
                labelPos: new Vector3(0, 0, -115),
                cameraPos: new Vector3(16.35, 4.74, -144.10),
            },
            cruise: {
                labelPos: new Vector3(5.5, -5.5, -125),
                cameraPos: new Vector3(10, -5, -125),
            },
            container: {
                labelPos: new Vector3(0, 2, -58),
                cameraPos: new Vector3(10, 2, -65),
            }
        },
        mapLayer: "STERN_TUBE"
    },
    {name: "Solid waste (food waste)",
        model: "resources/burger.glb",
        shipTypes: {
            tanker: {
                labelPos: undefined,
                cameraPos: undefined
            },
            cruise: {
                labelPos: new Vector3(20.93, 26.95, -130.49),
                cameraPos: new Vector3(29, 34, -140),
            },
            container: {
                labelPos: undefined,
                cameraPos: undefined
            }
        },
    },
    {name: "Exhaust gas",
        sdgIcons: [13, 14, 15],
        description: `
        <p>
            The majority of today's commercial fleet are still running on conventional fossil bunker fuels where heavy fuel oil (HFO), marine gas oil (MGO) and hybrid fuels (very low sulpfur fuel oils (VLSFO) and ultra-low sulfur fuel oils (ULSFO) holds >99% of the fuel market share of the operating fleet (see bar chart below, noting the non-linear scale).
        </p>
        <p>
            The exhaust gas from conventional combustion constitutes of greenhouse gases (e.g. carboon dioxide, nitrous oxide and water), nitrogen oxides (NOx), sulfur oxides (SOx), volatile organic compounds (VOCs) and particles (PM) consisting of soot/black carbon (including non-volatile organic substances) and ash (containing metals).
        </p>
        <p>
            In addition of emitting greenhouse gases, where the commercial shipping fleet are estimated to account for almost 3% of the global CO2 emissions, the combustion products can contribute to acidification (CO2 and SOx), premature deaths from respiratory diseases (e.g. PM) and long- and short-range spreading of hazardous substances (e.g. metals and organic substances).
        </p>
        <p>
            Some measures have been taken to reduce the negative impact of exhaust gases on air quality and human health, including the introduction of alternative fuels (e.g. methanol and LNG), selective catalytic reduction to reduce NOx and scrubbers to reduce SOx. However, the use of scrubbers has resulted in increased pressure on the marine environment and higher climate footprint (see <a onclick="selectAnnotationByName('Scrubber water')">Scrubber water</a>).
        </p>
        `,
        // Exhaust
        shipTypes: {
            tanker: {
                labelPos: new Vector3(0.5, 45, -105),
                cameraPos: new Vector3(35, 45, -105)
            },
            cruise: {
                labelPos: new Vector3(0.5, 65, -85),
                cameraPos: new Vector3(45, 65, -85)
            },
            container: {
                labelPos: new Vector3(0.5, 40, -58),
                cameraPos: new Vector3(25, 40, -58)
            }
        },
        plotSpec: {
            $schema: "https://vega.github.io/schema/vega-lite/v5.json",
            data: {values: [
                {fuel: "Conventional fuel", percentage: 99.12},
                {fuel: "LNG", percentage: 0.67},
                {fuel: "LPG", percentage: 0.14},
                {fuel: "Methanol", percentage: 0.06},
                {fuel: "Hydrogen", percentage: 0.01},
                {fuel: "Ammonia", percentage: 0}
            ]},
            height: 200,
            width: "container",
            encoding: {
                x: {field: "percentage", type: "quantitative", title: "Fuel market share (%)", scale: {type: "symlog"}},
                y: {field: "fuel", type: "ordinal", title: "Fuel type", sort: {field: "percentage", order: "descending"}},
                tooltip: [
                    {field: "fuel", type: "ordinal", title: "Fuel type"},
                    {field: "percentage", title: "Fuel market share (%)"}
                ]
            },
            layer: [
                {
                    mark: "bar"
                },
                {
                    mark: {
                        type: "text",
                        align: {expr: "datum.percentage < 10 ? 'left' : 'right'"},
                        dx: {expr: "datum.percentage < 10 ? 4 : -4"}
                    },
                    encoding: {
                        text: {field: "percentage", type: "quantitative"}
                    }
                }
            ]
        },
        plotCaption: `Bar chart showing the percent of fleet using conventional vs alternative fuels (LNG, LPG, methanol, hydrogen and ammonia). Data is collected from <a target="_blank" href="https://afi.dnvgl.com/Statistics">Alternative Fuels Insights - DNV</a> (Accessed May 2025).`
    },
    {name: "Illumination"
    },
    {name: "Waves and turbulence"
    },
    {name: "Powertrain",
        description: "Burning fuel in engines produce mechnical power but have higher emissions. Fuel cell have lesser emissions and produce electricity through electrochemical reaction of different fuels. Battery-electric uses stored electricity and have zero emission but have limited energy capacity.",
        hideWater: true,
        // Engine
        shipTypes: {
            tanker: {
                labelPos: new Vector3(0, 3, -82),
                cameraPos: new Vector3(4, 6, -86),
            },
            cruise: {
                labelPos: new Vector3(0, -5, -80),
                cameraPos: new Vector3(4, -2, -87),
            },
            container: {
                labelPos: new Vector3(0, 5, -27),
                cameraPos: new Vector3(4.5, 9, -30),
            }
        },
        sdgIcons: [7, 9, 11, 13, 14, 15]
    },
    {name: "Fueltank",
        // Fuel tank
        shipTypes: {
            tanker: {
                labelPos: undefined,
                cameraPos: undefined
            },
            cruise: {
                labelPos: undefined,
                cameraPos: undefined
            },
            container: {
                labelPos: undefined,
                cameraPos: undefined
            }
        },
        sdgIcons: [7, 9, 11, 13, 14, 15]
    },
    {name: "Underwater radiated noise",
        description: `
        <p>
            Underwater noise is considered a type of energy pollution. An overview of ship generated underwater noise, and the resulting environmental impacts was published by EMSA in 2022 <a target="_blank" href="https://www.emsa.europa.eu/protecting-the-marine-environment/underwater-noise/download/6881/4503/23.html">[1]</a>.
        </p>
        <p>
            “In 2014, the International Maritime Organization approved voluntary guidelines for reducing underwater noise from commercial ships <a target="_blank" href="www.imo.org/en/MediaCentre/HotTopics/Pages/Noise.aspx">[2]</a>. These guidelines focused on design features that could reduce the primary sources of underwater noise, namely the propellers, hull form, and on-board machinery. Following these guidelines, in 2015, Maersk underwent a retrofit of five large container ships and found that reducing propeller cavitation decreased low-frequency sound pressure levels by 6 to 8 dB while improving fuel efficiency.” <a target="_blank" href="https://www.science.org/doi/10.1126/science.aba4658">[3]</a>
        </p>
        <p>
            EU has taken the initiative to regulate underwater noise <a target="_blank" href="https://environment.ec.europa.eu/news/zero-pollution-and-biodiversity-first-ever-eu-wide-limits-underwater-noise-2022-11-29_en">[4]</a>. This is great but still challenging to monitor.
        </p>
        `,
        // Propeller
        shipTypes: {
            tanker: {
                labelPos: new Vector3(0, 0, -120),
                cameraPos: new Vector3(-13.68, 3.06, -141.22),
            },
            cruise: {
                labelPos: new Vector3(5.5, -5.5, -130),
                cameraPos: new Vector3(10, -5, -140),
            },
            container: {
                labelPos: new Vector3(0, 3, -62),
                cameraPos: new Vector3(10, 2, -65),
            }
        },
        sdgIcons: [14]
    },
    {name: "Container loss",
        model: "resources/lost_container.glb",
        description: `
        <p>
            During rough conditions at sea, containers may fall overboard and sink to the sea floor. The estimates on the annual number of containers lost at sea vary greatly, but the World Shipping Council (WSC) has estimated the average number to be 1,629 containers lost per year between 2008 and 2021, but these casualties are unevenly distributed. Recovery rates are estimated to be low, 2.6% between 1994 and 2019, according to the Surfrider Foundation Europe.
        </p>
        <p>
            One of the most famous losses occurred in 1992, when a container with 28,000 rubber ducks was lost in the North Pacific. The rubber ducks have since been utilised as tracers providing oceanographers information about global current patterns.
        </p>
        <p>
            Fisheries and Oceans Canada has undertaken a systematic approach to map and inspect containers on the seafloor. In addition, oceanographic modelling can be a valuable tool to predict where debris and chemical substances from the container cargo may end up in the marine environment over time.
        </p>
        `,
        images: [
            {
                header: "Figure 2. Examples of drifting shipping containers. (A,B) Examples of adrift rafted container stacks. (C) Single adrift container immersed longitudinally (source: U.S. Coast Guard). Figure reproduced with permission from McNabb et al. 2025.",
                path: "resources/images/container1.png",
                description: "Examples of drifting shipping containers: adrift rafted container stacks and a single adrift container immersed longitudinally.",
                attribution: "U.S. Coast Guard. Figure reproduced with permission from [McNabb et al. 2025](https://publications.gc.ca/collections/collection_2026/mpo-dfo/fs97-18/Fs97-18-408-eng.pdf)."
            },
            {
                header: "Figure 4. Remotely operated vehicle (ROV) imagery of damaged sunken containers from the 2021 M/V Zim Kingston incident (source: DFO). Figure reproduced with permission from McNabb et al. 2025.",
                path: "resources/images/container2.png",
                description: "Remotely operated vehicle (ROV) imagery of damaged sunken containers from the 2021 M/V Zim Kingston incident.",
                attribution: "DFO. Figure reproduced with permission from [McNabb et al. 2025](https://publications.gc.ca/collections/collection_2026/mpo-dfo/fs97-18/Fs97-18-408-eng.pdf)."
            }
        ],
        references: `
        <p>
            McNabb, B.J., Blanken, H.C., Herborg, L.-M., Gillespie, K., Murray, C.C., Bigg, M., and Dunham, A. 2025. <a target="_blank" href="https://publications.gc.ca/collections/collection_2026/mpo-dfo/fs97-18/Fs97-18-408-eng.pdf">Current Status of Modelling Trajectories of Lost Shipping Containers in the Oceans</a>. Can. Tech. Rep. Hydrogr. Ocean Sci. 408: vi + 68 p.
        </p>
        <p>
            Clyde, G., Gartner, H., Herborg, L.-M., Bigg, M., Barrett, P., Stanley, C., Detering, J., Norgard, T., Du Preez, C. 2025. <a target="_blank" href="https://doi.org/10.60825/wxw5-d071">NorthEast Pacific Deep-sea Exploration Project (NEPDEP) Expedition Report (PAC2023-034): Cold Seeps and the MV Zim Kingston Shipping Incident</a>. Can. Tech. Rep. Fish. Aquat. Sci. 3660: x + 121 p.
        </p>
        <p>
            Saliba, M., Frantzi, S., &amp; van Beukering, P. (2022). <a target="_blank" href="https://doi.org/10.1016/j.marpolbul.2022.113939">Shipping spills and plastic pollution: A review of maritime governance in the North Sea</a>. Marine Pollution Bulletin, 181, 113939.
        </p>
        <p>
            World Shipping Council (2022). <a target="_blank" href="https://www.worldshipping.org/s/Containers_Lost_at_Sea_2022.pdf">Containers lost at sea – 2022 update</a>.
        </p>
        <p>
            Hohn, D. 2012. <em>Moby-Duck: The True Story of 28,800 Bath Toys Lost at Sea &amp; of the Beachcombers, Oceanographers, Environmentalists &amp; Fools Including the Author Who Went in Search of Them</em>. 416 pp. ISBN: 978-0143120506.
        </p>
        `,
        // One of the containers
        shipTypes: {
            container: {
                labelPos: new Vector3(12, 30, 20),
                cameraPos: new Vector3(43, 46, 67),
            }
        },
        sdgIcons: [12, 14]
    },
].map((spec) => {
    const annotation = new Annotation(localizeAnnotation(spec));
    // The English spec, to translate from again when the language changes
    annotation.sourceSpec = spec;
    return annotation;
});

window.addEventListener("i18nchange", () => {
    for (const annotation of annotations) {
        annotation.setSpec(localizeAnnotation(annotation.sourceSpec));
    }
});


/**
 * Apply translations/<lang>.json to an annotation spec.
 * Annotations are matched to their translation by their English name,
 * which is also kept as spec.name since other code (and links inside the
 * texts, e.g. selectAnnotationByName('Antifouling')) uses it as an id.
 * The name to show is put in spec.title.
 * English uses the texts above directly, so edits here always show up.
 */
function localizeAnnotation(spec) {
    if (language === "en") return spec;

    const key = annotationKeys[spec.name];
    const tr = key && lookup(`annotations.${key}`);
    if (!tr) return spec;

    const out = {...spec, title: tr.name ?? spec.name};
    const textFields = ["description", "environmentalImpact", "humanImpact", "references", "plotCaption"];
    for (const field of textFields) {
        if (spec[field] !== undefined && typeof tr[field] === "string") {
            out[field] = tr[field];
        }
    }

    if (spec.images && tr.images) {
        const imageTexts = Object.values(tr.images);
        out.images = spec.images.map((image, i) => {
            const texts = imageTexts[i] ?? {};
            const localized = {...image};
            for (const field of ["header", "description", "attribution"]) {
                if (typeof texts[field] === "string") localized[field] = texts[field];
            }
            return localized;
        });
    }

    if (spec.plotSpec && tr.chart) {
        out.plotSpec = localizeChart(spec.plotSpec, tr.chart, lookupEnglish(`annotations.${key}.chart`));
    }

    return out;
}

/**
 * Translate titles, tooltips and category values of a Vega-Lite spec
 * @param {Object} plotSpec Original (English) spec
 * @param {Object} tr Translated "chart" section
 * @param {Object} en English "chart" section, used to find category values
 */
function localizeChart(plotSpec, tr, en = {}) {
    const spec = structuredClone(plotSpec);
    const encoding = spec.encoding ?? {};
    const trEncoding = tr.encoding ?? {};

    if (tr.description && spec.description) spec.description = tr.description;

    for (const channel of ["x", "y", "color"]) {
        if (encoding[channel] && trEncoding[channel]?.title) {
            encoding[channel].title = trEncoding[channel].title;
        }
    }

    // Tooltip entries are listed in the same order as in the spec
    if (Array.isArray(encoding.tooltip) && trEncoding.tooltip) {
        const titles = Object.values(trEncoding.tooltip).map(v => v?.title);
        encoding.tooltip.forEach((tooltip, i) => {
            if (titles[i]) tooltip.title = titles[i];
        });
    }

    // Map English category values (e.g. "Atlantic") to translated ones
    const categoryMap = new Map();
    for (const [group, values] of Object.entries(en.categories ?? {})) {
        for (const [key, englishValue] of Object.entries(values)) {
            const translated = tr.categories?.[group]?.[key];
            if (translated) categoryMap.set(englishValue, translated);
        }
    }
    if (categoryMap.size > 0) {
        const translate = v => (typeof v === "string" && categoryMap.has(v)) ? categoryMap.get(v) : v;
        if (Array.isArray(spec.data?.values)) {
            spec.data.values = spec.data.values.map(row => Object.fromEntries(
                Object.entries(row).map(([k, v]) => [k, translate(v)])
            ));
        }
        for (const channel of Object.values(encoding)) {
            if (Array.isArray(channel?.sort)) channel.sort = channel.sort.map(translate);
            if (Array.isArray(channel?.scale?.domain)) channel.scale.domain = channel.scale.domain.map(translate);
        }
    }

    return spec;
}


export {annotations};
