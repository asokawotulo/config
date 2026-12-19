# T3 Code Nightly custom frontend

Choose **View → Use Custom Frontend…** and select the absolute path to the
`dist` directory beside this README. Save unsent drafts first. Only trust a
build you reviewed. Custom frontends run with desktop privileges.
**View → Restore Bundled Frontend** switches back.

## Test

- Open a thread with provider-reported context usage. Check the footer below
  Changes while scrolling. Right-click the details card to toggle Context
  window. The provider limits setting stays independent.

## Rebuild after a Nightly update

Run `./build.sh` from here with Git, pnpm, Node 26 and rsync installed.
The script reads the version of T3 Code (Nightly) in /Applications, caches the
official Git release in .build, applies the context window patch in a temporary directory,
runs focused tests and builds the web client. It publishes the entry point last.
Old hashed assets are retained to avoid breaking open windows. If a tag is
missing or the patch conflicts, use the bundled frontend until the patch is
updated. No installed application files are edited.

First tested with 0.1.17-nightly.20261214.6183.
