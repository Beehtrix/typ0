"""Harbor adapters for what Harbor does not have, or not in the conditions that all get."""

import json
import os
import shlex
from pathlib import Path
from typing import override

from harbor.agents.agent_auth_resolution import ModelConnectionSpec
from harbor.agents.capabilities import AgentCapabilities
from harbor.agents.installed.base import BaseInstalledAgent, with_prompt_template
from harbor.agents.installed.fx import Fx
from harbor.environments.base import BaseEnvironment
from harbor.models.agent.context import AgentContext
from harbor.models.model_api_format import ModelApiFormat
from harbor.models.trial.paths import EnvironmentPaths

LOGS = EnvironmentPaths.agent_dir.as_posix()


class FxWithEffort(Fx):
    """fx sends the effort only for models that its settings describe; without it the model takes its own default."""

    @override
    def _build_settings(self):
        settings = super()._build_settings()
        settings["permission"] = {"*": "allow", "web_fetch": "deny", "web_search": "deny"}
        effort = self.options.reasoning_effort
        for provider in settings.get("providers", {}).values():
            provider["model_metadata"] = {self._execution_model_name(): {
                "context_window": 1048576, "supports_tool_use": True, "reasoning_efforts": {effort: {"reasoning_effort": effort}}}}
        return settings


class Pikachu(BaseInstalledAgent):
    """github.com/govijr/Pikachu: uploads PIKACHU_BINARY, its Linux build, and runs each task with one prompt."""

    capabilities = AgentCapabilities(reasoning_effort=True)
    MODEL_CONNECTION = ModelConnectionSpec(supported_api_formats=[ModelApiFormat.OPENAI_CHAT_COMPLETIONS])

    def __init__(self, *args, reasoning_effort: str | None = None, **kwargs):
        super().__init__(*args, **kwargs)
        self.effort = reasoning_effort or "high"

    @staticmethod
    @override
    def name() -> str:
        return "pikachu"

    @override
    def get_version_command(self) -> str | None:
        return "/usr/local/bin/pikachu --version"

    @override
    async def install(self, environment: BaseEnvironment) -> None:
        await self.ensure_system_dependencies(environment, ("curl", "bash", "ca_certificates"))
        await environment.upload_file(Path(os.environ["PIKACHU_BINARY"]), "/usr/local/bin/pikachu")
        await self.exec_as_root(environment, command="chmod 755 /usr/local/bin/pikachu && pikachu --version")

    @override
    @with_prompt_template
    async def run(self, instruction: str, environment: BaseEnvironment, context: AgentContext) -> None:
        # As docs/providers.md of Pikachu describes a service that it does not know.
        model = self.model_name.removeprefix("openrouter/")
        provider = {"api": "openai-completions", "baseUrl": "https://openrouter.ai/api/v1", "apiKeyEnv": "OPENROUTER_API_KEY", "compat": {"reasoningEffort": True},
                    "models": [{"id": model, "contextWindow": 1048576, "reasoning": True}]}
        config = shlex.quote(json.dumps({"providers": {"openrouter": provider}}))
        await self.exec_as_agent(environment, command=f'mkdir -p "$HOME/.pikachu" && printf %s {config} > "$HOME/.pikachu/models.json"')
        await self.exec_as_agent(
            environment,
            command=(
                f"pikachu -p openrouter -m {shlex.quote(model)} -e {shlex.quote(self.effort)} -y --no-web --plain --atif {LOGS}/trajectory.json "
                f"-- {shlex.quote(instruction)} </dev/null >{LOGS}/stdout.txt 2>{LOGS}/stderr.txt"
            ),
            env={**self.model_connection.env, "PIKACHU_USAGE_LOG": f"{LOGS}/usage.jsonl", "PIKACHU_UPDATE_CHECK": "off"},
        )

    @override
    def populate_context_post_run(self, context: AgentContext) -> None:
        # One line for each request, also of a run that was cut off.
        log = self.logs_dir / "usage.jsonl"
        rows = [json.loads(line) for line in log.read_text(errors="replace").splitlines() if line.endswith("}")] if log.exists() else []
        fresh, cached, written, output = (sum(row.get(key) or 0 for row in rows) for key in ("input", "cache_read", "cache_write", "output"))
        context.n_input_tokens, context.n_cache_tokens, context.n_output_tokens = fresh + cached + written, cached, output
        context.metadata = {"steps": len(rows)}
