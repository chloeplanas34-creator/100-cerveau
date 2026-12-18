#!/bin/bash
# usage: shot.sh "<query>" <outfile.png> [w] [h] [budget_ms]
E="/c/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"
D="$(cygpath -w "$(cd "$(dirname "$0")/.." && pwd)")"
rm -rf /tmp/edgeprof3
timeout 90 "$E" --headless=new --disable-gpu --no-first-run --hide-scrollbars --user-data-dir="$(cygpath -w /tmp/edgeprof3)" --window-size=${3:-1000},${4:-1000} --virtual-time-budget=${5:-2500} --screenshot="$(cygpath -w "$2")" "file:///${D//\\//}/index.html?$1" 2>/dev/null >/dev/null
