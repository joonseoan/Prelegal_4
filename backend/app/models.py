"""Request and response schemas."""

from pydantic import BaseModel, field_validator


class Credentials(BaseModel):
    email: str
    password: str

    @field_validator("email")
    @classmethod
    def _email_looks_valid(cls, value: str) -> str:
        value = value.strip().lower()
        if "@" not in value or value.startswith("@") or value.endswith("@"):
            raise ValueError("email must contain a local and domain part")
        return value

    @field_validator("password")
    @classmethod
    def _password_min_length(cls, value: str) -> str:
        if len(value) < 8:
            raise ValueError("password must be at least 8 characters")
        return value


class UserResponse(BaseModel):
    id: int
    email: str


class AuthResponse(BaseModel):
    """Returned by signup and signin: the user plus a fresh session token."""

    id: int
    email: str
    token: str


class SaveDocumentRequest(BaseModel):
    doc_id: str
    title: str
    payload: dict

    @field_validator("doc_id", "title")
    @classmethod
    def _not_blank(cls, value: str) -> str:
        if not value.strip():
            raise ValueError("must not be empty")
        return value.strip()


class DocumentSummary(BaseModel):
    id: int
    doc_id: str
    title: str
    created_at: str
    updated_at: str


class DocumentDetail(DocumentSummary):
    payload: dict


class ExtractRequest(BaseModel):
    text: str

    @field_validator("text")
    @classmethod
    def _not_blank(cls, value: str) -> str:
        if not value.strip():
            raise ValueError("text must not be empty")
        return value
