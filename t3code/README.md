# T3 Code Nightly custom frontend

The installed app's own frontend plus our custom UI, in one `dist` folder. No
clone, patch or package install, and nothing keeps running.

    ./build.sh

Then choose **View → Use Custom Frontend…** and select the absolute path to the
`dist` directory beside this README. You only do this once. Only trust a build
you reviewed: custom frontends run with desktop privileges.
**View → Restore Bundled Frontend** switches back.

Run the build again after a Nightly update. The context panel says so when the
app and the build no longer match. An open T3 window reloads after each build.

## Add custom UI

Put the script in `overlay/` and add it to `SCRIPTS` in `overlay/build.mjs`.
Every build goes to the same `dist`.

## Context panel

- `context-panel.js` loads before the app and shares its server connection. It
  asks that server which session a thread uses and reads that session's log.
- `readers.js` turns each provider's log into one common list: Claude, Codex, Pi
  and Antigravity.
- `breakdown.js` works out the costs. Each model request records its exact input
  size, so whatever was added between two requests cost the difference. That
  difference is shared over the new items by length.

The panel starts folded and remembers whether you left it open. Click a group to
see its items, then click its row or press Escape to go back.

Reading the numbers:

- **Files** covers read tools and shell commands that only print one named file,
  such as `cat a.ts` or `sed -n '1,80p' a.ts`. Anything more is a tool call.
  Codex usually bundles several commands, so its Files figure stays small.
- **Skills** lists each skill twice if it was used: `council` is the name and
  description every agent loads up front, `council (loaded)` is its full text.
  Antigravity does not log its skill list, so only loaded skills show there.
- **Unattributed** is growth the log does not explain.
- Antigravity's log leaves out its system prompt and tools, so they share one
  line. Some of its sessions record no sizes, and the panel stays hidden there.
- Codex encrypts its reasoning and compaction summaries. Only their size shows.

## Test

    node --test overlay/breakdown.test.mjs

If the panel disappears after an update, check `[data-thread-details-card]`,
the `frameParts` socket parameter, and the server calls in `context-panel.js`.
If one provider's numbers look wrong, its log format has probably changed.
