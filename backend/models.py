from pydantic import BaseModel, Field
from typing import Optional, List


class AnalyzeRequest(BaseModel):
    input_text: str = Field(..., min_length=10, description="The code or idea to analyze")
    input_type: str = Field(default="auto", description="'code', 'idea', or 'auto'")
    mode: str = Field(default="review", description="'review','debug','explain','optimize','security','ask'")
    language: Optional[str] = Field(default=None, description="Detected or specified language")


class QuickAskRequest(BaseModel):
    question: str = Field(..., min_length=5, description="A coding question")
    code_context: Optional[str] = Field(default=None, description="Optional code snippet for context")


class QuickAskResponse(BaseModel):
    success: bool
    answer: str
    follow_ups: List[str] = []
    error: Optional[str] = None


class SectionScore(BaseModel):
    score: Optional[float] = None
    max_score: Optional[float] = None


class AnalysisSection(BaseModel):
    title: str
    emoji: str
    content: str
    score: Optional[SectionScore] = None


class AnalyzeResponse(BaseModel):
    success: bool
    input_type: str
    mode: str = "review"
    language: Optional[str] = None
    sections: list[AnalysisSection]
    final_decision: str
    confidence_score: int
    readiness_score: Optional[float] = None
    code_quality_score: Optional[float] = None
    improved_code: Optional[str] = None
    error: Optional[str] = None
