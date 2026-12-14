import { forwardRef, type ButtonHTMLAttributes } from "react";
import { cn } from "@/shared/lib/utils";

type Variant = "primary" | "secondary" | "dark" | "ghost" | "success" | "danger";
type Size = "sm" | "md" | "lg" | "icon";

const variants: Record<Variant, string> = {
  primary: "bg-pink text-white border-line shadow-brut hover:bg-pink-strong",
  secondary: "bg-surface text-ink border-line shadow-brut hover:bg-pink-faint",
  dark: "bg-obsidian text-white border-line shadow-brut-pink hover:bg-[#222] dark:bg-white dark:text-obsidian dark:hover:bg-pink-soft",
  ghost: "border-transparent bg-transparent text-ink shadow-none hover:bg-pink-faint",
  success: "bg-success text-white border-line shadow-brut",
  danger: "bg-danger text-white border-line shadow-brut",
};

const sizes: Record<Size, string> = {
  sm: "h-9 px-3 text-sm rounded-xl",
  md: "h-11 px-5 text-[15px] rounded-2xl",
  lg: "h-14 px-7 text-lg rounded-2xl",
  icon: "h-10 w-10 rounded-xl",
};

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size };

export const buttonClass = (variant: Variant = "primary", size: Size = "md", className?: string) =>
  cn(
    "inline-flex select-none items-center justify-center gap-2 border-2 font-display font-bold transition-[transform,box-shadow,background-color] duration-100",
    "active:translate-x-[3px] active:translate-y-[3px] active:shadow-none",
    "disabled:pointer-events-none disabled:opacity-50",
    variants[variant],
    sizes[size],
    variant === "ghost" && "active:translate-x-0 active:translate-y-0",
    className,
  );

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = "primary", size = "md", className, type = "button", ...props },
  ref,
) {
  return <button ref={ref} type={type} className={buttonClass(variant, size, className)} {...props} />;
});
