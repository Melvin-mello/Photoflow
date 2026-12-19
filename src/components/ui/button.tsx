import { forwardRef, type AnchorHTMLAttributes, type ButtonHTMLAttributes, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { cn } from "@/utils/cn";

export type ButtonVariant = "primary" | "gradient" | "secondary" | "outline" | "ghost" | "danger";
export type ButtonSize = "sm" | "md" | "lg" | "icon";

const variants: Record<ButtonVariant, string> = {
  primary: "ui-button-solid bg-brand text-brand-fg",
  gradient: "ui-button-solid bg-brand text-brand-fg",
  secondary: "ui-button-solid bg-ref-yellow text-ref-ink",
  outline: "ui-button-solid bg-surface text-fg",
  ghost: "text-fg hover:bg-ref-green hover:text-ref-ink",
  danger: "ui-button-solid bg-danger text-white dark:text-ref-ink contrast:text-ref-ink",
};
const sizes: Record<ButtonSize, string> = {
  sm: "min-h-10 px-4 py-2 text-xs gap-1.5",
  md: "min-h-[50px] px-5 py-3 text-sm gap-2 sm:px-[25px]",
  lg: "min-h-[60px] px-6 py-4 text-base gap-2 sm:px-[35px]",
  icon: "h-10 w-10 shrink-0 justify-center",
};

export const buttonStyles = (variant: ButtonVariant = "primary", size: ButtonSize = "md", className?: string): string =>
  cn(
    "inline-flex min-w-0 max-w-full items-center justify-center whitespace-normal rounded-full text-center font-sans font-extrabold [overflow-wrap:anywhere]",
    "uppercase tracking-[1.3px] leading-[1.2] transition-colors",
    "disabled:pointer-events-none disabled:opacity-50",
    variants[variant],
    sizes[size],
    className,
  );

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  icon?: ReactNode;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant, size, loading, icon, className, children, disabled, type = "button", ...rest },
  ref,
) {
  return (
    <button ref={ref} type={type} disabled={disabled || loading} className={buttonStyles(variant, size, className)} {...rest}>
      {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : icon}
      {children}
    </button>
  );
});

interface ButtonLinkProps extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> {
  to: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: ReactNode;
  external?: boolean;
}

export function ButtonLink({ to, variant, size, icon, className, children, external, ...rest }: ButtonLinkProps) {
  if (external) {
    return (
      <a href={to} className={buttonStyles(variant, size, className)} rel="noreferrer noopener" target="_blank" {...rest}>
        {icon}
        {children}
      </a>
    );
  }
  return (
    <Link to={to} className={buttonStyles(variant, size, className)} {...rest}>
      {icon}
      {children}
    </Link>
  );
}
