---
paths:
  - 'app/Models/Production*.php'
---

# Models

## Production soft-delete preserves snapshot lines
Production is soft-deleted (draft/finalized). Deleting a production PRESERVES its production_resources snapshot lines — same convention as material price history. production_resources is a hard-cascade table with no SoftDeletes; never call ->withTrashed() on the resources relation (HasMany has no such method). resource_id is nullable because lines snapshot code/name/uom/rate and survive master deletion.
