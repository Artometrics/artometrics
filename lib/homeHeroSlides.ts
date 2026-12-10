import {
  getBlogPosts,
  reportHeadlineRest,
  reportKicker,
  type BlogPost,
} from "@/lib/content";
import { articleHeroCoverSrc } from "@/lib/heroCoverImage";
import {
  homeGridCategoryColorForPost,
  homeGridCategoryLabelForPost,
} from "@/lib/homepageFeed";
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

/** Every slide is schedule- and pubDate-gated via {@link isPostPublishedOpen}. */
export function getHomeHeroSlides(now = new Date()): HomeHeroSlide[] {
  return getBlogPosts()
    .filter((post) => isPostPublishedOpen(post, now))
    .map((post) => ({
      key: post.slug,
      slug: post.slug,
      href: `/${post.slug}`,
      category: homeGridCategoryLabelForPost(post),
      categoryColor: homeGridCategoryColorForPost(post),
      title: slideTitle(post),
      description: slideDek(post),
      image: articleHeroCoverSrc(post.slug, post.heroImage),
    }));
}