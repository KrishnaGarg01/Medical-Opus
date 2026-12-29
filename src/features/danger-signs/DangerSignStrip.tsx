
import {
  GlyphAlertTriangle,
  GlyphClipboard,
  GlyphHelp,
  GlyphInfo,
} from "@/components/clinical/ClinicalIcons";

import type {
  Screening,
  DifferentialGate,
  Interview,
} from "@/contracts/assessment";

import { cn } from "@/lib/utils";

interface DangerSignStripProps {
  screening: Screening;
  differentialGate: DifferentialGate;
  interview: Interview;
}

type ScreeningVisualState =
  | "not_started"
  | "incomplete"
  | "none_identified"
  | "undetermined"
  | "danger_present"
  | "not_applied";

const visualConfig = {
  not_started: {
    title: "Danger-sign screening not started",
    icon: GlyphClipboard,
    className:
      "border-dashed border-clinical-control bg-clinical-sheet text-clinical-ink",
  },

  incomplete: {
    title: "Danger-sign screening incomplete",
    icon: GlyphClipboard,
    className:
      "border-dashed border-clinical-control bg-clinical-sheet text-clinical-ink",
  },

  none_identified: {
    title:
      "No danger signs identified among those screened",
    icon: GlyphClipboard,
    className:
      "border-clinical-rule bg-clinical-sunken text-clinical-ink",
  },

  undetermined: {
    title: "Screening outcome undetermined",
    icon: GlyphHelp,
    className:
      "border-clinical-unsure bg-clinical-unsure-tint text-clinical-unsure",
  },

  danger_present: {
    title: "Danger sign identified",
    icon: GlyphAlertTriangle,
    className:
      "border-clinical-alarm-deep bg-clinical-alarm text-clinical-paper",
  },

  not_applied: {
    title: "Danger-sign screening not performed",
    icon: GlyphInfo,
    className:
      "border-clinical-control bg-clinical-paper text-clinical-ink",
  },
} as const;

const applicabilityReasonLabels = {
  outside_population:
    "Outside the screening rule set's intended population.",

  population_undetermined:
    "Screening population eligibility has not been established.",

  no_rule_set_available:
    "No applicable screening rule set is available.",
} as const;

const progressLabels = {
  not_started: "Not started",
  incomplete: "Incomplete",
  complete: "Complete",
} as const;

function getVisualState(
  screening: Screening,
): ScreeningVisualState {
  if (screening.applicability === "not_applied") {
    return "not_applied";
  }

  if (screening.outcome === "danger_sign_present") {
    return "danger_present";
  }

  if (screening.progress === "not_started") {
    return "not_started";
  }

  if (screening.progress === "incomplete") {
    return "incomplete";
  }

  if (screening.outcome === "none_identified") {
    return "none_identified";
  }

  return "undetermined";
}

export function DangerSignStrip({
  screening,
  differentialGate,
  interview,
}: DangerSignStripProps) {
  const visualState = getVisualState(screening);

  const config = visualConfig[visualState];

  const StateIcon = config.icon;

  const presentSigns =
    screening.applicability === "applied"
      ? screening.signs.filter(
          (sign) => sign.state === "present",
        )
      : [];

  const screeningQuestionPending =
    interview.state === "question_pending" &&
    interview.question.purpose === "danger_sign";

  return (
    <section
      aria-labelledby="danger-sign-strip-heading"
      className={cn(
        "border-b px-5 py-3",
        config.className,
      )}
    >
      {/* Screening identity and progress */}

      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2">
        <div className="flex min-w-0 items-start gap-3">
          <span
            className={cn(
              "inline-flex size-7 shrink-0 items-center justify-center rounded-sm",
              visualState === "danger_present"
                ? "bg-clinical-paper/15"
                : visualState === "undetermined"
                  ? "bg-clinical-unsure/10"
                  : "bg-clinical-paper/80 ring-1 ring-clinical-rule/60",
            )}
          >
            <StateIcon
              className="size-4"
            />
          </span>

          <h2
            id="danger-sign-strip-heading"
            className={cn(
              "self-center font-semibold",
              visualState === "danger_present"
                ? "text-lg leading-6"
                : "text-sm leading-5",
            )}
          >
            {config.title}
          </h2>
        </div>

        {screening.applicability === "applied" && (
          <p className={cn(
            "rounded-sm px-2.5 py-0.5 text-xs font-semibold",
            visualState === "danger_present"
              ? "bg-clinical-paper/15 text-clinical-paper"
              : visualState === "undetermined"
                ? "bg-clinical-unsure/10 text-clinical-unsure"
                : "border border-clinical-rule bg-clinical-paper/80 text-clinical-ink-secondary",
          )}>
            Screening progress:{" "}
            {progressLabels[screening.progress]}
          </p>
        )}
      </div>

      {/* Snapshot-supplied screening message */}

      <div className="mt-2 space-y-2 pl-10">
        <p className="text-sm leading-relaxed">
          {screening.message}
        </p>

        {/* Screening applicability */}

        {screening.applicability === "not_applied" && (
          <p className="text-sm">
            {
              applicabilityReasonLabels[
                screening.reason
              ]
            }
          </p>
        )}

        {/* Present danger signs */}

        {visualState === "danger_present" &&
          presentSigns.length > 0 && (
            <ul className="list-disc space-y-1 pl-5 text-sm">
              {presentSigns.map((sign) => (
                <li
                  key={sign.findingId}
                  className="break-words"
                >
                  {sign.label}
                </li>
              ))}
            </ul>
          )}

        {/* Limitation of completed screening */}

        {visualState === "none_identified" && (
          <p className="text-sm">
            This does not exclude other danger signs
            or emergencies.
          </p>
        )}

        {/* Differential assessment gate */}

        {differentialGate.state === "paused" && (
          <p className="text-sm font-semibold">
            {differentialGate.message}
          </p>
        )}

        {differentialGate.state ===
          "resumed_by_doctor" && (
          <p className="text-sm font-medium">
            Differential assessment resumed by the
            doctor. This does not clear recorded
            danger signs.
          </p>
        )}

        {/* Remaining screening questions */}

        {screeningQuestionPending && (
          <p className="text-xs font-medium">
            A danger-sign screening question is
            pending.
          </p>
        )}
      </div>
    </section>
  );
}
