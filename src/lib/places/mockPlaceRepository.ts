import { mockRestaurants } from "@/data/mockRestaurants";
import { getPlaceThumbnailUrls } from "@/lib/places/placeThumbnails";
import type { RestaurantOption } from "@/lib/types";

export function getMockRestaurantOptions(): RestaurantOption[] {
  return mockRestaurants.map((option) => ({
    ...option,
    source: "mock",
    thumbnailUrls: getPlaceThumbnailUrls(option),
  }));
}
