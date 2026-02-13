import time
from openai import OpenAI
from dotenv import load_dotenv
import os

load_dotenv()
api_key = os.getenv("OPENAI_API_KEY")
if not api_key:
    raise RuntimeError("OPENAI_API_KEY not found in environment or .env file")

client = OpenAI(api_key=api_key)

# 1) Create vector store
vs = client.vector_stores.create(name="passport-kb")

# 2) Upload files (DOCX + PDF)
docx_file = client.files.create(
    file=open("passport records.docx", "rb"),
    purpose="assistants",
)

pdf_file = client.files.create(
    file=open("pw application form for offline.pdf", "rb"),
    purpose="assistants",
)

# 3) Ingest both into the vector store
batch = client.vector_stores.file_batches.create(
    vector_store_id=vs.id,
    file_ids=[docx_file.id, pdf_file.id],
)

print("vector_store_id:", vs.id)
print("batch_id:", batch.id)

# 4) Wait for ingestion
while True:
    b = client.vector_stores.file_batches.retrieve(
        vector_store_id=vs.id,
        batch_id=batch.id,
    )
    if b.status in ("completed", "failed", "cancelled"):
        print("Batch status:", b.status)
        break
    time.sleep(1)

if b.status != "completed":
    raise RuntimeError(f"Ingestion failed: {b.status}")

# 5) Ask with RAG
resp = client.responses.create(
    model="gpt-4.1",
    input=[
        {"role": "system", "content": "Answer ONLY using retrieved content from file_search. If not found, say you don't have that info."},
        {"role": "user", "content": "What should be the photo size for offline passport application?"}
    ],
    tools=[{"type": "file_search", "vector_store_ids": [vs.id]}],
)

print(resp.output_text)
