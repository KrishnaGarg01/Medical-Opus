# Medical Opus — Project Brief

Last updated: 26 December 2026
Status: Approved project direction

## 1. Product Vision

Medical Opus is a doctor-focused Clinical Decision Support System (CDSS).

It helps qualified doctors assess patients by collecting clinical findings,
asking adaptive follow-up questions, identifying danger signs, and presenting
evidence-supported clinical considerations.

It supports clinical decisions. It does not replace doctors, independently
diagnose patients, or prescribe treatment.

The long-term vision is a scalable clinical decision-support platform that
can support multiple presenting complaints and clinical modules.

## 2. Initial Module

The first module will be:

**Adult Acute Febrile Illness Assessment**

Initial intended setting:

- India
- Adult patients (18 years and above)
- Outpatient / primary-care assessment
- Acute fever, provisionally up to 14 days
- English interface
- Synthetic patient data during development

Children, pregnancy and inpatient cases are outside the initial scope.
The precise intended population must be confirmed with a qualified
clinical reviewer before clinical use.

## 3. Initial Eight Conditions

The initial fever module will cover these eight conditions:

1. Dengue
2. Malaria
3. Scrub typhus
4. Enteric fever (Typhi and Paratyphi)
5. Leptospirosis
6. Chikungunya
7. Influenza
8. COVID-19

### Implementation sequence

Build progressively:

1. Dengue — first complete end-to-end implementation.
2. Malaria — second.
3. Scrub typhus — third.
4. Remaining five conditions — added after the core workflow is established.

These are planned assessment pathways, not claims of validated diagnostic
performance.

Respiratory and urinary symptoms may be considered where clinically relevant
and supported by evidence. Dedicated pneumonia and UTI modules are deferred.

## 4. Clinical Reasoning Principles

- Use transparent, deterministic clinical rules.
- Use three-valued logic: present, absent and unknown.
- Never interpret unknown information as absent.
- Use published clinical scores only within their validated intended
  populations.
- Do not invent diagnostic probabilities, accuracy figures or risk estimates.
- Do not use an LLM as the clinical reasoning engine.
- Every clinical rule must have a traceable evidence source.
- Display supporting evidence, contradictory evidence and missing findings.
- Explain why each follow-up question is being asked.
- Keep the doctor responsible for the final clinical decision.
- Never present a condition as definitively ruled out merely because
  current findings do not support it.

## 5. Safety and Evidence

- Danger-sign screening takes priority over routine assessment.
- Out-of-scope cases must be identified clearly.
- Clinical content requires qualified medical review.
- Record the source, version and review status of every clinical rule.
- Unreviewed rules must never be presented as clinically approved.
- Use synthetic data only during the prototype stage.
- Never enter identifiable patient information into AI tools.

## 6. Core Product Experience

The interface should support:

1. Doctor-led patient encounter creation.
2. Structured clinical history and findings.
3. Vital-sign recording.
4. Immediate danger-sign screening.
5. Adaptive follow-up questions.
6. Evidence-supported differential considerations.
7. Supporting and contradicting findings.
8. Missing-information indicators.
9. Clinical evidence and source references.
10. Doctor's assessment and decision recording.
11. Versioned assessment history and audit trail.

## 7. Architecture Direction

Build a reusable platform, not eight separately hardcoded applications.

The architecture should separate:

- Frontend and presentation
- API and application services
- Clinical reasoning engine
- Clinical knowledge and rule definitions
- Database and audit history

Clinical conditions and rules should be data/configuration-driven wherever
practical, allowing future modules to be added without rewriting the core
engine.

The frontend must not independently implement clinical reasoning.

## 8. Design Direction

The product should feel like a premium, professional clinical tool.

Design principles:

- Clear information hierarchy
- Excellent typography and readability
- Deliberate whitespace
- Calm, restrained clinical colours
- Evidence-led visualisation
- Fast, predictable interactions
- Accessibility and keyboard support

Avoid:

- Generic AI-dashboard aesthetics
- Excessive rounded cards
- Decorative gradients and glassmorphism
- Unnecessary animations
- Decorative charts without clinical meaning

The preferred visual direction is an annotated clinical case sheet with
an evidence ledger.

## 9. Future Expansion

The architecture should eventually support additional presenting complaints,
including:

- Chest pain
- Breathlessness
- Abdominal pain

New modules must follow the same evidence, safety, review and versioning
standards.

## 10. Development Rules

- Work incrementally, one verified step at a time.
- Do not generate the entire application in one pass.
- Inspect existing files before modifying them.
- Preserve working configuration and existing functionality.
- Explain significant architectural decisions before implementation.
- Avoid unnecessary dependencies.
- Run appropriate checks after meaningful changes.
- Do not fabricate clinical content to make a feature look complete.
- Keep the project maintainable, testable and suitable for future expansion.

## 11. Project Status

The frontend foundation has been initialized using React, TypeScript and Vite,
with Tailwind CSS and the selected UI libraries.

The detailed technical blueprint is maintained separately.

This document records the approved product direction and scope. If a future
technical decision conflicts with these principles, flag the conflict
instead of silently changing the project direction.
