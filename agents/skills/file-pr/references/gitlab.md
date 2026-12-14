# GitLab publication

Follow [the publisher's request routing and linking rules](../SKILL.md#link-read-back-and-stop). Use authenticated `glab` for the approved evidence upload and for CLI fallback in the confirmed repository. When fetching review discussions, check every page and preserve the full text and resolution status. This procedure does not watch pipelines.

## Preflight

Confirm the target GitLab host and numeric target project ID through read-only project metadata. Resolve the fork's source project, source/target branches, and reviewed commit separately. Uploads belong to the target project, not automatically to the current checkout's origin. Use `glab auth status` for auth failures; never print a token or enable HTTP debug logging around credentials.

The installed CLI at authoring was glab 1.131.0. Check installed help for rejected flags rather than guessing. The stable [Markdown uploads API](https://docs.gitlab.com/api/project_markdown_uploads/) uses multipart file uploads. Do not depend on experimental `glab mr create --attach` behavior.

## Upload approved artifacts

The following commands are examples after the owner has set and checked the quoted variables from repository facts. They are not permission to upload arbitrary files or execute input text. Validate the numeric target ID, confirmed host, and approved artifact before calling:

```sh
glab api --hostname "$host" --method POST "projects/$target_id/uploads" \
  --form "file=@$artifact"
```

Check the exit status and complete JSON response. Require actual `url`, `full_path`, and `markdown` references for the uploaded file; preserve optional upload IDs when returned. GitLab may change the filename. Use returned references, not a guessed URL based on the local name. Persist the artifact hash, target ID/host, returned Markdown, and the full link resolved against that confirmed host in the task manifest immediately.

Relative `/uploads/...` Markdown is meaningful in the target project's description. Do not paste it into a different project's request. Inspect the rendered media type and accessibility according to the project's approved validation procedure. A video link existing is not proof of playback. Size limits, authentication, privacy, and retention depend on the GitLab instance and project.

If upload fails or its result is uncertain, preserve local evidence and successful references. Reconcile an uncertain outcome before retrying; do not repeatedly create uploads on blind retries. Missing access is a blocker. Do not change visibility, token scopes, or project settings to make publication work.

## Create or update the request

Before every creation attempt, query existing requests for the intended source and target, including source project ID for forks. Inspect closed/merged matches too when recovering from an uncertain result. A matching open request should be updated, not duplicated. Resolve ambiguity with the user.

Verify the published source branch is at the reviewed candidate. Use a body file containing the repository's format, evidence references, and Council table. If falling back to the CLI, an already pushed branch can be published without another implicit push:

```sh
glab mr create --repo "$target_url" --source-branch "$source_branch" \
  --target-branch "$target_branch" --title "$title" \
  --description-file "$body_file" --push=false --yes
```

For forks, also supply the confirmed source repository with the installed command's `--head` option. Honor draft status if requested. Never add `--auto-merge`. Titles and descriptions are data passed through arguments/files, not shell source. For CLI fallback on updates, use the GitLab API with a JSON body file. Preserve user content and detect concurrent description edits before writing.

After the publisher's linking step, read back the request using its project-local `iid`, not its global numeric ID. Confirm `web_url`, source/target projects and branches, actual head, state, description, and that it is not scheduled to merge. Inspect the instance's actual automatic-merge fields rather than assuming an absent/renamed field is false.

If readback or media access fails, return the existing MR URL and the exact incomplete step. Do not claim publication succeeded or create another MR to hide a partial failure. Stop after this readback; pipeline monitoring and repository feedback are outside this procedure.
