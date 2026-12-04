# Narration and glanceability

The developer is already familiar with the solution and needs English speaking support on a second screen. Prefer a hybrid of teleprompter and execution guide, not either extreme.

## Full narration (SAY)
Use for introductions (paraphrase Goal naturally), phase transitions, technical decisions, announcements of upcoming actions, predictions and epilogue. Write short spoken sentences, typically 1–3 brief paragraphs for narration-only cards and 1–2 sentences in mixed cards. Bold a few key concepts or screen anchors. Avoid dense documentation language, generic filler or reading every number. For decisions use problem → alternative → trade-off → choice → consequence. Do not duplicate full narration as talking points unless useful during a separate action.

## Action and code
Place SAY immediately before the action it announces. Explicit What + Where; add Why where not obvious. Use consistent actual screen anchors (e.g. Explorer sidebar on the left, main editor pane, integrated terminal at the bottom, top-left menu bar). Do not assume UI layout if unknown. Keep action cues visually concise. Include menu path or exact command. Respect post-click pacing and approved apps. Avoid unnecessary navigation narration for scrolling.

Split long edits into meaningful microblocks, usually 3–5 lines. Place cues before/during typing or immediately after short typing bursts, then continue. Prefer semantic boundaries; preserve actual solution code and edit anchors. Do not show 20 lines and all explanations at once. One card per microblock is acceptable; group only when the result stays glanceable. Saving can be a small separate card if needed. Use spoken cues throughout typing to avoid silence; a 15–25s typing block is not permission for silence.

## Talking points
Use 1–3 compact, specific English cues per microblock; avoid full paragraphs. Explain intent, invariants and consequences rather than reading syntax. During waits explain the actual process and expected evidence; avoid fabricated success or filler. For longer or uncertain waits, provide relevant additional cues or a plan to investigate actual failure. Never suggest restarting a recording solely for a small typo; follow Notice → Explain → Correct → Verify.

## Verification
Before important commands predict a specific outcome. Show the actual command, waiting cues, expected evidence and a cue to inspect and narrate actual results. Do not pre-script a successful result as a fact. If results differ, explain the discrepancy and resolve within scope. A passing test suite does not prove invariants it does not test.

## Timing and review
Use target duration under 50 minutes by default, official range from platform rules, intro under 2 minutes and epilogue under 4 minutes. Estimate actual typing burden from code and measured pace if available, plus navigation, narration, waits and click pauses. Aim for margin below typing cap. Flag infeasible scope rather than pad or rush. No script can guarantee timing, silence or QC; rehearse with the actual environment. Keep preflight/postflight references separate from recording cards.
