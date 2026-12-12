# from src.llm.config import LLMConfig
# from src.llm.llm_client import LLMClient
# from src.llm.mock_llm import MockLLMClient
# from src.llm.providers.local_llm import LocalLLMClient
# from src.llm.providers.online_llm import OnlineLLMClient

# def create_llm_client(
#     config: LLMConfig | None = None,
# ) -> LLMClient:

#     cfg = config or LLMConfig()
#     provider = cfg.provider.strip().lower()

#     if provider == "mock":

#         return MockLLMClient()
#     if provider == "online":
#         return OnlineLLMClient(
#             api_key=cfg.api_key,
#             base_url=cfg.base_url,
#             model=cfg.online_model,
#             temperature=cfg.temperature,
#             max_tokens=cfg.max_tokens,
#             timeout=cfg.timeout_seconds,
#         )
#     if provider == "local":

#         if not cfg.model:
#             raise ValueError(
#                 "LLM_MODEL is required "
#                 "for local provider."
#             )

#         if not cfg.base_url:
#             raise ValueError(
#                 "LLM_BASE_URL is required "
#                 "for local provider."
#             )

#         return LocalLLMClient(
#             model=cfg.model,
#             base_url=cfg.base_url,
#             timeout=cfg.timeout,
#             temperature=cfg.temperature,
#         )

#     raise ValueError(
#         f"Unsupported LLM provider: {provider}"
#     )
from src.llm.config import LLMConfig
from src.llm.llm_client import LLMClient
from src.llm.mock_llm import MockLLMClient
from src.llm.providers.local_llm import LocalLLMClient
from src.llm.providers.online_llm import OnlineLLMClient


def create_llm_client(config: LLMConfig | None = None) -> LLMClient:
    cfg = config or LLMConfig()
    provider = cfg.provider.strip().lower()

    if provider == "online":
        return OnlineLLMClient(
            model=cfg.model,
            base_url=cfg.base_url,
            api_key=cfg.api_key,
            timeout=int(cfg.timeout),
            temperature=cfg.temperature,
            # max_tokens=cfg.max_tokens,
        )

    if provider in ("local", "ollama"):
        return LocalLLMClient(
            model=cfg.model,
            base_url=cfg.base_url,
            timeout=int(cfg.timeout),
            temperature=cfg.temperature,
        )

    if provider == "mock":
        return MockLLMClient()

    raise ValueError(
        f"Unsupported LLM_PROVIDER '{cfg.provider}'. Expected 'online', 'local', or 'mock'."
    )