from src.embeddings.embedder import Embedder
from src.prompts.prompt_builder import PromptBuilder
from src.retrieval.context_builder import ContextBuilder
from src.retrieval.models import RetrievalResult
from src.retrieval.retriever import Retriever
from src.vectordb.vector_store import (
    PostgresVectorStore,
)


def test_prompt_builder_includes_history_as_non_evidence():
    prompts = PromptBuilder().build(
        question="Who approves it?",
        context="Remote work requires manager approval.",
        chat_history=[
            {"role": "user", "content": "Tell me about remote work."},
            {"role": "assistant", "content": "The policy describes remote work."},
        ],
    )

    assert "Who approves it?" in prompts["user"]
    assert "USER: Tell me about remote work." in prompts["user"]
    assert "not factual evidence" in prompts["user"]
    assert "Use only the supplied document context" in prompts["system"]
    assert "rely exclusively on the current chunks" in prompts["system"]


def test_context_builder_orders_chunks_by_document_page_and_chunk():
    results = [
        RetrievalResult(
            chunk_id=3,
            document_id=2,
            document_version_id=1,
            document_name="Resume",
            chunk_index=2,
            content="Project three",
            page_number=2,
            score=0.9,
            metadata={},
        ),
        RetrievalResult(
            chunk_id=2,
            document_id=2,
            document_version_id=1,
            document_name="Resume",
            chunk_index=1,
            content="Project two",
            page_number=2,
            score=0.95,
            metadata={},
        ),
        RetrievalResult(
            chunk_id=1,
            document_id=2,
            document_version_id=1,
            document_name="Resume",
            chunk_index=0,
            content="Project one",
            page_number=1,
            score=0.8,
            metadata={},
        ),
    ]

    context = ContextBuilder().build(results)

    assert context.index("Project one") < context.index("Project two")
    assert context.index("Project two") < context.index("Project three")
    assert "Document: Resume | Page 1" in context
    assert "Chunk: 0" in context
    assert "[Source" not in context


def test_prompt_disallows_source_number_citations():
    prompts = PromptBuilder().build(
        question="Describe the listed projects.",
        context="Document: Resume | Page 1\nChunk: 0\nProject details.",
    )

    assert "Do not include raw source number citations" in prompts["system"]
    assert "[Source 1]" in prompts["system"]


def test_prompt_pipeline():

    question = (
        "Can employees work remotely?"
    )

    # -----------------------------------------
    # 1. Retrieve
    # -----------------------------------------

    retriever = Retriever(
        embedder=Embedder(),
        vector_store=PostgresVectorStore(),
    )

    results = retriever.retrieve(
        question=question,
        top_k=3,
        similarity_threshold=0.5,
    )

    assert results

    # -----------------------------------------
    # 2. Build context
    # -----------------------------------------

    context_builder = ContextBuilder()

    context = context_builder.build(
        results
    )

    assert context

    # -----------------------------------------
    # 3. Build prompt
    # -----------------------------------------

    prompt_builder = PromptBuilder()

    prompts = prompt_builder.build(
        question=question,
        context=context,
    )

    # -----------------------------------------
    # 4. Display
    # -----------------------------------------

    print("\n")
    print("=" * 70)
    print("SYSTEM PROMPT")
    print("=" * 70)

    print(prompts["system"])

    print("\n")
    print("=" * 70)
    print("USER PROMPT")
    print("=" * 70)

    print(prompts["user"])

    # -----------------------------------------
    # Assertions
    # -----------------------------------------

    assert "KnowledgeHub AI" in prompts["system"]

    assert question in prompts["user"]

    assert "Work From Home" in prompts["user"]