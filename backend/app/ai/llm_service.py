from groq import Groq
from app.core.config import settings
from typing import List, Optional
import logging

logger = logging.getLogger(__name__)

_llm_service = None


class LLMService:
    def __init__(self):
        if settings.GROQ_API_KEY:
            self.client = Groq(api_key=settings.GROQ_API_KEY)
            self.model = "llama-3.1-8b-instant"
            self.available = True
        else:
            self.available = False
            logger.warning("GROQ_API_KEY not set. LLM features will be unavailable.")

    def generate_response(
        self,
        context: str,
        question: str,
        chat_history: Optional[List[dict]] = None
    ) -> str:
        """Generate an AI response using RAG context via Groq API."""
        if not self.available:
            return "AI service is unavailable. Please configure the GROQ_API_KEY."

        messages = [
            {"role": "system", "content": "You are KnowledgeHub AI, an intelligent assistant that helps users understand their documents. Answer strictly based on the provided document context. If the context does not contain the answer, state clearly that you cannot find this information in the uploaded documents. Always cite the source documents (document name) for any facts you mention."}
        ]

        if chat_history:
            for msg in chat_history[-6:]:  # Last 3 exchanges
                role = "user" if msg["sender"] == "user" else "assistant"
                messages.append({"role": role, "content": msg['content']})

        # The final user prompt containing the RAG context
        user_prompt = f"DOCUMENT CONTEXT:\n{context}\n\nUSER QUESTION: {question}"
        messages.append({"role": "user", "content": user_prompt})

        try:
            response = self.client.chat.completions.create(
                model=self.model,
                messages=messages,
                temperature=0.0
            )
            return response.choices[0].message.content
        except Exception as e:
            logger.error(f"Groq API error: {e}")
            return "I encountered an error generating a response. Please try again."

    def generate_summary(self, text: str, summary_type: str) -> str:
        """Generate a document summary of the specified type via Groq API."""
        if not self.available:
            return "AI service is unavailable. Please configure the GROQ_API_KEY."

        prompts = {
            "short": "Create a concise summary (2-3 sentences) of the following document content:",
            "detailed": "Create a comprehensive, detailed summary of the following document content. Include main topics, key arguments, important details, and conclusions:",
            "bullet": "Summarize the following document content as a well-organized bullet point list. Group related points and use clear, concise language:",
            "key_concepts": "Extract and explain the key concepts, terms, and ideas from the following document content. For each concept, provide a brief explanation:"
        }

        system_instruction = prompts.get(summary_type, prompts["short"])
        user_prompt = f"{system_instruction}\n\n{text[:8000]}"

        try:
            response = self.client.chat.completions.create(
                model=self.model,
                messages=[
                    {"role": "system", "content": "You are an expert document summarizer."},
                    {"role": "user", "content": user_prompt}
                ],
                temperature=0.2
            )
            return response.choices[0].message.content
        except Exception as e:
            logger.error(f"Groq summary error: {e}")
            return "Failed to generate summary. Please try again."


def get_llm_service() -> LLMService:
    """Return a singleton LLM service."""
    global _llm_service
    if _llm_service is None:
        _llm_service = LLMService()
    return _llm_service
