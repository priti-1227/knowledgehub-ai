import pytest

from src.llm.config import LLMConfig
from src.llm.llm_client import LLMResponse
from src.llm.llm_factory import create_llm_client
from src.llm.providers.local_llm import LocalLLMClient
from src.llm.providers.online_llm import OnlineLLMClient


def test_llm_factory():

    config = LLMConfig(
        provider="mock",
        model="mock-model",
    )

    client = create_llm_client(config)

    response = client.generate(
        system_prompt="You are helpful.",
        user_prompt="What is RAG?",
    )

    assert isinstance(
        response,
        LLMResponse,
    )

    assert response.content

    assert response.provider == "mock"

    assert response.model == "mock-model"
def test_llm_factory_online_and_local():

    online_client = create_llm_client(
        LLMConfig(
            provider="online",
            model="openai/gpt-oss-120b",
            base_url="https://api.groq.com/openai/v1",
            api_key="gsk_test_key",
        )
    )
    assert isinstance(online_client, OnlineLLMClient)

    local_client = create_llm_client(
        LLMConfig(
            provider="local",
            model="llama3.2:3b",
            base_url="http://localhost:11434",
        )
    )
    assert isinstance(local_client, LocalLLMClient)


def test_online_llm_missing_api_key():

    with pytest.raises(ValueError):
        create_llm_client(
            LLMConfig(
                provider="online",
                model="openai/gpt-oss-120b",
                base_url="https://api.groq.com/openai/v1",
                api_key="",
            )
        )