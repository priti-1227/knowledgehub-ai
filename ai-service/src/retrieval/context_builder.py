from src.retrieval.models import RetrievalResult


class ContextBuilder:
    """
    Converts retrieved chunks into structured context
    that can safely be provided to an LLM.
    """

    def build(
        self,
        results: list[RetrievalResult],
    ) -> str:

        if not results:
            return ""

        context_parts = []
        ordered_results = sorted(
            results,
            key=lambda result: (
                result.document_id,
                result.page_number
                if result.page_number is not None
                else -1,
                result.chunk_index,
            ),
        )

        for result in ordered_results:

            source = (
                f"Document: {result.document_name}"
            )

            if result.page_number is not None:
                source += (
                    f" | Page "
                    f"{result.page_number}"
                )

            context_parts.append(
                f"""
{source}
Chunk: {result.chunk_index}
Relevance Score: {result.score:.4f}

Content:
{result.content}
""".strip()
            )

        return "\n\n".join(
            context_parts
        )