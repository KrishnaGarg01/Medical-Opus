# Rule execution and release governance

## Current implementation

This milestone verifies software logic with invented marker patterns. The three
existing workflows keep separate inputs and outputs.

| Workflow | Inputs | Output |
| --- | --- | --- |
| Educational intake | Saved draft questionnaire and fictional profile | Observations and source mappings, always clinically unassessed |
| Synthetic workspace | Existing sample signs and sample rules | Fictional AssessmentSnapshot v1.3 |
| Development laboratory | Bundled marker patterns and manually selected marker states | Stateless logical trace |

The laboratory has no encounter lookup, patient input, rule upload, database
write or connection to the intake scheduler. The default FastAPI app omits it.
The local Vite demo launcher explicitly enables the routes. This opt-in offers
no authentication or production protection. Keep the server local.

## Expression semantics

[The authoring schema](backend/app/clinical_packs.py) accepts the original
nonempty `allOf` list or a recursive `criteria` group. A group contains an
`operator` (AND or OR) and a nonempty list of leaves or groups. Each leaf
declares one finding ID and an expected present or absent state. Each input
may appear only once per rule, including the separate scope tree. This
conservative grammar rejects duplicates and opposing requirements on the
same input. Numeric thresholds and executable expressions are unsupported.

The [logic kernel](backend/app/rule_evaluator.py) evaluates `appliesWhen`
first. An explicit mismatch returns `not_applicable`. Unresolved scope returns
`indeterminate`. Both skip the rule body. A matched scope permits evaluation
of the criteria. A blocked fixture produces no logical outcome.

| Group | Matched | Not matched | Indeterminate |
| --- | --- | --- | --- |
| AND | All children match | Any child does not match | Otherwise |
| OR | Any child matches | All children do not match | Otherwise |

Unrecorded keys become `not_assessed`. Both that state and `unknown` remain
unresolved even when the expected state is absent. A decisive sibling can
determine a group while other children remain unresolved. The trace visits
every child of each evaluated group in declaration order and then records
the group. Paths such as `criteria.2.1` identify nested nodes. The three
input lists include evaluated scope leaves. Skipped criteria have no entries.
These outcomes describe pattern logic only and have no diagnostic meaning.

## Reproduction and integrity

The lab accepts a fixture ID and a dictionary of declared lab markers.
The server resolves the rule and sources from
[rule-lab.json](backend/knowledge/rule-lab.json). It rechecks the pinned
release on each request. The result contains the effective input states,
rule ID and version, pack version, release ID, release digest, engine version,
source IDs, editions and locators. Replay requires retaining that exact
release and engine build and resubmitting the rule ID and effective inputs.
The laboratory does not persist runs or issue validation reports.

Both bundled releases are checked against separate SHA-256 pins. Duplicate
JSON keys are rejected. The digest covers sorted compact JSON using Python
`json.dumps` with ASCII escaping and no non-finite values. Array order matters.
Whitespace and object key order do not. A failed clinical pin prevents startup.
An invalid lab release returns HTTP 503 without dispatching a rule. Changing
the authored content requires a new version, review of the content diff and
a corresponding change to the expected digest. Preserve historical releases
for replay. A local pin detects changed content but cannot authenticate a
publisher, attest to clinical correctness or prevent someone editing both files.

## Clinical execution remains disabled

[DisabledClinicalProvider](backend/app/rule_evaluator.py) is the only concrete
clinical provider. It rejects missing or unapproved rules and also refuses
metadata-complete releases. There is no activation flag or clinical execution
endpoint. The private expression kernel is a software primitive, not an
authorization interface. Do not bind it directly to intake or clinical rules.

The schema checks pack-local source IDs, declared inputs, reviewer reference,
timezone-aware approval timestamp and report references by review stage.
Grouped approved rules require their own report references and an explicit
applicability group. Legacy `allOf` definitions can inherit pack reports for
schema compatibility only. These fields are assertions. No reviewer identity,
qualification, report contents or clinical performance has been verified.

## Proposed integration prerequisites

A future provider implementing `ClinicalRuleProvider` would require all of
the following before any clinical dispatch.

1. Authenticate an immutable release against an independently managed trust
   store. Bind module, population, setting, exclusions, versions, source
   editions, locators, rule logic and supported engine build to the artifact.
   Reject revoked, expired, unverifiable or mismatched artifacts.
2. Verify qualified clinical reviewers, their authority, the source checks
   and signed approvals for that exact artifact. Resolve every validation
   report against independent records. Fail closed on missing proof.
3. Independently test applicability boundaries, negative cases, missing data,
   conflicting observations, safety screening and regressions. Validate in
   the intended population using a prespecified protocol, independent reference
   standard, representative cases and documented subgroup and error analysis.
   Require a separate release decision, monitoring and rollback plan.
4. Establish a reviewed mapping between recorded observations and rule inputs.
   Confirm scope and danger-sign handling before any routine assessment.
   Preserve uncertainty and skipped observations. A failed prerequisite must
   leave the condition unassessed. A failed rule match cannot rule out a
   disease. Keep the clinician responsible for interpretation and decisions.
5. Record the exact artifact, input revision, applicability, criterion trace
   and authorization evidence in an auditable assessment transaction. Use
   an explicit adapter to the assessment contract. Continue to isolate
   educational and fictional data from any future clinical records.

## Proposed hybrid reasoning

A possible future design would combine deterministic scope and safety rules,
source-linked evidence mapping and a separately validated statistical model.
The model could only operate in its validated population and could never
override safety gates. Any future probability display would require a defined
outcome and time horizon, independent training, calibration and evaluation
datasets, leakage checks, external validation, subgroup calibration and
uncertainty analysis, and monitoring for prevalence change and drift.
Withhold probability output when those conditions are unmet. No clinical
model, calibrated probability, diagnostic ranking or clinical validation
has been implemented.
