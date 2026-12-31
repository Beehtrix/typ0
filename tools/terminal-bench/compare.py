#!/usr/bin/env python3
"""Several harnesses on the same tasks, model, routing policy, effort and limits.

usage: OPENROUTER_API_KEY=... BUDGET_USD=... compare.py OUT PASSES TASKS HARNESS...
TASKS is a file with one name per line. HARNESS is NAME[@VERSION], with NAME one of pi, opencode-v2, fx, pikachu, or self=FOLDER with the
folder of the Linux build. MODEL and EFFORT are z-ai/glm-5.3-flashx and high unless set: only one provider serves that model, so nobody gets a
better one. Set ROUTING=auto to allow OpenRouter to choose from multiple providers. PIKACHU_BINARY is Pikachu's Linux build.
After the last pass, report.py OUT."""

import json
import os
import signal
import subprocess
import sys
import time
import urllib.request
from pathlib import Path

here = Path(__file__).resolve().parent
out, passes, names = Path(sys.argv[1]).resolve(), int(sys.argv[2]), Path(sys.argv[3]).read_text().split()
model, effort = os.environ.get("MODEL", "z-ai/glm-5.3-flashx"), os.environ.get("EFFORT", "high")
key = os.environ["OPENROUTER_API_KEY"]
jobs = int(os.environ.get("JOBS", "2"))
budget = float(os.environ["BUDGET_USD"])
if not (budget > 0 and jobs > 0 and passes > 0 and names and sys.argv[4:]) or len(set(names)) != len(names):
    sys.exit("Expected positive budget, jobs, passes, a nonempty list of distinct tasks and at least one harness")
OWN = {"self": "agent:Agent", "pikachu": "others:Pikachu", "fx": "others:FxWithEffort"}


def ask(path):
    request = urllib.request.Request(f"https://openrouter.ai/api/v1/{path}", headers={"Authorization": f"Bearer {key}"})
    return json.load(urllib.request.urlopen(request, timeout=30))["data"]


def start(spec, number):
    spec, _, folder = spec.partition("=")
    name, _, version = spec.partition("@")
    env = {**os.environ, "PYTHONPATH": str(here), "PYTHONDONTWRITEBYTECODE": "1", "DOCKER_DEFAULT_PLATFORM": "linux/amd64"}
    options = []
    if name == "self":
        env["AGENT_BUILDS"] = str(Path(folder).resolve())
    elif name == "fx":
        # Full access skips fx's permission rules.
        options += ["--ak", "permission_mode=auto"]
    elif name != "pikachu":
        options += ["--ak", "disable_web_search=true"]
    if name == "opencode-v2":  # It names its sessions with a second model of another vendor.
        options += ["--ak", "opencode_config=" + json.dumps({"small_model": f"openrouter/{model}"})]
    if version and name != "pikachu":
        options += ["--ak", f"version={version}"]
    # Time to install is no time to work: slow installers get more of it.
    command = ["uvx", "--from", "harbor==0.32.0", "harbor", "run", "-d", "terminal-bench/terminal-bench-2-1", "-a", OWN.get(name, name), "-m", f"openrouter/{model}",
               "--effort", effort, "-e", "docker", "-k", "1", "-n", str(jobs), "-o", str(out), "--job-name", f"{name}-{number}", "--agent-setup-timeout-multiplier", "4", "-y", *options]
    for task in names:
        command += ["-i", f"*/{task}"]
    with open(out / f"{name}-{number}.log", "w") as log:
        return subprocess.Popen(command, env=env, start_new_session=True, stdout=log, stderr=subprocess.STDOUT)


harnesses = [spec.split("=")[0].split("@")[0] for spec in sys.argv[4:]]
if len(set(harnesses)) != len(harnesses) or set(harnesses) - {*OWN, "pi", "opencode-v2"}:
    sys.exit("Specify each supported harness at most once")
if out.exists() and any(out.iterdir()):
    sys.exit("Choose an empty output folder to keep different runs separate")
out.mkdir(parents=True, exist_ok=True, mode=0o700)
endpoints = ask(f"models/{model}/endpoints")["endpoints"]
providers = sorted({e["provider_name"] for e in endpoints})
if not providers:
    sys.exit(f"No providers for {model}")
if len(providers) == 1:
    provider, pricing = providers[0], endpoints[0]["pricing"]
elif os.environ.get("ROUTING") == "auto":
    # A common reference price for token comparisons. The actual route can change on every call.
    provider = "OpenRouter auto"
    pricing = next(m["pricing"] for m in ask("models") if m["id"] == model)
else:
    sys.exit(f"{model} has multiple providers. Set ROUTING=auto to allow variable routing.")
before = ask("key")["usage"]
about = {"passes": passes, "jobs": jobs, "model": model, "effort": effort, "provider": provider, "providers": providers,
         "pricing": pricing, "tasks": names, "harnesses": sys.argv[4:], "started": time.strftime("%Y-%m-%dT%H:%M:%S")}
(out / "about.json").write_text(json.dumps(about, indent=1))
running = []
try:
    for number in range(1, passes + 1):
        running = []
        for spec in sys.argv[4:]:
            running.append(start(spec, number))
        while any(p.poll() is None for p in running):
            time.sleep(20)
            if ask("key")["usage"] - before >= budget:
                sys.exit("Spending threshold reached")
        if any(p.returncode for p in running):
            sys.exit(f"Harbor failed during pass {number}. Check the logs before continuing.")
except BaseException:
    for process in running:
        if process.poll() is None:
            os.killpg(process.pid, signal.SIGINT)
    for process in running:
        process.wait()
    raise
finally:
    about |= {"finished": time.strftime("%Y-%m-%dT%H:%M:%S"), "billed": round(ask("key")["usage"] - before, 2)}
    (out / "about.json").write_text(json.dumps(about, indent=1))
