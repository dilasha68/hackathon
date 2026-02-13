import os
import time
from pathlib import Path

from dotenv import load_dotenv
from openai import OpenAI

load_dotenv()
client = OpenAI(api_key=os.getenv("OPENAI_API_KEY"))

vs_id = os.getenv("VECTOR_STORE_ID")
if not vs_id:
    raise RuntimeError("VECTOR_STORE_ID missing in .env")

INCLUDE_EXTS = {
    ".pdf",
    ".doc",
    ".docx",
    ".txt",
    ".md",
    ".csv",
    ".xlsx",
    ".xls",
}
EXCLUDE_FOLDERS = {"venv", "node_modules", "__pycache__", ".git"}
SOURCE_FOLDERS = [
    Path("knowledge_base"),
    Path("datasets"),
    Path("data"),
    Path("."),
]


def gather_documents() -> list[Path]:
    docs = []
    seen = set()
    for folder in SOURCE_FOLDERS:
        folder = folder.resolve()
        if not folder.exists():
            continue
        for path in folder.rglob("*"):
            if not path.is_file():
                continue
            if path.suffix.lower() not in INCLUDE_EXTS:
                continue
            if any(part in EXCLUDE_FOLDERS for part in path.parts):
                continue
            if path in seen:
                continue
            seen.add(path)
            docs.append(path)
    return sorted(docs)


files = gather_documents()
if not files:
    raise RuntimeError("No documents found to ingest.")

print(f"Found {len(files)} document(s) to ingest.")

file_ids = []
for path in files:
    if path.stat().st_size == 0:
        print("Skipping empty file:", path)
        continue

    with open(path, "rb") as f:
        upload = client.files.create(file=f, purpose="assistants")
        file_ids.append(upload.id)
        print("Uploaded:", path)

if not file_ids:
    raise RuntimeError("No files uploaded (all were empty?).")

batch = client.vector_stores.file_batches.create(
    vector_store_id=vs_id,
    file_ids=file_ids,
)

while True:
    status = client.vector_stores.file_batches.retrieve(
        vector_store_id=vs_id,
        batch_id=batch.id,
    )
    if status.status in ("completed", "failed", "cancelled"):
        print("Batch status:", status.status)
        break
    time.sleep(1)

if status.status != "completed":
    raise RuntimeError("Ingestion failed")

print("✅ KB updated:", vs_id)
