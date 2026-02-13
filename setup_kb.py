import os
import time
from openai import OpenAI

DOC_PATH = "passport records.docx"  # change if needed


def main():
    api_key = os.getenv("OPENAI_API_KEY")
    if not api_key:
        raise RuntimeError("OPENAI_API_KEY is not set")

    client = OpenAI(api_key=api_key)

    vs = client.vector_stores.create(name="passport-kb")
    print("VECTOR_STORE_ID:", vs.id)

    f = client.files.create(file=open(DOC_PATH, "rb"), purpose="assistants")

    batch = client.vector_stores.file_batches.create(
        vector_store_id=vs.id,
        file_ids=[f.id],
    )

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

    print("\nDone ✅")
    print("Save this in your .env:")
    print(f"VECTOR_STORE_ID={vs.id}")


if __name__ == "__main__":
    main()
