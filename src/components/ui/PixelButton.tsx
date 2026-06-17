import Link from "next/link";
import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/cn";
import styles from "./PixelButton.module.css";

type Variant = "primary" | "secondary" | "quiet" | "dark";

interface SharedProps {
  children: ReactNode;
  className?: string;
  full?: boolean;
  size?: "default" | "small";
  variant?: Variant;
}

export function PixelButton({
  children,
  className,
  full = false,
  size = "default",
  variant = "primary",
  type = "button",
  ...props
}: SharedProps & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      className={cn(
        styles.base,
        styles[variant],
        full && styles.full,
        size === "small" && styles.small,
        className,
      )}
      type={type}
      {...props}
    >
      {children}
    </button>
  );
}

export function PixelLink({
  children,
  className,
  full = false,
  size = "default",
  variant = "primary",
  href,
  ...props
}: SharedProps & AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) {
  return (
    <Link
      className={cn(
        styles.base,
        styles[variant],
        full && styles.full,
        size === "small" && styles.small,
        className,
      )}
      href={href}
      {...props}
    >
      {children}
    </Link>
  );
}
