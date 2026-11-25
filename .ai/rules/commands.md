---
paths:
  - 'app/Console/Commands/**'
---

# Commands

## Production deploy path (cPanel MySQL via SQL dump)
Production is cPanel MySQL, deployed from a SQL dump — not by running migrations on the server. Flow: (1) .env.production.example is the env template (MySQL, APP_DEBUG=false, SMTP); (2) local staging = start MariaDB, run `php artisan migrate` against it, then `php artisan db:import-sqlite --target=mysql` (copies all domain data from database/database.sqlite, preserves IDs, skips runtime tables like sessions/cache/migrations); (3) AdminSeeder reads config('admin.*') from ADMIN_NAME/ADMIN_EMAIL/ADMIN_PASSWORD env vars — password is only set on account creation, existing accounts are promoted without a password reset, and it must run before `php artisan optimize`; (4) `mariadb-dump tender_staging > storage/app/tender-production.sql` (gitignored), import via phpMyAdmin, then `php artisan migrate --force` is a no-op safety check. .env.example stays sqlite for local dev — do not point it at MySQL.
