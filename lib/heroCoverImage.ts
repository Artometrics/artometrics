import { existsSync } from "node:fs";
import { join } from "node:path";

function publicPathFromFile(absPath: string): string {
  const root = join(process.cwd(), "public");
  const rel = absPath.startsWith(root) ? absPath.slice(root.length) : absPath;
  return rel.startsWith("/") ? rel : `/${rel}`;
}

/** Prefer photographic heroes; some banner-art files are title plates that read as glitched stripes small. */
export function articleHeroCoverSrc(slug: string, heroImage?: string | null): string {
  const dir = join(process.cwd(), "public/images/content/articles", slug);
  const ordered = [
    join(dir, "hero.png"),
    join(dir, "hero.webp"),
    join(dir, "square-art.webp"),
    join(dir, "banner.jpg"),
    join(dir, "banner.webp"),
    join(dir, "banner.png"),
  ];
  if (heroImage?.startsWith("/")) {
    const fromPost = join(process.cwd(), "public", heroImage.replace(/^\//, ""));
    if (existsSync(fromPost)) ordered.push(fromPost);
  }
  ordered.push(join(dir, "banner-art.webp"));
  for (const file of ordered) {
    if (existsSync(file)) return publicPathFromFile(file);
  }
  return heroImage || "/images/brand/og-default.png";
}

const WEAK_HERO_SUFFIXES = ["/banner-art.webp", "/og-default.png"];

function firstChartCover(slug: string): string | null {
  const chartsDir = join(process.cwd(), "public/images/content/articles", slug, "charts");
  if (!existsSync(chartsDir)) return null;
  const prefer = [
    join(chartsDir, "chart1_crypto.png"),
    join(chartsDir, "chart1.png"),
  ];
  for (const file of prefer) {
    if (existsSync(file)) return publicPathFromFile(file);
  }
  return null;
}

/** Home hero carousel: prefer photographic art; skip title-plate fills. */
export function articleHeroCarouselSrc(slug: string, heroImage?: string | null): string | null {
  const primary = articleHeroCoverSrc(slug, heroImage);
  if (WEAK_HERO_SUFFIXES.some((s) => primary.endsWith(s))) {
    const chart = firstChartCover(slug);
    if (chart) return chart;
    return null;
  }
  if (slug === "narratives" && primary.endsWith("/hero.png")) {
    const chart = firstChartCover(slug);
    if (chart) return chart;
  }
  return primary;
}