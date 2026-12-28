#!/bin/bash
set -euo pipefail
exec node "$(dirname "$0")/overlay/build.mjs"
