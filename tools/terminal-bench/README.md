# Terminal-Bench

Compares the agent with other harnesses on the 89 tasks of [Terminal-Bench 2.1](https://github.com/harbor-framework/terminal-bench-2-1), run by [Harbor](https://docs.harborframework.com) in local Docker containers. Every harness gets the same model through the same provider, the same effort and the time limits of the tasks. Web search of the harness is off for all; the containers have network access.

```sh
export OPENROUTER_API_KEY=...      # with a spending limit, and used for nothing else meanwhile: the bill is the difference before and after
export AGENT_BUILDS=dist           # holds the linux-x86_64 build
export MODEL=openrouter/z-ai/glm-5.3-flash

tools/terminal-bench/run.sh self -- -l 3                # three tasks, to see that it works
tools/terminal-bench/run.sh self opencode-v2 -- -l 20   # the same tasks with another harness
python3 tools/terminal-bench/report.py terminal-bench-jobs
```

The other harnesses are `claude-code`, `codex`, `opencode-v2`, `pi` and `fx`. `TRIALS` sets the tries per task and `JOBS` how many tasks run at once, 3 unless you set it. Most tasks want 2 GB of memory each, a few up to 8 GB, so give Docker enough. `SANDBOX=modal`, `daytona` or `e2b` runs them elsewhere, with their own setup.

The task images are built for x86-64. On Apple silicon, Docker emulates them, and slower commands meet the same time limits. Compare only runs from the same machine, and not with published scores. To see which tasks can pass on yours at all, run Harbor with `-a oracle`: it applies the reference solutions and needs no model.

`self` stops a task at `MAX_COST` dollars, 0.25 unless you set it. The other harnesses have no such limit, so say so when you publish. One try per task is a rough look.
