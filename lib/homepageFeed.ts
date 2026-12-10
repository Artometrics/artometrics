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
import { formatComingLabel, isPostComingSoon, isPostListedOnHome } from "@/lib/postGate";
import { siteFlags } from "@/lib/visibility";

export type HomeTile =
  | {
      kind: "open";
      key: string;
      title: string;
      section: string;
      href: string;
      image: string;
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
      frameStyle: HomeArtFrameStyle;
    };

/** Fixed cycle of eight museum-style frames for the locked grid (2×4). */
export const HOME_ART_FRAME_STYLES = [
  "ornate-gilded",
  "thin-gold",
  "matte-black",
  "walnut",
  "brushed-silver",
  "white-mat",
  "black-mat",
  "baroque-bronze",
] as const;

export type HomeArtFrameStyle = (typeof HOME_ART_FRAME_STYLES)[number];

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

/** Mobile caption under TV tiles: headline only (kicker is on the section chip). */
export function homeFeedTileCaption(post: BlogPost, maxLen = 80): string {
  const full = post.title.trim();
  const rest = reportHeadlineRest(full).trim() || full;
  return rest.length > maxLen ? `${rest.slice(0, maxLen - 1)}…` : rest;
}

export const HOME_GRID_COLS = 4;
export const HOME_GRID_MAX_ROWS = 2;

const SECTION_ACCENT: Record<string, string> = {
  arts: "#ff3d8a",
  sports: "#0047ff",
  science: "#1fbf8f",
  humanities: "#7b4dff",
  civics: "#d4a017",
  culture: "#21e4ff",
};

const ACCENT_CYCLE = ["#ff3d8a", "#7b4dff", "#0047ff", "#d4a017", "#1fbf8f"];

function sectionAccent(post: BlogPost, index: number): string {
  const desk = primarySection(post.tags);
  if (desk && SECTION_ACCENT[desk]) return SECTION_ACCENT[desk]!;
  return ACCENT_CYCLE[index % ACCENT_CYCLE.length]!;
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

export function getHomeTiles(now = new Date()): HomeTile[] {
  const featured = siteFlags.featuredPost;
  const locked = getBlogPosts()
    .filter((p) => p.slug !== featured && isPostComingSoon(p, now))
    .sort((a, b) => a.title.localeCompare(b.title))
    .map((post, index) => ({
      kind: "locked" as const,
      key: `locked-${post.slug}`,
      title: homeFeedTitle(post, 96),
      caption: homeFeedTileCaption(post, 80),
      section: sectionOf(post),
      sectionChip: reportKicker(post.title, post.subject).toUpperCase(),
      accent: sectionAccent(post, index),
      image: tileImage(post),
      comingLabel: formatComingLabel(post.releaseDate ?? null),
      frameStyle: HOME_ART_FRAME_STYLES[index % HOME_ART_FRAME_STYLES.length]!,
    }));

  const showN = capLockedGridCount(locked.length);
  return locked.slice(0, showN);
}

export function countLockedTilesShown(now = new Date()): number {
  return getHomeTiles(now).filter((t) => t.kind === "locked").length;
}

export function getHomeStoryRows(now = new Date()): HomeStoryRow[] {
  const featured = siteFlags.featuredPost;
  const tileOpenSlugs = new Set(
    getHomeTiles(now)
      .filter((t) => t.kind === "open")
      .map((t) => t.href.replace(/^\//, "")),
  );

  const listedRest = getListedBlogPosts()
    .filter((p) => p.slug !== featured && !tileOpenSlugs.has(p.slug))
    .map((post) => rowFromPost(post, false));

  const lockedSample = getBlogPosts()
    .filter((p) => p.slug !== featured && isPostComingSoon(p, now))
    .slice(0, 6)
    .map((post) => rowFromPost(post, true));

  return [...listedRest, ...lockedSample];
}

function rowFromPost(post: BlogPost, locked: boolean): HomeStoryRow {
  const author = post.author ? formatAuthorName(String(post.author)) : "Artometrics";
  return {
    key: post.slug,
    title: homeFeedTitle(post),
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