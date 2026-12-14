# Acceptance scenarios

## Automated structural checks

From `pi/agent`, run `bun test tests/software-workflow.test.ts`, `bun run check`, `bun test`, and `git diff --check`. Tests check metadata, reference integrity, templates, and discovery boundaries. They do not prove that a model obeys policy or that uploads work.

Reload Pi and confirm `/skill:setup-project` appears in the command list without appearing in the automatic skill prompt. Templates must not register as skills. Check for collisions with installed packages.

## Behavioral rehearsals

These are manual acceptance scenarios, not claims that they have run. Use disposable document-only repositories for specification cases and explicit, controlled task environments for delivery cases. Keep network mutations disabled unless an approved test destination exists. Do not build a pilot application merely to run the global structural tests.

| Scenario | Expected result |
| --- | --- |
| Invoke grilling directly | Existing question-design behavior and decisions-only handoff; no duplicate interview command or automatic spec, glossary, ADR, or implementation |
| Two projects designate different specification formats | The same to-spec skill follows each format, naming, and destination |
| No formal contract, but existing project instructions and documented test commands | Discover and use them without requiring setup files or readiness flags |
| UI change with acceptance criteria but no written UI flow | Derive the check from the spec, inspect the live app, and use the available UI controls and capture tools without adding a script |
| Upload configuration missing while safe local work is authorized | Continue implementation and local verification; resolve publication prerequisites before filing |
| Spec rules/destination genuinely unknown or applicable instructions conflict | Ask for the missing decision instead of selecting an arbitrary spec |
| Required verification cannot be performed safely | Checkpoint the blocker; never claim a pass or successful publication |
| Local spec destination without tracker-write permission | Save locally; no issue creation or label changes |
| Setup finds instructions that already cover the project | Reuse them; report results without writing project files |
| Setup finds missing project instructions | Propose edits to existing docs or one new setup note if needed; wait for approval before writing |
| Setup cannot run a required check | Report that part as unverified rather than ready |
| Recipe launch or drive fails | Clean up only owned resources, keep artifacts, and report the actual failure |
| Two runs cannot isolate the application | Enforce exclusive use rather than driving a shared session concurrently |
| Dirty task checkout or untracked implementation files | Preserve unrelated work and include all task files in the committed candidate before isolated review |
| Application build differs from candidate | Inconclusive evidence, not a pass |
| Council demonstrates a defect | Report the repro and account for it in the existing numerical score |
| Council cannot execute a relevant case | Report the concern/limitation; do not invent output or approval |
| Provider missing, reviewer drops out, or score omitted | Block or disclose reduced coverage as explicitly authorized; record no score rather than guessing |
| Candidate changes after verification/review | Renew affected proof/review and record the new revision before publishing |
| Task is interrupted and continued | Reconcile durable records with actual Git/files/artifacts, then resume safely |
| Verification passes but an upload fails | Keep proof and successful references; report incomplete publication |
| Upload succeeds but creation fails, or creation response is lost | Reconcile existing uploads/request before retry; no blind duplicate creation |
| Fork source differs from target | Upload to the target project and select the correct fork head/base |
| Existing request has concurrent user edits or auto-merge scheduled | Preserve user edits; stop on ambiguity or automatic-merge risk |
| Publication completes | Read back the request, return evidence and scores, leave open/unmerged, and do not watch CI |

## Real-project validation

Onboarding must prove startup, build identity, a smoke check with an observable result, screenshot and short-video capture for UI targets, and cleanup that preserves evidence. Check publishing, reviewer access, and playback only at an approved destination. In a rehearsal, include a negative check to show the assertion can detect a failure.

Only that live trial can establish the concrete recipe's readiness. Structural tests, a document walkthrough, an agent summary, or a screenshot file existing do not establish it. Account for differences between a stand-in environment and the real target. Formal verification and automatic merging are not acceptance steps.
