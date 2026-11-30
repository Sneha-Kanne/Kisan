import uvicorn
import os

if __name__ == "__main__":
    port = int(os.environ.get("PORT", 8000))
    host = os.environ.get("HOST", "127.0.0.1")
    print(f"http://{host}:{port}")
    uvicorn.run("app.main:app", host=host, port=port, reload=True, log_level="critical", access_log=False)