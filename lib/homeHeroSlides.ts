import {
  getBlogPosts,
  primarySection,
  reportHeadlineRest,
  reportKicker,
  type BlogPost,
} from "@/lib/content";
import { articleHeroCoverSrc } from "@/lib/heroCoverImage";
import { isPostPublishedOpen } from "@/lib/postGate";

export type HomeHeroSlide = {
  key: string;
  slug: string;
  href: string;
  category: string;
  categoryColor: string;
  title: string;
  description: string;
  image: string;
};

const PILL_BY_SECTION: Record<string, string> = {
  arts: "#ff3d8a",
  sports: "#0047ff",
  science: "#1fbf8f",
  humanities: "#7b4dff",
  civics: "#d4a017",
  culture: "#21e4ff",
};

const PILL_CYCLE = ["#ff3d8a", "#7b4dff", "#0047ff", "#d4a017", "#1fbf8f"];

function pillColor(post: BlogPost, index: number): string {
  const desk = primarySection(post.tags);
  if (desk && PILL_BY_SECTION[desk]) return PILL_BY_SECTION[desk]!;
  return PILL_CYCLE[index % PILL_CYCLE.length]!;
}

function slideTitle(post: BlogPost): string {
  const rest = reportHeadlineRest(post.title).trim();
  if (!rest) return post.title.trim();
  return `${reportKicker(post.title, post.subject)}: ${rest}`;
}

function slideDek(post: BlogPost): string {
  const dek = (post as BlogPost & { dek?: string }).dek;
  if (dek?.trim()) return dek.trim();
  return post.description?.trim() || "";
}

export function getHomeHeroSlides(now = new Date()): HomeHeroSlide[] {
  return getBlogPosts()
    .filter((post) => isPostPublishedOpen(post, now))
    .map((post, index) => {
      const color = pillColor(post, index);
      const category = reportKicker(post.title, post.subject).toUpperCase();
      return {
        key: post.slug,
        slug: post.slug,
        href: `/${post.slug}`,
        category,
        categoryColor: color,
        title: slideTitle(post),
        description: slideDek(post),
        image: articleHeroCoverSrc(post.slug, post.heroImage),
      };
    });
}