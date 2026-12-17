"use client";

import { useState } from "react";
import { credits, foamPattern, groundMaterials, references, stylizedModels, tools, tropicalModels, type Credit, type Kind, type Model } from "./assets";
import { CodePanel, PillButton, type Snippet } from "./ui";

const TEX = "/images/procedural-voyage/textures";
const MOD = "/images/procedural-voyage/models";

export function CreditLine({ credit, prefix = "Source" }: { credit: Credit; prefix?: string }) {
  return (
    <p className="text-[12.5px] text-[#6a5550]">
      {prefix}:{" "}
      <a href={credit.url} target="_blank" rel="noopener noreferrer" className="font-medium text-[#d55555] underline-offset-2 hover:underline">
        {credit.title}
      </a>{" "}
      by {credit.author} on {credit.site} ·{" "}
      {credit.licenseUrl ? (
        <a href={credit.licenseUrl} target="_blank" rel="noopener noreferrer" className="underline-offset-2 hover:underline">
          {credit.license}
        </a>
      ) : (
        credit.license
      )}
    </p>
  );
}

function Swatch({ src, label, note }: { src: string; label: string; note?: string }) {
  return (
    <figure className="min-w-0">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt={`${label} texture`} loading="lazy" className="aspect-square w-full rounded-md border border-[#cfbdb5] object-cover" />
      <figcaption className="mt-1.5 text-[12px] leading-tight">
        <span className="font-semibold text-[#04081c]">{label}</span>
        {note && <span className="block text-[#6a5550]">{note}</span>}
      </figcaption>
    </figure>
  );
}

/* ------------------------------------------------------------------ */
/* Ground materials                                                     */
/* ------------------------------------------------------------------ */
export const terrainSnippet: Snippet = {
  file: "Resources/IslandTerrain.shader",
  code: `if (grassWeight > 0.001)
{
    GroundSample dense = ReadGround(_RockyTerrainAlbedo, _RockyTerrainNormal,
        _RockyTerrainRoughness, _RockyTerrainHeight, uv, uvDX, uvDY, relief);
    float sparseAmount = smoothstep(0.31, 0.72, 0.58 * exposed
        + 0.46 * (1.0 - growth) + 0.16 * beach);
    float cover = SAMPLE_TEXTURE2D_GRAD(_SparseGrassMask, ...).r;
    dense = BlendGround(dense, sparse, sparseAmount * lerp(0.55, 1.0, cover));
    albedo += dense.albedo * grassWeight * lerp(1.0, 0.78, plantCover);
}
if (beach > 0.001)
{
    GroundSample sand = ReadGround(_CoastSandAlbedo, _CoastSandNormal, ...);
    if (wet > 0.001)
    {
        // wetness comes from the coastal solver's state texture
        GroundSample damp = ReadGround(_DampSandAlbedo, _DampSandNormal, ...);
        sand = BlendGround(sand, damp, wet);
    }
    albedo += sand.albedo * beach;
}`,
  note: "Rock, grass and sand are weighted by slope and height. Every layer is read with the same UVs; its height map shifts the lookup slightly toward the viewer (parallax) so close ground has depth.",
};

export function GroundMaterials() {
  const [active, setActive] = useState(0);
  const mat = groundMaterials[active];
  return (
    <section aria-labelledby="ground-materials" className="my-14">
      <h3 id="ground-materials" className="text-[20px] font-semibold text-[#04081c]">
        The ground materials
      </h3>
      <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-[#382d2a]">
        The island mesh only carries heights and slopes; its surface comes from five tiling texture sets that the terrain shader blends per pixel. These are
        the actual textures from the project, shrunk to 512 px.
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        {groundMaterials.map((m, i) => (
          <PillButton key={m.id} pressed={i === active} onClick={() => setActive(i)}>
            {m.label}
          </PillButton>
        ))}
      </div>
      <div className="mt-5 grid gap-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <div key={mat.id} className="voyage-fade min-w-0 rounded-lg border border-[#cfbdb5] bg-[#f7f3ee] p-3">
          <div className={`grid gap-3 ${mat.maps.length > 4 ? "grid-cols-3 sm:grid-cols-5" : "grid-cols-2 sm:grid-cols-4"}`}>
            {mat.maps.map((map) => (
              <Swatch key={map.file} src={`${TEX}/${map.file}.jpg`} label={map.label} note={map.note} />
            ))}
          </div>
          <p className="mt-4 text-[15px] leading-relaxed text-[#382d2a]">{mat.role}</p>
          <div className="mt-3">
            <CreditLine credit={mat.credit} />
          </div>
        </div>
        <div className="min-w-0 lg:max-h-[520px]">
          <CodePanel snippet={terrainSnippet} highlight={[]} />
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Foam pattern (made by the project itself)                            */
/* ------------------------------------------------------------------ */
export function FoamPatternStrip() {
  return (
    <section aria-labelledby="foam-texture" className="my-14">
      <h3 id="foam-texture" className="text-[20px] font-semibold text-[#04081c]">
        The foam texture
      </h3>
      <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-[#382d2a]">
        The streaks are not painted. <code className="rounded bg-[#e8dfd6] px-1.5 py-0.5 font-mono text-[0.88em]">OceanSurface.CreateFoamPattern</code>{" "}
        generates this texture, saved as <code className="rounded bg-[#e8dfd6] px-1.5 py-0.5 font-mono text-[0.88em]">FoamPattern.bytes</code>. The
        shader treats it as a thickness field and erodes it as foam ages: a solid mat first, then lace, then drifting islands.
      </p>
      <div className="mt-5 grid grid-cols-2 gap-4 rounded-lg border border-[#cfbdb5] bg-[#f7f3ee] p-3 sm:grid-cols-4">
        {foamPattern.map((f) => (
          <Swatch key={f.file} src={`${TEX}/${f.file}.jpg`} label={f.label} note={f.note} />
        ))}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Vegetation models                                                    */
/* ------------------------------------------------------------------ */
export const placeSnippet: Snippet = {
  file: "Scripts/IslandVegetation.cs · Place",
  code: `public void Place(Kind kind, Transform parent, Vector3 position,
    float height, float heading, System.Random random, float tilt = 0f)
{
    // flip a coin between the two packs; fall back if a kind is missing
    var first = random.Next(2) == 0 ? stylized : tropical;
    var second = first == stylized ? tropical : stylized;
    if (!first.TryGetValue(kind, out List<Plant> entries)
        && !second.TryGetValue(kind, out entries)) return;

    Plant plant = entries[random.Next(entries.Count)];
    ...
    // every model is rescaled to the height the placement rules asked for
    root.localScale = Vector3.one * (height / plant.Bounds.size.y);
}`,
  note: "Models are sorted into kinds by name (\"palm\", \"banana\", \"bush\" → Shrub …). The tropical pack has no shrubs or grass, so those always come from the stylized pack.",
};

const KINDS: Kind[] = ["Palm", "Banana", "Monstera", "Fern", "Shrub", "Grass"];

function ModelCard({ model }: { model: Model }) {
  return (
    <li className="group rounded-lg border border-[#cfbdb5] bg-[#f7f3ee] p-2">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={`${MOD}/${model.file}.webp`}
        alt={`${model.name}, rendered from the project's model file`}
        loading="lazy"
        className="aspect-square w-full object-contain motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover:scale-105"
      />
      <p className="mt-1 truncate text-[12.5px] font-semibold text-[#04081c]">{model.name}</p>
      <p className="text-[11.5px] text-[#6a5550]">
        <span className="text-[#d55555]">{model.kind}</span> · {model.triangles.toLocaleString()} tris
      </p>
    </li>
  );
}

function Pack({ title, credit, models, filter, blurb }: { title: string; credit: Credit; models: Model[]; filter: Kind | "All"; blurb: string }) {
  const shown = models.filter((m) => filter === "All" || m.kind === filter);
  return (
    <div className="mt-8">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h4 className="font-[Maragsa,Georgia,serif] text-[24px] text-[#d55555]">{title}</h4>
        <span className="text-[12.5px] text-[#6a5550]">
          {models.length} models · {models.reduce((s, m) => s + m.triangles, 0).toLocaleString()} triangles
        </span>
      </div>
      <p className="mt-1 max-w-2xl text-[14px] text-[#382d2a]">{blurb}</p>
      <div className="mt-1">
        <CreditLine credit={credit} />
      </div>
      {shown.length ? (
        <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
          {shown.map((m) => (
            <ModelCard key={m.file} model={m} />
          ))}
        </ul>
      ) : (
        <p className="mt-4 rounded-lg border border-dashed border-[#cfbdb5] p-4 text-[13px] text-[#6a5550]">
          No {filter.toLowerCase()} in this pack, so the code always uses the other one.
        </p>
      )}
    </div>
  );
}

export function VegetationModels() {
  const [filter, setFilter] = useState<Kind | "All">("All");
  return (
    <section aria-labelledby="veg-models" className="my-14">
      <h3 id="veg-models" className="text-[20px] font-semibold text-[#04081c]">
        The plant models
      </h3>
      <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-[#382d2a]">
        The placement rules decide <em>where</em> and <em>what kind</em>; these are the meshes that get dropped there. Two packs are mixed so the
        islands get both a soft stylized look and denser realistic leaves.
      </p>
      <p className="mt-2 max-w-2xl text-[13px] text-[#6a5550]">
        Stills rendered in Blender from the exact model files in <code className="font-mono">Resources/Vegetation</code>, textured the same way{" "}
        <code className="font-mono">IslandVegetation.cs</code> maps them. In the scene they&apos;re drawn by <code className="font-mono">IslandFoliage.shader</code>.
      </p>
      <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Filter by kind">
        {(["All", ...KINDS] as const).map((k) => (
          <PillButton key={k} pressed={filter === k} onClick={() => setFilter(k)}>
            {k}
          </PillButton>
        ))}
      </div>
      <Pack
        title="Stylized Tropical Pack"
        credit={credits.stylizedPack}
        models={stylizedModels}
        filter={filter}
        blurb="Low-poly plants on one shared 1536 px texture atlas, with the leaf cut-outs in its alpha channel. The project uses the LOD 2 versions."
      />
      <Pack
        title="Tropical Plants Pack M02P"
        credit={credits.tropicalPack}
        models={tropicalModels}
        filter={filter}
        blurb="Higher-detail PBR plants in one FBX. Each material is matched to its color texture by name."
      />
      <div className="mt-10 grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <div className="text-[15px] leading-relaxed text-[#382d2a]">
          <p>
            Each placed plant picks one of the two packs at random, then a random model of the right kind. Because every model is rescaled from its
            bounding box to the height the rules asked for, the packs&apos; different units (one in centimetres, one in metres) never matter.
          </p>
        </div>
        <div className="min-w-0">
          <CodePanel snippet={placeSnippet} highlight={[[5, 6], [12, 13]]} />
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Credits                                                              */
/* ------------------------------------------------------------------ */
export function Credits() {
  const assetRows: { what: string; usedFor: string; credit: Credit }[] = [
    { what: "Dark rock", usedFor: "cliff texture", credit: credits.darkRock },
    { what: "Rocky terrain", usedFor: "grassy ground", credit: credits.rockyTerrain },
    { what: "Sparse grass", usedFor: "thin grass + mask", credit: credits.sparseGrass },
    { what: "Coast sand", usedFor: "dry beach", credit: credits.coastSand },
    { what: "Damp sand", usedFor: "wet beach", credit: credits.dampSand },
    { what: "13 stylized plants", usedFor: "vegetation", credit: credits.stylizedPack },
    { what: "15 tropical plants", usedFor: "vegetation", credit: credits.tropicalPack },
  ];
  const link = "text-[#d55555] underline-offset-2 hover:underline";
  return (
    <div>
      <h3 className="mb-3 mt-12 text-[20px] font-semibold text-[#04081c]">Assets</h3>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] border-y border-[#cfbdb5] text-left text-[14px]">
          <thead className="text-[12px] uppercase tracking-[0.12em] text-[#6a5550]">
            <tr>
              <th className="py-2 pr-4 font-semibold">Asset</th>
              <th className="py-2 pr-4 font-semibold">Used for</th>
              <th className="py-2 pr-4 font-semibold">Author</th>
              <th className="py-2 pr-4 font-semibold">Site</th>
              <th className="py-2 font-semibold">License</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#cfbdb5] text-[#382d2a]">
            {assetRows.map(({ what, usedFor, credit }) => (
              <tr key={what}>
                <td className="py-2.5 pr-4">
                  <a href={credit.url} target="_blank" rel="noopener noreferrer" className={`${link} font-medium`}>
                    {credit.title}
                  </a>
                  {what.toLowerCase() !== credit.title.toLowerCase().replace(/ \d+$/, "") && (
                    <span className="block text-[12px] text-[#6a5550]">{what}</span>
                  )}
                </td>
                <td className="py-2.5 pr-4">{usedFor}</td>
                <td className="py-2.5 pr-4">{credit.author}</td>
                <td className="py-2.5 pr-4">{credit.site}</td>
                <td className="py-2.5">
                  {credit.licenseUrl ? (
                    <a href={credit.licenseUrl} target="_blank" rel="noopener noreferrer" className={link}>
                      {credit.license}
                    </a>
                  ) : (
                    credit.license
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 max-w-3xl text-[13px] text-[#6a5550]">
        Textures were downscaled to 512 px for this page. Plant stills were rendered in Blender from the original model files. Everything else (the
        ocean, the islands, the foam pattern, the sky and the shaders) is generated by the project&apos;s own code.
      </p>

      <h3 className="mb-3 mt-12 text-[20px] font-semibold text-[#04081c]">References</h3>
      <ul className="space-y-3">
        {references.map((r) => (
          <li key={r.url} className="max-w-3xl text-[14px] leading-relaxed text-[#382d2a]">
            <a href={r.url} target="_blank" rel="noopener noreferrer" className={`${link} font-medium`}>
              {r.title}
            </a>
            <span className="text-[#6a5550]"> · {r.author}</span>
            <span className="block">{r.use}</span>
          </li>
        ))}
      </ul>

      <h3 className="mb-3 mt-12 text-[20px] font-semibold text-[#04081c]">Tools & inspiration</h3>
      <ul className="space-y-3">
        {tools.map((r) => (
          <li key={r.url} className="max-w-3xl text-[14px] leading-relaxed text-[#382d2a]">
            <a href={r.url} target="_blank" rel="noopener noreferrer" className={`${link} font-medium`}>
              {r.title}
            </a>
            <span className="text-[#6a5550]"> · {r.author}</span>
            <span className="block">{r.use}</span>
          </li>
        ))}
        <li className="max-w-3xl text-[14px] leading-relaxed text-[#382d2a]">
          <span className="font-medium text-[#04081c]">Unity 6 (URP)</span>
          <span className="text-[#6a5550]"> · engine</span>
        </li>
      </ul>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Next steps                                                           */
/* ------------------------------------------------------------------ */
const nextSteps: { title: string; now: string; plan: string; size: "Small" | "Medium" | "Large" }[] = [
  {
    title: "Add a boat with reactive particles",
    now: "A cube stands in for the boat. Hull spray, a wake and CoastalWater.SwellHeight (written \"for CPU users such as the boat\") already exist, and the GPU-to-CPU impact readback for cliff spray is written but never called.",
    plan: "Swap in the Banca model and float it by sampling the swell and FFT heights at a few hull points. Drive spray from where the hull meets the water, and wire up the impact readback so waves throw spray off the rocks too.",
    size: "Medium",
  },
  {
    title: "Add reflection",
    now: "The water reflects the sky gradient only, so cliffs and palms never appear in it.",
    plan: "Capture a reflection probe once per seed and blend it with the sky by Fresnel. Avoid screen-space reflections, which lose anything that leaves the screen.",
    size: "Medium",
  },
  {
    title: "Let waves overturn",
    now: "The coast stores one height per cell, so a wave can rise and run up the beach but never curl over.",
    plan: "Where the solver flags a bore, spawn a short-lived lip mesh or a sheet of spray particles that follows the crest.",
    size: "Large",
  },
];

export function NextSteps() {
  return (
    <ol className="mt-10 grid gap-4 md:grid-cols-3">
      {nextSteps.map((step, i) => (
        <li key={step.title} className="flex flex-col rounded-lg border border-[#04081c] bg-[#f2ede7] p-5">
          <div className="flex items-baseline justify-between gap-3">
            <h3 className="font-[Maragsa,Georgia,serif] text-[24px] leading-tight text-[#04081c]">
              <span className="mr-2 tabular-nums">{String(i + 1).padStart(2, "0")}</span>
              {step.title}
            </h3>
            <span className="shrink-0 rounded-full border border-[#04081c] px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#04081c]">
              {step.size}
            </span>
          </div>
          <dl className="mt-3 space-y-2 text-[14.5px] leading-relaxed text-[#04081c]">
            <div>
              <dt className="text-[11px] font-semibold uppercase tracking-[0.15em]">Now</dt>
              <dd>{step.now}</dd>
            </div>
            <div>
              <dt className="text-[11px] font-semibold uppercase tracking-[0.15em]">Next</dt>
              <dd>{step.plan}</dd>
            </div>
          </dl>
        </li>
      ))}
    </ol>
  );
}
