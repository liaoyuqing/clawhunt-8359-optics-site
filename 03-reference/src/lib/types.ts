export type Band = "uv" | "vis" | "nir" | "vis-nir" | "laser";
export type Substrate = "bk7" | "fused-silica" | "sapphire";

export interface FilmLayer {
  material: string;
  thicknessNm: number;
}

export interface FilmSystem {
  order: number;
  slug: string;
  name: string;
  family: string;
  band: Band;
  substrate: Substrate;
  designWavelengthNm: number;
  summary: string;
  description: string;
  applications: string[];
  tags: string[];
  layers: FilmLayer[];
  seed: number;
  synthetic: boolean;
}

export interface MaterialSpec {
  name: string;
  formula: string;
  role: "ambient" | "substrate" | "film";
  A: number;
  B: number;
  C: number;
  k: number;
  note: string;
}

export interface MaterialsFile {
  meta: Record<string, unknown>;
  ambient: { id: string; name: string; n: number };
  materials: Record<string, MaterialSpec>;
}

export interface FilmMetrics {
  tavg: Record<string, number>;
  peak: number;
  bandMin: number;
  bandMax: number;
  bandRangeNm: [number, number];
}
