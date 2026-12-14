# Task fehap-nubo-inbox-105ccd44b3

- User authorized a small README change to trigger backend CI, dev feature flag config and opening an MR. No live apply or merge.
- Rollout guide: `features_context/nubo_programs_activity_notifications/rollout.md`; Inbox enabled, push unchanged pending sign-off.
- Repository: `gitlab.alakin-dev.com/tech2heal/alakine-dashboard/fehap`. Branch `feat/enable-nubo-notifications` targets `main`.
- Base: `125a45f6d189925837aea60a7eb6fabf2ecfb57b`
- Candidate: `105ccd44b3880f4dd9b7f65d704109a7a8711bca`
- Evidence: `evidence.json`. No media or uploads apply to this diff.
- Local checks passed. Candidate committed with only the two intended files.
- Preflight confirmed project 38, default branch main and no existing MR for this source/target.
- Council round 1: Claude Opus 5.5 / Claude Code scored 8.5/10. No publication blocker. The MR body must note that CI does not apply the config, and that Fehap migration `4d2c69f07b13` and the initial flags-off dev deploy should be confirmed before applying. GPT-6.2 Sol / pi scored 9/10, no publication blocker. Negative controls confirmed the Terraform-only change does not trigger backend tests. Gemini 4 Neon High / Antigravity scored 9/10, no blocker. Its review identified the documented ECR build limitation for feature branches and the normal migration/redeploy on merge. Both are recorded in the MR body.
- Published and linked [MR !1501](https://gitlab.alakin-dev.com/tech2heal/alakine-dashboard/fehap/-/merge_requests/1501). Remote readback confirmed the tested SHA, `main` target, open state and auto-merge off. GitLab created `backend:test:fehap` as job 123903 and reported the checks pending. Nothing was applied to dev.
- Follow-up at the user's request: replaced the README sentence with a checkbox toggle only. Verified the README is byte-for-byte identical to base except `- [x]` became `- [ ]`, and Terraform is unchanged from the reviewed revision. `git diff --check` passed. No repeat Council review for this README-only follow-up. Pushed `a8572d588d8895bb97a1b745bb12e51e8265888b`; MR readback confirmed the new head and queued backend job 123918.
