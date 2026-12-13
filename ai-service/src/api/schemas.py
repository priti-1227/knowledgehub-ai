from pydantic import BaseModel, Field
from typing import Literal

class ChatTurn(BaseModel):
    role: Literal["user", "assistant"]
    content: str

class ChatRequest(BaseModel):
    """
    Request sent by the main backend to the AI service.
    """

    question: str = Field(
        min_length=1,
        max_length=2000,
    )

    chat_history: list[ChatTurn] = Field(
        default_factory=list,
        max_length=6,
    )

    user_id: str

    department: str | None = None

    roles: list[str] = []

    is_admin: bool = False

    top_k: int = Field(
        default=5,
        ge=1,
        le=20,
    )

    similarity_threshold: float = Field(
        default=0.5,
        ge=0.0,
        le=1.0,
    )

class ConflictResponse(BaseModel):
    has_conflict: bool

    level: Literal[
        "none",
        "partial",
        "full",
    ]

    reason: str

class SourceResponse(BaseModel):

    chunk_id: int

    document_id: int

    document_version_id: int

    document_name: str

    page_number: int | None

    score: float

class TokenUsageResponse(BaseModel):
    prompt_tokens: int | None = None

    completion_tokens: int | None = None

    total_tokens: int | None = None
class RetrievalDiagnosticResponse(BaseModel):
    chunk_id: int | str

    document_name: str

    vector_score: float | None = None

    rrf_score: float | None = None

    reranker_score: float | None = None

    page_number: int | None = None
class ChatResponse(BaseModel):

    answer: str

    grounded: bool

    answer_status: Literal[
        "answered",
        "answered_with_conflict",
        "conflict",
        "not_found",
    ]

    conflict: ConflictResponse

    grounding_reason: str

    best_score: float | None

    model: str | None

    provider: str | None

    sources: list[SourceResponse]
class IngestDocumentRequest(BaseModel):
    """
    Request sent by the main backend when a document
    needs to be processed by the AI service.
    """

    file_path: str = Field(
        min_length=1,
        max_length=2000,
    )

    document_name: str = Field(
        min_length=1,
        max_length=500,
    )

    department: str | None = Field(
        default=None,
        max_length=200,
    )


class IngestDocumentResponse(BaseModel):
    """
    Result of the AI indexing process.
    """

    status: str

    document_id: int | None = None

    version_id: int | None = None

    version_number: int | None = None

    chunks: int = 0
