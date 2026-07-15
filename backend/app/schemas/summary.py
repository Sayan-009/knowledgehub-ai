from pydantic import BaseModel, field_validator


class SummaryRequest(BaseModel):
    summary_type: str = "short"

    @field_validator("summary_type")
    @classmethod
    def validate_summary_type(cls, v: str) -> str:
        allowed = ["short", "detailed", "bullet", "key_concepts"]
        if v not in allowed:
            raise ValueError(f"summary_type must be one of: {allowed}")
        return v


class SummaryResponse(BaseModel):
    summary: str
    summary_type: str
    document_name: str
