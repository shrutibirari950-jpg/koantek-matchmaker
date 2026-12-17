# Skill & Knowledge Matchmaker (local copy)

Saved from Cursor workspace on 2025-12-17.

## Run

```powershell
cd C:\Users\ShrutiBirari\Documents\koantek-matchmaker
docker compose up -d

cd backend
py -3.11 -m venv .venv
.\.venv\Scripts\pip install -r requirements.txt
.\.venv\Scripts\uvicorn main:app --reload --port 8000

cd ..\frontend
npm install
npm run dev
```

- UI: http://localhost:5173  
- API docs: http://localhost:8000/docs  

Full split source backup (optional):  
`%LOCALAPPDATA%\Cursor\AgentStores\cursor_agent_stores\t10295157-u190358754\files\koantek-matchmaker-archive`