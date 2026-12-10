import type { BlogPost } from "@/lib/content";
import { isHiddenPostSlug } from "@/lib/visibility";

export function parseCalendarDate(isoOrYmd: string): Date | null {
  const raw = isoOrYmd.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    const d = new Date(`${raw}T00:00:00.000Z`);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  const d = new Date(raw);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function startOfUtcDay(d: Date): number {
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
}

export function isReleaseDateFuture(releaseDate: string | null | undefined, now = new Date()): boolean {
  if (!releaseDate) return false;
  const rd = parseCalendarDate(releaseDate);
  if (!rd) return false;
  return startOfUtcDay(rd) > startOfUtcDay(now);
}

type GatePost = Pick<BlogPost, "slug" | "releaseDate"> & { listed?: boolean };

/** Listed on the newspaper home as an open tile / story (not locked). */
export function isPostListedOnHome(post: GatePost, now = new Date()): boolean {
  if (isHiddenPostSlug(post.slug)) return false;
  if (isReleaseDateFuture(post.releaseDate ?? null, now)) return false;
  return Boolean(post.listed);
}

export function isPostComingSoon(post: GatePost, now = new Date()): boolean {
  return !isPostListedOnHome(post, now);
}

/** Live on the site (not schedule-gated). Newspaper hero includes every published report. */
export function isPostPublishedOpen(
  post: Pick<BlogPost, "slug" | "releaseDate" | "pubDate" | "draft">,
  now = new Date(),
): boolean {
  if (isHiddenPostSlug(post.slug)) return false;
  if (post.draft || !post.pubDate) return false;
  if (isReleaseDateFuture(post.releaseDate ?? null, now)) return false;
  const pub = parseCalendarDate(String(post.pubDate));
  if (!pub || startOfUtcDay(pub) > startOfUtcDay(now)) return false;
  return true;
}

export function formatComingLabel(releaseDate: string | null | undefined): string {
  if (!releaseDate) return "Coming soon";
  const rd = parseCalendarDate(releaseDate);
  if (!rd) return "Coming soon";
  const month = new Intl.DateTimeFormat("en-US", { month: "short", timeZone: "UTC" }).format(rd);
  const day = rd.getUTCDate();
  return `Coming ${month} ${day}`;
}