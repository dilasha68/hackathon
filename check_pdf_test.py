# pip install pymupdf
import fitz  # PyMuPDF

pdf_path = "pw application form for offline.pdf"

doc = fitz.open(pdf_path)
all_text = []
for i, page in enumerate(doc):
    t = page.get_text("text")
    all_text.append(t)
    print(f"Page {i+1} text length:", len(t))

text = "\n".join(all_text)

print("\n--- SAMPLE TEXT (first 1500 chars) ---")
print(text[:1500])

# Try common patterns
for needle in ["35", "45", "mm", "photo", "photograph", "passport-size"]:
    print(f"\nContains '{needle}'? ->", needle.lower() in text.lower())
