# Project conventions

## Find existing conventions

1. Identify the repository root, applicable instructions, and explicit task permissions. Follow an instruction's pointer to a project contract if one exists; a separate contract file is optional.
2. Resolve instruction pointers relative to the instruction file. Resolve paths inside a contract relative to the repository root. Absolute paths may identify durable storage outside the repository.
3. Without a contract pointer, inspect existing project instructions, indexed documentation, repository configuration, and documented commands for the relevant conventions. Record which sources apply. Do not require a new setup document or completed readiness flags before useful work can begin.
4. For a designated rules directory, read its index or README and only the examples it identifies. A folder of old specs is not authoritative merely because it exists. If a designated target is absent, the intended format/destination remains unknown, or applicable instructions conflict, ask for the missing decision instead of silently substituting an unrelated convention.

No fixed contract filename, spec heading layout, or output directory is required.

## Establish facts when they are needed

| Operation | What must be known |
| --- | --- |
| Specification | Intended rules/format, output destination, naming, validation if any, and permission for tracker writes |
| Verification | Existing tests, startup and UI entry points, allowed environment and test data, isolation, available tools, and artifact storage |
| Publication | Confirmed target and base/source selection, task-branch push permission, approved working uploader, actual evidence/access, and request conventions |

`to-spec` needs the specification decisions, not a completed project-setup file. `full-stop` can begin authorized implementation and local verification using existing documented procedures while upload configuration is unresolved. If safe verification itself is blocked, checkpoint and report it. Before publication, `file-pr` still requires actual verification/review evidence, a confirmed destination and uploader, and the necessary permissions. Missing metadata is not a failed capability, and a readiness label is not proof that a capability works.

Existing instructions and explicit user permissions still apply. A contract records conventions, not additional authority. Tracker writes, dependency installation, external hosting, production access, and credential changes are not implied by a template. Store secret references, never credentials.

## Specification behavior

Use the project's document shape and destination, including local documents or an authorized tracker. Synthesize the settled discussion without inventing product decisions. Check that agreed constraints, scope, and observable acceptance conditions survive the conversion, regardless of headings. Flag unresolved decisions instead of answering them on the user's behalf.

Run the project's spec validator if one exists and is permitted. Otherwise review against its documented rules and name that check accurately. Do not invent a validator, tracker labels, glossary updates, or ADRs. Stop after saving/publishing the spec; implementation requires the user's next invocation.
