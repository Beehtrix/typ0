# DeepSeek and Muse on three Terminal-Bench 2.1 tasks

**Commit `cf73129` tied OpenCode and Pikachu with 7 of 9 passes on each model.** All five agents passed every attempt on `fix-git` and `prove-plus-comm`. Only `raman-fitting` separated the scores. [Excluding the pair with an fx web call](#native-web-tool-audit) changes the DeepSeek ranking. That task accounted for 97.8% of this build's estimated cost with DeepSeek and 95.2% with Muse.

Pikachu had the lowest median execution time with DeepSeek and fx with Muse. OpenCode and Pi had the lowest estimated cost per success, respectively. We checked all 90 verdicts against the verifier reward files. Pi and Pikachu each timed out once with Muse and received failing verdicts.

We tested [commit cf73129](https://github.com/galfrevn/typ0/commit/cf73129955b5a3465c9dce1e95aadc3236aec946) after the release. The Linux x86-64 binary reports 0.2.9 and is 338,603 bytes. Its SHA-256 is `531e6d9b6cbaa0041ce8159e0408cb09e3303da63a2e1f2d5b70b2a5eb014095`. The five agents used the same versions as in the [earlier comparison](README.md) except for this build.

We used the three tasks in the earlier short comparison, selected by a five-minute expert estimate. Each task ran three times per agent and model. These are three distinct problems. Repeated attempts are correlated and cannot establish a general ranking.

Harbor 0.32.0 ran one Linux x86-64 container at a time per agent and model on an Apple M3 Pro. Both model groups ran concurrently. The runner launched all five agents together for each pass and requested high reasoning effort and restrictions on native web tools. Shell networking was available. Each task set its own time limit. OpenRouter chose endpoints automatically. The provider, cache hits, load and exact interpretation of reasoning effort can vary. Other local tests ran during the comparison. [Commands](../README.md)

The verifier decides success. Missing verdicts count as failures. Times include failed attempts and exclude setup and verification. Common successes are task and pass pairs all five solved. Costs use one OpenRouter catalog rate per model for all agents, limited to pairs with usage available for all five. They include spending on failures. For OpenCode we add separately reported reasoning tokens to the output count. The estimates can differ from actual charges.

## Native web tool audit

We checked the available tool logs for all 450 original five-agent attempts. The fx adapter ran with full access. Its traces show four `web_fetch` calls. On DeepSeek, fx requested a Google search page. The tool omitted the response body. The three GLM requests to Hugging Face returned dataset information. No native web calls were recorded with Muse or with the other model in the earlier three-task comparison. Shell networking was available, and some logs ended at timeouts.

| Model | Agent | Task | Pass | Calls |
| --- | --- | --- | --- | ---: |
| DeepSeek | fx | raman-fitting | 1 | 1 |
| GLM | fx | count-dataset-tokens | 1, 2, 3 | 1 each |

As a sensitivity check we removed each affected task and pass for all five agents. This also removes the only successful DeepSeek attempt on `raman-fitting` for build `cf73129`. The [earlier GLM report](README.md#glm-53-flashx) covers the other three pairs. The main tables retain all attempts.

| DeepSeek without that pair | Passed | Median execution | Estimated USD / success |
| --- | ---: | ---: | ---: |
| Build `cf73129` | 6/8 | 13.8 s | $0.02808 |
| Pi | 6/8 | 14.4 s | $0.00182 |
| OpenCode | 7/8 | 23.5 s | $0.00794 |
| Pikachu | 7/8 | 11.8 s | $0.01094 |
| fx | 6/8 | 14.0 s | $0.02914 |

## DeepSeek V4.1 Flash 1214

[`deepseek/deepseek-v4.1-flash-1214`](deepseek.csv) had 47 providers listed at launch. The table covers 9 matched attempts per agent. All five succeeded on 6.

| Agent | Passed | No verdict | Median | Mean | Median on common successes | Median setup |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| typ0 | 7/9 | 0 | 16.4 s | 168.2 s | 10.2 s | 70.2 s |
| Pi | 6/9 | 0 | 15.4 s | 99.4 s | 12.0 s | 79.4 s |
| OpenCode | 7/9 | 0 | 24.6 s | 98.5 s | 22.2 s | 254.4 s |
| Pikachu | 7/9 | 0 | 11.8 s | 158.7 s | 11.0 s | 70.2 s |
| fx | 6/9 | 0 | 14.3 s | 183.1 s | 12.8 s | 76.7 s |

| Agent | fix-git | prove-plus-comm | raman-fitting |
| --- | ---: | ---: | ---: |
| typ0 | 3/3 | 3/3 | 1/3 |
| Pi | 3/3 | 3/3 | 0/3 |
| OpenCode | 3/3 | 3/3 | 1/3 |
| Pikachu | 3/3 | 3/3 | 1/3 |
| fx | 3/3 | 3/3 | 0/3 |

Comparable usage covers 9/9 attempts. Prices in USD per million tokens are 0.028 for uncached input, 0.018 for cached input and 0.15 for output. Input includes cached tokens.

| Agent | Passed | Input | Cached | Output | Estimated USD | USD / success |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| typ0 | 7/9 | 9,016,008 | 8,578,962 | 297,728 | $0.2113 | $0.03019 |
| Pi | 6/9 | 2,530,161 | 2,329,344 | 135,164 | $0.0678 | $0.01130 |
| OpenCode | 7/9 | 2,741,436 | 2,521,689 | 128,675 | $0.0708 | $0.01012 |
| Pikachu | 7/9 | 5,590,574 | 5,319,159 | 289,334 | $0.1467 | $0.02096 |
| fx | 6/9 | 11,536,829 | 10,537,360 | 309,634 | $0.2641 | $0.04402 |

## Muse Glimmer 1.5

[`meta/muse-glimmer-1.5`](muse.csv) had 6 providers listed at launch. The table covers 9 matched attempts per agent. All five succeeded on 6.

| Agent | Passed | No verdict | Median | Mean | Median on common successes | Median setup |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| typ0 | 7/9 | 0 | 27.5 s | 137.6 s | 15.4 s | 76.0 s |
| Pi | 6/9 | 0 | 20.2 s | 149.0 s | 14.9 s | 71.8 s |
| OpenCode | 7/9 | 0 | 28.8 s | 146.1 s | 24.2 s | 237.7 s |
| Pikachu | 7/9 | 0 | 23.0 s | 218.0 s | 14.1 s | 76.9 s |
| fx | 6/9 | 0 | 18.2 s | 121.2 s | 15.3 s | 79.8 s |

| Agent | fix-git | prove-plus-comm | raman-fitting |
| --- | ---: | ---: | ---: |
| typ0 | 3/3 | 3/3 | 1/3 |
| Pi | 3/3 | 3/3 | 0/3 |
| OpenCode | 3/3 | 3/3 | 1/3 |
| Pikachu | 3/3 | 3/3 | 1/3 |
| fx | 3/3 | 3/3 | 0/3 |

Comparable usage covers 9/9 attempts. Prices in USD per million tokens are 0.3 for uncached input, 0.04 for cached input and 1.2 for output. Input includes cached tokens.

| Agent | Passed | Input | Cached | Output | Estimated USD | USD / success |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| typ0 | 7/9 | 12,902,904 | 12,610,326 | 210,245 | $0.8445 | $0.12064 |
| Pi | 6/9 | 5,554,749 | 5,392,957 | 138,333 | $0.4303 | $0.07171 |
| OpenCode | 7/9 | 10,104,020 | 9,754,654 | 140,853 | $0.6640 | $0.09486 |
| Pikachu | 7/9 | 14,320,566 | 13,915,349 | 238,876 | $0.9648 | $0.13783 |
| fx | 6/9 | 9,595,322 | 9,172,051 | 178,348 | $0.7079 | $0.11798 |

## Separate follow-up on tool descriptions

We ran [f320860](https://github.com/galfrevn/typ0/commit/f32086083b2a2d10d5cf51d119d947ad452e9149) with shorter tool descriptions. This Linux x86-64 binary was 338,705 bytes, SHA-256 `0bbc818efc581e8b307970b236cefc80a5d7ac740e9b4816526fc73a8b7a0145`. It also reports version 0.2.9. [Follow-up data](tools.csv).

Each model had three additional one-pass jobs that started about six minutes apart. Each job ran one task at a time. Jobs overlapped with each other and the five-agent comparison. The model IDs, reasoning setting, routing policy, catalog prices and task checksums matched. Load and cache reuse could differ. Each row covers nine attempts, with failures included. These observations cannot isolate the effect of changing the tool descriptions.

| Model | Build | Passed | Median | Mean | Estimated USD | USD / success |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| DeepSeek | cf73129 | 7/9 | 16.4 s | 168.2 s | $0.2113 | $0.03019 |
| DeepSeek | f320860 | 6/9 | 12.3 s | 89.2 s | $0.0691 | $0.01152 |
| Muse | cf73129 | 7/9 | 27.5 s | 137.6 s | $0.8445 | $0.12064 |
| Muse | f320860 | 6/9 | 23.0 s | 228.6 s | n/a | n/a |

Harbor recorded all 18 verifier results. In two of the nine Muse attempts, the agent reached the time limit without final token counts. One of these attempts passed verification and the other failed. Both count toward the score and elapsed times. We omit the Muse cost totals for the later build because usage is incomplete.

In [3f4b4fb](https://github.com/galfrevn/typ0/commit/3f4b4fb85518c7799b098824ade70fb53e1959f3) we restored the tool descriptions from `cf73129`. The shorter wording had one fewer pass per model. DeepSeek lost a pass on `raman-fitting` and Muse lost one on `prove-plus-comm` when a proof failed to compile. The shorter version also timed out twice with Muse, compared with no timeouts for the original build. Three tasks and automatic provider routing leave too much uncertainty to attribute those differences to the wording.

## Native macOS startup after the comparison

We repeated the [startup measurement](../../../site/README.md#benchmarks) on the Apple M3 Pro with no Docker containers running. The five other executables match the [earlier binary hashes](../../../site/bench/compare.json). The local macOS build at [3f4b4fb](https://github.com/galfrevn/typ0/commit/3f4b4fb85518c7799b098824ade70fb53e1959f3) matched the macOS build at `cf73129` byte for byte. Both report 0.2.9. [Raw samples and SHA-256 digests](native-main.json).

Each executable launched once to warm the cache, then 11 times in shuffled order with fresh profiles. We measured the median time to the first recognizable screen, including sign-in and setup, and median main-process RSS two seconds later. Disk size counts the native executable alone. No prompts were sent. Compare within this table because system load changed between measurements. An initial run with only the Pi executable reported version 0.0.0. We repeated all six measurements with the complete Pi archive, which reported 1.12.0. This table uses only the repeat.

| Agent | Build | Bytes | First screen | RSS |
| --- | --- | ---: | ---: | ---: |
| typ0 | 3f4b4fb | 334,624 | 6.085 ms | 2.20 MB |
| fx | 0.0.21 | 7,907,168 | 12.433 ms | 26.46 MB |
| Pi | 1.12.0 | 103,905,122 | 219.393 ms | 117.51 MB |
| OpenCode | 2.4.5 | 235,846,720 | 1,286.318 ms | 244.09 MB |
| Codex | 0.174.0 | 279,061,520 | 88.693 ms | 79.63 MB |
| Claude Code | 2.1.358 | 339,743,312 | 87.775 ms | 114.02 MB |
