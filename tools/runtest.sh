#!/bin/bash
# usage: runtest.sh [n]  -> lance les tests du moteur dans Edge headless
E="/c/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"
D="$(cygpath -w "$(cd "$(dirname "$0")/.." && pwd)")"
rm -rf /tmp/edgeprof
timeout 170 "$E" --headless=new --disable-gpu --no-first-run --allow-file-access-from-files --user-data-dir="$(cygpath -w /tmp/edgeprof)" --virtual-time-budget=120000 --dump-dom "file:///${D//\\//}/tools/test.html?n=${1:-60}" 2>/dev/null > /tmp/test_out.html
sed -n '/<pre id="out">/,/<\/pre>/p' /tmp/test_out.html | sed 's/<[^>]*>//g'
