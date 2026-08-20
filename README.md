## SajiloSewa RAG Assistant

Voice/text assistant that exposes Nepal’s passport/citizenship/PAN knowledge base through a Flask API and a Vite/React front-end. The backend wraps OpenAI RAG (vector store + file search) with an admin surface for dataset switching and document editing. The frontend offers bilingual chat, voice capture, and an admin console.

> **Prototype status:** This is a hackathon implementation that depends on a separately configured OpenAI API key and vector store. It is not a production government service, and its responses should not replace official guidance.

### Project context and attribution

SajiloSewa was developed in the Protobytes Hackathon 2.0 context around **Team VoiceNepal**. This repository contains Dilasha Adhikari's Flask/OpenAI RAG implementation snapshot. The broader team project and contributor list are available in the [Team VoiceNepal repository](https://github.com/manusharansah/protobytes-2.0-team-VoiceNepal).

The team included:

- [Aman Kumar Ray](https://github.com/amann45)
- [Aayam Tiwari](https://github.com/aayamtiwari123)
- [Dilasha Adhikari](https://github.com/dilasha68)
- [Manu Sharan Kumar](https://github.com/manusharansah)

### Repository Layout

- `app.py`: Flask server (`/ask`, `/files`, admin APIs).
- `rag_service.py`: OpenAI file-search helper with local fallback.
- `ingest_kb.py`: Bulk uploader for PDFs, DOCX, CSV, XLS/XLSX, MD into the active OpenAI vector store.
- `knowledge_base/`: Markdown + source docs surfaced to the model.
- `frontend/`: Vite + React app (chat UI + admin panel).
- `requirements.txt`: Python dependencies for the API, ingestion, and evaluation helpers.

### Prerequisites

- Python 3.11+ (match the version used for your virtualenv).
- Node.js 18+ and npm.
- OpenAI API key with access to `gpt-4.1-mini` (and a vector store id).

### Initial Setup

1. **Clone & install backend deps**
   ```bash
   git clone https://github.com/dilasha68/hackathon.git
   cd hackathon
   python -m venv .venv
   source .venv/bin/activate
   # Windows: .venv\Scripts\activate
   pip install -r requirements.txt
   ```
2. **Configure environment**
   - Copy `.env.example` to `.env` and set:
     ```
     OPENAI_API_KEY=<your key>
     VECTOR_STORE_ID=<existing vs_... id>
     MODEL_ANSWER=gpt-4.1-mini
     MODEL_INTENT=gpt-4.1-mini
     MOCK_MODE=false
     ADMIN_ACCESS_CODE=<code for admin endpoints>
     ```
   - `datasets.json` holds named vector stores, and `active_dataset.txt` chooses the default.
3. **Install frontend deps**
   ```bash
   cd frontend
   npm install
   ```

### Running the stack

1. **Backend** (from repo root):
   ```bash
   source .venv/bin/activate
   # Windows: .venv\Scripts\activate
   python app.py  # serves http://127.0.0.1:5000
   ```

2. **Frontend** (new terminal):
   ```bash
   cd frontend
   npm run dev     # Vite dev server on http://localhost:5173
   ```

   The React app expects `VITE_API_URL` in `frontend/.env` if the backend is not the default `http://127.0.0.1:5000`.

### Updating the Knowledge Base

1. Drop PDFs/DOCX/CSV/XLS files into `knowledge_base/` (or other folders the ingestor scans).
2. Ensure `.env` has `VECTOR_STORE_ID` pointing to your OpenAI vector store.
3. Run:
   ```bash
   source .venv/bin/activate
   # Windows: .venv\Scripts\activate
   python ingest_kb.py
   ```
   Every supported file (excluding `venv/`, `node_modules/`, etc.) is uploaded and batched into the vector store. Status is printed on completion.
4. Use the frontend admin console (Admin tab) or CLI menu in `rag_service.py` to switch datasets, edit markdown files, or verify active dataset info.

### Using the Assistant

- Start both servers.
- Visit `http://localhost:5173`:
  - Ask questions via text or voice (Nepali/English).
  - The backend will attach relevant documents automatically; download buttons surface from `/files/<slug>`.
- For admin operations (dataset switching, editing KB), enter the access code on the Admin tab to unlock the console.

### Customizing UI Assets

The current theme uses placeholder gradients. Add your own hero/notice/link images by dropping files into `frontend/src/assets/` and updating `App.css` background rules.

### Troubleshooting

- **Vector store errors**: ensure `active_dataset.txt` matches a key in `datasets.json` and the vector id exists in your OpenAI account.
- **Admin 403**: set `ADMIN_ACCESS_CODE` and pass it via `X-Admin-Code` header (frontend input handles this automatically once set).
- **Voice input unavailable**: browsers must support Web Speech API (Chrome recommended).

### Responsible-use boundaries

- The knowledge base is a project dataset and may become outdated; verify important information against official government sources.
- The assistant retrieves and explains information but does not make legal or eligibility decisions.
- Never commit `.env`, API keys, vector-store credentials, or real user conversation data.
- Browser speech recognition support varies by browser and language.
