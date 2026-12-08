import Image from "next/image";
import { brandLogo } from "@/lib/brand";
import { cn } from "@/lib/utils";
export default function Logo({
  className,
  markClassName,
  markOnly = false,
}: {
  className?: string;
  markClassName?: string;
  markOnly?: boolean;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2.5 font-semibold tracking-[-0.065em]",
        className,
      )}
    >
      <span className={cn("logo-mark", markClassName)}>
        <Image
          src={brandLogo.src}
          alt=""
          fill
          sizes="(max-width: 768px) 32px, 64px"
          className="object-contain"
        />
      </span>
      {!markOnly && (
        <span>
          closecopy<span className="text-primary">.</span>
        </span>
      )}
    </span>
  );
}
