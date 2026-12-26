"use client";

import { motion, type HTMLMotionProps } from "motion/react";
import clsx from "clsx";
import { outlined } from "@/components/ui/controls";
import { spring } from "@/lib/motion";

type Variant = "primary" | "secondary" | "ghost" | "link";
type Size = "md" | "lg";

const variants: Record<Variant, string> = {
  primary: "bg-accent text-accent-ink hover:brightness-[0.97] hover:shadow-[0_8px_20px_rgba(75,42,156,0.28)]",
  secondary: outlined,
  ghost: "bg-transparent text-ink-600 hover:bg-chip",
  link: "bg-transparent text-accent-strong underline-offset-4 hover:underline",
};
const sizes: Record<Size, string> = {
  md: "h-12 px-5 text-[17px]",
  lg: "h-14 px-6 text-[17px]",
};

export function Button({
  variant = "primary",
  size = "md",
  className,
  ...props
}: HTMLMotionProps<"button"> & { variant?: Variant; size?: Size }) {
  return (
    <motion.button
      whileHover={{ y: -1 }}
      whileTap={{ scale: 0.97, y: 0 }}
      transition={spring}
      className={clsx(
        "inline-flex items-center justify-center gap-2 rounded-full font-semibold transition-[background-color,box-shadow,filter,color] duration-200 disabled:opacity-50 disabled:pointer-events-none",
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    />
  );
}
