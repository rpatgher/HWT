from fastapi import FastAPI, HTTPException
from app.schema import ReadCalendarInput
from app.handler import run_tool

app = FastAPI()

@app.get("/health")
def health():
    return {"status": "ok"}

@app.post("/run")
async def run(data: ReadCalendarInput):
    try:
        result = await run_tool(data)
        return {
            "ok": True,
            "result": result
        }
    except Exception as e:
        print(e)
        return {
            "ok": False,
            "error": str(e)
        }
