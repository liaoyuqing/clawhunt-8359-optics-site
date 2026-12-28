import filmRaw from "../../../02-inputs/data/film-systems.json";
import materialRaw from "../../../02-inputs/data/materials.json";
import type { FilmSystem, MaterialsFile } from "./types";

export const films: FilmSystem[] = (filmRaw as unknown as { systems: FilmSystem[] }).systems;
export const materials: MaterialsFile = materialRaw as unknown as MaterialsFile;

export const filmBySlug: Record<string, FilmSystem> = Object.fromEntries(films.map((f) => [f.slug, f]));

export function getFilm(slug: string): FilmSystem | undefined {
  return filmBySlug[slug];
}

export const SITE_NAME = "霁川薄膜光学";
export const SITE_LATIN = "JICHUAN THIN-FILM OPTICS";
