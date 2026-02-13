import os
import time
from openai import OpenAI
from dotenv import load_dotenv

# -------------------------------------------------
# Load environment variables from .env file
# -------------------------------------------------
# Make sure you have a file named ".env" in the same folder as this script
# and it contains a line like:
# OPENAI_API_KEY=sk-your-key-here
load_dotenv()

# Initialize OpenAI client using API key from .env
api_key = os.getenv("OPENAI_API_KEY")
if not api_key:
    raise RuntimeError("OPENAI_API_KEY not found in environment or .env file")

client = OpenAI(api_key=api_key)

# -------------------------------------------------
# 1) Create or reuse Vector Store
# -------------------------------------------------
print("Creating vector store...")
vs = client.vector_stores.create(name="passport-kb")

# -------------------------------------------------
# 2) Upload File
# -------------------------------------------------
print("Uploading file...")
file = client.files.create(
    file=open("passport records.docx", "rb"),
    purpose="assistants",
)

# -------------------------------------------------
# 3) Add file to vector store
# -------------------------------------------------
print("Creating file batch...")
batch = client.vector_stores.file_batches.create(
    vector_store_id=vs.id,
    file_ids=[file.id],
)

print("vector_store_id:", vs.id)
print("batch_id:", batch.id)

# -------------------------------------------------
# 4) Wait for ingestion to complete
# -------------------------------------------------
print("Waiting for ingestion...")
while True:
    batch_status = client.vector_stores.file_batches.retrieve(
        vector_store_id=vs.id,
        batch_id=batch.id,
    )

    if batch_status.status in ("completed", "failed", "cancelled"):
        print("Batch status:", batch_status.status)
        break

    time.sleep(1)

if batch_status.status != "completed":
    raise RuntimeError(f"Ingestion failed: {batch_status.status}")

print("\n✅ Knowledge base ready!")
print("Type 'exit' to quit.\n")

# -------------------------------------------------
# 5) Interactive Q&A Loop
# -------------------------------------------------
while True:
    user_question = input("Ask your question: ")

    if user_question.lower() in ["exit", "quit"]:
        print("Goodbye 👋")
        break

    try:
        response = client.responses.create(
            model="gpt-5.2",  # you can switch to gpt-5.2
            input=[
                {
                    "role": "system",
                    "content": "Answer ONLY using retrieved content from file_search. If not found, say you don't have that info."
                },
                {
                    "role": "user",
                    "content": user_question
                }
            ],
            tools=[{
                "type": "file_search",
                "vector_store_ids": [vs.id]
            }]
        )

        print("\nAnswer:")
        print(response.output_text)
        print("-" * 50)

    except Exception as e:
        print("Error:", str(e))
