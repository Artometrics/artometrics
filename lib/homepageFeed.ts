import {
  formatAuthorName,
  getBlogPosts,
  getListedBlogPosts,
  primarySection,
  primarySubdomain,
  reportHeadlineRest,
  reportKicker,
  sectionLabel,
  type BlogPost,
} from "@/lib/content";
import { formatComingLabel, isPostComingSoon, isPostListedOnHome, isPostPublishedOpen } from "@/lib/postGate";
import { DOMAIN_META, type DomainSlug } from "@/data/sections";
import { siteFlags } from "@/lib/visibility";

export type HomeTile =
  | {
      kind: "open";
      key: string;
      title: string;
      caption: string;
      section: string;
      sectionChip: string;
      href: string;
      image: string;
      frameCategory: HomeGridPageKey;
      accent: string;
    }
  | {
      kind: "locked";
      key: string;
      title: string;
      caption: string;
      section: string;
      sectionChip: string;
      accent: string;
      image: string;
      comingLabel: string;
      frameCategory: HomeGridPageKey;
    };

export type HomeStoryRow = {
  key: string;
  title: string;
  section: string;
  dateLabel: string;
  href: string;
  image: string;
  author: string;
  locked: boolean;
};

function sectionOf(post: BlogPost): string {
  return sectionLabel(post.tags, post.subject) || primarySubdomain(post.tags) || "Report";
}

function tileImage(post: BlogPost): string {
  return post.heroImage || "/images/brand/og-default.png";
}

/** Titles on the home grid/rows: keep the kicker when stripping would collapse distinct reports. */
export function homeFeedTitle(post: BlogPost, maxLen = 72): string {
  const full = post.title.trim();
  const rest = reportHeadlineRest(full).trim();
  if (!rest) return full.length > maxLen ? `${full.slice(0, maxLen - 1)}…` : full;
  const line = `${reportKicker(full, post.subject)}: ${rest}`;
  return line.length > maxLen ? `${line.slice(0, maxLen - 1)}…` : line;
}

/** One-screen story carousel: full headline; clamp in CSS, not character ellipsis. */
export function homeFeedStoryRowTitle(post: BlogPost): string {
  const full = post.title.trim();
  const rest = reportHeadlineRest(full).trim();
  if (!rest) return full;
  return `${reportKicker(full, post.subject)}: ${rest}`;
}

/** Mobile caption under TV tiles: headline only (kicker is on the section chip). */
export function homeFeedTileCaption(post: BlogPost, maxLen = 80): string {
  const full = post.title.trim();
  const rest = reportHeadlineRest(full).trim() || full;
  return rest.length > maxLen ? `${rest.slice(0, maxLen - 1)}…` : rest;
}

export const HOME_GRID_COLS = 4;
export const HOME_GRID_MAX_ROWS = 1;
export const HOME_GRID_PAGE_SIZE = HOME_GRID_COLS * HOME_GRID_MAX_ROWS;
export const HOME_LIST_PAGE_SIZE = 5;

export function chunkForPages<T>(items: T[], pageSize: number): T[][] {
  if (!items.length || pageSize < 1) return [];
  const pages: T[][] = [];
  for (let i = 0; i < items.length; i += pageSize) {
    pages.push(items.slice(i, i + pageSize));
  }
  return pages;
}

export function lockedGridPageCount(totalLocked: number): number {
  if (totalLocked <= 0) return 0;
  return Math.ceil(totalLocked / HOME_GRID_PAGE_SIZE);
}

export type HomeGridPageKey = DomainSlug | "gaming";

export const HOME_GRID_PAGE_ORDER: HomeGridPageKey[] = [
  "arts",
  "sports",
  "science",
  "humanities",
  "civics",
  "culture",
  "gaming",
];

export const HOME_GRID_PAGE_COUNT = HOME_GRID_PAGE_ORDER.length;

export type HomeGridPage = {
  key: HomeGridPageKey;
  title: string;
  href: string;
  tiles: HomeTile[];
};

const GAMING_SLUG_RE = /^(gta|gaming|pokemon|steam|blockbusters|take-)/i;

function isGamingPost(post: BlogPost): boolean {
  if (primarySubdomain(post.tags) === "gaming") return true;
  const tags = post.tags ?? [];
  if (tags.some((t) => t.toLowerCase() === "gaming")) return true;
  if (GAMING_SLUG_RE.test(post.slug)) return true;
  return false;
}

export function postBelongsToHomeGridPage(post: BlogPost, pageKey: HomeGridPageKey): boolean {
  if (pageKey === "gaming") return isGamingPost(post);
  const desk = primarySection(post.tags);
  if (desk !== pageKey) return false;
  if (pageKey === "sports" && isGamingPost(post)) return false;
  return true;
}

export function homeGridPageMeta(pageKey: HomeGridPageKey): { title: string; href: string } {
  if (pageKey === "gaming") return { title: "Gaming", href: "/topics/sports/gaming" };
  return { title: DOMAIN_META[pageKey].title, href: `/topics/${pageKey}` };
}

/** ROYGBIV neon mids — hero pill, placards, grid frames (page order; no gold on tiles). */
export const HOME_CATEGORY_LACQUER: Record<HomeGridPageKey, string> = {
  arts: "#ff1744",
  sports: "#ff9100",
  science: "#ffea00",
  humanities: "#00e676",
  civics: "#2979ff",
  culture: "#536dfe",
  gaming: "#d500f9",
};

/** Top-level home category (same seven pages as the grid carousel). */
export function homeGridCategoryKeyForPost(post: BlogPost): HomeGridPageKey {
  if (isGamingPost(post)) return "gaming";
  const desk = primarySection(post.tags);
  if (desk && (HOME_GRID_PAGE_ORDER as readonly string[]).includes(desk)) return desk;
  return "culture";
}

export function homeGridCategoryLabelForKey(key: HomeGridPageKey): string {
  return homeGridPageMeta(key).title.toUpperCase();
}

export function homeGridCategoryLabelForPost(post: BlogPost): string {
  return homeGridCategoryLabelForKey(homeGridCategoryKeyForPost(post));
}

export function homeGridCategoryColorForKey(key: HomeGridPageKey): string {
  return HOME_CATEGORY_LACQUER[key];
}

export function homeGridCategoryColorForPost(post: BlogPost): string {
  return homeGridCategoryColorForKey(homeGridCategoryKeyForPost(post));
}

function tileFromPost(post: BlogPost, pageKey: HomeGridPageKey): HomeTile {
  const chip = homeGridCategoryLabelForKey(pageKey);
  const accent = homeGridCategoryColorForKey(pageKey);
  return {
    kind: "open",
    key: `open-${post.slug}`,
    title: homeFeedTitle(post, 96),
    caption: homeFeedTileCaption(post, 80),
    section: sectionOf(post),
    sectionChip: chip,
    href: `/${post.slug}`,
    image: tileImage(post),
    frameCategory: pageKey,
    accent,
  };
}

export function getHomeGridPages(now = new Date()): HomeGridPage[] {
  const featured = siteFlags.featuredPost;
  const all = getBlogPosts().filter((p) => p.slug !== featured);
  const usedSlugs = new Set<string>();
  const usedImages = new Set<string>();

  return HOME_GRID_PAGE_ORDER.map((key) => {
    const meta = homeGridPageMeta(key);
    const forPage = all.filter((p) => postBelongsToHomeGridPage(p, key));
    const open = forPage
      .filter((p) => isPostPublishedOpen(p, now) && !usedSlugs.has(p.slug))
      .sort((a, b) => new Date(b.pubDate || 0).getTime() - new Date(a.pubDate || 0).getTime());
    const picked: BlogPost[] = [];
    const usedCaptions = new Set<string>();
    for (const post of open) {
      if (picked.length >= HOME_GRID_PAGE_SIZE) break;
      const img = tileImage(post);
      const caption = homeFeedTileCaption(post, 80);
      if (usedImages.has(img) || usedCaptions.has(caption)) continue;
      picked.push(post);
      usedSlugs.add(post.slug);
      usedImages.add(img);
      usedCaptions.add(caption);
    }
    const tiles = picked.map((post) => tileFromPost(post, key));
    return { key, title: meta.title, href: meta.href, tiles };
  });
}

/** @deprecated Use getHomeGridPages — first category page tiles. */
export function getHomeGridPagesWithContent(now = new Date()): HomeGridPage[] {
  return getHomeGridPages(now).filter((p) => p.tiles.length > 0);
}

export function capLockedGridCount(totalLocked: number): number {
  const max = HOME_GRID_COLS * HOME_GRID_MAX_ROWS;
  const capped = Math.min(totalLocked, max);
  return Math.floor(capped / HOME_GRID_COLS) * HOME_GRID_COLS;
}

export function getHomeSectionLabel(tiles: HomeTile[]): string {
  const sections = tiles.map((t) => t.section).filter(Boolean);
  if (!sections.length) return "Reports";
  const counts = new Map<string, number>();
  for (const s of sections) counts.set(s, (counts.get(s) ?? 0) + 1);
  let best = sections[0];
  let bestN = 0;
  for (const [s, n] of counts) {
    if (n > bestN) {
      best = s;
      bestN = n;
    }
  }
  return best;
}

export function getAllLockedTiles(now = new Date()): HomeTile[] {
  const featured = siteFlags.featuredPost;
  return getBlogPosts()
    .filter((p) => p.slug !== featured && isPostComingSoon(p, now))
    .sort((a, b) => a.title.localeCompare(b.title))
    .map((post) => {
      const catKey = homeGridCategoryKeyForPost(post);
      return {
        kind: "locked" as const,
        key: `locked-${post.slug}`,
        title: homeFeedTitle(post, 96),
        caption: homeFeedTileCaption(post, 80),
        section: sectionOf(post),
        sectionChip: homeGridCategoryLabelForKey(catKey),
        accent: homeGridCategoryColorForKey(catKey),
        image: tileImage(post),
        comingLabel: formatComingLabel(post.releaseDate ?? null),
        frameCategory: catKey,
      };
    });
}

/** First category page tiles (legacy helper). */
export function getHomeTiles(now = new Date()): HomeTile[] {
  const pages = getHomeGridPages(now);
  return pages[0]?.tiles ?? [];
}

export function countLockedTilesShown(now = new Date()): number {
  return getAllLockedTiles(now).length;
}

export function getHomeStoryRows(now = new Date()): HomeStoryRow[] {
  const featured = siteFlags.featuredPost;
  const seen = new Set<string>();
  const rows: HomeStoryRow[] = [];

  for (const post of getListedBlogPosts()) {
    if (post.slug === featured || seen.has(post.slug)) continue;
    seen.add(post.slug);
    rows.push(rowFromPost(post, isPostComingSoon(post, now)));
  }

  for (const post of getBlogPosts()) {
    if (post.slug === featured || seen.has(post.slug)) continue;
    if (isPostPublishedOpen(post, now)) {
      seen.add(post.slug);
      rows.push(rowFromPost(post, false));
    }
  }

  const comingSoon = getBlogPosts()
    .filter((p) => p.slug !== featured && !seen.has(p.slug) && isPostComingSoon(p, now))
    .sort((a, b) => a.title.localeCompare(b.title));

  for (const post of comingSoon) {
    seen.add(post.slug);
    rows.push(rowFromPost(post, true));
  }

  return rows;
}

/** One-screen home story strip: published articles only (one row per slide). */
export function getHomePublishedStoryRows(now = new Date()): HomeStoryRow[] {
  const featured = siteFlags.featuredPost;
  return getBlogPosts()
    .filter((p) => p.slug !== featured && isPostPublishedOpen(p, now))
    .sort((a, b) => new Date(b.pubDate || 0).getTime() - new Date(a.pubDate || 0).getTime())
    .map((post) => rowFromPost(post, false));
}

function rowFromPost(post: BlogPost, locked: boolean): HomeStoryRow {
  const author = post.author ? formatAuthorName(String(post.author)) : "Artometrics";
  return {
    key: post.slug,
    title: locked ? homeFeedTitle(post) : homeFeedStoryRowTitle(post),
    section: sectionOf(post),
    dateLabel: post.pubDate
      ? new Intl.DateTimeFormat("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
          timeZone: "UTC",
        }).format(new Date(post.pubDate))
      : "",
    href: locked ? "#" : `/${post.slug}`,
    image: tileImage(post),
    author,
    locked,
  };
}

export function countLockedPosts(now = new Date()): number {
  const featured = siteFlags.featuredPost;
  return getBlogPosts().filter((p) => p.slug !== featured && isPostComingSoon(p, now)).length;
}

export function countOpenListed(now = new Date()): number {
  return getBlogPosts().filter((p) => isPostListedOnHome(p, now)).length;
}