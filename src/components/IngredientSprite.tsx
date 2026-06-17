import type { CSSProperties } from "react";
import { INGREDIENT_ASSETS } from "@/lib/ingredientAssets";
import { INGREDIENT_META } from "@/lib/ingredients";
import type { IngredientType } from "@/lib/types";
import { cn } from "@/lib/cn";
import styles from "./IngredientSprite.module.css";

interface IngredientSpriteProps {
  ingredient: IngredientType;
  className?: string;
  showLabel?: boolean;
  size?: number;
  style?: CSSProperties;
}

export function IngredientSprite({
  ingredient,
  className,
  showLabel = false,
  size,
  style: styleProp,
}: IngredientSpriteProps) {
  const meta = INGREDIENT_META[ingredient];
  const asset = INGREDIENT_ASSETS[ingredient];
  const sizeStyle = size
    ? ({
        "--sprite-size": `${size}px`,
      } as CSSProperties)
    : undefined;

  return (
    <span
      aria-label={meta.label}
      className={cn(styles.sprite, styles[asset.cssClass], className)}
      style={{ ...styleProp, ...sizeStyle }}
      title={meta.label}
    >
      <span className={styles.core} />
      {showLabel ? <span className={styles.label}>{meta.label}</span> : null}
    </span>
  );
}
