# Terminal-Bench

Runs the agent on the 66 tasks of [Terminal-Bench 4.1](https://github.com/harbor-framework/terminal-bench), with [Harbor](https://docs.harborframework.com). Artificial Analysis publishes [the same tasks for 15 harnesses](https://artificialanalysis.ai/agents/coding-agents) with GLM-5.3-Flash at maximum effort, so one run of ours can stand next to theirs.

```sh
export OPENROUTER_API_KEY=...      # with a spending limit, and used for nothing else meanwhile: the bill is the difference before and after
export AGENT_BUILDS=dist           # holds the linux-x86_64 build
export MODEL=openrouter/z-ai/glm-5.3-flash
uvx modal setup                    # or SANDBOX=daytona, e2b, docker, with their own setup

tools/terminal-bench/run.sh self -- -l 3        # three tasks, to see that it works
TRIALS=3 tools/terminal-bench/run.sh self       # as many tries as the published numbers
python3 tools/terminal-bench/report.py terminal-bench-jobs
```

Three tasks need an H100: `-- -x '*math-eval-grader' -x '*fp8-rmsnorm-gemm' -x '*jax-speedrun-gpu'` leaves them out. Count them as failed when you compare. To run another harness the same way, name it in place of `self`: `claude-code`, `codex`, `opencode-v2`, `pi` or `fx`.

The task images are built for x86-64. On Apple silicon, Docker emulates them: use it only to try things out. Published times come from another host of the model, so compare scores, tokens and cost rather than time. One try per task gives a margin of about 6 points.

`self` stops a task at `MAX_COST` dollars, 4 unless you set it. The other harnesses have no such limit, so say so when you publish. Daytona gives a sandbox at most 4 processors, 8 GB of memory and 10 GB of disk by default, which is too little for 19 of the tasks.
