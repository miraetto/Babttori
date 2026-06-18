import { recommendationCopy } from "@/lib/copy";
import { getMockRestaurantOptions } from "@/lib/places/mockPlaceRepository";
import {
  CORE_INGREDIENTS,
  INGREDIENT_META,
  getSortedIngredientCounts,
  getTotalCount,
} from "./ingredients";
import type {
  BudgetTier,
  BudgetTierId,
  IngredientCounts,
  LunchResult,
  PlaceSource,
  RestaurantOption,
  UserCoordinates,
} from "./types";

export const BUDGET_TIERS: BudgetTier[] = [
  {
    id: "survival",
    title: "생존 점심",
    priceRange: "6,000~8,000원",
    minItems: 0,
    maxItems: 1,
  },
  {
    id: "normal",
    title: "평범한 승리",
    priceRange: "8,000~12,000원",
    minItems: 2,
    maxItems: 3,
  },
  {
    id: "solid",
    title: "든든한 투자",
    priceRange: "12,000~17,000원",
    minItems: 4,
    maxItems: 4,
  },
  {
    id: "royal",
    title: "오늘은 왕족 모드",
    priceRange: "17,000원 이상",
    minItems: 5,
    maxItems: null,
  },
];

const budgetIndex: Record<BudgetTierId, number> = {
  survival: 0,
  normal: 1,
  solid: 2,
  royal: 3,
};

interface Personality {
  title: string;
  summary: string;
  tags: string[];
}

interface CalculateLunchResultOptions {
  restaurantOptions?: RestaurantOption[];
  recommendationSource?: PlaceSource;
  recommendationNotice?: string;
  searchLocation?: UserCoordinates;
}

export function getBudgetTier(totalItems: number): BudgetTier {
  return (
    BUDGET_TIERS.find((tier) => {
      const underMax = tier.maxItems === null || totalItems <= tier.maxItems;
      return totalItems >= tier.minItems && underMax;
    }) ?? BUDGET_TIERS[0]
  );
}

export function calculateLunchResult(
  counts: IngredientCounts,
  now = new Date(),
  options: CalculateLunchResultOptions = {},
): LunchResult {
  const profile = calculateLunchProfile(counts);
  const restaurantOptions = options.restaurantOptions ?? getMockRestaurantOptions();
  const recommendations = recommendLunchOptions(
    profile.budgetTier.id,
    profile.recommendedTags,
    restaurantOptions,
  );

  return {
    id: createResultId(now),
    playedAt: now.toISOString(),
    counts,
    ...profile,
    recommendations,
    recommendationSource: options.recommendationSource,
    recommendationNotice: options.recommendationNotice,
    searchLocation: options.searchLocation,
  };
}

export function calculateLunchProfile(counts: IngredientCounts) {
  const totalItems = getTotalCount(counts);
  const budgetTier = getBudgetTier(totalItems);
  const personality = getPersonality(counts, totalItems, budgetTier.id);
  const recommendedTags = getRecommendedTags(counts, personality, budgetTier.id);

  return {
    totalItems,
    budgetTier,
    personalityTitle: personality.title,
    personalitySummary: personality.summary,
    recommendedTags,
  };
}

export function recommendLunchOptions(
  budgetTier: BudgetTierId,
  recommendedTags: string[],
  restaurantOptions = getMockRestaurantOptions(),
): RestaurantOption[] {
  const nearby = restaurantOptions.filter((option) => option.distanceMeters <= 1000);
  const selected = nearby
    .map((option) => ({
      option,
      score: scoreRestaurant(option, budgetTier, recommendedTags),
    }))
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return a.option.distanceMeters - b.option.distanceMeters;
    })
    .map(({ option }) => option);

  return selected.slice(0, 3);
}

function scoreRestaurant(
  option: RestaurantOption,
  budgetTier: BudgetTierId,
  recommendedTags: string[],
): number {
  const tagScore = recommendedTags.reduce(
    (score, tag) => score + (option.tags.includes(tag) ? 6 : 0),
    0,
  );
  const budgetDistance = Math.abs(
    budgetIndex[option.budgetTier] - budgetIndex[budgetTier],
  );
  const budgetScore = option.budgetTier === budgetTier ? 18 : Math.max(0, 8 - budgetDistance * 4);
  const distanceScore = Math.max(0, 6 - Math.floor(option.distanceMeters / 180));

  return tagScore + budgetScore + distanceScore;
}

function getPersonality(
  counts: IngredientCounts,
  totalItems: number,
  budgetTier: BudgetTierId,
): Personality {
  const coreTotal = CORE_INGREDIENTS.reduce(
    (sum, ingredient) => sum + counts[ingredient],
    0,
  );
  const ratio = (ingredients: (typeof CORE_INGREDIENTS)[number][]) => {
    if (coreTotal === 0) return 0;
    return ingredients.reduce((sum, ingredient) => sum + counts[ingredient], 0) / coreTotal;
  };

  if (budgetTier === "royal") {
    return {
      title: "플렉스 여왕",
      summary: recommendationCopy.royalSummary,
      tags: ["플렉스", "든든"],
    };
  }

  if (ratio(["spicy"]) >= 0.24) {
    return {
      title: "매운맛 마법사",
      summary: recommendationCopy.spicySummary,
      tags: ["매운맛", "칼칼"],
    };
  }

  if (ratio(["soup", "rice", "meat"]) >= 0.58 && counts.soup > 0) {
    return {
      title: "국밥 기사",
      summary: recommendationCopy.soupSummary,
      tags: ["국물", "밥", "속풀이"],
    };
  }

  if (ratio(["veggie"]) >= 0.3 && counts.veggie >= 2) {
    return {
      title: "샐러드 수호자",
      summary: recommendationCopy.veggieSummary,
      tags: ["채소", "가벼운", "단백질"],
    };
  }

  if (counts.random > 0) {
    return {
      title: "랜덤 식권",
      summary: recommendationCopy.randomSummary,
      tags: ["행운", "가성비"],
    };
  }

  if (totalItems <= 2 || counts.coin > 0) {
    return {
      title: "가성비 사냥꾼",
      summary: recommendationCopy.valueSummary,
      tags: ["가성비", "혼밥"],
    };
  }

  return {
    title: "밥심 탐험가",
    summary: recommendationCopy.balancedSummary,
    tags: ["든든", "밥"],
  };
}

function getRecommendedTags(
  counts: IngredientCounts,
  personality: Personality,
  budgetTier: BudgetTierId,
): string[] {
  const dominantTags = getSortedIngredientCounts(counts)
    .slice(0, 3)
    .flatMap((item) => INGREDIENT_META[item.type].tags);
  const budgetTags =
    budgetTier === "royal"
      ? ["플렉스"]
      : budgetTier === "survival"
        ? ["가성비"]
        : ["든든"];

  return Array.from(new Set([...dominantTags, ...personality.tags, ...budgetTags])).slice(
    0,
    6,
  );
}

function createResultId(date: Date): string {
  return `result-${date.getTime()}-${Math.random().toString(36).slice(2, 8)}`;
}
