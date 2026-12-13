from src.llm.llm_client import LLMResponse
from src.prompts.prompt_builder import PromptBuilder
from src.rag_service import RAGService
from src.retrieval.context_builder import ContextBuilder
from src.retrieval.evidence_analyzer import EvidenceAnalyzer
from src.retrieval.grounding import GroundingValidator


class _EmptyRetriever:
    def __init__(self):
        self.query = None

    def retrieve(self, **kwargs):
        self.query = kwargs["question"]
        return []


class _RecordingLLM:
    def __init__(self, content=None, error=None):
        self.content = content
        self.error = error
        self.calls = []

    def generate(self, system_prompt, user_prompt):
        self.calls.append((system_prompt, user_prompt))
        if self.error:
            raise self.error
        return LLMResponse(
            content=self.content,
            model="test-model",
            provider="test",
        )


def _service_for_history_test(retriever, llm_client):
    return RAGService(
        retriever=retriever,
        context_builder=ContextBuilder(),
        prompt_builder=PromptBuilder(),
        llm_client=llm_client,
        grounding_validator=GroundingValidator(
            minimum_score=-100.0,
        ),
        evidence_analyzer=EvidenceAnalyzer(
            llm_client=llm_client,
        ),
    )


def test_query_rewriting_uses_recent_history():
    retriever = _EmptyRetriever()
    llm_client = _RecordingLLM(
        content="remote work approval process",
    )
    service = _service_for_history_test(retriever, llm_client)

    service.answer(
        question="Who approves it?",
        chat_history=[
            {"role": "user", "content": "Tell me about remote work."},
            {"role": "assistant", "content": "The policy discusses remote work."},
        ],
    )

    assert retriever.query == "remote work approval process"
    assert len(llm_client.calls) == 1
    assert "Who approves it?" in llm_client.calls[0][1]


def test_query_rewriting_is_skipped_without_history():
    retriever = _EmptyRetriever()
    llm_client = _RecordingLLM(content="unused")
    service = _service_for_history_test(retriever, llm_client)

    service.answer(question="What is the leave policy?")

    assert retriever.query == "What is the leave policy?"
    assert llm_client.calls == []


def test_query_rewriting_falls_back_when_llm_fails():
    retriever = _EmptyRetriever()
    llm_client = _RecordingLLM(error=RuntimeError("LLM unavailable"))
    service = _service_for_history_test(retriever, llm_client)

    service.answer(
        question="Who approves it?",
        chat_history=[
            {"role": "user", "content": "Tell me about remote work."},
        ],
    )

    assert retriever.query == "Who approves it?"


def test_rag_service():
    from src.embeddings.embedder import Embedder
    from src.llm.config import LLMConfig
    from src.llm.llm_factory import create_llm_client
    from src.llm.mock_llm import MockLLMClient
    from src.retrieval.retriever import Retriever
    from src.security.access_context import AccessContext
    from src.vectordb.vector_store import PostgresVectorStore

    # -----------------------------------------
    # Create dependencies
    # -----------------------------------------

    embedder = Embedder()

    vector_store = (
        PostgresVectorStore()
    )

    retriever = Retriever(
        embedder=embedder,
        vector_store=vector_store,
    )

    context_builder = (
        ContextBuilder()
    )

    prompt_builder = (
        PromptBuilder()
    )

    # llm_client = (
    #     MockLLMClient()
    # )
    # config = LLMConfig(
    #     provider="local",
    #     model="llama3.2:3b",
    #     base_url="http://localhost:11434",
    # )

    llm_client = create_llm_client(LLMConfig())

    # -----------------------------------------
    # Create RAG service
    # -----------------------------------------

    rag_service = RAGService(
        retriever=retriever,
        context_builder=context_builder,
        prompt_builder=prompt_builder,
        llm_client=llm_client,
        grounding_validator=GroundingValidator(minimum_score=-100.0),
        evidence_analyzer=EvidenceAnalyzer(llm_client=llm_client),
        
    )

    # -----------------------------------------
    # Ask question
    # -----------------------------------------

    question = (
        "Can employees work remotely?"
    )

    result = rag_service.answer(
        question=question,
        top_k=3,
        similarity_threshold=0.5,
        access_context=AccessContext(
            user_id="test-user",
            department="HR",  # match the department of your uploaded PDF
            roles=["ADMIN"],
            is_admin=True,
        ),
    )

    # -----------------------------------------
    # Display result
    # -----------------------------------------

    print("\n")
    print("=" * 70)
    print("QUESTION")
    print("=" * 70)

    print(question)

    print("\n")
    print("=" * 70)
    print("ANSWER")
    print("=" * 70)

    print(result["answer"])

    print("\n")
    print("=" * 70)
    print("SOURCES")
    print("=" * 70)

    for source in result["sources"]:

        print(
            f"Document: "
            f"{source['document_name']}"
        )

        print(
            f"Version: "
            f"{source['document_version_id']}"
        )

        print(
            f"Page: "
            f"{source['page_number']}"
        )

        print(
            f"Score: "
            f"{source['score']:.4f}"
        )

        print("-" * 40)

    # -----------------------------------------
    # Assertions
    # -----------------------------------------

    assert result["answer"]

    assert result["sources"]

    if isinstance(llm_client, MockLLMClient):
        assert (
            "MOCK LLM RESPONSE"
            in result["answer"]
        )