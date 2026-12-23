// A rough view of the preview as seen with a colour vision deficiency.
//
// Matrices: Machado, Oliveira and Fernandes (2009), severity 1.0, read from the
// authors' page https://www.inf.ufrgs.br/~oliveira/pubs_files/CVD_Simulation/CVD_Simulation.html
// (Table 1) on 2026-11-30. That page does not say which colour space the
// matrices apply to; they are applied here in linear RGB, the default of an
// SVG filter. Treat the result as an approximation, not as what any one person sees.
export type Vision = "normal" | "protan" | "deutan" | "tritan" | "gray";

export const VISION_OPTIONS: { value: Vision; label: string }[] = [
  { value: "normal", label: "Normal vision" },
  { value: "protan", label: "Protanopia (simulated)" },
  { value: "deutan", label: "Deuteranopia (simulated)" },
  { value: "tritan", label: "Tritanopia (simulated)" },
  { value: "gray", label: "Grayscale" },
];

const MATRIX: Record<"protan" | "deutan" | "tritan", number[]> = {
  protan: [
    0.152286, 1.052583, -0.204868, 0.114503, 0.786281, 0.099216, -0.003882, -0.048116, 1.051998,
  ],
  deutan: [
    0.367322, 0.860646, -0.227968, 0.280085, 0.672501, 0.047413, -0.01182, 0.04294, 0.968881,
  ],
  tritan: [
    1.255528, -0.076749, -0.178779, -0.078411, 0.930809, 0.147602, 0.004733, 0.691367, 0.3039,
  ],
};

const values = (m: number[]) =>
  [0, 1, 2].map((r) => `${m[r * 3]} ${m[r * 3 + 1]} ${m[r * 3 + 2]} 0 0`).join(" ") + " 0 0 0 1 0";

/** Rendered once in the studio; the filters are referenced by id. */
export const VisionFilters = () => (
  <svg aria-hidden="true" width="0" height="0" style={{ position: "absolute" }}>
    <defs>
      {(Object.keys(MATRIX) as (keyof typeof MATRIX)[]).map((key) => (
        <filter key={key} id={`vision-${key}`} colorInterpolationFilters="linearRGB">
          <feColorMatrix type="matrix" values={values(MATRIX[key])} />
        </filter>
      ))}
    </defs>
  </svg>
);

export const visionFilter = (vision: Vision): string | undefined =>
  vision === "normal" ? undefined : vision === "gray" ? "grayscale(1)" : `url(#vision-${vision})`;
