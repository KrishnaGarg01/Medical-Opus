
import type { ReactNode } from "react";

import type {
  AssessmentSnapshot,
  Measurement,
  PatientContext,
} from "@/contracts/assessment";

import { FindingStateMark } from "@/components/clinical/FindingStateMark";

interface PatientHeaderProps {
  patient: PatientContext;
  vitals: AssessmentSnapshot["vitals"];
  encounterId: string;
}

interface ContextFieldProps {
  label: string;
  children: ReactNode;
}

const sexLabels: Record<PatientContext["sex"], string> = {
  female: "Female",
  male: "Male",
  other: "Other",
  not_recorded: "Not recorded",
};

function ContextField({
  label,
  children,
}: ContextFieldProps) {
  return (
    <div className="min-w-0">
      <dt className="mb-1 text-xs font-medium text-clinical-ink-muted">
        {label}
      </dt>

      <dd className="break-words">
        {children}
      </dd>
    </div>
  );
}

function RecordedTime({
  recordedAt,
}: {
  recordedAt: string;
}) {
  const date = new Date(recordedAt);

  if (Number.isNaN(date.getTime())) {
    return (
      <span className="text-xs text-clinical-ink-muted">
        Recording time unavailable
      </span>
    );
  }

  const formattedTime = new Intl.DateTimeFormat(
    "en-GB",
    {
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
      timeZone: "UTC",
    },
  ).format(date);

  const formattedDate = new Intl.DateTimeFormat(
    "en-GB",
    {
      day: "2-digit",
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    },
  ).format(date);

  return (
    <time
      dateTime={recordedAt}
      className="block text-xs text-clinical-ink-muted"
    >
      Recorded {formattedDate}, {formattedTime} UTC
    </time>
  );
}

function MeasurementDisplay({
  measurement,
}: {
  measurement: Measurement;
}) {
  if (measurement.state !== "measured") {
    return (
      <FindingStateMark
        state={measurement.state}
        size="md"
      />
    );
  }

  return (
    <div className="space-y-1">
      <div className="flex flex-wrap items-baseline gap-x-1.5">
        <span className="clinical-numeric text-lg font-medium leading-6">
          {measurement.value}
        </span>

        <span className="text-sm text-clinical-ink-secondary">
          {measurement.unit}
        </span>
      </div>

      <RecordedTime
        recordedAt={measurement.recordedAt}
      />
    </div>
  );
}

export function PatientHeader({
  patient,
  vitals,
  encounterId,
}: PatientHeaderProps) {
  return (
    <section
      aria-labelledby="patient-context-heading"
      className="border-b border-clinical-rule bg-clinical-paper px-5 py-3"
    >
      {/* Patient context heading */}

      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2
          id="patient-context-heading"
          className="text-xs font-medium uppercase tracking-wider text-clinical-ink-muted"
        >
          Patient context
        </h2>

        <p className="text-xs text-clinical-ink-secondary">
          Encounter:{" "}
          <span className="font-medium">
            {encounterId}
          </span>
        </p>
      </div>

      {/* Patient identity and clinical context */}

      <dl className="flex flex-wrap items-start gap-x-8 gap-y-4">
        <ContextField label="Patient reference">
          <span className="text-base font-semibold">
            {patient.patientRef}
          </span>
        </ContextField>

        <ContextField label="Age / Sex">
          <span className="clinical-numeric font-medium">
            {patient.ageYears} years
          </span>

          <span className="text-clinical-ink-secondary">
            {" · "}
            {sexLabels[patient.sex]}
          </span>
        </ContextField>

        <ContextField label="Pregnancy">
          <FindingStateMark
            state={patient.pregnancy}
          />
        </ContextField>

        <ContextField label="Immunocompromise">
          <FindingStateMark
            state={patient.immunocompromise}
          />
        </ContextField>

        <ContextField label="Fever duration">
          <MeasurementDisplay
            measurement={patient.feverDuration}
          />
        </ContextField>

        {/* Vital signs in snapshot order */}

        {vitals.map((vital) => (
          <ContextField
            key={vital.vitalId}
            label={vital.label}
          >
            <MeasurementDisplay
              measurement={vital}
            />
          </ContextField>
        ))}
      </dl>

      {vitals.length === 0 && (
        <p className="mt-3 text-xs text-clinical-ink-muted">
          No vital-sign entries available in this
          assessment.
        </p>
      )}
    </section>
  );
}
