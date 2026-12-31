# Five coding agents on 21 Terminal-Bench 2.1 tasks

**630 attempts recorded across two models.** The table compares typ0 at commit `dab5ae3` with the leaders in each category. [Full DeepSeek CSV](full-deepseek.csv) · [Full Muse CSV](full-muse.csv)

Across both models, typ0 passed 103 of 126 attempts (81.7%). OpenCode and Pikachu each passed 102. Restricting the comparison to cases with a verdict for every agent leaves typ0 and Pikachu tied at 101/118.

We counted each model equally. The one-attempt margin is small and the ranking depends on how we handle missing verdicts. Of 27 attempts without a verdict, 25 had verifier timeouts on the same task, `pytorch-model-recovery`. One attempt had a setup timeout and one had a network error. The [verifier audit](#verification) also checks whether the tests ran before the verifier assigned a reward.

| Model | typ0 passes | Most successes | typ0 median | Fastest median | typ0 USD / success | Lowest USD / success |
| --- | ---: | --- | ---: | --- | ---: | --- |
| DeepSeek V4.1 Flash 1214 | 54/63 | typ0 (54/63) | 54.2 s | Pi (53.8 s) | $0.00660 | Pi ($0.00511) |
| Muse Glimmer 1.5 | 49/63 | Pikachu (51/63) | 79.2 s | OpenCode (76.4 s) | $0.06123 | fx ($0.05770) |

The [task list](../tasks.txt) was fixed before these runs. We used the Linux x86-64 binary from [commit dab5ae3](https://github.com/galfrevn/typ0/commit/dab5ae3d92a897f0cff30eca0a1e85507a8d0d0e), 339,018 bytes, SHA-256 `1839e3fdd3669e9d4cbf4b0f93e1688e9b5b8031c8bfc6d8cfaff918ec1d8356`. Later changes to the agent are outside this comparison. The [three-task pilot](models.md) is separate.

Harbor 0.32.0 ran on an Apple M3 Pro emulating Linux x86-64. [Reproduction and task selection](../README.md). The first two passes started all five agents together per model. In pass three OpenCode started earlier to allow for its lengthy installer. One container per agent, model and pass ran at a time. Models ran concurrently and passes overlapped. Other local experiments ran concurrently. Time includes failed attempts and excludes installation and verification. Provider routing, cache hits and machine load vary. No speed adjustment was applied.

These scores describe this subset and these builds. Repeat attempts on the same problems are correlated. This is not an official leaderboard submission. Each verifier reward of 1 counts as a success, including after an agent error. Missing verdicts count as failures. Each metric uses the same task and pass pairs for every agent.

We requested high reasoning effort on OpenRouter with automatic routing. OpenCode used the test model for titles. Native web restrictions were requested for every agent, including automatic permission mode with explicit denials for fx. Shell commands had network access. The sensitivity check excludes a pair for everyone if one agent had a recorded native web call, even a denial, or no readable trace. Truncated logs can miss calls.

Estimated cost per success divides total cost for all comparable attempts, including failures, by successes on those attempts. We use the same catalog prices within each model and include separately reported OpenCode reasoning tokens. Provider invoices can differ. Input includes cached tokens. Step counts depend on how each agent records a turn.

## Both models combined

Each model contributes 63 attempts per agent to the first column. The other columns apply separate restrictions to all agents. The last column drops any task and pass where a native web call was recorded or the trace was unavailable for at least one agent.

| Agent | All attempts | All five verdicts | All traces present without native web calls |
| --- | ---: | ---: | ---: |
| typ0 | 103/126 | 101/118 | 92/111 |
| OpenCode | 102/126 | 97/118 | 90/111 |
| Pikachu | 102/126 | 101/118 | 90/111 |
| Pi | 99/126 | 98/118 | 88/111 |
| fx | 97/126 | 96/118 | 87/111 |

To recompute the comparison from the two CSVs, group by model and harness. Count successes using `passed`. For the two restrictions above, first filter on `all_verified` or `no_web_calls`. For the per-model time and cost tables, use `all_timed` and `all_metered` independently. Each flag applies to all five rows of a given task, model and pass.

## DeepSeek V4.1 Flash 1214

[315 of 315 planned attempts](full-deepseek.csv) with `deepseek/deepseek-v4.1-flash-1214`. 63 matched attempts per agent. All five succeeded on 45. Execution times use only pairs timed for all five, even if an agent failed. The common median is further limited to shared successes. Setup is reported separately for available records.

| Agent | Passed | No verdict | Timed | Median | Mean | Common median | Median setup |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| typ0 | 54/63 | 3 | 61 | 54.2 s | 107.6 s | 33.6 s | 84.2 s |
| Pi | 50/63 | 3 | 61 | 53.8 s | 100.5 s | 25.5 s | 106.1 s |
| OpenCode | 53/63 | 1 | 61 | 57.7 s | 108.8 s | 39.1 s | 430.0 s |
| fx | 48/63 | 4 | 61 | 102.6 s | 178.7 s | 68.7 s | 90.0 s |
| Pikachu | 51/63 | 3 | 61 | 54.8 s | 139.4 s | 34.9 s | 78.9 s |

Metered pairs cover 61 of 63 matched attempts. USD per million tokens for uncached input, cached input and output respectively were 0.028, 0.018 and 0.15.

| Agent | Passed | Input | Cached | Output | Median steps | Estimated USD | USD / success |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| typ0 | 52/61 | 13,379,252 | 12,313,392 | 610,492 | 9.0 | $0.3431 | $0.00660 |
| Pi | 49/61 | 8,742,219 | 7,412,352 | 532,684 | 7.0 | $0.2506 | $0.00511 |
| OpenCode | 52/61 | 14,822,236 | 13,635,882 | 587,073 | 8.0 | $0.3667 | $0.00705 |
| fx | 47/61 | 25,219,476 | 22,775,023 | 1,102,589 | 9.0 | $0.6438 | $0.01370 |
| Pikachu | 50/61 | 19,220,364 | 17,668,451 | 818,491 | 10.0 | $0.4843 | $0.00969 |

### Sensitivity to verdicts and web calls

Each restriction applies separately. Calls and missing traces count all recorded attempts.

| Agent | All matched | All verified | No logged calls, traces present | Calls | Missing traces |
| --- | ---: | ---: | ---: | ---: | ---: |
| typ0 | 54/63 | 52/58 | 48/54 | 0 | 0 |
| Pi | 50/63 | 49/58 | 44/54 | 0 | 0 |
| OpenCode | 53/63 | 50/58 | 47/54 | 3 | 1 |
| fx | 48/63 | 47/58 | 43/54 | 4 | 1 |
| Pikachu | 51/63 | 50/58 | 44/54 | 0 | 0 |

### Simultaneous starts only

The first two passes started all five agents together. Excluding the staggered third pass gives the following sensitivity check.

| Agent | Passed | Timed | Median | Mean |
| --- | ---: | ---: | ---: | ---: |
| typ0 | 37/42 | 40 | 52.2 s | 98.5 s |
| Pi | 34/42 | 40 | 52.6 s | 105.1 s |
| OpenCode | 35/42 | 40 | 56.2 s | 112.2 s |
| fx | 32/42 | 40 | 105.7 s | 171.7 s |
| Pikachu | 33/42 | 40 | 51.1 s | 150.8 s |

### Consistency across passes

All three passes were recorded for all five agents on 21 tasks. Each row counts tasks by the number of successes in three attempts. A missing verdict still counts as a failure.

| Agent | 3 of 3 | 2 of 3 | 1 of 3 | 0 of 3 |
| --- | ---: | ---: | ---: | ---: |
| typ0 | 16 | 3 | 0 | 2 |
| Pi | 15 | 1 | 3 | 2 |
| OpenCode | 15 | 3 | 2 | 1 |
| fx | 15 | 1 | 1 | 4 |
| Pikachu | 16 | 0 | 3 | 2 |

### Matched attempts by task

| Task | typ0 | Pi | OpenCode | fx | Pikachu |
| --- | ---: | ---: | ---: | ---: | ---: |
| cobol-modernization | 3/3 | 3/3 | 3/3 | 3/3 | 3/3 |
| code-from-image | 3/3 | 3/3 | 3/3 | 3/3 | 3/3 |
| configure-git-webserver | 2/3 | 0/3 | 1/3 | 1/3 | 1/3 |
| constraints-scheduling | 3/3 | 3/3 | 3/3 | 3/3 | 3/3 |
| count-dataset-tokens | 3/3 | 3/3 | 3/3 | 3/3 | 3/3 |
| extract-elf | 2/3 | 1/3 | 0/3 | 0/3 | 1/3 |
| fix-git | 3/3 | 3/3 | 3/3 | 3/3 | 3/3 |
| git-leak-recovery | 3/3 | 3/3 | 3/3 | 3/3 | 3/3 |
| hf-model-inference | 3/3 | 3/3 | 3/3 | 3/3 | 3/3 |
| kv-store-grpc | 3/3 | 3/3 | 2/3 | 3/3 | 3/3 |
| multi-source-data-merger | 3/3 | 3/3 | 3/3 | 3/3 | 3/3 |
| nginx-request-logging | 3/3 | 3/3 | 3/3 | 2/3 | 3/3 |
| openssl-selfsigned-cert | 3/3 | 3/3 | 3/3 | 3/3 | 3/3 |
| polyglot-c-py | 3/3 | 3/3 | 3/3 | 3/3 | 3/3 |
| prove-plus-comm | 3/3 | 3/3 | 3/3 | 3/3 | 3/3 |
| pytorch-model-cli | 2/3 | 1/3 | 2/3 | 0/3 | 0/3 |
| pytorch-model-recovery | 0/3 | 0/3 | 2/3 | 0/3 | 0/3 |
| raman-fitting | 0/3 | 1/3 | 1/3 | 0/3 | 1/3 |
| sanitize-git-repo | 3/3 | 2/3 | 3/3 | 3/3 | 3/3 |
| sqlite-with-gcov | 3/3 | 3/3 | 3/3 | 3/3 | 3/3 |
| tune-mjcf | 3/3 | 3/3 | 3/3 | 3/3 | 3/3 |

## Muse Glimmer 1.5

[315 of 315 planned attempts](full-muse.csv) with `meta/muse-glimmer-1.5`. 63 matched attempts per agent. All five succeeded on 39. Execution times use only pairs timed for all five, even if an agent failed. The common median is further limited to shared successes. Setup is reported separately for available records.

| Agent | Passed | No verdict | Timed | Median | Mean | Common median | Median setup |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| typ0 | 49/63 | 3 | 63 | 79.2 s | 166.3 s | 38.0 s | 77.9 s |
| Pi | 49/63 | 3 | 63 | 89.8 s | 162.2 s | 37.6 s | 103.0 s |
| OpenCode | 49/63 | 1 | 63 | 76.4 s | 164.7 s | 49.3 s | 420.4 s |
| fx | 49/63 | 3 | 63 | 160.2 s | 198.5 s | 61.1 s | 82.3 s |
| Pikachu | 51/63 | 3 | 63 | 121.7 s | 171.4 s | 40.5 s | 79.3 s |

Metered pairs cover 61 of 63 matched attempts. USD per million tokens for uncached input, cached input and output respectively were 0.3, 0.04 and 1.2.

| Agent | Passed | Input | Cached | Output | Median steps | Estimated USD | USD / success |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| typ0 | 48/61 | 37,720,323 | 35,961,050 | 810,868 | 14.0 | $2.9393 | $0.06123 |
| Pi | 47/61 | 35,289,472 | 33,794,758 | 773,376 | 13.0 | $2.7283 | $0.05805 |
| OpenCode | 47/61 | 44,142,870 | 42,312,935 | 751,838 | 12.0 | $3.1437 | $0.06689 |
| fx | 48/61 | 30,924,006 | 28,761,234 | 808,516 | 13.0 | $2.7695 | $0.05770 |
| Pikachu | 49/61 | 29,433,787 | 26,876,322 | 826,277 | 14.0 | $2.8338 | $0.05783 |

### Sensitivity to verdicts and web calls

Each restriction applies separately. Calls and missing traces count all recorded attempts.

| Agent | All matched | All verified | No logged calls, traces present | Calls | Missing traces |
| --- | ---: | ---: | ---: | ---: | ---: |
| typ0 | 49/63 | 49/60 | 44/57 | 0 | 0 |
| Pi | 49/63 | 49/60 | 44/57 | 0 | 0 |
| OpenCode | 49/63 | 47/60 | 43/57 | 4 | 0 |
| fx | 49/63 | 49/60 | 44/57 | 5 | 0 |
| Pikachu | 51/63 | 51/60 | 46/57 | 0 | 0 |

### Simultaneous starts only

The first two passes started all five agents together. Excluding the staggered third pass gives the following sensitivity check.

| Agent | Passed | Timed | Median | Mean |
| --- | ---: | ---: | ---: | ---: |
| typ0 | 34/42 | 42 | 89.0 s | 155.0 s |
| Pi | 32/42 | 42 | 88.2 s | 165.3 s |
| OpenCode | 34/42 | 42 | 83.2 s | 172.6 s |
| fx | 33/42 | 42 | 103.6 s | 185.2 s |
| Pikachu | 35/42 | 42 | 105.0 s | 169.0 s |

### Consistency across passes

All three passes were recorded for all five agents on 21 tasks. Each row counts tasks by the number of successes in three attempts. A missing verdict still counts as a failure.

| Agent | 3 of 3 | 2 of 3 | 1 of 3 | 0 of 3 |
| --- | ---: | ---: | ---: | ---: |
| typ0 | 14 | 3 | 1 | 3 |
| Pi | 14 | 3 | 1 | 3 |
| OpenCode | 14 | 3 | 1 | 3 |
| fx | 13 | 4 | 2 | 2 |
| Pikachu | 14 | 4 | 1 | 2 |

### Matched attempts by task

| Task | typ0 | Pi | OpenCode | fx | Pikachu |
| --- | ---: | ---: | ---: | ---: | ---: |
| cobol-modernization | 3/3 | 3/3 | 3/3 | 2/3 | 3/3 |
| code-from-image | 3/3 | 3/3 | 3/3 | 2/3 | 3/3 |
| configure-git-webserver | 2/3 | 0/3 | 2/3 | 2/3 | 2/3 |
| constraints-scheduling | 3/3 | 3/3 | 3/3 | 3/3 | 3/3 |
| count-dataset-tokens | 3/3 | 3/3 | 3/3 | 3/3 | 3/3 |
| extract-elf | 0/3 | 2/3 | 0/3 | 1/3 | 0/3 |
| fix-git | 3/3 | 3/3 | 3/3 | 3/3 | 3/3 |
| git-leak-recovery | 3/3 | 3/3 | 3/3 | 3/3 | 3/3 |
| hf-model-inference | 3/3 | 3/3 | 3/3 | 3/3 | 3/3 |
| kv-store-grpc | 3/3 | 3/3 | 2/3 | 3/3 | 3/3 |
| multi-source-data-merger | 3/3 | 3/3 | 3/3 | 3/3 | 3/3 |
| nginx-request-logging | 1/3 | 3/3 | 3/3 | 3/3 | 2/3 |
| openssl-selfsigned-cert | 3/3 | 3/3 | 3/3 | 3/3 | 3/3 |
| polyglot-c-py | 3/3 | 3/3 | 3/3 | 3/3 | 3/3 |
| prove-plus-comm | 3/3 | 3/3 | 3/3 | 3/3 | 3/3 |
| pytorch-model-cli | 2/3 | 2/3 | 1/3 | 3/3 | 3/3 |
| pytorch-model-recovery | 0/3 | 0/3 | 2/3 | 0/3 | 0/3 |
| raman-fitting | 0/3 | 0/3 | 0/3 | 1/3 | 1/3 |
| sanitize-git-repo | 3/3 | 1/3 | 0/3 | 0/3 | 2/3 |
| sqlite-with-gcov | 3/3 | 3/3 | 3/3 | 3/3 | 3/3 |
| tune-mjcf | 2/3 | 2/3 | 3/3 | 2/3 | 2/3 |


## Start times

Local time on December 31, 2026 (UTC−03:00). Each group used the same model and task list throughout.

| Model | Pass 1 | Pass 2 | Pass 3 OpenCode | Pass 3 other four |
| --- | ---: | ---: | ---: | ---: |
| DeepSeek | 00:23:24 | 02:28:43 | 04:00:18 | 04:54:46 |
| Muse | 00:23:24 | 02:28:43 | 04:00:17 | 04:54:46 |

## Verification

- deepseek/deepseek-v4.1-flash-1214 had 301 verdicts cross-checked against verifier reward files across 315 attempts. Recorded exceptions included 1 AgentSetupTimeoutError, 4 AgentTimeoutError, 1 NetworkConnectionError, 12 VerifierTimeoutError.
- meta/muse-glimmer-1.5 had 302 verdicts cross-checked against verifier reward files across 315 attempts. Recorded exceptions included 10 AgentTimeoutError, 13 VerifierTimeoutError.

The [per-attempt audit](verifier-audit.csv) matches all 603 rewards to the verifier files. Of these, 602 had structured test reports with at least one test. The 503 successes had no failed tests. Another 99 attempts had at least one failed test. The remaining reward was zero on OpenCode's third DeepSeek attempt at `pytorch-model-recovery`. Its verifier log showed a network timeout downloading a dependency before pytest ran. We kept that zero. Requiring a test report for each agent gives the same 118 matched attempts and the same scores as requiring a reward for each.

On that task, 24 attempts overlapped with up to seven other verifiers for the same task. All 24 hit the 900-second verifier limit. The other six were OpenCode attempts. At most two verifiers for this task ran at once during those attempts. Four passed, one hit the time limit and one received the zero above. The five available install logs each listed 2,854.6 MiB of downloads, including PyTorch and CUDA packages. The timed-out attempts had no verifier stdout. The data cannot separate machine load, network conditions and harness scheduling.

The CSV counts overlapping verifier intervals for each task across both models, including the current attempt in `peak_same_task`. The start is inclusive and the end exclusive. Download sizes sum reported package sizes from the available logs for this task only. A blank test count indicates no structured report.

On Muse, typ0 and Pikachu both had test reports on 60 matched attempts. They agreed on the outcome 54 times. Pikachu alone passed four of the other six and typ0 alone passed two. On DeepSeek they agreed on 51 of 60, with six wins for typ0 and three for Pikachu. Agreement includes shared failures.

All 16 recorded native web calls returned a policy or permission error. We found no successful native web call in the available traces.

## Separate development runs

The 168 attempts below are excluded from the 630 above.

In the first round, we ran each of three additional Linux x86-64 builds once per model on the same 21 tasks. We then repeated the file paths build. Each ran separately with the same agent adapter, model ID, high reasoning effort and automatic routing. The control below is pass one of the original comparison, with no extra attempts. The four builds ran at different times and under different workloads. The tests informed development and cannot be added to the five-agent scores. [Additional trials](variants.csv).

For each model, the first score includes all recorded attempts for that build. The second score restricts all four builds to the same tasks with verifier verdicts for all four. Timing and cost columns use the smaller subset with complete verdicts, durations and usage for all four. Costs include failed attempts on that subset. A timeout can remove an expensive attempt, so these totals do not represent total bills.

### DeepSeek V4.1 Flash 1214 development runs

There were 20 tasks with all verdicts and 19 with all measurements.

| Build | All attempts | Common verdicts | Complete data | Median | Total USD | USD / success |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Control | 18/21 | 18/20 | 18/19 | 54.2 s | 0.0807 | $0.00448 |
| Independent check | 19/21 | 18/20 | 18/19 | 62.7 s | 0.0611 | $0.00340 |
| File paths | 19/21 | 18/20 | 18/19 | 36.2 s | 0.0842 | $0.00468 |
| Combined | 19/21 | 19/20 | 18/19 | 37.5 s | 0.0593 | $0.00329 |

### Muse Glimmer 1.5 development runs

There were 20 tasks with all verdicts and 18 with all measurements.

| Build | All attempts | Common verdicts | Complete data | Median | Total USD | USD / success |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Control | 16/21 | 16/20 | 15/18 | 49.2 s | 0.5623 | $0.03748 |
| Independent check | 17/21 | 16/20 | 16/18 | 88.4 s | 0.6262 | $0.03914 |
| File paths | 20/21 | 19/20 | 18/18 | 51.1 s | 0.7812 | $0.04340 |
| Combined | 16/21 | 16/20 | 15/18 | 58.8 s | 0.6718 | $0.04478 |

### Confirmation run

We chose the file paths build for a second pass after seeing the first results. The DeepSeek catalog price changed before that confirmation run. For comparability all estimates in this section and its CSV use the original per-model prices above, applied to the logged token counts. These are all its recorded attempts across both passes, alongside the original first two passes. Verdicts show the two builds restricted to tasks and passes with both rewards. The median includes only those pairs with both timings. The cost columns further require usage for both. These observations are correlated and subject to candidate selection and run order.

| Model | Build | Pass 1 | Pass 2 | Both verdicts | Median | Both metered | USD / success |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| DeepSeek | Control | 18/21 | 19/21 | 37/40 | 46.1 s | 37/39 | 0.00382 |
| DeepSeek | File paths | 19/21 | 17/21 | 35/40 | 64.7 s | 35/39 | 0.00507 |
| Muse | Control | 16/21 | 18/21 | 34/40 | 75.1 s | 33/39 | 0.06049 |
| Muse | File paths | 20/21 | 18/21 | 36/40 | 70.2 s | 35/39 | 0.05803 |

On the 40 pairs per model with both verdicts, the file paths build gained two successes on Muse and lost two on DeepSeek. Its median time and estimated cost per success also increased on DeepSeek. We left the path descriptions unchanged.

### Revisions

The independent check build used `dab5ae3` and replaced the verification instruction in `src/prompt.blood` with the following text.

> Use `then` on the last change. Check the real interface against an independent expected result and an edge case. For transformations, verify the output format and preserve unrelated data exactly. Keep checks temporary. Stop when verified.

The file paths build used `a1e84b9` and added the description `File to change, relative to the workspace.` to the `path` property in the write and edit schemas. The combined build used the file paths build plus the verification instruction above and replaced the final review instruction in `src/ask.blood` with the following text.

> Match each requirement to the evidence so far. If all are covered and no test artifacts remain, reply OK now. Otherwise check only gaps in one batch, correct errors and clean up.

| Build | CSV variant | Bytes | SHA-256 |
| --- | --- | ---: | --- |
| Independent check | reference | 338,862 | `25a04f90a06a82ad7605338e45b1e3eb979b229b28a0135aea3d27aa255d1125` |
| File paths | paths | 339,125 | `8e62078a532014a20b092e0312d0fc905d8fedb52ffcc1e8c7f4cc24c0be0cb2` |
| Combined | combo | 339,259 | `54ab7917512d55f7a57a007703a6c9d812e8421e3edec4592ac3cc92b9b99ed7` |

Only the final review instruction from the combined experiment was adopted in [commit 773a8bd](https://github.com/galfrevn/typ0/commit/773a8bd75ac09058b84ed25f4256d2202b6bad2c). It asks the model to check for gaps before running more tools. We also tested this instruction separately on programming exercises outside Terminal-Bench. The five-agent results cannot tell us how that change alone affects accuracy.

## Native macOS startup

The latest [six-agent comparison](../../../site/README.md#benchmarks) uses [commit 2ab1065](https://github.com/galfrevn/typ0/commit/2ab1065b30dcda5937993685da85d865189ea747), which skips unnecessary history scans and indexes tool calls. The other five executable hashes match the [release comparison](../../../site/bench/compare.json). Linux task scores still refer to `dab5ae3`.

We warmed each executable once and measured 11 more launches per agent in shuffled order on an Apple M3 Pro. Docker had no running containers. Each launch used a fresh profile and empty working directory. Setup and sign-in screens count. We sent no prompts. Sizes count the native executable alone. We report median time to first screen and median main-process RSS two seconds after that screen. [Raw measurements and binary hashes](native-prune.json).

| Agent | Build | Bytes | First screen | RSS |
| --- | --- | ---: | ---: | ---: |
| typ0 | 2ab1065 | 335,080 | 6.571 ms | 2.20 MB |
| fx | v0.0.21 | 7,907,168 | 12.655 ms | 26.28 MB |
| Pi | v1.12.0 | 103,905,122 | 231.382 ms | 117.83 MB |
| OpenCode | v2.4.5 | 235,846,720 | 1,381.901 ms | 240.73 MB |
| Codex | v0.174.0 | 279,061,520 | 81.702 ms | 79.89 MB |
| Claude Code | v2.1.358 | 339,743,312 | 85.634 ms | 114.10 MB |

### Previous run on 804a959

We repeated the [six-agent comparison](../../../site/README.md#benchmarks) on an Apple M3 Pro after [commit 804a959](https://github.com/galfrevn/typ0/commit/804a959f26937d8872b4469f8e255618a68ac4ea) changed how the agent collects shell output. The other five executables match the [release measurements](../../../site/bench/compare.json) by SHA-256. No Docker containers were running. The Linux task scores above still refer to `dab5ae3`.

Each executable ran once to warm the cache and 11 more times in shuffled order. We used an empty home and working directory each time. Setup and sign-in screens count. We sent no prompts. Size counts the native executable alone. Times are medians to first screen. Memory is median main-process RSS sampled two seconds later. [Raw measurements and binary hashes](native-shell.json).

| Agent | Build | Bytes | First screen | RSS |
| --- | --- | ---: | ---: | ---: |
| typ0 | 804a959 | 335,656 | 6.091 ms | 2.20 MB |
| fx | v0.0.21 | 7,907,168 | 12.586 ms | 26.36 MB |
| Pi | v1.12.0 | 103,905,122 | 229.192 ms | 117.36 MB |
| OpenCode | v2.4.5 | 235,846,720 | 1,378.390 ms | 239.12 MB |
| Codex | v0.174.0 | 279,061,520 | 89.652 ms | 79.90 MB |
| Claude Code | v2.1.358 | 339,743,312 | 87.091 ms | 114.44 MB |

### Previous run on 773a8bd

This separate comparison used [commit 773a8bd](https://github.com/galfrevn/typ0/commit/773a8bd75ac09058b84ed25f4256d2202b6bad2c) on an Apple M3 Pro with no Docker containers running. It includes the changes to job reads, mixed edits, request serialization and the final review. The five-agent scores above belong to `dab5ae3`. The two experiments used different operating systems, agent lineups and OpenCode versions.

We ran the [macOS benchmark](../../../site/README.md#benchmarks) with the same five other executables as in the [release measurements](../../../site/bench/compare.json). Each agent got one warm-up followed by 11 launches in shuffled order with an empty home and working directory each time. Setup and sign-in screens count. We sent no prompts. Size counts the native executable alone. Times are medians to first screen. Memory is median main-process RSS sampled two seconds later. [Raw measurements and binary hashes](native-nightly.json).

| Agent | Build | Bytes | First screen | RSS |
| --- | --- | ---: | ---: | ---: |
| typ0 | 773a8bd | 334,904 | 5.920 ms | 2.20 MB |
| fx | v0.0.21 | 7,907,168 | 12.086 ms | 26.33 MB |
| Pi | v1.12.0 | 103,905,122 | 228.905 ms | 117.52 MB |
| OpenCode | v2.4.5 | 235,846,720 | 1,407.653 ms | 242.35 MB |
| Codex | v0.174.0 | 279,061,520 | 88.910 ms | 79.82 MB |
| Claude Code | v2.1.358 | 339,743,312 | 79.507 ms | 114.05 MB |
