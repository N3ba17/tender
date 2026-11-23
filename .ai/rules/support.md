---
paths:
  - 'app/Support/*.php'
  - app/Support/ProductionCosting.php
---

# Support

## Production cost ladder lives in ProductionCosting
ProductionCosting::breakdown() is the single source of truth for the ladder: direct = Σ line_cost_per_unit (a raw BATCH subtotal). unit_rate = (direct − production group) ÷ quantity + production group — sub-production lines are ALREADY per-unit (the child's own unit rate) and must skip the ÷ Qty step everywhere, including the "Cost per {uom}" grid row; guard quantity > 0. job_overhead, company_overhead, contingency, profit then compound on that per-unit base (amounts rounded 2dp). margin_amount = job + company + contingency + profit (ALL additions, not just profit) and margin_pct = margin_amount / unit_rate; unit_cost = unit_rate + margin_amount (per-unit selling price — the bottom-right stat card, sub "= Unit Rate + Margin", never a qty × unit multiplication); total_cost = (unrounded base + margin_amount) × quantity, so at 0% markups it equals the Direct Cost batch subtotal exactly. Frontend computeLadder()/computeLineCost() in components/production/production-core.ts MUST mirror this exactly. Equipment rate = total_rate_per_hour (rental, or ownership + fuel + maintenance for owned). breakdown() also returns `groups` — direct cost summed per resource type (material, labor, equipment, production), rounded per group — mirrored by computeCostGroups(). Group subtotals render as two stacked sections inside the Resource Basket card: "Subtotal by group" (raw batch totals) and, below it, "Cost per {uom} (subtotal ÷ Qty)" with the shared quantity input (Sub-production row undivided); its "Subtotal per {uom}" row equals unit_rate. The Cost Breakdown card walks Subtotal (all groups) → Unit Rate (÷ Qty) → markups → Total (per {uom}) = Unit Rate + Margin. The Direct Cost stat card always shows the raw batch subtotal.

## Labor lines cost no_of_labor × quantity × utilization × rate — never × 8
A labor line costs no_of_labor × quantity_per_unit × utilization_factor × rate (ProductionCosting::resolveLine, ProductionResource::lineCostPerUnit, computeLineCost). There is NO implicit 8-hour day anywhere — quantity_per_unit is the estimator's rate-periods (hours/days, matching Labor::uom) per unit of output. Labor never carries waste_pct (the editors send 0 and the formula ignores it); every other line stays quantity × rate × (1+waste%). no_of_labor (0–999, default 1) and utilization_factor (≥0, no max) are set on labor lines only and are null elsewhere.

## Production costs resolve live from master data
ProductionCosting::breakdown() resolves ALL resource rates live from master data (materials, labor, equipment, sub-productions). The stored rate in production_resources.rate is display-only / snapshot-for-reference. The rate_stale flag compares stored_rate vs live latest_rate. Sub-production resolution is recursive with cycle detection via $visited array. The frontend computeLadder() must use the live rate from the breakdown, not the stored rate.
