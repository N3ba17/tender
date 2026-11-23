---
paths:
  - resources/js/pages/labor/**
  - resources/js/components/labor/**
---

# Labor

## Labor dialogs/types live in components/labor
The `Labor`/`LaborRate` types, `LABOR_UOMS`, `LABOR_CATEGORIES`, `LaborFormDialog` and `AdjustRateDialog` are exported from `resources/js/components/labor/labor-dialogs.tsx`; `ChangeBadge`, `RiskBadge` and `currency` are re-exported from it. Import from there — never redefine in pages. `LaborFormDialog` takes `categories: string[]` for the category datalist (the show page passes the single current category).

## Labor is a lean rate master list
No supplier, no skill grade, no overtime rate. The edit dialog never touches `current_rate` — rate changes go through `AdjustRateDialog` or the bulk-adjustment dialog. The `rate_history` entries expose `rate`, `previous_rate`, `change_pct`, `effective_date`, `reason`, `recorded_by`.

## Labor mirror materials pages
`pages/labor.tsx` (index) and `pages/labor/show.tsx` mirror the materials pages 1:1 (stat cards, trend chart via recharts, history panel, delete/status). Keep the visual language identical.
