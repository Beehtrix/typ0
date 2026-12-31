# Terminal-Bench

Compare five coding agents in Linux x86-64 containers using [Terminal-Bench 2.1](https://github.com/harbor-framework/terminal-bench-2-1) and [Harbor](https://docs.harborframework.com). This is a subset of the suite.

The [21-task DeepSeek and Muse comparison](results/nightly.md) covers 630 attempts and 168 separate development runs. The [three-task pilot](results/models.md) covers 90 attempts across five agents and 18 follow-up attempts with a later build. The [earlier results](results/) cover 360 attempts and a separate 63-attempt comparison. Each CSV lists task checksums and recorded token counts. Raw sessions stay private.

## Reproduce

Install Docker and uv. Put the project’s Linux x86-64 build in `dist`. Set `PIKACHU_BINARY` to the Linux x86-64 executable from Pikachu 1.1.2.

> [!WARNING]
> Agents can print environment variables inside the container. Tool output can reach the model and persist in session logs and databases. Use a dedicated, short-lived `OPENROUTER_API_KEY` with a small provider spending limit. Keep the output folder private, check exports for secrets and [delete the key](https://openrouter.ai/settings/keys) after the run. Avoid reusing a key from another project.

```sh
export JOBS=3 BUDGET_USD=35
tools/terminal-bench/compare.py build/jobs 3 tools/terminal-bench/tasks.txt \
    self=dist pi@1.12.0 opencode-v2@2.7.0 fx@0.0.21 pikachu
python3 tools/terminal-bench/report.py build/jobs --paired
python3 tools/terminal-bench/report.py build/jobs --exclude-web-calls
python3 tools/terminal-bench/report.py build/jobs --csv > build/trials.csv
```

Use an empty output folder. Each pass starts all requested harnesses and waits for all of them to finish. `JOBS` sets concurrency per harness. The example runs up to 15 containers at once. The runner checks the increase in total key usage every 20 seconds and stops the comparison at `BUDGET_USD`. Leave headroom for pending requests. Runs sharing a key see overlapping usage. Never add their billed amounts together.

## Conditions

- The default model is `z-ai/glm-5.3-flashx`. The runner checks that one provider serves the model when the run starts. OpenCode uses the same model to title its sessions.
- Each harness receives `high` reasoning effort. The [fx adapter](others.py) supplies model metadata so fx can send this setting. Providers control how they interpret it.
- The runner requests restrictions on native web tools. Shell commands retain network access. The original fx adapter ran with full access, which bypassed its permission checks. The current adapter uses automatic mode with explicit denials for web search and fetch. See the [observed exceptions](results/models.md#native-web-tool-audit).
- The tasks set the time limits. Installation has its own timeout. No agent has a separate per-task dollar cap.
- [The 21 tasks](tasks.txt) have expert estimates of at most 30 minutes, execution limits of at most 20 minutes and a 2 GB memory limit. The selection excludes two challenges involving a script filter bypass and extracting a flag from a vulnerable program. Apple silicon emulates x86-64, so compare runs on the same machine.

For the 21-task comparison, build the project at [dab5ae3](https://github.com/galfrevn/typ0/commit/dab5ae3d92a897f0cff30eca0a1e85507a8d0d0e) and use the two model commands below with `tools/terminal-bench/tasks.txt` in place of `build/short.txt`. We ran each pass in a fresh folder with the pass count set to `1`, allowing different passes to overlap. In the third pass, OpenCode started separately before the other four agents. Use the same task list and version pins for both groups. The CSV trial numbers follow the pass number, independent of completion order.

The short comparison uses the three tasks with five-minute expert estimates. Run it under the same conditions for every harness. Keep one output directory per model.

```sh
printf '%s\n' fix-git prove-plus-comm raman-fitting > build/short.txt
MODEL=deepseek/deepseek-v4.1-flash-1214 ROUTING=auto JOBS=1 BUDGET_USD=10 \
    tools/terminal-bench/compare.py build/deepseek-jobs 3 build/short.txt \
    self=dist pi@1.12.0 opencode-v2@2.7.0 fx@0.0.21 pikachu
MODEL=meta/muse-glimmer-1.5 ROUTING=auto JOBS=1 BUDGET_USD=10 \
    tools/terminal-bench/compare.py build/muse-jobs 3 build/short.txt \
    self=dist pi@1.12.0 opencode-v2@2.7.0 fx@0.0.21 pikachu
```

By default the runner requires one provider. With `ROUTING=auto`, OpenRouter can route each request to a different endpoint. The runner records the candidate providers at launch. For models with multiple providers the report applies the model catalog prices to every harness. Actual invoices and latency depend on routing. Interpret the comparison as an end-to-end measurement with that routing policy.

## Reading the numbers

Check stderr for native web calls and unavailable traces. New CSV exports include `native_web_calls` from Harbor tool calls or local tool-start events. The count includes denied attempts. An empty value means no usable trace. The original CSVs predate this field.

`--exclude-web-calls` removes the same task and pass for every agent when one log has a recorded native web call or no usable trace. This sensitivity check cannot detect access through shell commands or calls missing from incomplete logs. Report both sets of results.

`--paired` compares only tasks from the same pass recorded for every harness. While work is in progress this favors faster tasks. The default report shows all recorded attempts, including failures without a verifier result. Unverified attempts count as unsuccessful. Use `-v` for individual attempts or `--csv` to export measurements and task checksums without prompts, commands or session contents.

Use `--verified-only` to see how missing verifier results affect the comparison. It removes a task and pass for everyone if even one agent lacks a reward. A verifier reward of 1 counts as a pass even if the agent exited with an error. Check the error column in the CSV for those cases.

The report checks the model, effort, reported versions and task checksums. Execution time excludes setup and verification. Each model uses one price schedule from `about.json` for every harness. Estimated cost includes uncached input, cached input and output, with separately reported reasoning added for OpenCode. Where metering is incomplete the totals cover only metered trials and cost per success is unavailable. Provider invoices can differ from these estimates.
