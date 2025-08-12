"""FastAPI application main module."""

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse, JSONResponse
import os

from app.api import auth, wallet, pings, health
from app.core.config import settings

app = FastAPI(
    title="Ping Backend",
    description="Ping app backend - MVP stage",
    version="0.1.0",
    debug=settings.DEBUG
)

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Allow all origins for MVP
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Global exception handler for JSON errors
@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    """Handle all exceptions and return JSON responses."""
    # Log the error for debugging
    print(f"Unhandled exception: {str(exc)}")
    
    # Return JSON error response
    return JSONResponse(
        status_code=500,
        content={"detail": str(exc)}
    )

# Mount static files
static_path = os.path.join(os.path.dirname(__file__), "static")
app.mount("/static", StaticFiles(directory=static_path), name="static")

# Mount webapp for Telegram WebApp
webapp_path = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), "webapp")
if os.path.exists(webapp_path):
    app.mount("/webapp", StaticFiles(directory=webapp_path), name="webapp")

# Root route to serve index.html
@app.get("/")
async def serve_frontend():
    """Serve the frontend index.html."""
    return FileResponse(os.path.join(static_path, "index.html"))

# Include routers with /api/v1 prefix
app.include_router(health.router, prefix="/api/v1", tags=["health"])
app.include_router(auth.router, prefix="/api/v1/auth", tags=["auth"])
app.include_router(wallet.router, prefix="/api/v1/wallet", tags=["wallet"])
app.include_router(pings.router, prefix="/api/v1/pings", tags=["pings"])


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "app.main:app",
        host=settings.HOST,
        port=settings.PORT,
        reload=settings.DEBUG
    )
