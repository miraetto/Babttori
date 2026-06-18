export const ingredientTypes = [
  "rice",
  "noodle",
  "meat",
  "veggie",
  "soup",
  "spicy",
  "dessert",
  "caffeine",
  "coin",
  "random",
] as const;

export type IngredientType = (typeof ingredientTypes)[number];

export type IngredientCounts = Record<IngredientType, number>;

export type BudgetTierId = "survival" | "normal" | "solid" | "royal";

export type PlaceSource = "mock" | "kakao";

export interface UserCoordinates {
  latitude: number;
  longitude: number;
}

export interface BudgetTier {
  id: BudgetTierId;
  title: string;
  priceRange: string;
  minItems: number;
  maxItems: number | null;
}

export interface RestaurantOption {
  id: string;
  placeName: string;
  menuName: string;
  orderGuide?: string;
  category: string;
  tags: string[];
  budgetTier: BudgetTierId;
  distanceMeters: number;
  thumbnailUrls?: string[];
  source?: PlaceSource;
  externalId?: string;
  placeUrl?: string;
  addressName?: string;
  roadAddressName?: string;
  phone?: string;
  latitude?: number;
  longitude?: number;
}

export interface LunchResult {
  id: string;
  playedAt: string;
  counts: IngredientCounts;
  totalItems: number;
  budgetTier: BudgetTier;
  personalityTitle: string;
  personalitySummary: string;
  recommendedTags: string[];
  recommendations: RestaurantOption[];
  recommendationSource?: PlaceSource;
  recommendationNotice?: string;
  searchLocation?: UserCoordinates;
}

export interface ActualMeal {
  menuName: string;
  placeName: string;
  price: number | null;
  memo?: string;
  updatedAt: string;
}

export interface LunchRecord {
  id: string;
  dateKey: string;
  result: LunchResult;
  actualMeal?: ActualMeal;
}
