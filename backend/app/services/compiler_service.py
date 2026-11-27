import httpx
from typing import Dict, Any

JUDGE0_LANGUAGE_MAP = {
    "java": 62,        # Java (OpenJDK 13.0.1)
    "python": 71,      # Python (3.8.1)
    "javascript": 63,  # JavaScript (Node.js 12.14.0)
    "c": 50,           # C (GCC 9.2.0)
    "cpp": 54,         # C++ (GCC 9.2.0)
    "sql": 82          # SQL (SQLite 3.27.2)
}

async def execute_code_remote(language: str, code: str, stdin: str = "") -> Dict[str, Any]:
    lang_key = (language or "java").lower()

    if lang_key == "html":
        return {
            "stdout": "HTML preview ready",
            "isHtml": True
        }

    lang_id = JUDGE0_LANGUAGE_MAP.get(lang_key, 62)

    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            response = await client.post(
                "https://ce.judge0.com/submissions?base64_encoded=false&wait=true",
                json={
                    "source_code": code,
                    "language_id": lang_id,
                    "stdin": stdin or ""
                }
            )

        if response.status_code != 200 and response.status_code != 201:
            return {"stderr": f"Compiler service error (HTTP {response.status_code})"}

        data = response.json()
        output = ""
        if data.get("compile_output"):
            output += "Compile Output:\n" + data["compile_output"] + "\n\n"
        if data.get("stdout"):
            output += data["stdout"]
        if data.get("stderr"):
            output += ("\n" if output else "") + data["stderr"]
        if data.get("message"):
            output += ("\n" if output else "") + data["message"]

        return {
            "stdout": output or "Program finished successfully with no output.",
            "stderr": data.get("stderr"),
            "compile_output": data.get("compile_output"),
            "status": data.get("status")
        }
    except Exception as e:
        return {"stderr": f"Failed to execute code: {str(e)}"}
