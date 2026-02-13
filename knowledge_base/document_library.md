# Document Library

The assistant can now share official documents directly when users ask for them.

| Slug | File | Description | Sample Triggers |
| --- | --- | --- | --- |
| `pw_application_form` | `pw application form for offline.pdf` | Offline passport application form (PDF) | “pw application form”, “offline application form”, “download passport form” |
| `passport_records_reference` | `passport records.docx` | Example passport records/reference template | “passport records doc”, “records reference” |

> Ask for a document (“Can you send me the PW application form?”) and the assistant will return a download button that points to `/files/<slug>`. Add more entries by updating `FILE_LIBRARY` in `app.py`.
