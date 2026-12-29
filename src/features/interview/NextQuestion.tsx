
import { useState } from "react";
import type {
  AssessmentSnapshot,
  EncounterCommand,
  InterviewQuestion,
} from "@/contracts/assessment";

interface NextQuestionProps {
  snapshot: AssessmentSnapshot;
  onCommand?: (command: EncounterCommand) => Promise<void>;
  commandBusy?: boolean;
}

type AnswerCommand = Extract<
  EncounterCommand,
  { type: "answer_question" }
>;

type QuestionAnswer = AnswerCommand["answer"];

const purposeLabels: Record<
  InterviewQuestion["purpose"],
  string
> = {
  scope: "Scope assessment",
  danger_sign: "Danger-sign screening",
  differential: "Differential assessment",
};

const interviewStateLabels = {
  paused: "Interview paused",
  no_further_questions: "No further questions",
  unavailable: "Interview unavailable",
} as const;

function QuestionForm({
  snapshot,
  question,
  onCommand,
  commandBusy,
}: {
  snapshot: AssessmentSnapshot;
  question: InterviewQuestion;
  onCommand?: (command: EncounterCommand) => Promise<void>;
  commandBusy?: boolean;
}) {
  const [answer, setAnswer] =
    useState<QuestionAnswer | null>(null);

  const [numericInput, setNumericInput] = useState("");
  const [preview, setPreview] =
    useState<AnswerCommand | null>(null);

  const numericValue = Number(numericInput);

  const validNumber =
    question.input.type === "number" &&
    numericInput.trim() !== "" &&
    Number.isFinite(numericValue) &&
    numericValue >= question.input.min &&
    numericValue <= question.input.max;

  const selectedAnswer: QuestionAnswer | null =
    question.input.type === "number" &&
    answer?.type !== "unknown"
      ? validNumber
        ? { type: "number", value: numericValue }
        : null
      : answer;

  const optionClass = (selected: boolean, isUnknown = false) =>
    `flex min-h-12 w-full cursor-pointer items-center
    gap-3 rounded-sm border px-4 py-3 text-left
    text-sm font-medium ${
      selected
        ? isUnknown
          ? "border-clinical-unsure bg-clinical-unsure-tint text-clinical-unsure"
          : "border-clinical-action bg-clinical-selected text-clinical-ink"
        : isUnknown
          ? "border-dashed border-clinical-control bg-clinical-paper text-clinical-ink-secondary hover:border-clinical-unsure hover:bg-clinical-unsure-tint/45"
          : "border-clinical-control bg-clinical-paper hover:border-clinical-action hover:bg-clinical-sheet"
    }`;

  function previewAnswer(value: QuestionAnswer) {
    if (commandBusy || (value.type === "skip" && !question.skippable)) {
      return;
    }

    const command: AnswerCommand = {
      type: "answer_question",
      encounterId: snapshot.encounterId,
      basedOnRevision: snapshot.revision,
      questionId: question.questionId,
      answer: value,
    };

    if (onCommand) {
      void onCommand(command);
    } else {
      setPreview(command);
    }
  }

  return (
    <form
      className="min-w-0 space-y-6"
      onSubmit={(event) => {
        event.preventDefault();

        if (selectedAnswer) {
          previewAnswer(selectedAnswer);
        }
      }}
    >
      {/* Question purpose and prompt */}
      <div className="space-y-3">
        <p className="inline-flex rounded bg-clinical-selected px-2.5 py-0.5 text-[0.7rem] font-semibold uppercase tracking-wider text-clinical-action">
          {purposeLabels[question.purpose]}
        </p>

        <h3
          id="current-question-prompt"
          className="break-words font-serif text-[1.4375rem] font-semibold leading-8 tracking-tight text-clinical-ink"
        >
          {question.prompt}
        </h3>
      </div>

      {/* Explanation supplied by the snapshot */}
      <div className="space-y-1.5 rounded-sm border border-clinical-rule bg-clinical-sheet px-4 py-3">
        <p className="text-[0.7rem] font-semibold uppercase tracking-wider text-clinical-ink-secondary">
          Why this question?
        </p>

        <p className="clinical-note">
          {question.rationale}
        </p>
      </div>

      {/* Answer controls */}
      <fieldset
        aria-labelledby="current-question-prompt"
        disabled={commandBusy}
        className="min-w-0 space-y-3"
      >
        <legend className="sr-only">
          Select or enter an answer
        </legend>

        {question.input.type === "choice" ? (
          question.input.options.map((option) => {
            const selected =
              answer?.type === "option" &&
              answer.optionId === option.optionId;

            return (
              <label
                key={option.optionId}
                className={optionClass(selected)}
              >
                <input
                  type="radio"
                  name="clinical-answer"
                  checked={selected}
                  className="size-4 shrink-0 accent-clinical-action"
                  onChange={() => {
                    setAnswer({
                      type: "option",
                      optionId: option.optionId,
                    });
                    setPreview(null);
                  }}
                />

                <span>{option.label}</span>
              </label>
            );
          })
        ) : (
          <div className="space-y-2">
            <label
              htmlFor="clinical-numeric-answer"
              className="text-sm font-medium"
            >
              Enter measurement
            </label>

            <div className="flex items-center gap-3">
              <input
                id="clinical-numeric-answer"
                type="text"
                inputMode="decimal"
                autoComplete="off"
                value={numericInput}
                aria-describedby="numeric-input-limits"
                aria-invalid={
                  numericInput.trim() !== "" &&
                  !validNumber
                }
                onChange={(event) => {
                  setNumericInput(event.target.value);
                  setAnswer(null);
                  setPreview(null);
                }}
                className="clinical-numeric min-h-12 min-w-0 flex-1 rounded-sm border border-clinical-control bg-clinical-paper px-3 text-base"
              />

              <span className="text-sm text-clinical-ink-secondary">
                {question.input.unit}
              </span>
            </div>

            <p
              id="numeric-input-limits"
              className="text-xs text-clinical-ink-secondary"
            >
              Accepted input range: {question.input.min}–
              {question.input.max} {question.input.unit}.
              These are technical input limits.
            </p>

            {numericInput.trim() !== "" &&
              !validNumber && (
                <p
                  role="alert"
                  className="text-sm font-medium text-clinical-ink"
                >
                  Enter a valid number within the
                  accepted input range.
                </p>
              )}
          </div>
        )}

        {/* Unknown must always remain available */}
        <label
          className={optionClass(
            answer?.type === "unknown",
            true,
          )}
        >
          <input
            type="radio"
            name="clinical-answer"
            checked={answer?.type === "unknown"}
            className="size-4 shrink-0 accent-clinical-action"
            onChange={() => {
              setAnswer({ type: "unknown" });
              setNumericInput("");
              setPreview(null);
            }}
          />

          <span>Unknown</span>
        </label>
      </fieldset>

      {/* Preview actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        {question.skippable && (
          <button
            type="button"
            disabled={commandBusy}
            onClick={() => {
              setAnswer(null);
              setNumericInput("");
              previewAnswer({ type: "skip" });
            }}
            className="min-h-12 px-2 text-sm font-medium text-clinical-ink-secondary underline underline-offset-4"
          >
            Skip for now
          </button>
        )}

        <button
          type="submit"
          disabled={!selectedAnswer || commandBusy}
          className="ml-auto min-h-11 rounded-sm bg-clinical-action px-5 py-2.5 text-sm font-semibold text-clinical-paper hover:bg-clinical-action-hover disabled:cursor-not-allowed disabled:opacity-50"
        >
          {commandBusy ? "Saving…" : onCommand ? "Record answer" : "Preview answer"}
        </button>
      </div>

      {/* Typed command preview */}
      {preview && (
        <section
          aria-labelledby="command-preview-heading"
          className="space-y-3 border border-clinical-rule bg-clinical-sheet p-4"
        >
          <h4
            id="command-preview-heading"
            className="text-sm font-semibold"
          >
            Encounter command preview
          </h4>

          <p
            role="status"
            className="text-xs leading-relaxed text-clinical-ink-secondary"
          >
            Command generated locally. No answer has
            been recorded and the assessment has not
            changed.
          </p>

          <pre className="overflow-x-auto whitespace-pre-wrap break-all text-xs leading-relaxed">
            {JSON.stringify(preview, null, 2)}
          </pre>

          <button
            type="button"
            onClick={() => setPreview(null)}
            className="min-h-8 text-xs font-medium underline underline-offset-4"
          >
            Clear preview
          </button>
        </section>
      )}

      <p className="border-t border-clinical-rule pt-4 text-xs leading-relaxed text-clinical-ink-muted">
        {onCommand
          ? "Connected synthetic demonstration. Answers are saved to the local database and evaluated using fictional rules only."
          : "Development scenario. Answers only preview commands and are never saved."}
      </p>
    </form>
  );
}

export function NextQuestion({
  snapshot,
  onCommand,
  commandBusy,
}: NextQuestionProps) {
  const { interview, differentialGate } = snapshot;

  if (interview.state !== "question_pending") {
    return (
      <section className="space-y-4">
        <h3 className="text-lg font-medium">
          {interviewStateLabels[interview.state]}
        </h3>

        <p className="clinical-note">
          {interview.reason}
        </p>

        <p className="text-xs leading-relaxed text-clinical-ink-muted">
          No answer can be submitted in the current
          interview state. This does not establish
          clinical clearance.
        </p>
      </section>
    );
  }

  const question = interview.question;

  if (
    differentialGate.state === "paused" &&
    question.purpose !== "danger_sign"
  ) {
    return (
      <section className="space-y-3">
        <h3 className="text-lg font-medium">
          Interview paused
        </h3>

        <p className="clinical-note">
          {differentialGate.message}
        </p>

        <p className="text-xs text-clinical-ink-secondary">
          Non-screening questions are unavailable
          while differential assessment is paused.
        </p>
      </section>
    );
  }

  return (
    <div className="space-y-4">
      {differentialGate.state === "paused" && (
        <div className="rounded-sm border border-clinical-alarm bg-clinical-alarm-tint px-4 py-3">
          <p className="text-sm font-medium text-clinical-alarm-deep">
            Differential assessment paused
          </p>

          <p className="mt-1 text-xs text-clinical-ink-secondary">
            Danger-sign screening can continue.
          </p>
        </div>
      )}

      <QuestionForm
        key={`${snapshot.encounterId}:${snapshot.revision}:${question.questionId}`}
        snapshot={snapshot}
        question={question}
        onCommand={onCommand}
        commandBusy={commandBusy}
      />
    </div>
  );
}
