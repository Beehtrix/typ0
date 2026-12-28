"""One line per job: score, billed cost, tokens and the time the agent worked."""

import json
import statistics
import sys
from datetime import datetime
from pathlib import Path


def seconds(span):
    if not span or not span.get("finished_at"):
        return None
    start, end = (datetime.fromisoformat(span[k]) for k in ("started_at", "finished_at"))
    return (end - start).total_seconds()


print("| Job | Version | Passed | Errors | Billed | Billed per pass | Reported | Input | Cached | Output | Median time | Total time |")
print("| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |")
for job in sorted(p for p in Path(sys.argv[1]).iterdir() if p.is_dir()):
    trials = [json.loads(p.read_text()) for p in job.glob("*/result.json")]
    if not trials:
        continue
    passed = sum(((t.get("verifier_result") or {}).get("rewards") or {}).get("reward", 0) == 1 for t in trials)
    errors = sum(bool(t.get("exception_info")) for t in trials)
    used = [t.get("agent_result") or {} for t in trials]
    total = lambda key: sum(u.get(key) or 0 for u in used)
    times = [s for t in trials if (s := seconds(t.get("agent_execution"))) is not None] or [0]
    bill = job / "billed.json"
    cost = None
    if bill.exists():
        both = json.loads(bill.read_text())
        cost = both["after"] - both["before"]
    money = lambda x: "?" if x is None else f"${x:.2f}"
    print(
        f"| {job.name} | {trials[0]['agent_info'].get('version')} | {passed}/{len(trials)} ({passed / len(trials):.1%}) | {errors} | {money(cost)} "
        f"| {money(cost / passed if cost is not None and passed else None)} | {money(total('cost_usd'))} | {total('n_input_tokens'):,} "
        f"| {total('n_cache_tokens'):,} | {total('n_output_tokens'):,} | {statistics.median(times):.0f} s | {sum(times) / 3600:.1f} h |"
    )
