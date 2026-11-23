---
paths:
  - 'resources/js/pages/productions/**'
  - 'resources/js/components/production/**'
---

# Productions

## Production editor remounts on updated_at
The production Editor is keyed by production.updated_at so a re-save (which touches the row) fully remounts it. Local lines state is a basket that gets injected via form.transform({ ...data, resources: lines }) on submit. Pickers (components/production/production-dialogs.tsx) receive only ACTIVE masters from the controller; missing/zero-rate masters are rejected server-side. Ladder preview uses computeLadder() which must match ProductionCosting::breakdown() exactly.

## Production basket UI lives in ProductionBuilder
The resource basket UI (Add Material/Labor/Equipment pickers + editable lines + live cost ladder) is the shared ProductionBuilder component in components/production/production-builder.tsx, used by BOTH the CreateProductionDialog and the show editor. Never fork it into the pages. The create dialog and show editor both drive it with useForm state (pct fields are form keys job_overhead_pct/company_overhead_pct/contingency_pct/profit_pct) plus local lines state injected via form.transform on submit.

## Labor lines carry headcount, quantity and utilization
ProductionBuilder shows three inputs on a labor line — No. of labor (integer 0–999, default 1), Qty/unit (editable; it is the rate-periods per unit of output, e.g. hours) and Utilization (≥0, no cap) — and the show editor + CreateProductionDialog submit quantity_per_unit, utilization_factor and no_of_labor exactly as edited. Never force quantity_per_unit to 1 for labor again. There is no `= X hrs` hint: the ×8 hours-per-day concept was removed. Legacy rows were deliberately NOT backfilled, so pre-existing lines sit at qty=1 and cost utilization × rate instead of utilization × 8 × rate. Display every line cost with computeLineCost() from production-core — never inline a second copy of the formula.
