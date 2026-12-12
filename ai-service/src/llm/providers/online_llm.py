from openai import APIError, APITimeoutError, OpenAI

from src.llm.llm_client import (
    LLMClient,
    LLMResponse,
)


class OnlineLLMClient(LLMClient):
    """
    Online LLM provider.

    Communicates with an OpenAI-compatible cloud inference API
    (such as Groq) while preserving the same LLMResponse contract
    as LocalLLMClient.
    """

    def __init__(
        self,
        model: str,
        base_url: str,
        api_key: str,
        timeout: int = 30,
        temperature: float = 0.1,
        max_tokens: int = 1024,
    ) -> None:
        if not api_key or not api_key.strip():
            raise ValueError(
                "LLM_API_KEY is required when LLM_PROVIDER='online'."
            )

        self.model = model
        self.base_url = base_url.rstrip("/")
        self.timeout = timeout
        # Groq converts temperature=0 to 1e-8; keep a small positive float
        self.temperature = temperature if temperature > 0 else 0.01
        self.max_tokens = max_tokens

        self.client = OpenAI(
            api_key=api_key.strip(),
            base_url=self.base_url,
            timeout=float(self.timeout),
            max_retries=2,
        )

    def generate(
        self,
        system_prompt: str,
        user_prompt: str,
    ) -> LLMResponse:
        try:
            response = self.client.chat.completions.create(
                model=self.model,
                messages=[
                    {
                        "role": "system",
                        "content": system_prompt,
                    },
                    {
                        "role": "user",
                        "content": user_prompt,
                    },
                ],
                temperature=self.temperature,
                max_tokens=self.max_tokens,
            )
        except APITimeoutError as exc:
            raise RuntimeError(
                f"Online LLM timed out for model '{self.model}'."
            ) from exc
        except APIError as exc:
            raise RuntimeError(
                f"Online LLM API error ({exc.status_code}): {exc.message}"
            ) from exc

        content = (
            response.choices[0].message.content or ""
        ).strip()

        if not content:
            raise RuntimeError(
                "Online LLM returned an empty response."
            )

        return LLMResponse(
            content=content,
            model=self.model,
            provider="online",
        )