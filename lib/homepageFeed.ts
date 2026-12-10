import {
  formatAuthorName,
  getBlogPosts,
  getListedBlogPosts,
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
      section: string;
      image: string;
      comingLabel: string;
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

const HOME_TILE_MAX = 16;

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
    .map((post) => ({
      kind: "locked" as const,
      key: `locked-${post.slug}`,
      title: homeFeedTitle(post, 96),
      section: sectionOf(post),
      image: tileImage(post),
      comingLabel: formatComingLabel(post.releaseDate ?? null),
    }));

  const openPosts = getListedBlogPosts()
    .filter((p) => p.slug !== featured)
    .slice(0, 4)
    .map((post) => ({
      kind: "open" as const,
      key: `open-${post.slug}`,
      title: homeFeedTitle(post, 96),
      section: sectionOf(post),
      href: `/${post.slug}`,
      image: tileImage(post),
    }));

  return [...locked.slice(0, HOME_TILE_MAX), ...openPosts];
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