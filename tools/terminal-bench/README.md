# Terminal-Bench

Compares the agent with other harnesses on the 89 tasks of [Terminal-Bench 2.1](https://github.com/harbor-framework/terminal-bench-2-1), run by [Harbor](https://docs.harborframework.com). Every harness gets the same model through the same provider, the same effort and the time and resource limits of the tasks. Web search of the harness is off for all; the containers have network access.

```sh
export OPENROUTER_API_KEY=...      # a key that nothing else uses meanwhile: the bill is the difference before and after
export DAYTONA_API_KEY=...         # or SANDBOX=modal, e2b, docker, with their own setup
export AGENT_BUILDS=dist           # holds the linux-x86_64 build (linux-arm64 for ARM containers)
export MODEL=openrouter/anthropic/claude-opus-5.6 EFFORT=high

tools/terminal-bench/run.sh self -- -l 3                                # three tasks, to see that it works
TRIALS=5 tools/terminal-bench/run.sh self claude-code codex opencode-v2 pi fx
python3 tools/terminal-bench/report.py terminal-bench-jobs
```

The task images are built for x86-64. On Apple silicon, Docker emulates them, and slower commands meet the same time limits: use such runs only to try things out. Compare runs of the same day, model and number of trials. One trial per task is a rough look, since one task is 1.1 points; the leaderboard asks for five.
