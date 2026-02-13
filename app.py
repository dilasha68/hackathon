import os
import re
from datetime import datetime
from pathlib import Path

from flask import Flask, request, jsonify, send_from_directory, abort
from flask_cors import CORS
from rag_service import (
    RAGService,
    _get_active_dataset_name,
    _load_datasets_registry,
    _switch_active_dataset,
)

app = Flask(__name__)
CORS(app, resources={r"/*": {"origins": "*"}})

rag = RAGService()
KB_DIR = Path("knowledge_base")
KB_DIR.mkdir(exist_ok=True)
ADMIN_CODE = os.getenv("ADMIN_ACCESS_CODE", "").strip()
BASE_DIR = Path(__file__).resolve().parent
DOWNLOAD_EXTS = {
    ".pdf",
    ".doc",
    ".docx",
    ".txt",
    ".md",
    ".csv",
    ".xlsx",
    ".xls",
}
LIBRARY_EXCLUDE_PARTS = {"venv", "node_modules", "__pycache__", ".git", "frontend", "temp_protobytes"}
MANUAL_LIBRARY_ENTRIES = [
    {
        "slug": "pw_application_form",
        "path": "pw application form for offline.pdf",
        "label": "PW Application Form (Offline PDF)",
        "keywords": [
            "pw application form",
            "offline application form",
            "download passport form",
            "pw form",
            "pw application",
        ],
    },
    {
        "slug": "passport_records_reference",
        "path": "passport records.docx",
        "label": "Passport Records Reference",
        "keywords": [
            "passport records",
            "records doc",
            "sample passport record",
            "records reference",
        ],
    },
    {
        "slug": "passport_fees_detail",
        "path": KB_DIR / "passport_fees.md",
        "label": "Detailed Passport Fee Guide",
        "keywords": [
            "passport fee",
            "fees",
            "fee details",
            "fee guide",
            "detailed fee",
            "fee structure",
        ],
    },
]


def _slugify(value: str) -> str:
    slug = re.sub(r"[^a-z0-9]+", "-", value.lower()).strip("-")
    return slug[:60] or "document"


def _title_from_filename(path: Path) -> str:
    words = re.split(r"[\s_\-]+", path.stem)
    clean = " ".join(word.capitalize() for word in words if word)
    return clean or path.stem


def _tokenize(text: str) -> list[str]:
    return re.findall(r"[a-z0-9]+", text.lower())


def _prepare_keywords(base_terms: list[str]) -> tuple[list[str], set[str]]:
    phrases = []
    tokens: set[str] = set()
    for term in base_terms:
        term = (term or "").strip().lower()
        if not term:
            continue
        phrases.append(term)
        tokens.update(_tokenize(term))
    return phrases, tokens


def _resolve_path(raw_path) -> Path:
    path = Path(raw_path)
    if not path.is_absolute():
        path = BASE_DIR / path
    return path


def _build_document_entry(path: Path, *, slug=None, label=None, keywords=None):
    path = path.resolve()
    if not path.exists():
        return None
    if path.suffix.lower() not in DOWNLOAD_EXTS:
        return None
    if any(part in LIBRARY_EXCLUDE_PARTS for part in path.parts):
        return None

    rel = path.relative_to(BASE_DIR.resolve())
    slug = _slugify(slug or rel.stem)
    label = label or _title_from_filename(path)
    base_terms = [label, rel.stem.replace("_", " "), rel.name]
    if keywords:
        base_terms.extend(keywords)
    phrases, tokens = _prepare_keywords(base_terms)

    return {
        "slug": slug,
        "label": label,
        "path": path,
        "relative": rel.as_posix(),
        "phrases": phrases,
        "tokens": tokens,
    }


def _build_document_library():
    entries = []
    seen_slugs: set[str] = set()
    manual_paths: set[Path] = set()

    for raw in MANUAL_LIBRARY_ENTRIES:
        entry = _build_document_entry(
            _resolve_path(raw["path"]),
            slug=raw.get("slug"),
            label=raw.get("label"),
            keywords=raw.get("keywords"),
        )
        if not entry:
            continue
        slug = entry["slug"]
        counter = 2
        while slug in seen_slugs:
            slug = f"{entry['slug']}-{counter}"
            counter += 1
        entry["slug"] = slug
        seen_slugs.add(slug)
        entries.append(entry)
        manual_paths.add(entry["path"].resolve())

    scan_folders = {
        BASE_DIR,
        KB_DIR,
    }
    for folder in scan_folders:
        if not folder.exists():
            continue
        for path in folder.rglob("*"):
            if not path.is_file():
                continue
            if path.resolve() in manual_paths:
                continue
            entry = _build_document_entry(path)
            if not entry:
                continue
            slug = entry["slug"]
            counter = 2
            while slug in seen_slugs:
                slug = f"{entry['slug']}-{counter}"
                counter += 1
            entry["slug"] = slug
            seen_slugs.add(slug)
            entries.append(entry)

    return entries


DOCUMENT_LIBRARY = _build_document_library()

@app.get("/")
def home():
    return jsonify({
        "status": "ok",
        "message": "UI runs via frontend (npm run dev). POST /ask with JSON payload: {\"question\": \"...\"}."
    })

@app.get("/status")
def status():
    return jsonify({
        "status": "ok",
        "message": "POST /ask with JSON payload: {\"question\": \"...\"}"
    })

@app.post("/ask")
def ask():
    data = request.get_json(force=True)
    question = (data.get("question") or "").strip()
    if not question:
        return jsonify({"error": "question is required"}), 400

    # optional intent routing
    intent = rag.classify_intent(question) if hasattr(rag, "classify_intent") else "unknown"
    answer = rag.ask(question, intent=intent)
    files = _detect_requested_files(question)
    if files:
        answer = f"{answer}\n\nNeed more detail? Download the attached document(s)."

    return jsonify({
        "intent": intent,
        "answer": answer,
        "files": files,
    })

def _document_entry_for_slug(slug: str) -> dict | None:
    for entry in DOCUMENT_LIBRARY:
        if entry["slug"] == slug:
            return entry
    return None


def _document_path(entry: dict) -> Path:
    return entry["path"]


def _detect_requested_files(question: str) -> list[dict]:
    lower = question.lower()
    question_tokens = set(_tokenize(lower))
    scored = []

    for entry in DOCUMENT_LIBRARY:
        path = _document_path(entry)
        if not path.exists():
            continue

        score = 0
        if any(phrase in lower for phrase in entry["phrases"]):
            score += 4
        token_overlap = len(question_tokens & entry["tokens"])
        score += token_overlap

        if "document" in question_tokens or "file" in question_tokens:
            score += 1
        if "form" in question_tokens and "form" in entry["tokens"]:
            score += 1

        if score <= 1:
            continue

        scored.append((score, entry))

    scored.sort(key=lambda item: item[0], reverse=True)
    top = []
    for _, entry in scored[:3]:
        top.append({
            "slug": entry["slug"],
            "label": entry["label"],
            "url": f"/files/{entry['slug']}",
        })
    return top

def _require_admin():
    if not ADMIN_CODE:
        return True
    provided = (
        request.headers.get("X-Admin-Code")
        or request.headers.get("x-admin-code")
        or request.args.get("admin_code")
        or request.args.get("code")
        or ""
    ).strip()
    return provided == ADMIN_CODE

@app.get("/admin/datasets")
def list_datasets():
    if not _require_admin():
        return jsonify({"error": "Invalid admin code."}), 403
    datasets = _load_datasets_registry()
    active = _get_active_dataset_name()
    return jsonify({
        "active": active,
        "datasets": datasets,
    })

@app.post("/admin/datasets/switch")
def switch_dataset():
    if not _require_admin():
        return jsonify({"error": "Invalid admin code."}), 403
    data = request.get_json(force=True) or {}
    target = (data.get("name") or "").strip()
    if not target:
        return jsonify({"error": "Dataset name is required."}), 400
    try:
        vs_id = _switch_active_dataset(target)
    except Exception as exc:
        return jsonify({"error": str(exc)}), 400
    return jsonify({
        "active": target,
        "vector_store_id": vs_id,
    })

def _kb_files():
    files = []
    for path in sorted(KB_DIR.glob("*.md")):
        info = path.stat()
        files.append({
            "name": path.name,
            "bytes": info.st_size,
            "modified": datetime.fromtimestamp(info.st_mtime).isoformat(),
        })
    return files

def _sanitize_kb_name(name: str) -> Path:
    name = name.strip()
    if not name.endswith(".md"):
        name = f"{name}.md"
    safe = name.replace("..", "").replace("\\", "/").split("/")[-1]
    return KB_DIR / safe

@app.get("/admin/kb")
def kb_list():
    if not _require_admin():
        return jsonify({"error": "Invalid admin code."}), 403
    file_name = request.args.get("file")
    if file_name:
        path = _sanitize_kb_name(file_name)
        if not path.exists():
            return jsonify({"error": "File not found."}), 404
        return jsonify({
            "name": path.name,
            "content": path.read_text(encoding="utf-8"),
        })
    return jsonify({
        "files": _kb_files(),
    })

@app.post("/admin/kb")
def kb_save():
    if not _require_admin():
        return jsonify({"error": "Invalid admin code."}), 403
    data = request.get_json(force=True) or {}
    file_name = (data.get("name") or "").strip()
    content = data.get("content")
    if not file_name:
        return jsonify({"error": "File name is required."}), 400
    if content is None:
        return jsonify({"error": "Content is required."}), 400
    path = _sanitize_kb_name(file_name)
    path.write_text(str(content), encoding="utf-8")
    rag._kb_chunks = rag._load_knowledge_base_chunks()  # type: ignore[attr-defined]
    return jsonify({
        "saved": path.name,
        "files": _kb_files(),
    })

@app.get("/files")
def list_files():
    files = []
    for entry in DOCUMENT_LIBRARY:
        path = _document_path(entry)
        if not path.exists():
            continue
        info = path.stat()
        files.append({
            "slug": entry["slug"],
            "label": entry["label"],
            "filename": entry["relative"],
            "bytes": info.st_size,
            "modified": datetime.fromtimestamp(info.st_mtime).isoformat(),
            "url": f"/files/{entry['slug']}",
        })
    return jsonify({"files": files})

@app.get("/files/<slug>")
def download_file(slug: str):
    entry = _document_entry_for_slug(slug)
    if not entry:
        abort(404)
    path = _document_path(entry)
    if not path.exists():
        abort(404)
    return send_from_directory(path.parent, path.name, as_attachment=True)

if __name__ == "__main__":
    app.run(debug=True, port=5000)
