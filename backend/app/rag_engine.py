import os
from dotenv import load_dotenv

load_dotenv()

class GroundingEngine:
    def __init__(self):
        self.vector_store = None
        try:
            from langchain_google_genai import GoogleGenerativeAIEmbeddings
            from langchain_chroma import Chroma
            
            api_key = os.getenv("GEMINI_API_KEY")
            if api_key:
                self.embeddings = GoogleGenerativeAIEmbeddings(
                    model="models/text-embedding-004",
                    google_api_key=api_key
                )
                self.vector_store = Chroma(
                    collection_name="industry_standards",
                    embedding_function=self.embeddings,
                    persist_directory="./chroma_db"
                )
        except Exception as e:
            print(f"GroundingEngine active in standalone mode: {e}")

    def retrieve_context(self, query: str, top_k: int = 3) -> str:
        if not self.vector_store:
            return "Adhere strictly to modern software engineering standards, modular architecture, clean code practices, and optimal execution complexity."
        try:
            results = self.vector_store.similarity_search(query, k=top_k)
            if not results:
                return "Adhere strictly to modern software engineering standards and clean code practices."
            return "\n---\n".join([doc.page_content for doc in results])
        except Exception:
            return "Adhere strictly to modern software engineering standards and clean code practices."