# from dataclasses import dataclass
# import os


# @dataclass(frozen=True)
# class LLMConfig:

#     provider: str = os.getenv(
#         "LLM_PROVIDER",
#         "online",
#     )
#     # Online API settings (Groq / Gemini / OpenAI / OpenRouter)
#     api_key: str = os.getenv("LLM_API_KEY", "")
#     base_url: str = os.getenv("LLM_BASE_URL", "https://api.groq.com/openai/v1")
#     online_model: str = os.getenv("LLM_MODEL", "llama-3.3-70b-versatile")

#     # Offline Ollama settings (preserved)
#     ollama_base_url: str = os.getenv("OLLAMA_BASE_URL", "http://localhost:11434")
#     ollama_model: str = os.getenv("OLLAMA_MODEL", "llama3.2:3b")

#     # Shared generation parameters
#     temperature: float = float(os.getenv("LLM_TEMPERATURE", "0.1"))
#     max_tokens: int = int(os.getenv("LLM_MAX_TOKENS", "1024"))
#     timeout_seconds: float = float(os.getenv("LLM_TIMEOUT_SECONDS", "30.0"))
#     model: str = os.getenv(
#         "LLM_MODEL",
#         "mock-model",
#     )

#     base_url: str = os.getenv(
#         "LLM_BASE_URL",
#         "",
#     )

#     temperature: float = float(
#         os.getenv(
#             "LLM_TEMPERATURE",
#             "0.0",
#         )
#     )

#     max_tokens: int = int(
#         os.getenv(
#             "LLM_MAX_TOKENS",
#             "1000",
#         )
#     )

#     timeout: int = int(
#         os.getenv(
#             "LLM_TIMEOUT",
#             "120",
#         )
#     )
import os
from dataclasses import dataclass

try:
    from dotenv import load_dotenv
    load_dotenv()
except ImportError:
    pass


@dataclass
class LLMConfig:
    provider: str = os.getenv("LLM_PROVIDER", "online")
    model: str = os.getenv("LLM_MODEL", "openai/gpt-oss-120b")
    base_url: str = os.getenv("LLM_BASE_URL", "https://api.groq.com/openai/v1")
    api_key: str = os.getenv("LLM_API_KEY", "")
    timeout: int = int(os.getenv("LLM_TIMEOUT", "60"))
    temperature: float = float(os.getenv("LLM_TEMPERATURE", "0.0"))