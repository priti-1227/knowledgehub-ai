from src.embeddings.embedder import Embedder
from src.prompts.prompt_builder import PromptBuilder
from src.retrieval.context_builder import ContextBuilder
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