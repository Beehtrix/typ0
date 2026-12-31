"""Report Harbor trials with the same token prices for every harness."""

import argparse
import csv
import json
import statistics
import sys
from collections import defaultdict
from datetime import datetime
from pathlib import Path

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("out", type=Path)
parser.add_argument("-v", action="store_true", help="show every trial")
parser.add_argument("--paired", action="store_true", help="compare only task and pass pairs recorded for all harnesses")
parser.add_argument("--verified-only", action="store_true", help="compare pairs with a verifier reward for every harness")
parser.add_argument("--exclude-web-calls", action="store_true", help="keep matched pairs with logs and no recorded native web calls")
parser.add_argument("--csv", action="store_true", help="write one row per recorded trial, without any session contents")
args = parser.parse_args()
out = args.out
about = json.loads((out / "about.json").read_text())
checksums = {}
versions = {}
prices = about["pricing"]
fresh_rate, cached_rate, output_rate = (float(prices[k]) for k in ("prompt", "input_cache_read", "completion"))
WEB = {"web_fetch", "web_search", "webfetch", "websearch", "search_web", "fetch"}


def event_web_calls(path):
    if not path.is_file():
        return None
    count = 0
    seen = False
    with path.open(errors="replace") as log:
        for line in log:
            try:
                event = json.loads(line)
            except json.JSONDecodeError:
                return count or None
            if not isinstance(event, dict):
                return count or None
            seen = True
            if event.get("type") == "tool_start" and event.get("tool") in WEB:
                count += 1
    return count if seen else None


def seconds(span):
    if span and span.get("finished_at") and span.get("started_at"):
        start, end = (datetime.fromisoformat(span[k]) for k in ("started_at", "finished_at"))
        return round((end - start).total_seconds(), 3)


def read_trial(path):
    data = json.loads(path.read_text())
    harness, number = path.parts[-3].rsplit("-", 1)
    task = data["task_name"].split("/")[-1]
    agent = data["config"]["agent"]
    if agent["model_name"] != "openrouter/" + about["model"] or agent["kwargs"].get("reasoning_effort") != about["effort"]:
        sys.exit(f"Different model or effort in {path}")
    info = data.get("agent_info") or {}
    model = info.get("model_info") or {}
    if model and (model.get("name") != about["model"] or model.get("provider") != "openrouter"):
        sys.exit(f"Different reported model in {path}")
    version = info.get("version")
    if version and version != "unknown" and versions.setdefault(harness, version) != version:
        sys.exit(f"Different {harness} versions in {path}")
    if checksums.setdefault(task, data["task_checksum"]) != data["task_checksum"]:
        sys.exit(f"Different task contents in {path}")
    used = data.get("agent_result") or {}
    total, cached, output = (used.get(k) for k in ("n_input_tokens", "n_cache_tokens", "n_output_tokens"))
    steps = (used.get("metadata") or {}).get("steps")
    trajectory = path.parent / "agent/trajectory.json"
    web = None
    if trajectory.exists():
        trace = json.loads(trajectory.read_text())["steps"]
        if trace:
            web = sum(call.get("function_name") in WEB for step in trace for call in step.get("tool_calls") or [])
        metrics = [s["metrics"] for s in trace if s.get("metrics")]
        steps = steps or len(metrics)
        if harness == "opencode-v2" and output is not None:
            output += sum((m.get("extra") or {}).get("reasoning_tokens") or 0 for m in metrics)
    elif harness == "self":
        web = event_web_calls(path.parent / "agent/events.jsonl")
    if web != 0:
        reason = f"{web} native web call(s)" if web else "no readable tool trace"
        print(f"{harness} pass {number} {task}: {reason}", file=sys.stderr)
    error = (data.get("exception_info") or {}).get("exception_type")
    reward = ((data.get("verifier_result") or {}).get("rewards") or {}).get("reward")
    cost = None
    if total and output is not None and 0 <= (cached or 0) <= total:
        cached = cached or 0
        cost = round((total - cached) * fresh_rate + cached * cached_rate + output * output_rate, 10)
    return dict(model=about["model"], harness=harness, trial=int(number), task=task,
                version=version, task_checksum=checksums[task],
                passed=int(reward == 1), verified=int(reward is not None), error=error or "",
                setup_s=seconds(data.get("agent_setup")), agent_s=seconds(data.get("agent_execution")),
                input_tokens=total, cached_tokens=cached, output_tokens=output, steps=steps, estimated_usd=cost,
                native_web_calls=web)


runs = defaultdict(dict)
for path in sorted(out.glob("*/*__*/result.json")):
    row = read_trial(path)
    key = row["task"], row["trial"]
    trials = runs[row["harness"]]
    if key in trials:
        sys.exit(f"Duplicate trial in {path}")
    trials[key] = row

if "passes" in about:
    expected = {(task, n) for task in about["tasks"] for n in range(1, about["passes"] + 1)}
    if runs.keys() - {s.split("=")[0].split("@")[0] for s in about["harnesses"]}:
        sys.exit("Unexpected harness in output folder")
    for spec in about["harnesses"]:
        name, _, pinned = spec.split("=")[0].partition("@")
        if pinned and name in versions and versions[name].split()[-1] != pinned:
            sys.exit(f"Expected {name} {pinned}, found {versions[name]}")
        if runs[name].keys() - expected:
            sys.exit(f"Unexpected trial for {name}")
        if len(runs[name]) != len(expected):
            print(f"{name}: {len(runs[name])}/{len(expected)} trials recorded", file=sys.stderr)
common = set.intersection(*(set(items) for items in runs.values())) if runs else set()
if args.verified_only:
    common = {k for k in common if all(items[k]["verified"] for items in runs.values())}
if args.exclude_web_calls:
    common = {k for k in common if all(items[k]["native_web_calls"] == 0 for items in runs.values())}
if args.paired or args.verified_only or args.exclude_web_calls:
    for name, items in runs.items():
        runs[name] = {k: items[k] for k in sorted(common)}
rows = [row for items in runs.values() for row in items.values()]
if not rows:
    sys.exit("No matching trials yet")
if args.csv:
    writer = csv.DictWriter(sys.stdout, fieldnames=list(rows[0]), lineterminator="\n")
    writer.writeheader()
    writer.writerows(rows)
    sys.exit()


def median(values):
    times = [v for v in values if v is not None]
    return f"{statistics.median(times):.1f} s" if times else "n/a"


if args.v:
    for r in sorted(rows, key=lambda r: (r["task"], r["trial"], r["harness"])):
        print(r["task"], r["trial"], r["harness"], "pass" if r["passed"] else "FAIL",
              r["input_tokens"], "in", r["cached_tokens"], "cached", r["output_tokens"], "out",
              r["estimated_usd"], "USD", r["agent_s"], "s", r["error"])
    print()
print("| Harness | Passed | Unverified | Metered | Cost | Cost per success | Input | Cached | Output | Median execution | Median setup |")
print("| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |")
for name, trials in sorted(runs.items()):
    if not trials:
        continue
    items = trials.values()
    n = len(items)
    passed = sum(r["passed"] for r in items)
    missing = n - sum(r["verified"] for r in items)
    metered = [r for r in items if r["estimated_usd"] is not None]
    cost = sum(r["estimated_usd"] for r in metered)
    unit = f"${cost / passed:.5f}" if passed and len(metered) == n else "n/a"
    counts = " | ".join(f"{sum(r[k] for r in metered):,}" if metered else "n/a" for k in ("input_tokens", "cached_tokens", "output_tokens"))
    amount = f"${cost:.4f}" if metered else "n/a"
    if metered and len(metered) < n:
        amount += " partial"
    print(f"| {name} | {passed}/{n} ({passed/n:.1%}) | {missing} | {len(metered)}/{n} | {amount} | {unit} | {counts} "
          f"| {median(r['agent_s'] for r in items)} | {median(r['setup_s'] for r in items)} |")
