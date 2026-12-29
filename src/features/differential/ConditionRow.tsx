
import { useId, useState } from "react";
import { GlyphChevronDown, GlyphChevronRight } from "@/components/clinical/ClinicalIcons";

import type {
  ConditionAssessment,
  SourceReference,
} from "@/contracts/assessment";

import {
  FindingStateMark,
  type ClinicalMarkState,
} from "@/components/clinical/FindingStateMark";

import { EvidencePanel } from "@/features/evidence/EvidencePanel";

import {
  conditionStatusLabels,
  conditionStatusClasses,
} from "./statusLabels";

interface ConditionRowProps {
  condition: ConditionAssessment;
  sources: SourceReference[];
}

interface EvidenceMarksProps {
  items: {
    findingId: string;
    label: string;
    state: ClinicalMarkState;
  }[];
  label: string;
}

function EvidenceMarks({
  items,
  label,
}: EvidenceMarksProps) {
  const visibleItems =
    items.length > 4 ? items.slice(0, 3) : items;

  const remaining =
    items.length - visibleItems.length;

  return (
    <div className="min-w-0">
      <span className="mb-2 block text-xs font-medium text-clinical-ink-secondary">
        {label}
      </span>

      {items.length === 0 ? (
        <span className="clinical-numeric text-xs text-clinical-ink-muted">
          <span aria-hidden="true">0</span>
          <span className="sr-only">
            No entries supplied
          </span>
        </span>
      ) : (
        <div className="flex flex-wrap items-center gap-1">
          {visibleItems.map((item, index) => (
            <span
              key={`${item.findingId}-${index}`}
              title={item.label}
            >
              <span className="sr-only">
                {item.label}:{" "}
              </span>

              <FindingStateMark
                state={item.state}
                showLabel={false}
                size="md"
              />
            </span>
          ))}

          {remaining > 0 && (
            <span className="text-xs text-clinical-ink-secondary">
              <span aria-hidden="true">
                +{remaining}
              </span>

              <span className="sr-only">
                {remaining} additional entries.
                Expand condition to view all.
              </span>
            </span>
          )}
        </div>
      )}
    </div>
  );
}

export function ConditionRow({
  condition,
  sources,
}: ConditionRowProps) {
  const [expanded, setExpanded] = useState(false);

  const buttonId = useId();
  const panelId = useId();

  return (
    <article className="min-w-0 border-b border-clinical-rule last:border-b-0">

      {/* Condition heading and expansion control */}

      <button
        id={buttonId}
        type="button"
        aria-expanded={expanded}
        aria-controls={panelId}
        onClick={() =>
          setExpanded((previous) => !previous)
        }
        className={`flex min-h-12 w-full items-center gap-3 px-4 py-3.5 text-left ${
          expanded
            ? "bg-clinical-selected/70"
            : "bg-clinical-paper hover:bg-clinical-sheet"
        }`}
      >
        {expanded ? (
          <GlyphChevronDown
            size={16}
            className="shrink-0 text-clinical-action"
          />
        ) : (
          <GlyphChevronRight
            size={16}
            className="shrink-0 text-clinical-ink-secondary"
          />
        )}

        <span className="grid min-w-0 flex-1 grid-cols-1 items-center gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
          <span className="break-words text-sm font-semibold text-clinical-ink">
            {condition.label}
          </span>

          <span
            className={`break-words ${conditionStatusClasses[condition.status]}`}
          >
            {conditionStatusLabels[condition.status]}
          </span>
        </span>
      </button>

      {/* Compact evidence ledger */}

      <div className="grid grid-cols-3 divide-x divide-clinical-rule/70 border-t border-clinical-rule/50 bg-clinical-paper px-4 py-3">
        <div className="pr-3">
          <EvidenceMarks
            label="For"
            items={condition.supporting}
          />
        </div>

        <div className="px-3">
          <EvidenceMarks
            label="Against"
            items={condition.contradicting}
          />
        </div>

        <div className="pl-3">
          <EvidenceMarks
            label="Missing"
            items={condition.missing}
          />
        </div>
      </div>

      {/* Expandable clinical reasoning */}

      <div
        id={panelId}
        role="region"
        aria-labelledby={buttonId}
        hidden={!expanded}
      >
        {expanded && (
          <EvidencePanel
            condition={condition}
            sources={sources}
          />
        )}
      </div>
    </article>
  );
}
