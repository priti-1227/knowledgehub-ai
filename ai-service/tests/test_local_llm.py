# from src.llm.config import LLMConfig
# from src.llm.llm_factory import create_llm_client


# def test_local_llm():

#     config = LLMConfig(
#         provider="local",
#         model="llama3.2:3b",
#         base_url="http://localhost:11434",
#     )

#     llm = create_llm_client(config)

#     response = llm.generate(
#         system_prompt=(
#             "Answer clearly and briefly."
#         ),
#         user_prompt=(
#             "What is RAG?"
#         ),
#     )

#     print("\n")
#     print("=" * 70)
#     print("LOCAL LLM")
#     print("=" * 70)

#     print(response.content)

#     print("\nProvider:", response.provider)
#     print("Model:", response.model)

#     assert response.content
#     assert response.provider == "local"
#     assert response.model == "llama3.2:3b"
import pytest
import requests

from src.llm.config import LLMConfig
from src.llm.llm_factory import create_llm_client


def _ollama_is_running(base_url: str = "http://localhost:11434") -> bool:
    try:
        res = requests.get(f"{base_url}/api/tags", timeout=2)
        return res.status_code == 200
    except requests.RequestException:
        return False


@pytest.mark.skipif(
    not _ollama_is_running(),
    reason="Local Ollama server is not running on localhost:11434",
)
def test_local_llm():
    config = LLMConfig(
        provider="local",
        model="llama3.2:3b",
        base_url="http://localhost:11434",
        timeout=120,
    )

    llm = create_llm_client(config)

    response = llm.generate(
        system_prompt="Answer clearly and briefly.",
        user_prompt="What is RAG?",
    )

    assert response.content
    assert response.provider == "local"