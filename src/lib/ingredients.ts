import type { IngredientCounts, IngredientType } from "./types";
import { ingredientTypes } from "./types";

export const CORE_INGREDIENTS: IngredientType[] = [
  "rice",
  "noodle",
  "meat",
  "veggie",
  "soup",
  "spicy",
];

export const BONUS_INGREDIENTS: IngredientType[] = ["dessert", "caffeine", "coin", "random"];

export const INGREDIENT_META: Record<
  IngredientType,
  {
    label: string;
    assetKey: IngredientType;
    tags: string[];
    swatch: string;
  }
> = {
  rice: {
    label: "밥",
    assetKey: "rice",
    tags: ["밥", "든든"],
    swatch: "#fff1c7",
  },
  noodle: {
    label: "면",
    assetKey: "noodle",
    tags: ["면", "후루룩"],
    swatch: "#ffd66b",
  },
  meat: {
    label: "고기",
    assetKey: "meat",
    tags: ["고기", "단백질"],
    swatch: "#ff9a7c",
  },
  veggie: {
    label: "채소",
    assetKey: "veggie",
    tags: ["채소", "가벼운"],
    swatch: "#86d7bf",
  },
  soup: {
    label: "국물",
    assetKey: "soup",
    tags: ["국물", "속풀이"],
    swatch: "#8fc7ff",
  },
  spicy: {
    label: "매운맛",
    assetKey: "spicy",
    tags: ["매운맛", "칼칼"],
    swatch: "#ff6b5b",
  },
  dessert: {
    label: "디저트",
    assetKey: "dessert",
    tags: ["디저트", "달달"],
    swatch: "#f7a1cd",
  },
  caffeine: {
    label: "카페인",
    assetKey: "caffeine",
    tags: ["카페인", "커피"],
    swatch: "#b48a6f",
  },
  coin: {
    label: "코인",
    assetKey: "coin",
    tags: ["가성비", "행운"],
    swatch: "#ffd66b",
  },
  random: {
    label: "랜덤",
    assetKey: "random",
    tags: ["행운", "가성비"],
    swatch: "#c9b6ff",
  },
};

export function createEmptyCounts(): IngredientCounts {
  return ingredientTypes.reduce((counts, ingredient) => {
    counts[ingredient] = 0;
    return counts;
  }, {} as IngredientCounts);
}

export function addIngredients(
  counts: IngredientCounts,
  ingredients: IngredientType[],
): IngredientCounts {
  const next = { ...counts };
  ingredients.forEach((ingredient) => {
    next[ingredient] += 1;
  });
  return next;
}

export function getTotalCount(counts: IngredientCounts): number {
  return ingredientTypes.reduce((sum, ingredient) => sum + counts[ingredient], 0);
}

export function getSortedIngredientCounts(counts: IngredientCounts) {
  return ingredientTypes
    .map((type) => ({
      type,
      count: counts[type],
      label: INGREDIENT_META[type].label,
    }))
    .filter((item) => item.count > 0)
    .sort((a, b) => b.count - a.count);
}
