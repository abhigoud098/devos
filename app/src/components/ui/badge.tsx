import * as React from "react";
import { cn } from "@/utils/utils";

export function Badge({
  className,
  ...props
}: React.HTMLAttributes<HTMLSpanElement>) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11.5px] font-medium",
        className
      )}
      {...props}
    />
  );
}
