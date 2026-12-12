import { Slot } from "@radix-ui/react-slot";
import { cva } from "class-variance-authority";
import { twMerge } from "tailwind-merge";
const variants = cva(
  "inline-flex items-center justify-center gap-2 rounded-lg px-4 min-h-11 font-medium transition-colors disabled:opacity-50",
  {
    variants: {
      variant: {
        default: "bg-ink text-white hover:bg-stone-700",
        outline: "border border-line bg-white hover:bg-stone-100",
        ghost: "hover:bg-stone-100",
        danger: "bg-red-900 text-white",
      },
    },
    defaultVariants: { variant: "default" },
  },
);
export function Button({
  asChild,
  variant,
  className,
  ...props
}: React.ComponentProps<"button"> & {
  asChild?: boolean;
  variant?: "default" | "outline" | "ghost" | "danger";
}) {
  const Component = asChild ? Slot : "button";
  return (
    <Component
      className={twMerge(variants({ variant }), className)}
      {...props}
    />
  );
}
