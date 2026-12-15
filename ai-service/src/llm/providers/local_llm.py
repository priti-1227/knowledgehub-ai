from collections.abc import Iterator
import json
import requests

from src.llm.llm_client import (
    LLMClient,
    LLMResponse,
)


class LocalLLMClient(LLMClient):
    """
    Local LLM provider.

    Communicates with a local inference server
    through HTTP.

    The rest of KnowledgeHub does not depend
    directly on Ollama.
    """

    def __init__(
        self,
        model: str,
        base_url: str,
        timeout: int = 120,
        temperature: float = 0.0,
    ):
        self.model = model
        self.base_url = base_url.rstrip("/")
        self.timeout = timeout
        self.temperature = temperature

    def generate(
        self,
        system_prompt: str,
        user_prompt: str,
    ) -> LLMResponse:

        payload = {
            "model": self.model,

            "messages": [
                {
                    "role": "system",
                    "content": system_prompt,
                },
                {
                    "role": "user",
                    "content": user_prompt,
                },
            ],

            "stream": False,
            "options": {
        "temperature": self.temperature,
        "seed": 42,
    },
        }

        response = requests.post(
            f"{self.base_url}/api/chat",
            json=payload,
            timeout=self.timeout,
        )

        response.raise_for_status()

        data = response.json()

        content = (
            data
            .get("message", {})
            .get("content", "")
            .strip()
        )

        if not content:
            raise RuntimeError(
                "Local LLM returned an empty response."
            )

        return LLMResponse(
            content=content,
            model=self.model,
            provider="local",
        )

    def stream_generate(
        self,
        system_prompt: str,
        user_prompt: str,
    ) -> Iterator[str]:
        payload = {
            "model": self.model,
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
            "stream": True,
            "options": {
                "temperature": self.temperature,
                "seed": 42,
            },
        }

        try:
            with requests.post(
                f"{self.base_url}/api/chat",
                json=payload,
                stream=True,
                timeout=(10, self.timeout),
            ) as response:
                response.raise_for_status()
                for raw_line in response.iter_lines(
                    decode_unicode=True,
                    chunk_size=1,
                ):
                    if not raw_line:
                        continue
                    try:
                        data = json.loads(raw_line)
                    except json.JSONDecodeError:
                        continue
                    content = data.get("message", {}).get("content")
                    if isinstance(content, str) and content:
                        yield content
        except requests.Timeout as exc:
            raise RuntimeError(
                f"Local LLM timed out for model '{self.model}'."
            ) from exc
        except requests.RequestException as exc:
            raise RuntimeError(
                f"Local LLM streaming error: {exc}"
            ) from exc