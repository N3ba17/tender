---
paths:
  - 'database/migrations/**'
---

# Migrations

## Never chain ->index() after ->constrained() (corrupts FK name to `1`)
foreignId()->constrained() returns the ForeignKeyDefinition, not the column. A trailing ->index() is a Fluent magic call that overwrites the FK constraint name with boolean true, which the grammar prints as `1` (e.g. `add constraint \`1\` foreign key`). MariaDB tolerates duplicate FK names across tables, MySQL does NOT (unique per schema) — so this only explodes on production MySQL with errno 121 "Duplicate key on write or update". The ->index() never creates an index anyway (InnoDB auto-indexes FK columns). If you need an explicit index on an FK column, add it as a separate $table->index('column') statement. Any migration using foreignId()->constrained() must be grep-checked before deploy: grep -o 'CONSTRAINT `[^`]*`' dump.sql | sort | uniq -d must be empty.
