/**
 * Curated knowledge for the AI guide: what each layer means, published facts and
 * published future projections. Only well-established figures with their source are listed;
 * the AI is instructed to use these numbers and not invent new ones.
 */
const HKH_CORE = [
  "The Hindu Kush Himalaya (HKH) holds the largest volume of ice outside the polar regions and feeds 10 major Asian rivers; about 240 million people live in the mountains and about 1.65 billion depend on its river basins (ICIMOD HKH Assessment, 2019).",
  "Pakistan has more than 7,000 glaciers, mostly in Gilgit-Baltistan and Khyber Pakhtunkhwa (UNDP Pakistan).",
];
const HKH_OUTLOOK = [
  "Even if global warming is limited to 1.5 °C, at least one-third of HKH glacier volume is projected to be lost by 2100; under high emissions up to two-thirds could be lost (ICIMOD HKH Assessment, 2019).",
  "HKH glaciers lost mass about 65% faster in 2011–2020 than in 2000–2009, and could lose 30–50% of their volume by 2100 at 1.5–2 °C of warming (ICIMOD HI-WISE report, 2023).",
  "Melt-water ('peak water') in many HKH basins is expected to peak around mid-century and then decline, reducing dry-season flow (ICIMOD HI-WISE, 2023).",
  "The Karakoram has been an exception ('Karakoram anomaly'): glaciers there were roughly stable or slightly gaining mass in recent decades, with frequent glacier surges — but this is not expected to persist under continued warming.",
];
const GLOF_OUTLOOK = [
  "Pakistan has over 3,000 glacial lakes in Gilgit-Baltistan and Khyber Pakhtunkhwa; 33 have been assessed as prone to hazardous outburst floods and about 7 million people are exposed (UNDP GLOF-II project).",
  "Worldwide, glacial-lake volume grew by about 48% between 1990 and 2018 as glaciers retreated (Shugar et al., 2020, Nature Climate Change).",
  "In May 2022 an outburst from the lake dammed by the surging Shisper glacier destroyed the Hassanabad bridge on the Karakoram Highway (Hunza).",
  "As glaciers keep retreating, more and larger moraine-dammed lakes are expected to form, raising GLOF hazard through the century; surge-type glaciers in the Karakoram add ice-dammed lake risk.",
];

export const LAYER_KNOWLEDGE = {
  glof: {
    about: "Inventory of historical glacial lake outburst flood (GLOF) events in High Mountain Asia — each point is a recorded outburst with lake type, trigger, river basin, country, date and impacts.",
    facts: GLOF_OUTLOOK.slice(0, 3),
    outlook: GLOF_OUTLOOK.slice(1),
    ndma: "Prioritise early-warning systems, community evacuation drills and land-use control downstream of moraine-dammed and ice-dammed lakes, especially in Hunza, Shyok, Gilgit and Chitral valleys during June–September.",
  },
  glaciers: { about: "Glacier outlines in the HKH from a glacier inventory (GLIMS-format IDs), coloured by glacier area.", facts: HKH_CORE, outlook: HKH_OUTLOOK, ndma: "Track shrinking glaciers that feed populated valleys; combine with GLOF lakes and river basins to rank downstream risk." },
  timeseries: {
    about: "Yearly snow and glacier-ice cover rasters (2016–2026) for the HKH. Area changes mix long-term glacier loss with large year-to-year swings in seasonal snow.",
    facts: HKH_CORE, outlook: HKH_OUTLOOK,
    ndma: "Low snow/ice years signal lower spring–summer melt-water and drought stress; high-snow years with a hot spring raise flash-flood and GLOF risk.",
  },
  hkh: { about: "Boundary of the Hindu Kush Himalaya region as defined by ICIMOD.", facts: HKH_CORE, outlook: HKH_OUTLOOK },
  himalaya: { about: "Outline of the Himalaya mountain range.", facts: HKH_CORE, outlook: HKH_OUTLOOK },
  hindukush: { about: "Outline of the Hindu Kush range (Afghanistan, Pakistan).", facts: HKH_CORE, outlook: HKH_OUTLOOK },
  karakoram: { about: "Outline of the Karakoram range (Pakistan, China, India), home to K2 and many surge-type glaciers.", facts: HKH_CORE, outlook: HKH_OUTLOOK.slice(0, 1).concat(HKH_OUTLOOK.slice(3)) },
  "mountain-ranges": { about: "Global mountain-range outlines (GMBA/Körner et al. style inventory) with 1,002 named ranges.", facts: [], outlook: ["Mountain regions are warming faster than the global average (elevation-dependent warming, IPCC SROCC 2019), shrinking snow and glaciers worldwide."] },
  basins: {
    about: "Major international river basins of Central, South and East Asia (e.g. Indus, Ganges-Brahmaputra, Amu Darya, Tarim).",
    facts: ["The upper Indus is one of the basins most dependent on snow and glacier melt in the HKH (ICIMOD).", "The 2022 monsoon floods submerged about one-third of Pakistan and affected about 33 million people (Government of Pakistan / UN)."],
    outlook: HKH_OUTLOOK.slice(2, 3).concat(["Rising temperatures are expected to shift melt earlier in the year and increase the intensity of extreme rainfall in the monsoon (IPCC AR6, 2021)."]),
  },
  rivers: { about: "Global major rivers, coloured and sized by length.", facts: ["The Indus, Ganges and Brahmaputra all originate in the HKH."], outlook: HKH_OUTLOOK.slice(2, 3) },
  "sea-ice-concentration": {
    about: "Daily GHRSST MUR sea-ice concentration (0–100%) from NASA.",
    facts: ["Arctic September sea-ice extent has declined by roughly 12–13% per decade since satellite records began in 1979 (NSIDC).", "Antarctic sea ice reached a record-low winter maximum in 2023 (NSIDC)."],
    outlook: ["The Arctic is likely to be practically sea-ice-free in September at least once before 2050 under all emission scenarios assessed (IPCC AR6, 2021)."],
  },
  "snow-depth-glaciated": { about: "Monthly MERRA-2 reanalysis snow depth over glaciated surfaces (NASA).", facts: ["Northern Hemisphere spring snow cover has declined since the 1980s (IPCC AR6, high confidence)."], outlook: ["Snow cover and snow-season length are projected to keep declining with warming, most strongly at low and mid elevations (IPCC SROCC 2019)."] },
  "snow-water-equivalent": { about: "Monthly AMSR2 snow water equivalent — the water stored in the snowpack (NASA), shown for Feb 2025.", facts: ["Northern Hemisphere spring snow cover has declined since the 1980s (IPCC AR6, high confidence)."], outlook: ["Less snow storage means earlier, smaller melt pulses and more rain-on-snow flood events in spring (IPCC SROCC 2019)."] },
  "smap-snow-mass": { about: "NASA SMAP L4 daily snow mass (snow water equivalent, kg/m²) — how much water the snowpack holds.", facts: ["Snow mass controls spring–summer melt-water supply to the Indus and other HKH rivers."], outlook: ["Less snow storage means earlier, smaller melt pulses and more rain-on-snow flood events in spring (IPCC SROCC 2019)."] },
  "snow-cover-8day": { about: "NASA MODIS Terra 8-day snow extent composite (latest available period).", facts: ["Northern Hemisphere spring snow cover has declined since the 1980s (IPCC AR6, high confidence)."], outlook: ["Snow-cover duration is projected to shorten in most mountain regions with warming (IPCC SROCC 2019)."] },
  "snow-cover-daily": { about: "NASA VIIRS NOAA-20 daily snow cover for yesterday (clouds leave gaps).", facts: ["Northern Hemisphere spring snow cover has declined since the 1980s (IPCC AR6, high confidence)."], outlook: ["Snow-cover duration is projected to shorten in most mountain regions with warming (IPCC SROCC 2019)."] },
  "snow-cover-monthly": { about: "NASA MODIS Terra monthly average snow-cover percentage.", facts: ["Northern Hemisphere spring snow cover has declined since the 1980s (IPCC AR6, high confidence)."], outlook: ["Snow-cover duration is projected to shorten in most mountain regions with warming (IPCC SROCC 2019)."] },
  "extinct-glaciers": {
    about: "Glaciers documented by GLIMS as having disappeared.",
    facts: ["Iceland's Okjökull lost glacier status in 2014 and received a memorial plaque in 2019.", "Venezuela's last glacier (Humboldt) was reclassified as an ice field in 2024, making Venezuela the first Andean country to lose all its glaciers."],
    outlook: ["Glaciers in about one-third of UNESCO World Heritage sites are projected to disappear by 2050 regardless of emissions (UNESCO/IUCN, 2022)."],
  },
};

export const getKnowledge = (id) => LAYER_KNOWLEDGE[id] || (id?.startsWith("glacier-") ? LAYER_KNOWLEDGE.timeseries : null);
