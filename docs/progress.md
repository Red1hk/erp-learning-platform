# Local learning progress
Progress is stored in IndexedDB on the visitor's browser for this site's origin. It contains only fictional learning data: lesson ID, revision, independent learning mode, simulated business state, completion, hints used, solution reveal, and last update. It is not synced, transmitted, or associated with an account. Do not enter real customer details. Browser storage can be cleared or be unavailable in private browsing.

## Recovery and movement
- JSON export creates a version-1 practice backup; import parses and validates without writing. The interface must preview the effect and require explicit confirmation before saving.
- The importer limits UTF-8 size to 4 MiB, records to 300, and histories/notes to 500 entries each. Fields, roles, modes, numeric ranges, duplicate keys, identifier and basic business invariants are validated. Unknown fields or versions are rejected rather than interpreted.
- One record is identified by lesson and mode. The current lesson revision must match before resuming. Unknown or old revisions can be retained for export, not silently loaded into a changed lesson. No automatic migration for unknown revisions is promised.
- Conflict strategies: prefer newer revision then newer timestamp (tie retains local), prefer local, prefer imported, or explicit full replace. Scoped reset may remove just one lesson mode or all modes in that one lesson.
- If IndexedDB cannot load or commit a transaction, the app can continue with in-memory progress after showing an error and offering export. A durable save is acknowledged only after the transaction completes. Stored invalid data is never erased during load.
- Practice scores are self-reported, local and editable; they are not a credential or proof of production competence. Treat all imported text as text. No imported code runs automatically.
