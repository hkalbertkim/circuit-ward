# Circuit Ward — The Night Shift

**Fix fictional broken electronics. Measure first, choose compatible salvage, and prove that the repair works.**

Circuit Ward is a browser repair puzzle with 15 cases, a virtual multimeter, a limited repair budget, and deterministic electrical and thermal models. The game runs entirely in the browser without a login.

[Play Circuit Ward](https://hkalbertkim.github.io/circuit-ward/) · [Power detective challenge](https://hkalbertkim.github.io/circuit-ward/?case=13) · [Judge mode](https://hkalbertkim.github.io/circuit-ward/?case=13&judge=1) · [Watch actual gameplay - Aiden narration (2:11)](https://youtu.be/G7m4aifvU-0)

> Public GitHub Pages hosting was verified on 2026-12-05. The browser game does not require sign-in.

<br />

## How to play

- [Start a repair](#start-a-repair) — choose a case, inspect the failure and select parts.
- [Power detective](#power-detective) — measure the original board and compare the repaired result.
- [Verify the model](#verify-the-model) — reproduce the tests and inspect the equations.
- [Built with Kiro](#built-with-kiro) — read the actual generated proposal and our corrections.
- [Scope and license](#scope-and-license) — understand the educational limits.

<br />

## Start a repair

Read the repair ticket, select a compatible part for each slot, and run diagnostics. A repaired device must satisfy its model's limits and the repair budget. A lucky guess is not a measurement. Power cases reward you for recording matched before/after readings.

<br />

## Power detective

Open Case 13, **The Case of the Missing Rail**. With the virtual power disconnected, measure BUS to GND in resistance mode. In DC voltage mode, inspect the powered fictional board. Select the compatible rail module and remeasure the same points under the same conditions. Run diagnostics. A pass and a changed matched pair earn the evidence badge.

Case 14 needs two independent fixes; replacing the controller alone fails. Case 08 teaches cooling compatibility and load checks. Case 15 introduces a disabled control path.

<br />

## Verify the model

Requirements: Node.js 18+ with ES module support (Node.js 22+ for the browser harness).

```sh
npm test
npm run check
npm start
```

Open the URL printed by the server. All 15 cases have feasible solutions and rejected unsafe combinations. The included tests check deterministic model behavior, meter interlocks and revision-aware before/after evidence. The latest local release check passed 63 deterministic tests and all 15 complete repair flows in Chromium. Browser smoke tests additionally use a local Chromium DevTools session; they require a separately configured endpoint. The current repair and its readings are case-session-only; completed cases and best scores remain in this browser.

- `src/engine.js` — simplified electrical and thermal models.
- `src/power-lab.js` — isolated DC board and virtual meter.
- `src/diagnosis-notebook.js` — historical versus current measurements.
- `tests/` — deterministic tests and optional browser smoke harness.

<br />

## Built with Kiro

Kiro CLI generated a diagnosis notebook specification and implementation proposal. We retained its revision counter and pure state update pattern. Review identified that its initial stale-reading rule would reject every valid before/after pair, so we corrected it, integrated the notebook into the playable meter and verified the correction.

Read the [original Kiro proposal](.kiro/specs/diagnosis-notebook/kiro-proposal.md) and [implementation review](.kiro/specs/diagnosis-notebook/review.md).

<br />

## Scope and license

Circuit Ward is an educational game, not a service manual, real hardware simulator, electrical safety guide or certification. It uses simplified isolated DC and thermal models. It does not provide mains or real battery repair instructions. A changed reading does not identify a failed real-world component. The case narratives are fictional; references to repair videos are inspiration, not reproduced footage or proof of real-device repairs.

[Repair-case research and curriculum](docs/REPAIR_CASES.md).

Code: [MIT](LICENSE).
