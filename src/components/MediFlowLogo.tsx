import Link from "next/link";
import { HeartPulse } from "lucide-react";

interface MediFlowLogoProps {
  href?: string;
  size?: "sm" | "md";
}

export default function MediFlowLogo({
  href = "/",
  size = "md",
}: MediFlowLogoProps) {
  const iconBoxClasses =
    size === "sm" ? "size-8 rounded-lg" : "size-9 rounded-xl";
  const iconClasses = size === "sm" ? "size-4" : "size-5";
  const textClasses = size === "sm" ? "text-lg" : "text-xl";

  return (
    <Link
      href={href}
      className="inline-flex items-center gap-2.5 font-bold tracking-tight text-slate-900 transition-opacity hover:opacity-90"
    >
      <span
        className={`flex items-center justify-center bg-teal-600 text-white shadow-xs ${iconBoxClasses}`}
      >
        <HeartPulse className={iconClasses} strokeWidth={2.25} aria-hidden="true" />
      </span>
      <span className={textClasses}>
        Medi<span className="text-teal-600">Flow</span>
      </span>
    </Link>
  );
}
