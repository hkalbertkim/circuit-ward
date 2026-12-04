<!-- Original Kiro CLI-generated specification, reviewed before use. See review.md for corrections. -->
# SPEC: Diagnosis Notebook — Circuit Ward
# Version: 1.0  |  Date: 2026-12-05  |  Status: READY FOR IMPLEMENTATION

## 1. Purpose
Add an evidence-based diagnosis mechanic that tracks measurements a player takes
before and after part replacements, determines whether that evidence is sufficient
to reach a valid diagnosis, and prevents "guess and win" by requiring coherent,
temporally valid data.

## 2. Constraints (from AGENTS.md)
- Fictional isolated DC models only. No real-hardware or certification claims.
- Pure deterministic calculations; educational simplified models.
- Low resistance on its own is NOT treated as proof of a specific real fault.
- No network calls, no personal data, no publication.
- Must not break existing game logic in power-lab.js.
- Node-testable; all logic in a pure ES module with no DOM dependency.

## 3. Definitions

### 3.1 Measurement
A snapshot taken by the player at a specific circuit node at a specific moment:
  { id, nodeId, quantity, value, unit, takenAt, partRevision }

- quantity: "voltage" | "current" | "resistance" | "continuity"
- takenAt: monotonic integer tick (game clock, not wall time)
- partRevision: integer that increments every time any part in the circuit is
  replaced. Used to detect staleness.

### 3.2 Part Replacement Event
{ replacedAt, oldPartId, newPartId, revisionAfter }
Recorded by the game whenever the player swaps a component.

### 3.3 Measurement Validity
A measurement is STALE if partRevision < current circuit partRevision.
A measurement is CURRENT if partRevision === current circuit partRevision.

### 3.4 Diagnosis Claim
The player's assertion: "Component X has fault Y."
  { componentId, faultType }
  faultType: "open" | "short" | "degraded" | "none"

### 3.5 Evidence Sufficiency
A diagnosis is SUFFICIENT when:
  (a) At least one CURRENT measurement directly on (or immediately adjacent to)
      the claimed component exists.
  (b) At least one CURRENT measurement taken BEFORE the claimed repair exists
      (pre-repair baseline, same partRevision chain context — see §4.2).
  (c) At least one CURRENT measurement taken AFTER the last part replacement
      involving the claimed component exists.
  (d) No measurement used as evidence is STALE.
  (e) The measurements are internally consistent with the fictional DC model
      (no contradicting readings on the same node in the same revision).

### 3.6 What evidence does NOT prove
- A resistance reading of 0 Ω proves only: low DC resistance on that node pair.
  It does NOT alone identify the fault type or the responsible component.
- A voltage of 0 V proves only: no potential difference at that point under those
  conditions.
- Multi-cause ambiguity: if multiple components share a measurement node, the
  notebook flags AMBIGUOUS rather than CONFIRMED.

## 4. Data Model

### 4.1 Notebook (mutable game state, serialisable)
{
  measurements: Measurement[],       // append-only log
  replacements: Replacement[],       // append-only log
  currentRevision: integer,          // incremented on every replacement
  claims: DiagnosisClaim[]           // player assertions
}

### 4.2 Pre-Repair / Post-Repair Classification
Given a claim on componentId C with the last replacement involving C at tick T_rep:
  - Pre-repair measurements: takenAt < T_rep  AND  partRevision is the
    revision BEFORE that replacement (i.e., revisionAfter - 1).
  - Post-repair measurements: takenAt > T_rep  AND  partRevision === currentRevision.
  - In-flux measurements: takenAt === T_rep — excluded from evidence.

## 5. Verdict Enumeration
"CONFIRMED"   – sufficient evidence, internally consistent, unambiguous node.
"AMBIGUOUS"   – sufficient measurements but node shared by multiple components.
"INSUFFICIENT"– fewer than the required pre or post measurements.
"STALE"       – at least one measurement used is from a superseded revision.
"CONTRADICTED"– measurements within the same revision conflict (DC model check).
"NO_CLAIM"    – player has not asserted a diagnosis yet.

## 6. DC Model Consistency Rules (fictional, simplified)
Applied per revision snapshot, per node pair:
  R1. voltage and current must have the same sign (or both zero) on a passive node.
  R2. If resistance < SHORT_THRESHOLD and voltage ≠ 0 across that node pair,
      the readings are contradicted (a true short would collapse voltage).
  R3. If resistance > OPEN_THRESHOLD and current > OPEN_CURRENT_THRESHOLD,
      the readings are contradicted (an open would stop current flow).
  R4. Continuity = true implies resistance < CONTINUITY_MAX_OHMS; false implies
      resistance > CONTINUITY_MIN_OPEN_OHMS. Conflict if both measured and mismatch.
Constants are game-tunable; defaults in §8.

## 7. API (ES module exports)

createNotebook()                        → Notebook
recordMeasurement(nb, m)                → Notebook   (pure, returns new copy)
recordReplacement(nb, r)                → Notebook   (pure, increments revision)
addClaim(nb, claim)                     → Notebook   (pure)
classifyMeasurements(nb, componentId)   → { pre: M[], post: M[], stale: M[] }
assessEvidence(nb, componentId, model)  → EvidenceReport
  EvidenceReport: {
    verdict: Verdict,
    preCount: int, postCount: int, staleCount: int,
    ambiguousNodes: string[],
    contradictions: Contradiction[],
    notes: string[]
  }
validateNotebook(nb)                    → { valid: boolean, errors: string[] }

## 8. Tunable Constants (exported for test override)
SHORT_THRESHOLD        = 0.5     // Ω — below this, treat as short for rule R2
OPEN_THRESHOLD         = 1e6     // Ω — above this, treat as open for rule R3
OPEN_CURRENT_THRESHOLD = 1e-6    // A — current above this contradicts open
CONTINUITY_MAX_OHMS    = 10      // Ω — continuity=true requires R ≤ this
CONTINUITY_MIN_OPEN_OHMS = 1000  // Ω — continuity=false requires R ≥ this
MIN_PRE_MEASUREMENTS   = 1
MIN_POST_MEASUREMENTS  = 1

## 9. Integration Notes
- power-lab.js should call recordReplacement() whenever a component is swapped.
- The measurement UI should call recordMeasurement() on every probe action.
- assessEvidence() is called when the player submits a diagnosis claim.
- Notebook state is serialised into existing game save format; no schema change
  needed beyond adding a "diagnosisNotebook" key to the save object.
- All functions are pure (return new objects); game state management owns mutation.

## 10. Task List (implementation order)
  T1. Create src/diagnosis-notebook.js — this spec §7 fully.
  T2. Create tests/diagnosis-notebook.test.js — cases below §11.
  T3. Wire recordReplacement() into power-lab.js component-swap path.
  T4. Wire recordMeasurement() into UI probe handlers.
  T5. Render EvidenceReport in mission debrief panel.
  T6. Gate mission success on verdict === "CONFIRMED" (or allow "AMBIGUOUS" with
      a warning, per game-design decision).

## 11. Required Test Cases
  TC-01  Empty notebook → verdict NO_CLAIM.
  TC-02  Claim with no measurements → INSUFFICIENT.
  TC-03  Only post measurements, no pre → INSUFFICIENT.
  TC-04  Only pre measurements, no post → INSUFFICIENT.
  TC-05  One pre + one post, same revision, consistent → CONFIRMED.
  TC-06  Post measurement is stale (old revision) → STALE.
  TC-07  Pre measurement is stale → STALE.
  TC-08  Contradicting R and V on same node same revision → CONTRADICTED.
  TC-09  Contradicting continuity and resistance → CONTRADICTED.
  TC-10  Node shared by two components, both claimed → AMBIGUOUS.
  TC-11  Low R (< SHORT_THRESHOLD) alone does NOT set verdict = CONFIRMED.
  TC-12  Zero voltage alone does NOT set verdict = CONFIRMED.
  TC-13  recordReplacement increments currentRevision and marks prior msmts stale.
  TC-14  Multiple replacements; only the latest revision's measurements count.
  TC-15  validateNotebook catches negative revision, negative tick, unknown quantity.
