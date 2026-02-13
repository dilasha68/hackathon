# Passport Training Datasets Snapshot

## `passport_20_questions_all_intents.xlsx`

- **Rows:** 20 curated question/intent pairs.
- **Columns:** `intent`, `question`.
- **Primary intents:**
  - `documents_required` – e.g., “What documents are required to renew a Nepali passport in Nepal?”
  - `fees_payment` – covers fee amounts and payment differences between normal vs urgent service.
  - `processing_time` – questions about normal/urgent turnaround.
  - Additional intents span application steps, locations, and replacements.
- **Usage:** Handy for quick intent classification demos or manual testing of the `/ask` endpoint.

## `passport_training_data_400rows.csv`

- **Rows:** 400 tokenized utterances.
- **Columns:**
  - `user_text` – cleaned intent utterance.
  - `language` – `en` or `ne` (bilingual coverage).
  - `intent` – same taxonomy as the 20-question sheet (documents, fees, timelines, urgent, lost passport, etc.).
  - `service_type` – whether the utterance targets new, renewal, lost, damaged, or urgent flows.
- **Coverage highlights:**
  - Repeated patterns for required documents by service type (new, renewal, lost, damaged).
  - Fee-related questions broken down by page count (34 vs 66) and urgency.
  - Timeline expectations for normal, urgent, and abroad applications.
  - “Where to apply” scenarios (DAO, DoP, embassies) plus special cases like minors and abroad replacements.
- **Recommended ingestion path:** Convert the CSV to markdown summaries (topic-per-file) or include in an OpenAI vector store so the assistant can cite detailed examples directly.

> These summaries ensure the local knowledge base knows the structure of the training tables without needing to upload the raw spreadsheet data. For deeper grounding, ingest the full content into the vector store referenced in `datasets.json`.
