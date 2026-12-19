from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from .config import get_settings
from .routers import complaints, groups
from .routers.auth import member_router, shg_router

app = FastAPI(title="GramConnect API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=get_settings().cors_origin_list,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(RequestValidationError)
async def validation_handler(_: Request, exc: RequestValidationError):
    """Return a single human-readable `detail` string (the React app shows it as-is)."""
    first = exc.errors()[0] if exc.errors() else {}
    loc = [str(p) for p in first.get("loc", []) if p not in ("body", "form", "query")]
    msg = str(first.get("msg", "Invalid request.")).removeprefix("Value error, ")
    detail = f"{loc[-1]}: {msg}" if loc and "Enter" not in msg and "Please" not in msg else msg
    return JSONResponse(status_code=422, content={"detail": detail})


@app.get("/api/health")
def health():
    return {"status": "ok"}


app.include_router(member_router, prefix="/api/auth", tags=["member-auth"])
app.include_router(shg_router, prefix="/api/shg/auth", tags=["shg-auth"])
app.include_router(complaints.router, prefix="/api/complaints", tags=["complaints"])
app.include_router(groups.router, prefix="/api/groups", tags=["groups"])
