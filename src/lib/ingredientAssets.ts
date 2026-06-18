import type { IngredientType } from "./types";

// Placeholder art is CSS-driven today. Keep these stable keys when replacing
// shapes with final pixel sprites under /public/assets/ingredients later.
export const INGREDIENT_ASSETS: Record<
  IngredientType,
  {
    cssClass: IngredientType;
    futureAssetPath: string;
  }
> = {
  rice: {
    cssClass: "rice",
    futureAssetPath: "/assets/ingredients/rice.png",
  },
  noodle: {
    cssClass: "noodle",
    futureAssetPath: "/assets/ingredients/noodle.png",
  },
  meat: {
    cssClass: "meat",
    futureAssetPath: "/assets/ingredients/meat.png",
  },
  veggie: {
    cssClass: "veggie",
    futureAssetPath: "/assets/ingredients/veggie.png",
  },
  soup: {
    cssClass: "soup",
    futureAssetPath: "/assets/ingredients/soup.png",
  },
  spicy: {
    cssClass: "spicy",
    futureAssetPath: "/assets/ingredients/spicy.png",
  },
  dessert: {
    cssClass: "dessert",
    futureAssetPath: "/assets/ingredients/dessert.png",
  },
  caffeine: {
    cssClass: "caffeine",
    futureAssetPath: "/assets/ingredients/caffeine.png",
  },
  coin: {
    cssClass: "coin",
    futureAssetPath: "/assets/ingredients/coin.png",
  },
  random: {
    cssClass: "random",
    futureAssetPath: "/assets/ingredients/random.png",
  },
};
