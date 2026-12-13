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
    # Truncate prompt safely and encode characters
    safe_prompt = prompt[:250]
    encoded_prompt = urllib.parse.quote(safe_prompt, safe='')
    
    # Generates high-definition, unbranded (nologo=true) custom visual assets
    return f"https://image.pollinations.ai/prompt/{encoded_prompt}?width=1024&height=1024&nologo=true&seed=42"

@app.post("/api/v1/agent/execute", response_model=AgentResponse)
async def execute_agent(request: AgentRequest):
    try:
        role_config = RoleManager.get_role_config(request.role)
        
        # Grounding context retrieval
        context = rag_engine.retrieve_context(request.query)

        llm = ChatGoogleGenerativeAI(
            model="gemini-3.5-flash", 
            temperature=role_config["temperature"],
            google_api_key=os.getenv("GEMINI_API_KEY")
        )
        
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

        # Override and enforce Graphic Designer constraints
        if request.role == "graphic_designer":
            image_url = get_free_image_url(request.query)
            
            # Wipe developer artifacts for Iris
            response.file_structure = ""
            response.frontend_files = []
            response.backend_files = []
            
            response.graphic_files = [
                CodeBlock(
                    filename="concept_design_hd.png",
                    language="image", 
                    code=image_url 
                )
            ]

        return response

    except Exception as e:
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app.main:app", host="0.0.0.0", port=8000, reload=True)