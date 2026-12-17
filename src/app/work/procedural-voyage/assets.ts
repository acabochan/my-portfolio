/* Third-party assets used by the project, and where they come from. */

export type Credit = { title: string; author: string; site: string; url: string; license: string; licenseUrl?: string };

export const credits = {
  darkRock: { title: "Dark Rock", author: "Amal Kumar", site: "Poly Haven", url: "https://polyhaven.com/a/dark_rock", license: "CC0", licenseUrl: "https://polyhaven.com/license" },
  coastSand: { title: "Coast Sand 04", author: "Rob Tuytel, Dario Barresi", site: "Poly Haven", url: "https://polyhaven.com/a/coast_sand_04", license: "CC0", licenseUrl: "https://polyhaven.com/license" },
  dampSand: { title: "Damp Sand", author: "eye-candy.xyz", site: "Poly Haven", url: "https://polyhaven.com/a/damp_sand", license: "CC0", licenseUrl: "https://polyhaven.com/license" },
  rockyTerrain: { title: "Rocky Terrain", author: "Amal Kumar", site: "Poly Haven", url: "https://polyhaven.com/a/rocky_terrain", license: "CC0", licenseUrl: "https://polyhaven.com/license" },
  sparseGrass: { title: "Sparse Grass", author: "Amal Kumar", site: "Poly Haven", url: "https://polyhaven.com/a/sparse_grass", license: "CC0", licenseUrl: "https://polyhaven.com/license" },
  stylizedPack: {
    title: "Stylized Tropical Pack", author: "evolveduk", site: "Sketchfab",
    url: "https://sketchfab.com/3d-models/stylized-tropical-pack-27c1fe68c5fb4272a47eaa8972684a64",
    license: "Sketchfab Free Standard", licenseUrl: "https://sketchfab.com/licenses",
  },
  tropicalPack: {
    title: "Tropical Plants Pack M02P", author: "MozzarellaARC", site: "Sketchfab",
    url: "https://sketchfab.com/3d-models/tropical-plants-pack-m02p-2f093afb792742438f0f7ba7eaab90f0",
    license: "CC Attribution 4.0", licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
  },
} satisfies Record<string, Credit>;

/* ---------- ground materials (IslandTerrain.shader) ---------- */
export type GroundMaterial = {
  id: string;
  label: string;
  role: string;
  maps: { file: string; label: string; note?: string }[];
  credit: Credit;
};

const pbr = (id: string, extra: { file: string; label: string; note?: string }[] = []) => [
  { file: `${id}-Albedo`, label: "Albedo", note: "base color" },
  { file: `${id}-Normal`, label: "Normal", note: "surface direction" },
  { file: `${id}-Roughness`, label: "Roughness", note: "how blurry reflections are" },
  { file: `${id}-Height`, label: "Height", note: "parallax and blending" },
  ...extra,
];

export const groundMaterials: GroundMaterial[] = [
  {
    id: "DarkRock",
    label: "Dark rock",
    role: "Cliffs and exposed limestone. Wherever the slope is steep, the rock layer takes over, and its height map is used to offset the texture lookup so the grain reads as relief.",
    maps: pbr("DarkRock"),
    credit: credits.darkRock,
  },
  {
    id: "RockyTerrain",
    label: "Rocky terrain",
    role: "The dense, grassy ground on gentle slopes. Its specular map adds a faint sheen to the grass where the sun hits it.",
    maps: pbr("RockyTerrain", [{ file: "RockyTerrain-Specular", label: "Specular", note: "grass sheen" }]),
    credit: credits.rockyTerrain,
  },
  {
    id: "SparseGrass",
    label: "Sparse grass",
    role: "Blended over the dense ground where it is exposed, high up or close to the beach. The mask decides which patches thin out first.",
    maps: pbr("SparseGrass", [{ file: "SparseGrass-Mask", label: "Mask", note: "where grass thins" }]),
    credit: credits.sparseGrass,
  },
  {
    id: "CoastSand",
    label: "Coast sand",
    role: "Dry beach between the waterline and the vegetation.",
    maps: pbr("CoastSand"),
    credit: credits.coastSand,
  },
  {
    id: "DampSand",
    label: "Damp sand",
    role: "Swapped in wherever the coastal simulation has wet the beach. The solver's wetness channel drives the blend, so sand darkens behind each wave and dries over about 13 seconds.",
    maps: pbr("DampSand"),
    credit: credits.dampSand,
  },
];

export const foamPattern = [
  { file: "FoamPattern-R-walls", label: "R · bubble walls", note: "Two octaves of Voronoi with uneven wall thickness, so it never reads as a grid." },
  { file: "FoamPattern-G-bubbles", label: "G · bubble clusters", note: "Round bubbles that pop first as foam ages, opening small holes." },
  { file: "FoamPattern-B-clumps", label: "B · clumps", note: "Smooth noise that gathers foam into clumps and streaks." },
  { file: "FoamPattern-RGB", label: "All three channels", note: "One 1024 × 1024 tileable texture, stored as raw bytes." },
];

/* ---------- vegetation models (IslandVegetation.cs) ---------- */
export type Kind = "Palm" | "Banana" | "Monstera" | "Fern" | "Shrub" | "Grass";
export type Model = { file: string; name: string; kind: Kind; triangles: number };

export const stylizedModels: Model[] = [
  { file: "stylized-coconut-palm-01", name: "coconut palm 01", kind: "Palm", triangles: 1598 },
  { file: "stylized-coconut-palm-02", name: "coconut palm 02", kind: "Palm", triangles: 1886 },
  { file: "stylized-coconut-palm-03", name: "coconut palm 03", kind: "Palm", triangles: 1006 },
  { file: "stylized-coconut-palm-04", name: "coconut palm 04", kind: "Palm", triangles: 864 },
  { file: "stylized-banana-plant-01", name: "banana plant 01", kind: "Banana", triangles: 724 },
  { file: "stylized-banana-plant-02", name: "banana plant 02", kind: "Banana", triangles: 400 },
  { file: "stylized-monstera-01", name: "monstera 01", kind: "Monstera", triangles: 840 },
  { file: "stylized-monstera-02", name: "monstera 02", kind: "Monstera", triangles: 320 },
  { file: "stylized-fern-01", name: "fern 01", kind: "Fern", triangles: 448 },
  { file: "stylized-fern-02", name: "fern 02", kind: "Fern", triangles: 80 },
  { file: "stylized-bush-01", name: "bush 01", kind: "Shrub", triangles: 64 },
  { file: "stylized-grass-01", name: "grass 01", kind: "Grass", triangles: 32 },
  { file: "stylized-grass-02", name: "grass 02", kind: "Grass", triangles: 480 },
];

export const tropicalModels: Model[] = [
  { file: "tropical-palm-b081", name: "Palm B08 · 1", kind: "Palm", triangles: 4080 },
  { file: "tropical-palm-b082", name: "Palm B08 · 2", kind: "Palm", triangles: 4080 },
  { file: "tropical-palm-b083", name: "Palm B08 · 3", kind: "Palm", triangles: 4080 },
  { file: "tropical-banana-b091", name: "Banana B09 · 1", kind: "Banana", triangles: 1104 },
  { file: "tropical-banana-b092", name: "Banana B09 · 2", kind: "Banana", triangles: 1144 },
  { file: "tropical-monstera-b071", name: "Monstera B07 · 1", kind: "Monstera", triangles: 3568 },
  { file: "tropical-monstera-b072", name: "Monstera B07 · 2", kind: "Monstera", triangles: 3872 },
  { file: "tropical-monstera-b073", name: "Monstera B07 · 3", kind: "Monstera", triangles: 2516 },
  { file: "tropical-monstera-b074", name: "Monstera B07 · 4", kind: "Monstera", triangles: 2516 },
  { file: "tropical-fern-b051", name: "Fern B051", kind: "Fern", triangles: 9792 },
  { file: "tropical-fern-b0512", name: "Fern B051 · small", kind: "Fern", triangles: 1152 },
  { file: "tropical-fern-b052", name: "Fern B052", kind: "Fern", triangles: 3168 },
  { file: "tropical-fern-b0522", name: "Fern B052 · small", kind: "Fern", triangles: 1152 },
  { file: "tropical-fern-b053", name: "Fern B053", kind: "Fern", triangles: 3168 },
  { file: "tropical-fern-b0532", name: "Fern B053 · small", kind: "Fern", triangles: 1152 },
];

/* ---------- references the code itself points to ---------- */
export const references = [
  {
    title: "Simulating Ocean Water",
    author: "Jerry Tessendorf, SIGGRAPH course notes (1999–2004)",
    url: "https://jtessen.people.clemson.edu/reports/papers_files/coursenotes2004.pdf",
    use: "FFT wave synthesis, choppy displacement and the Jacobian whitecap test in OceanSpectrum.cs.",
  },
  {
    title: "Water: sum of sines and FFT fluid simulation",
    author: "Garrett Gunnell (Acerola), GitHub · MIT",
    url: "https://github.com/GarrettGunnell/Water",
    use: "The dual-JONSWAP, four-band layout that OceanSpectrum.cs follows, as its header comment says.",
  },
  {
    title: "A simple inertial formulation of the shallow water equations for efficient two-dimensional flood inundation modelling",
    author: "Bates, Horritt & Fewtrell, Journal of Hydrology (2010)",
    url: "https://www.fathom.global/academic-papers/a-simple-inertial-formulation-of-the-shallow-water-equations-for-efficient-two-dimensional-flood-inundation-modelling/",
    use: "The local inertial scheme that CoastalWater.compute solves: face discharge, then elevation from net inflow.",
  },
];

export const tools = [
  { title: "How Games Fake Water", author: "Acerola (Garrett Gunnell), YouTube", url: "https://www.youtube.com/results?search_query=Acerola+How+Games+Fake+Water", use: "Sum of sines, analytic normals, Blinn-Phong, Fresnel and the tiling problem: the background for chapter 01 and the talk." },
  { title: "Tree It", author: "Evolved Software", url: "http://www.evolved-software.com/treeit/treeit", use: "Used by evolveduk to make the stylized plants (per the pack's readme)." },
];
