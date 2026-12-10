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