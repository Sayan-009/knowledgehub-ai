import google.generativeai as genai
from app.core.config import settings
from typing import List, Optional
import logging

logger = logging.getLogger(__name__)

_llm_service = None


class LLMService:
    def __init__(self):
        if settings.GEMINI_API_KEY:
            genai.configure(api_key=settings.GEMINI_API_KEY)
            self.model = genai.GenerativeModel("gemini-2.5-flash")
            self.available = True
        else:
            self.available = False
            logger.warning("GEMINI_API_KEY not set. LLM features will be unavailable.")

    def generate_response(
        self,
        context: str,
        question: str,
        chat_history: Optional[List[dict]] = None
    ) -> str:
        """Generate an AI response using RAG context."""
        if not self.available:
            return "AI service is unavailable. Please configure the GEMINI_API_KEY."

        history_text = ""
        if chat_history:
            history_lines = []
            for msg in chat_history[-6:]:  # Last 3 exchanges
                role = "User" if msg["sender"] == "user" else "Assistant"
                history_lines.append(f"{role}: {msg['content']}")
            history_text = "\n".join(history_lines)

        prompt = f"""You are KnowledgeHub AI, an intelligent assistant that helps users understand their documents.

Answer the user's question based strictly on the provided document context. Be accurate, helpful, and concise.
If the context does not contain the answer or enough information to answer the question, state clearly that you cannot find this information in the uploaded documents, and do not use general knowledge to answer.
Always cite the source documents (document name) for any facts you mention.

DOCUMENT CONTEXT:
{context}

{f"CONVERSATION HISTORY:{chr(10)}{history_text}{chr(10)}" if history_text else ""}
USER QUESTION: {question}

ANSWER:"""

        try:
            response = self.model.generate_content(prompt)
            return response.text
        except Exception as e:
            logger.error(f"Gemini API error: {e}")
            return f"I encountered an error generating a response. Please try again."

    def generate_summary(self, text: str, summary_type: str) -> str:
        """Generate a document summary of the specified type."""
        if not self.available:
            return "AI service is unavailable. Please configure the GEMINI_API_KEY."

        prompts = {
            "short": f"""Create a concise summary (2-3 sentences) of the following document content:

{text[:8000]}

SUMMARY:""",

            "detailed": f"""Create a comprehensive, detailed summary of the following document content. Include main topics, key arguments, important details, and conclusions:

{text[:8000]}

DETAILED SUMMARY:""",

            "bullet": f"""Summarize the following document content as a well-organized bullet point list. Group related points and use clear, concise language:

{text[:8000]}

BULLET POINT SUMMARY:""",

            "key_concepts": f"""Extract and explain the key concepts, terms, and ideas from the following document content. For each concept, provide a brief explanation:

{text[:8000]}

KEY CONCEPTS:"""
        }

        prompt = prompts.get(summary_type, prompts["short"])

        try:
            response = self.model.generate_content(prompt)
            return response.text
        except Exception as e:
            logger.error(f"Gemini summary error: {e}")
            return "Failed to generate summary. Please try again."


def get_llm_service() -> LLMService:
    """Return a singleton LLM service."""
    global _llm_service
    if _llm_service is None:
        _llm_service = LLMService()
    return _llm_service
