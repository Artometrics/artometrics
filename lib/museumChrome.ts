import { DOMAIN_META, type DomainSlug } from "@/data/sections";
import { WORDMARKS, type WordmarkOption } from "@/lib/wordmarks";

/** Wordmarks to show in museum picker (1-based grid positions kept: #1,4,6,7,9,10). */
export const MUSEUM_WORDMARK_IDS = ["white", "d01", "d03", "d04", "d06", "d07"] as const;

export function museumWordmarks(): WordmarkOption[] {
  return MUSEUM_WORDMARK_IDS.map((id) => WORDMARKS.find((m) => m.id === id)).filter(
    (m): m is WordmarkOption => Boolean(m),
  );
}

export const MUSEUM_DOMAIN_SLUGS: DomainSlug[] = [
  "arts",
  "sports",
  "science",
  "humanities",
  "civics",
  "culture",
];

export function museumDomainNav() {
  return MUSEUM_DOMAIN_SLUGS.map((slug) => ({
    slug,
    label: DOMAIN_META[slug].title.toUpperCase(),
    href: `/topics/${slug}`,
  }));
}

/** Catalogue covers shown in the museum search overlay (fits 4×2 on phone). */
export const MUSEUM_CATALOGUE = [
  ["pixar", "Pixar"],
  ["anime", "Anime"],
  ["franchise", "Franchise"],
  ["steam", "Steam"],
  ["dodgers", "Dodgers"],
  ["padres", "Padres"],
  ["celtics", "Celtics"],
  ["wine", "Wine"],
] as const;

export const MUSEUM_TEXTURES = [
  { id: "none", label: "Smooth" },
  { id: "paper", label: "Paper" },
  { id: "linen", label: "Linen" },
  { id: "grain", label: "Grain" },
  { id: "halftone", label: "Halftone" },
  { id: "marble", label: "Marble" },
  { id: "velvet", label: "Velvet" },
] as const;

export type MuseumSceneId = "dark" | "light" | "flower" | "flame" | "star" | "custom";
export type MuseumTextureId = (typeof MUSEUM_TEXTURES)[number]["id"];