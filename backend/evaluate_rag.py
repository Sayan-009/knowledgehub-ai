import os
import sys

class TelemetryFilter:
    def __init__(self, stream):
        self.stream = stream
    def write(self, data):
        if "Failed to send telemetry event" not in str(data):
            self.stream.write(data)
    def flush(self):
        self.stream.flush()

sys.stdout = TelemetryFilter(sys.stdout)
sys.stderr = TelemetryFilter(sys.stderr)

os.environ["ANONYMIZED_TELEMETRY"] = "False"

import asyncio
import time
from groq import Groq
from app.core.config import settings
from app.database.session import async_session_factory
from app.models.user import User
from app.ai.rag_service import get_rag_service
from sqlalchemy import select

async def run_evaluation():
    print("=" * 60)
    print(" KNOWLEDGEHUB AI - RAG PIPELINE EVALUATION (GROQ Llama3) ")
    print("=" * 60)
    
    # Setup Groq Client
    if not settings.GROQ_API_KEY:
        print(" Error: GROQ_API_KEY is not set.")
        return
        
    groq_client = Groq(api_key=settings.GROQ_API_KEY)
    rag = get_rag_service()
    
    async with async_session_factory() as db:
        user = (await db.execute(select(User).limit(1))).scalar_one_or_none()
        
    if not user:
        print(" No users found in database. Please register and upload a document first.")
        return
        
    print(f" Evaluating context for User ID: {user.id}")
    
    # Test Questions
    test_queries = [
        "What are the main topics discussed in my documents?",
        "Can you summarize the key takeaways?"
    ]
    
    for i, query in enumerate(test_queries, 1):
        print(f"\n[{i}/{len(test_queries)}] Running Query: '{query}'")
        
        # 1. Measure Latency & Context
        start_time = time.time()
        
        try:
            result = rag.query(user.id, query)
            response = result["response"]
            sources = result["sources"]
            latency = time.time() - start_time
            
            context_size = sum(len(src["chunk_text"]) for src in sources)
            avg_relevance = sum(src["score"] for src in sources) / len(sources) if sources else 0
            
            print(f"   Latency: {latency:.2f} seconds")
            print(f"   Retrieved Context: {len(sources)} chunks ({context_size} characters)")
            print(f"   Avg Cosine Similarity (Context Relevance): {avg_relevance:.2%}")
            print("-" * 40)

            
            # 2. Evaluate Groundedness & Answer Relevance using LLM-as-a-judge (Groq)
            eval_prompt = f"""
            You are an expert AI evaluator. Rate the following RAG system response on a scale of 0 to 10 for two metrics:
            1. GROUNDEDNESS: Is the answer entirely based on the provided context without hallucinations?
            2. ANSWER RELEVANCE: Does the answer directly address the user's question?
            
            Question: {query}
            Context Chunks: {len(sources)}
            AI Answer: {response}
            
            Output ONLY a valid JSON object in this exact format, with no markdown formatting or backticks:
            {{"groundedness": 9.5, "answer_relevance": 10.0}}
            """
            
            try:
                eval_result = groq_client.chat.completions.create(
                    model="llama-3.1-8b-instant",
                    messages=[{"role": "user", "content": eval_prompt}],
                    temperature=0.0
                )
                score_text = eval_result.choices[0].message.content.strip()
                # Clean up any potential markdown if Llama returned it despite prompt
                if score_text.startswith("```json"):
                    score_text = score_text.replace("```json", "").replace("```", "").strip()
                elif score_text.startswith("```"):
                    score_text = score_text.replace("```", "").strip()
                    
                import json
                scores = json.loads(score_text)
                
                print(f"   Groundedness Score:    {scores.get('groundedness', 'N/A')} / 10.0")
                print(f"   Answer Relevance:      {scores.get('answer_relevance', 'N/A')} / 10.0")
            except Exception as e:
                print(f"   LLM Evaluation failed: {e}")
                
        except Exception as e:
            print(f"   Query failed: {e}")
            
    print("\n" + "=" * 60)
    print(" EVALUATION COMPLETE ")
    print("=" * 60)

if __name__ == "__main__":
    asyncio.run(run_evaluation())
