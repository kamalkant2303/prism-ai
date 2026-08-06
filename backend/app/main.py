from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from langchain_google_genai import ChatGoogleGenerativeAI
from langchain_core.prompts import ChatPromptTemplate
import os
import urllib.parse
from dotenv import load_dotenv

from app.schemas import AgentRequest, AgentResponse, CodeBlock
from app.role_manager import RoleManager
from app.rag_engine import GroundingEngine

load_dotenv()

app = FastAPI(title="Prism AI Platform")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

rag_engine = GroundingEngine()

def get_free_image_url(prompt: str) -> str:
    # Truncate and encode the prompt safely
    safe_prompt = prompt[:200]
    encoded_prompt = urllib.parse.quote(safe_prompt, safe='')
    
    # Reliable dynamic placeholder for instant testing without API keys
    return f"https://picsum.photos/seed/{encoded_prompt}/1024/1024"

@app.post("/api/v1/agent/execute", response_model=AgentResponse)
async def execute_agent(request: AgentRequest):
    try:
        role_config = RoleManager.get_role_config(request.role)
        context = rag_engine.retrieve_context(request.query)

        llm = ChatGoogleGenerativeAI(
            model="gemini-3-flash-preview", 
            temperature=role_config["temperature"],
            google_api_key=os.getenv("GEMINI_API_KEY")
        )
        
        # Native Structured Outputs guarantees perfect JSON escaping
        structured_llm = llm.with_structured_output(AgentResponse)

        system_prompt = (
            f"{role_config['system_prompt']}\n\n"
            f"Grounding Guidance:\n{context}\n"
        )

        prompt = ChatPromptTemplate.from_messages([
            ("system", system_prompt),
            ("human", "Task: {user_query}")
        ])

        chain = prompt | structured_llm
        response = chain.invoke({"user_query": request.query})

        if request.role == "graphic_designer":
            image_url = get_free_image_url(request.query)
            if not response.graphic_files:
                response.graphic_files = []
                
            response.graphic_files.insert(0, CodeBlock(
                filename="concept_design.png",
                language="image", 
                code=image_url 
            ))

        return response

    except Exception as e:
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app.main:app", host="0.0.0.0", port=8000, reload=True)