from fastapi import APIRouter
from backend.app.schemas.ai import CodeExecutionRequest, CodeExecutionResponse
from backend.app.services.compiler_service import execute_code_remote

router = APIRouter(prefix="/code", tags=["Code Execution Engine"])

@router.post("/execute", response_model=CodeExecutionResponse)
async def execute_code(payload: CodeExecutionRequest):
    """Execute code remotely using Judge0 or return HTML preview."""
    result = await execute_code_remote(
        language=payload.language,
        code=payload.code,
        stdin=payload.stdin or ""
    )
    return CodeExecutionResponse(
        stdout=result.get("stdout"),
        stderr=result.get("stderr"),
        compile_output=result.get("compile_output"),
        status=result.get("status"),
        isHtml=result.get("isHtml", False)
    )
