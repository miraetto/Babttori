import type { HTMLAttributes } from "react";
import { cn } from "@/lib/cn";
import styles from "./PixelCard.module.css";

interface PixelCardProps extends HTMLAttributes<HTMLDivElement> {
  padded?: boolean;
  soft?: boolean;
}

export function PixelCard({
  children,
  className,
  padded = true,
  soft = false,
  ...props
}: PixelCardProps) {
  return (
    <div
      className={cn(styles.card, padded && styles.padded, soft && styles.soft, className)}
      {...props}
    >
      {children}
    </div>
  );
}
