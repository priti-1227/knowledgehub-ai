from abc import ABC, abstractmethod
from dataclasses import dataclass
from collections.abc import Iterator


@dataclass
class LLMResponse:
    """
    Standard response returned by every LLM provider.
    """

    content: str

    model: str

    provider: str

    prompt_tokens: int | None = None

    completion_tokens: int | None = None

    total_tokens: int | None = None


class LLMClient(ABC):
    """
    Common interface for all LLM providers.

    RAGService depends on this interface rather
    than depending on a specific provider.
    """

    @abstractmethod
    def generate(
        self,
        system_prompt: str,
        user_prompt: str,
    ) -> LLMResponse:
        """
        Generate a response from an LLM.
        """

        raise NotImplementedError

    def stream_generate(
        self,
        system_prompt: str,
        user_prompt: str,
    ) -> Iterator[str]:
        """
        Stream a provider response by default.

        Providers that support native streaming can override this method.
        """

        response = self.generate(
            system_prompt=system_prompt,
            user_prompt=user_prompt,
        )
        if response.content:
            yield response.content