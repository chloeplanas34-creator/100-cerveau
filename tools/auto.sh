#!/bin/bash
# usage: auto.sh "<query>" [budget_ms]  -> joue une partie automatique dans Edge headless et affiche le journal
E="/c/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"
D="$(cygpath -w "$(cd "$(dirname "$0")/.." && pwd)")"
rm -rf /tmp/edgeprof2
timeout 170 "$E" --headless=new --disable-gpu --no-first-run --user-data-dir="$(cygpath -w /tmp/edgeprof2)" --virtual-time-budget=${2:-60000} --dump-dom "file:///${D//\\//}/index.html?$1" 2>/dev/null > /tmp/auto_out.html
echo "size $(wc -c </tmp/auto_out.html)"; grep -A6 -o '<pre id="errlog"[^>]*>[^<]*' /tmp/auto_out.html
