
import type { FindingState } from "@/contracts/assessment";
import { cn } from "@/lib/utils";

export type ClinicalMarkState = FindingState | "measured";

interface FindingStateMarkProps {
  state: ClinicalMarkState;
  showLabel?: boolean;
  size?: "sm" | "md" | "lg";
  className?: string;
}

export const findingStateLabels: Record<ClinicalMarkState, string> = {
  present: "Present",
  absent: "Absent",
  unknown: "Unknown",
  not_assessed: "Not assessed",
  not_applicable: "Not applicable",
  measured: "Measured",
};

const sizeClasses = {
  sm: "size-3.5",
  md: "size-4",
  lg: "size-5",
} as const;

function MarkShape({ state }: { state: ClinicalMarkState }) {
  switch (state) {
    case "present":
      return (
        <rect
          x="4"
          y="4"
          width="16"
          height="16"
          fill="currentColor"
        />
      );

    case "absent":
      return (
        <>
          <rect x="4" y="4" width="16" height="16" />
          <path d="M4 20L20 4" />
        </>
      );

    case "unknown":
      return (
        <>
          <rect x="4" y="4" width="16" height="16" />
          <path d="M9 9C9 5 16 5 15 9C15 11 12 11 12 14" />
          <circle
            cx="12"
            cy="17"
            r="1"
            fill="currentColor"
            stroke="none"
          />
        </>
      );

    case "not_assessed":
      return (
        <rect
          x="4"
          y="4"
          width="16"
          height="16"
          strokeDasharray="3 2"
        />
      );

    case "not_applicable":
      return <path d="M5 12H19" />;

    case "measured":
      return (
        <>
          <rect x="4" y="4" width="16" height="16" />
          <path d="M8 10H16M8 14H16" />
        </>
      );
  }
}

export function FindingStateMark({
  state,
  showLabel = true,
  size = "md",
  className,
}: FindingStateMarkProps) {
  const label = findingStateLabels[state];

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 align-middle",
        state === "unknown"
          ? "text-clinical-unsure"
          : state === "not_assessed" ||
              state === "not_applicable"
            ? "text-clinical-ink-muted"
            : "text-clinical-ink",
        className,
      )}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={cn("shrink-0", sizeClasses[size])}
        aria-hidden="true"
        focusable="false"
      >
        <MarkShape state={state} />
      </svg>

      {showLabel ? (
        <span className="text-xs font-medium">
          {label}
        </span>
      ) : (
        <span className="sr-only">{label}</span>
      )}
    </span>
  );
}
