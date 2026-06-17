import type { BudgetTierId, RestaurantOption } from "@/lib/types";

type ThumbnailInput = Pick<RestaurantOption, "category" | "tags"> & {
  budgetTier?: BudgetTierId;
};

const THUMBNAILS = {
  korean: [
    "/assets/place-thumbnails/korean-01.svg",
    "/assets/place-thumbnails/soup-01.svg",
    "/assets/place-thumbnails/rice-01.svg",
  ],
  noodle: [
    "/assets/place-thumbnails/noodle-01.svg",
    "/assets/place-thumbnails/spicy-01.svg",
    "/assets/place-thumbnails/rice-01.svg",
  ],
  meat: [
    "/assets/place-thumbnails/meat-01.svg",
    "/assets/place-thumbnails/rice-01.svg",
    "/assets/place-thumbnails/spicy-01.svg",
  ],
  veggie: [
    "/assets/place-thumbnails/veggie-01.svg",
    "/assets/place-thumbnails/cafe-01.svg",
    "/assets/place-thumbnails/rice-01.svg",
  ],
  cafe: [
    "/assets/place-thumbnails/cafe-01.svg",
    "/assets/place-thumbnails/dessert-01.svg",
    "/assets/place-thumbnails/veggie-01.svg",
  ],
  premium: [
    "/assets/place-thumbnails/premium-01.svg",
    "/assets/place-thumbnails/meat-01.svg",
    "/assets/place-thumbnails/noodle-01.svg",
  ],
  default: [
    "/assets/place-thumbnails/rice-01.svg",
    "/assets/place-thumbnails/korean-01.svg",
    "/assets/place-thumbnails/noodle-01.svg",
  ],
} as const;

export function getPlaceThumbnailUrls(input: ThumbnailInput): string[] {
  const bucket = getThumbnailBucket(input);
  return Array.from(new Set([...THUMBNAILS[bucket], ...THUMBNAILS.default])).slice(0, 3);
}

function getThumbnailBucket(input: ThumbnailInput): keyof typeof THUMBNAILS {
  const category = input.category;
  const tags = input.tags;

  if (input.budgetTier === "royal" || tags.includes("플렉스")) return "premium";
  if (tags.includes("카페인") || tags.includes("디저트") || category.includes("카페")) {
    return "cafe";
  }
  if (tags.includes("채소") || tags.includes("가벼운") || category.includes("샐러드")) {
    return "veggie";
  }
  if (tags.includes("면") || category.includes("라멘") || category.includes("면")) {
    return "noodle";
  }
  if (tags.includes("고기") || tags.includes("단백질")) return "meat";
  if (tags.includes("국물") || tags.includes("밥") || category.includes("한식")) {
    return "korean";
  }

  return "default";
}
