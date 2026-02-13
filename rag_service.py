import os, json, re, shutil, sys, warnings
from pathlib import Path
from dotenv import load_dotenv
from openai import OpenAI

load_dotenv()
warnings.simplefilter("ignore", FutureWarning)

def _env_bool(name: str, default: bool = False) -> bool:
    value = os.getenv(name)
    if value is None:
        return default
    return value.strip().lower() in {"1", "true", "yes", "on"}


MOCK_MODE = _env_bool("MOCK_MODE", default=False)

SYSTEM_RULES = (
    "You are a government-service assistant for Nepal. "
    "Answer ONLY using retrieved knowledge-base text. "
    "If the answer is not in the retrieved text, say exactly: "
    "'I don't have that information in my documents yet.' "
    "Give steps in bullet points. Keep it short and factual."
)

def get_active_vector_store_id() -> str:
    # Read active dataset name
    with open("active_dataset.txt", "r", encoding="utf-8") as f:
        active_name = f.read().strip()

    # Read dataset registry
    with open("datasets.json", "r", encoding="utf-8") as f:
        datasets = json.load(f)

    if active_name not in datasets:
        raise RuntimeError(f"Active dataset '{active_name}' not found in datasets.json")

    return datasets[active_name]["vector_store_id"]


def _get_active_dataset_name() -> str:
    active_path = Path("active_dataset.txt")
    if not active_path.exists():
        return "(not set)"
    return active_path.read_text(encoding="utf-8").strip() or "(empty)"


def _load_datasets_registry() -> dict:
    ds_path = Path("datasets.json")
    if not ds_path.exists():
        return {}
    return json.loads(ds_path.read_text(encoding="utf-8"))


def _switch_active_dataset(dataset_name: str) -> str:
    datasets = _load_datasets_registry()
    if dataset_name not in datasets:
        raise RuntimeError(f"Dataset '{dataset_name}' not found in datasets.json")
    Path("active_dataset.txt").write_text(dataset_name, encoding="utf-8")
    return datasets[dataset_name]["vector_store_id"]


class RAGService:
    def __init__(
        self,
        model_answer="gpt-4.1-mini",
        model_intent="gpt-4.1-mini",
    ):
        self.model_answer = os.getenv("MODEL_ANSWER") or model_answer
        self.model_intent = os.getenv("MODEL_INTENT") or model_intent
        self.client = None
        self._kb_chunks = self._load_knowledge_base_chunks()

        if MOCK_MODE:
            return

        api_key = os.getenv("OPENAI_API_KEY")
        if not api_key:
            raise RuntimeError("OPENAI_API_KEY is not set")
        self.client = OpenAI(api_key=api_key)

    def _load_knowledge_base_chunks(self) -> list[tuple[str, str]]:
        kb_dir = Path("knowledge_base")
        if not kb_dir.exists():
            return []

        chunks = []
        for path in sorted(kb_dir.glob("*.md")):
            text = path.read_text(encoding="utf-8").strip()
            if text:
                chunks.append((path.name, text))
        return chunks

    def _retrieve_context(self, question: str, top_k: int = 3) -> str:
        if not self._kb_chunks:
            return ""

        tokens = set(re.findall(r"[a-z0-9]+", question.lower()))
        scored = []
        for name, text in self._kb_chunks:
            text_l = text.lower()
            score = sum(1 for t in tokens if t in text_l)
            scored.append((score, name, text))

        scored.sort(reverse=True)
        selected = [(name, text) for score, name, text in scored if score > 0][:top_k]
        if not selected:
            selected = self._kb_chunks[:1]

        parts = []
        for name, text in selected:
            parts.append(f"[Source: {name}]\n{text[:4000]}")
        return "\n\n".join(parts)

    def _extractive_fallback(self, question: str) -> str:
        context = self._retrieve_context(question, top_k=1)
        if not context:
            return "I don't have that information in my documents yet."

        lines = [line.strip() for line in context.splitlines() if line.strip()]
        content_lines = [line for line in lines if not line.startswith("[Source:")]
        snippet = " ".join(content_lines[:4]).strip()
        if not snippet:
            return "I don't have that information in my documents yet."
        return f"Based on local knowledge base: {snippet}"

    def ask(self, question: str, intent: str | None = None) -> str:
        if MOCK_MODE:
            return f"[MOCK ANSWER] Q={question}"

        vs_id = get_active_vector_store_id()

        user_msg = question
        if intent and intent != "unknown":
            user_msg = f"[Intent: {intent}]\n{question}\n\nAnswer only for this intent."

        try:
            resp = self.client.responses.create(
                model=self.model_answer,
                input=[
                    {"role": "system", "content": SYSTEM_RULES},
                    {"role": "user", "content": user_msg},
                ],
                tools=[{"type": "file_search", "vector_store_ids": [vs_id]}],
            )
            return resp.output_text
        except Exception as exc:
            err = str(exc).lower()
            if "quota" in err or "rate limit" in err or "429" in err:
                return (
                    f"{self._extractive_fallback(question)}\n\n"
                    "[Info] OpenAI quota/rate limit reached. "
                    "Set MOCK_MODE=true in .env for uninterrupted local testing."
                )
            return f"[Error] OpenAI request failed: {exc}"


def main() -> None:
    rag = RAGService()

    # One-shot mode: python rag_service.py "your question"
    if len(sys.argv) > 1:
        question = " ".join(sys.argv[1:]).strip()
        if not question:
            print("Question is empty.")
            return
        print(rag.ask(question))
        return

    print("Choose mode: [user/admin]")
    mode = input("> ").strip().lower()
    if mode not in {"user", "admin"}:
        print("Invalid mode. Use 'user' or 'admin'.")
        return

    if mode == "admin":
        print("Admin mode enabled.")
        while True:
            print("\nAdmin menu:")
            print("  1) Show active dataset")
            print("  2) List datasets")
            print("  3) Switch active dataset")
            print("  4) Edit knowledge base file")
            print("  5) Upload data file to knowledge base")
            print("  6) Start Q&A (user chat)")
            print("  7) Exit")
            choice = input("> ").strip()

            if choice == "1":
                print(f"Active dataset: {_get_active_dataset_name()}")
                continue

            if choice == "2":
                datasets = _load_datasets_registry()
                if not datasets:
                    print("No datasets.json found or it is empty.")
                else:
                    print("Datasets:")
                    for name, data in datasets.items():
                        print(f" - {name} ({data.get('vector_store_id', 'no-id')})")
                continue

            if choice == "3":
                target = input("Dataset name: ").strip()
                if not target:
                    print("Dataset name cannot be empty.")
                    continue
                try:
                    vs_id = _switch_active_dataset(target)
                    print(f"Active dataset switched to: {target}")
                    print(f"Vector store id: {vs_id}")
                except Exception as exc:
                    print(f"[Error] {exc}")
                continue

            if choice == "4":
                kb_dir = Path("knowledge_base")
                kb_dir.mkdir(exist_ok=True)
                files = sorted(kb_dir.glob("*.md"))
                if files:
                    print("Knowledge base files:")
                    for idx, p in enumerate(files, start=1):
                        print(f"  {idx}) {p.name}")
                else:
                    print("No markdown files in knowledge_base yet.")
                name = input("File name to edit (e.g. passport_fees.md): ").strip()
                if not name:
                    print("File name cannot be empty.")
                    continue
                path = kb_dir / name
                if path.exists():
                    print("\nCurrent content:\n")
                    print(path.read_text(encoding="utf-8"))
                print("\nEnter new content. Type a single line 'END' to save.")
                lines = []
                while True:
                    line = input()
                    if line == "END":
                        break
                    lines.append(line)
                path.write_text("\n".join(lines).rstrip() + "\n", encoding="utf-8")
                rag._kb_chunks = rag._load_knowledge_base_chunks()
                print(f"Saved: {path}")
                continue

            if choice == "5":
                kb_dir = Path("knowledge_base")
                kb_dir.mkdir(exist_ok=True)
                src = input("Source file path: ").strip().strip('"')
                if not src:
                    print("Source path cannot be empty.")
                    continue
                src_path = Path(src)
                if not src_path.exists() or not src_path.is_file():
                    print("Source file not found.")
                    continue

                target_name = input("Target file name (blank = keep original): ").strip()
                if not target_name:
                    target_name = src_path.name
                dest_path = kb_dir / target_name

                try:
                    shutil.copy2(src_path, dest_path)
                    rag._kb_chunks = rag._load_knowledge_base_chunks()
                    print(f"Uploaded: {dest_path}")
                except Exception as exc:
                    print(f"[Error] Upload failed: {exc}")
                continue

            if choice == "6":
                print("RAG CLI ready. Type a question, or 'exit' to return to admin menu.")
                while True:
                    question = input("> ").strip()
                    if question.lower() in {"exit", "quit"}:
                        break
                    if not question:
                        continue
                    print(rag.ask(question))
                continue

            if choice == "7":
                print("Exiting.")
                break

            print("Invalid choice.")
        return

    # User mode interactive chat
    print("RAG CLI ready. Type a question, or 'exit' to quit.")
    while True:
        question = input("> ").strip()
        if question.lower() in {"exit", "quit"}:
            break
        if not question:
            continue
        print(rag.ask(question))


if __name__ == "__main__":
    main()
