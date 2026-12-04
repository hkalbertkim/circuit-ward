# Repair case curriculum — 2026-12-05 KST

Source channel: [해낮달낮 / Master380](https://www.youtube.com/@Master380/shorts).
Watch catalog discovery: 45 Shorts entries; four clips actually reviewed (full transcript and sampled visuals). The rest are discovery metadata only, not completed analysis.

## Observations and adaptations

| Original video | Watch job / sampling | Observed story | Original game exercise |
|---|---|---|---|
| [Notebook controller replacement](https://www.youtube.com/shorts/pjAOb_davDk) | 03907985d04e413d; 16 ASR segments, 13 sampled frames | Dead notebook, visual/electrical inspection, EC replacement and programming, still no boot in the last frame. Final fault unknown. | Case 14: independently invented dual fault (input path + controller); replacing only the controller cannot pass. Do not claim the real fault was solved. |
| [Notebook power short](https://www.youtube.com/shorts/e-focqDsjhY) | 89351e3b8b554e43; full transcript and 7 sampled frames | Meter mode/probe demonstration, low-resistance path investigated, capacitor identified by creator, boot shown at end. | Case 13: fictional 12 V current-limited rail with leakage; compare equivalent resistance and bus voltage before/after. Omitting required filter is rejected even if DC values pass. |
| [GPU cooling failure](https://www.youtube.com/shorts/FrlGRADFOkI) | 2fdf45ae96ba49fc; full transcript and 7 sampled frames | Boot but load-test failure; fan mount damage; replacement; running benchmark shown. | Case 08: compatible cooling, mounting, board coverage, power and simulated load validation. Donor-fan workaround is a separate user-proposed concept. |
| [Tablet no charging](https://www.youtube.com/shorts/tGPiARCicAM) | 621813e34b6a4c75; full transcript and 6 sampled frames | No charging response after discharge; controller identified/replaced by creator; charging and tablet information screen shown. | Case 15: fictional 5 V isolated training board, healthy standby but missing enable; controller/firmware compatibility and output validation. |

Evidence boundaries: recorded creator statements and edited sample frames are not independent electrical diagnosis, complete bench measurements, or long-term repair validation. Source values and parts are not reproduced as a service manual. No footage, captions, creator likeness, branding, or catchphrase copied into game. Link and credit sources; original fictional scripts and diagrams. Humor from the structure: optimistic seller description, suspect, inexpensive repair, unexpected failure, second investigation, final test. Do not imply all or most real electronics failures occur in power circuits; that claim is not established by this sample.

## Learning mechanics

DC voltage, equivalent resistance, continuity; select red/black probe and tap test points, keep a measurement notebook, use a virtual current-limited supply. Actual model computes readings. Block resistance/continuity and part changes while virtual power is on. A beep is not a universal short diagnosis. Unsupported active IC resistance reads show N/A. No AC mains, stored-energy or battery service instructions, no current-jack simulation. Training threshold 2 ohms is explicitly model-specific. Simulation uses lumped resistance/current limit, ideal regulator/enable, and separate educational thermal assumptions. Not SPICE, physical hardware evidence or device certification.

## Validation and follow-on

63 deterministic engine and notebook tests plus Chromium UI smoke: actual clicks, probes and mode switching, initial fault measurements, lockouts, before/after repair, controller-only failure and recovery, tablet success, desktop/mobile overflow, JS exceptions. All 15 cases have a feasible model solution and an unsafe counterexample. More real-world cases should be imported only after actual video/transcript review; store source URL, job ID, observation vs inference, original lesson, simulator coverage and tests. Expand by fault families rather than copying multiple near-identical repairs.
