from pydantic import BaseModel, Field
from typing import List

class AgentRequest(BaseModel):
    role: str
    query: str

class CodeBlock(BaseModel):
    filename: str = Field(description="Name of the file with extension (e.g., main.py, App.tsx)")
    language: str = Field(description="Programming language (e.g., typescript, python, markdown)")
    code: str = Field(description="Complete, functional, error-free code")

class AgentResponse(BaseModel):
    role: str = Field(description="The active profile role")
    summary: str = Field(description="Detailed explanation of the solution or design choices")
    file_structure: str = Field(default="", description="ASCII tree flowchart of folders and files")
    frontend_files: List[CodeBlock] = Field(default_factory=list, description="All frontend files")
    backend_files: List[CodeBlock] = Field(default_factory=list, description="All backend files")
    graphic_files: List[CodeBlock] = Field(default_factory=list, description="Generated images and visual assets")