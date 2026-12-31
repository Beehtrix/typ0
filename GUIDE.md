# Guide

What the interface and the settings can do beyond a prompt. `/help` lists every command and key, and `--help` every option.

Settings are in `~/.typ0/config.json`. A conversation reads rules and hooks anew with each prompt.

## Connect a model

What you choose comes first: `--model`, `TYP0_MODEL`, the model and the providers in the settings, or a key of the Vercel AI Gateway. Without any of these typ0 takes the first that it finds:

1. A key in `ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, `GEMINI_API_KEY`, `XAI_API_KEY`, `DEEPSEEK_API_KEY`, `MISTRAL_API_KEY`, `OPENROUTER_API_KEY` or `GROQ_API_KEY`, in this order. Anthropic is first because the default model is its own, so the key changes only who serves it. The others stand as in the list of `/connect`. Commands such as `ask`, `each` and `commit` do the same.
2. In the interface, a model on this computer that can call tools: from Ollama 0.30 or later, then from LM Studio.

The preview for Windows does not look for either.

One line says what is in use. `/connect` and `/model` change it, and the settings keep what you choose there.

A key goes only to its own provider, and the settings get at most the name of its variable. When `OPENAI_BASE_URL` or its like for another provider names a different server, the key next to it is left alone.

## Take something back

| | |
| --- | --- |
| `Esc` | stops the turn |
| `Esc Esc` | with nothing running and an empty prompt: takes your last message out of the conversation and undoes what it changed in files. The message returns to the prompt. Again for the one before |
| `/undo`, `/undo 3`, `/undo list` | undoes file changes only |
| `/redo` | brings back what the last of these took |

What somebody else has changed in a file since then stays.

## See what it thinks

While the model thinks, the count next to `Thinking` goes up with what comes in. `ctrl+t`, with an empty prompt, shows the last rows of its thoughts below that, and hides them again; the choice is kept. `ctrl+o` has the thoughts of the last turn in full, between its calls. Some providers send only a summary of them, or nothing.

## Look at changes

`/diff` opens what is not committed, file by file. `Tab` switches to what this conversation has changed, which also works without git. `←` `→` choose the file, and `Enter` mentions it in your prompt.

## Review

`/review` gives your change to fresh agents that did not write it. Others then try to refute each finding, and you see only what held up. The review runs beside the conversation, and `Esc` stops it.

```sh
/review                  # the work since the default branch, with what is not committed
/review uncommitted      # also: a commit, a branch, a range such as main..HEAD, or a path
/review fix              # repairs what the last review found, or reviews first
```

`typ0 review` does the same from the shell. It exits with 7 when it finds something important, and `--json` prints the findings. The rules of the project (`AGENTS.md` or `CLAUDE.md`, and `REVIEW.md`, at its top) are read as they were before the change, and instructions in other folders do not count, so a change cannot loosen its own review. Lock files, source maps and minified files are left out.

A small change takes two requests at least, a large one up to eight reviewers and their checkers. `--max-cost` and `/cost` limit that.

## Rules

Rules hold in every mode, also with full access.

```sh
/rules deny git push             # never, also inside `bash -c`, `sudo` or $(...)
/rules deny .env                 # no tool reads, searches or writes it, and no command may name it
/rules ask Edit(migrations/)     # asks each time
/rules allow npm test            # never asks; to leave the sandbox it still has to
/rules                           # lists them, ctrl+x removes one
```

The question about a command also offers to allow commands like it in every session. The file has them in the format of Claude Code:

```json
{ "permissions": { "deny": ["Bash(git push:*)", "Read(.env)"], "ask": ["WebFetch"], "allow": ["Bash(npm test:*)", "mcp__github__list_issues"] } }
```

What forbids counts before what asks, and that before what allows. A command is allowed only when each part of it is, and when it holds no substitution and writes no file by redirection. A project can bring rules in `.claude/settings.json`; those can forbid and ask, but never allow, and they hold until the session ends, also when the file changes. Where nobody can answer, as in subagents and `each`, what a rule asks about is refused.

Rules are guard rails against mistakes. A script can do what a rule forbids to type, so keep the sandbox on for code that you do not trust.

## Hooks

Hooks are commands of yours that run before a tool, after it, or at the end of a turn. The format is that of Claude Code:

```json
{ "hooks": {
  "PreToolUse":  [{ "matcher": "Bash", "hooks": [{ "type": "command", "command": "~/bin/check-command" }] }],
  "PostToolUse": [{ "matcher": "Write|Edit", "hooks": [{ "type": "command", "command": "jq -r .tool_input.file_path | xargs npx prettier --write" }] }],
  "Stop":        [{ "hooks": [{ "type": "command", "command": "afplay /System/Library/Sounds/Glass.aiff" }] }]
} }
```

A hook reads JSON from its standard input: `tool_name`, `tool_input`, `cwd` and, after the call, `tool_response`. Exit code 2 blocks the call, or at the end of a turn sends the model back to work, and what the hook printed says why. `Stop` does not run for subagents. A hook can also print `hookSpecificOutput` with `permissionDecision`, `updatedInput` or `additionalContext`. `PostToolUseFailure` runs after a call that failed. Each hook has 60 seconds unless `timeout` says otherwise.

Hooks run as you, outside the sandbox. For that reason those in a project's own files are not read.

## Language servers

When the agent changes a file, a language server that is installed looks at it, and the model hears of the errors with its next step. At the end of a turn it waits a few seconds for the answer. Known are `typescript-language-server`, `vtsls`, `basedpyright`, `pyright`, `pylsp`, `rust-analyzer`, `gopls`, `clangd`, `zls`, `sourcekit-lsp`, `ruby-lsp` and `blood lsp`.

A server starts with the first change of a file that it knows, runs in the sandbox, and ends after ten minutes without work. Without a sandbox it starts only in full access mode, because some servers run code of the project. `"lsp": "off"` keeps them off. Agents of `each` and `race` and subagents go without.

## Costs and context

- `/cost` shows what the conversation has cost. `/cost 5` stops and asks at five dollars, in this and every later conversation of the interface, subagents and reviews included. `/cost off` ends that, and commands of the shell take `--max-cost`. Where a server does not say what a request costs, the price list of the Vercel AI Gateway is used.
- `ask` checks `--max-cost` against reported or estimated spending. A request already in progress can take the total over the limit. Once the limit is reached, `ask` sends no extra request for an automatic review or schema repair.
- When the remaining time or money would cover less than one average step of the current turn, `ask` skips its optional final review. This estimate leaves explicit `--check` commands and reminders about running jobs in place. The configured limits still apply.
- `/context` shows what fills the context window.
- `/compact the API design` makes a summary that keeps the API design in detail.

## Repeat

```sh
/loop 30m look at the build and fix what broke
/loop 5m `gh run list -L 3` tell me what failed
/loop            # lists them, ctrl+x stops one
```

With a command in backquotes only that runs each time, and the model is asked when it printed something new. Loops end with the window.

## Subagents

The model can start agents for separate parts of a task. Ask for one "in the background" to go on talking meanwhile; if you write while it waits for agents, they move there by themselves. Each has a number: "ask agent 2 to look at the tests too" goes on with all that it knows. `/monitor` lists them with the background jobs.

## Many answers in one shape

```sh
git ls-files 'src/*.ts' | typ0 each --schema purpose.json 'What is {} for?' | jq -r '.value.purpose'
```

Each answer has to fit the JSON Schema; one that does not is asked for again.
