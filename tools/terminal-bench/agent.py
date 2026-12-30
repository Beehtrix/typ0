"""Harbor adapter for Terminal-Bench: uploads one Linux build of the agent and runs each task with `ask`."""

import json
import os
import re
import shlex
from pathlib import Path
from typing import override

from harbor.agents.agent_auth_resolution import ModelConnectionSpec
from harbor.agents.capabilities import AgentCapabilities
from harbor.agents.installed.base import BaseInstalledAgent, with_prompt_template
from harbor.environments.base import BaseEnvironment
from harbor.models.agent.context import AgentContext
from harbor.models.model_api_format import ModelApiFormat
from harbor.models.trial.paths import EnvironmentPaths

ROOT = Path(__file__).resolve().parents[2]
NAME = re.search(r'^pub const NAME: str = "(.+)"', (ROOT / "src/main.blood").read_text(), re.M).group(1)
BINARY = f"/usr/local/bin/{NAME}"
LOGS = EnvironmentPaths.agent_dir.as_posix()
# No harness gets to use its web tools: they find the published solutions of the tasks. Blocked hosts would not do, because the search runs
# on the provider's servers.
CONFIG = {"permissions": {"deny": ["WebSearch", "WebFetch"]}}


class Agent(BaseInstalledAgent):
    capabilities = AgentCapabilities(reasoning_effort=True, skills=True, mcp_servers=True)
    MODEL_CONNECTION = ModelConnectionSpec(supported_api_formats=[ModelApiFormat.OPENAI_CHAT_COMPLETIONS])

    def __init__(self, *args, reasoning_effort: str | None = None, **kwargs):
        super().__init__(*args, **kwargs)
        self.effort = reasoning_effort

    @staticmethod
    @override
    def name() -> str:
        return NAME

    @override
    def get_version_command(self) -> str | None:
        return f"{BINARY} --version"

    @override
    async def install(self, environment: BaseEnvironment) -> None:
        # The build uses the system's libcurl, which the curl package brings along.
        await self.ensure_system_dependencies(environment, ("curl", "bash", "ca_certificates"))
        machine = await self.exec_as_root(environment, command="uname -m")
        arch = "arm64" if machine.stdout.strip() in ("aarch64", "arm64") else "x86_64"
        await environment.upload_file(Path(os.environ["AGENT_BUILDS"]) / f"{NAME}-linux-{arch}", BINARY)
        await self.exec_as_root(environment, command=f"chmod 755 {BINARY} && {BINARY} --version")

    @override
    async def configure(self, environment: BaseEnvironment) -> None:
        home = f'"$HOME/.{NAME}"'
        await self.exec_as_agent(environment, command=f"mkdir -p {home} && printf %s {shlex.quote(json.dumps(CONFIG))} > {home}/config.json")
        # Some tasks bring skills and servers for the agent.
        if self.skills_dir:
            source = shlex.quote(self.skills_dir)
            await self.exec_as_agent(environment, command=f"mkdir -p {home}/skills && if [ -d {source} ]; then cp -R {source}/. {home}/skills/; fi")
        if self.mcp_servers:
            servers = {s.name: {"command": s.command, "args": s.args} if s.transport == "stdio" else {"url": s.url} for s in self.mcp_servers}
            text = shlex.quote(json.dumps({"mcpServers": servers}))
            await self.exec_as_agent(environment, command=f"mkdir -p {home} && printf %s {text} > {home}/mcp.json")

    @override
    @with_prompt_template
    async def run(self, instruction: str, environment: BaseEnvironment, context: AgentContext) -> None:
        effort = f"--effort {shlex.quote(self.effort)} " if self.effort else ""
        try:
            # The task's own time limit ends a run, not a number of steps. Events and errors go to files, so nothing waits for a reader.
            await self.exec_as_agent(
                environment,
                command=(
                    f"{BINARY} ask --mode full --max-steps 100000 --json-stream --model {shlex.quote(self.model_name)} {effort}"
                    f"-- {shlex.quote(instruction)} </dev/null >{LOGS}/events.jsonl 2>{LOGS}/stderr.txt"
                ),
                env=self.model_connection.env,
            )
        finally:
            # A timeout can leave a session without its final usage record.
            await self.exec_as_agent(environment, command=f'cp -R "$HOME/.{NAME}/sessions" {LOGS}/ 2>/dev/null || true')

    @override
    def populate_context_post_run(self, context: AgentContext) -> None:
        events = self.logs_dir / "events.jsonl"
        lines = events.read_text(errors="replace").splitlines() if events.exists() else []
        last = json.loads(lines[-1]) if lines and lines[-1].startswith('{"type":"result"') and lines[-1].endswith("}") else None
        if last:
            usage = last["usage"]
            context.n_input_tokens = usage["input"]
            context.n_cache_tokens = usage["cached"]
            context.n_output_tokens = usage["output"]
            if last["cost_status"] != "unknown":
                context.cost_usd = float(last["cost_usd"])
            context.metadata = {"steps": last["steps"], "cost_status": last["cost_status"], "exit_code": last["exit_code"]}
            return
        spent = None
        for path in (self.logs_dir / "sessions").glob("*.jsonl"):
            for line in path.read_text(errors="replace").splitlines():
                if line.startswith('{"model"') and line.endswith("}"):
                    spent = json.loads(line).get("spent", spent)
        if spent is not None:
            context.cost_usd = spent / 1_000_000
        context.metadata = {"cost_status": "interrupted"}
