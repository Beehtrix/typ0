#!/usr/bin/env bash
# Runs Terminal-Bench 2.1 with one harness after the other: same model, provider, effort, tasks and limits.
# usage: MODEL=openrouter/<vendor>/<model> [EFFORT=high] [SANDBOX=docker] [TRIALS=1] [JOBS=3] [MAX_COST=0.25] run.sh HARNESS... [-- HARBOR OPTIONS]
# HARNESS: self, claude-code, codex, opencode-v2, pi or fx, with a version as in pi@1.12.0. AGENT_BUILDS holds the Linux builds for self,
# and MAX_COST is what it may spend on one task, in dollars.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
: "${MODEL:?}" "${OPENROUTER_API_KEY:?}"
export PYTHONPATH="$here"
out=${OUT:-$PWD/terminal-bench-jobs}
harnesses=()
while [ $# -gt 0 ] && [ "$1" != -- ]; do harnesses+=("$1"); shift; done
[ $# -eq 0 ] || shift
sandbox=${SANDBOX:-docker}
export DOCKER_DEFAULT_PLATFORM=linux/amd64 # The images exist for x86-64 only.
harbor=harbor
[ "$sandbox" = docker ] || harbor="harbor[$sandbox]"
mkdir -p "$out"

billed() { # What the provider has charged this key so far: the same yardstick for all, whatever a harness reports.
    curl -fsS https://openrouter.ai/api/v1/key -H @<(printf 'Authorization: Bearer %s\n' "$OPENROUTER_API_KEY") |
        python3 -c 'import json,sys; print(json.load(sys.stdin)["data"]["usage"])'
}

for harness in "${harnesses[@]}"; do
    name=${harness%%@*}
    agent=$name options=()
    if [ "$name" = self ]; then
        : "${AGENT_BUILDS:?}"
        agent=agent:Agent
    else
        options+=(--ak disable_web_search=true)
    fi
    if [ "$harness" != "$name" ]; then options+=(--ak "version=${harness#*@}"); fi
    job="$name-$(date +%m%d-%H%M%S)"
    before=$([ -n "${DRY:-}" ] || billed)
    # No retries and no changed limits, as the leaderboard asks.
    uvx --from "$harbor==0.32.0" harbor run -d terminal-bench/terminal-bench-2-1 -a "$agent" -m "$MODEL" --effort "${EFFORT:-high}" \
        -e "$sandbox" -k "${TRIALS:-1}" -n "${JOBS:-3}" -o "$out" --job-name "$job" -y ${options[@]+"${options[@]}"} "$@"
    if [ -z "${DRY:-}" ]; then
        sleep 60 # The bill comes in late.
        echo "{\"before\":$before,\"after\":$(billed)}" > "$out/$job/billed.json"
    fi
done
[ -n "${DRY:-}" ] || python3 "$here/report.py" "$out"
