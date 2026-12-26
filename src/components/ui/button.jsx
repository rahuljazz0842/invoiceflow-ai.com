import { Slot } from "@radix-ui/react-slot";
import { cva } from "class-variance-authority";
import { cn } from "../../utils";

// Compact buttons: solid light-blue primary, white outline, and a soft tinted "lime" variant.
const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 rounded-md px-4 py-2 text-[13px] font-semibold whitespace-nowrap transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-55 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1ea8e7]",
  { variants: { variant: {
    default: "bg-[#1ea8e7] text-white hover:bg-[#1690c8]",
    lime: "bg-[#e4f4fc] text-[#1ea8e7] hover:bg-[#d2edfa]",
    outline: "border border-[#e6e6e6] bg-white text-[#4e4e4e] hover:border-[#1ea8e7] hover:text-[#1ea8e7]",
  } }, defaultVariants: { variant: "default" } },
);

export function Button({ asChild = false, variant, className, ...props }) {
  const Component = asChild ? Slot : "button";
  return <Component className={cn(buttonVariants({ variant }), className)} {...props} />;
}
