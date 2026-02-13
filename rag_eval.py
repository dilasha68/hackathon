import os
import sys
import pandas as pd
from dotenv import load_dotenv
load_dotenv()

# Ensure Windows consoles handle Nepali/UTF-8 output without crashing.
for _stream_name in ("stdout", "stderr"):
    _stream = getattr(sys, _stream_name, None)
    if _stream and hasattr(_stream, "reconfigure"):
        try:
            _stream.reconfigure(encoding="utf-8", errors="replace")
        except OSError:
            pass

from rag_service import RAGService  # adjust import if your path is different

INPUT_CSV = "passport_training_data_400rows.csv"
OUTPUT_XLSX = "passport_400_results.xlsx"

def build_question_from_row(row) -> str:
    """
    Your CSV seems tokenized (words split into columns).
    This rebuilds the full question by joining all non-empty cells.
    """
    parts = []
    for v in row.values:
        if pd.isna(v):
            continue
        s = str(v).strip()
        if not s or s.lower() in {"nan", "none", "null"}:
            continue
        parts.append(s)
    return " ".join(parts).strip()

def main():
    vector_store_id = os.getenv("VECTOR_STORE_ID")
    if not vector_store_id:
        raise RuntimeError("VECTOR_STORE_ID not set (add it to .env or environment variables).")

    # Load CSV (read everything as string to avoid weird NaNs)
    df = pd.read_csv(INPUT_CSV, dtype=str)

    # Reconstruct questions from each row
    questions = df.apply(build_question_from_row, axis=1)
    questions = questions[questions.str.len() > 0].drop_duplicates().reset_index(drop=True)

    rag = RAGService()


    results = []
    total = len(questions)

    for i, q in enumerate(questions, start=1):
        print(f"[{i}/{total}] {q}")

        answer = rag.ask(q)
        intent = "skipped"


        results.append({
            "question": q,
            "intent": intent,
            "answer": answer
        })

    out_df = pd.DataFrame(results)
    out_df.to_excel(OUTPUT_XLSX, index=False)

    print("\n✅ Done!")
    print(f"Saved results to: {OUTPUT_XLSX}")

if __name__ == "__main__":
    main()
