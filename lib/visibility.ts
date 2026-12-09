import flags from "@/data/siteFlags.json";

export type ComingSoonTeaserFlag = {
  title: string;
  section?: string;
  releaseDate?: string;
  image?: string;
  slug?: string;
};

export const siteFlags = flags as {
  featuredPost: string;
  showUnfinished: boolean;
  hiddenPostSlugs: string[];
  comingSoonTeasers?: ComingSoonTeaserFlag[];
};

export function isHiddenPostSlug(slug: string | null | undefined): boolean {
  if (!slug || siteFlags.showUnfinished) return false;
  return siteFlags.hiddenPostSlugs.includes(slug);
}