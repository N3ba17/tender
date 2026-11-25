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

## Mix designs are a type on productions, not a separate feature
`productions.type` is `product` | `mix_design` (default `product`). The register columns — firm_name/batching name, grade ("Class"), cement_type (OPC/PPC/SRC/SLAG/other), cement_brand_material_id → snapshotted `cement_brand`, trial_no, designation_year — plus the spec fields (target_strength_mpa, slump_mm, wc_ratio, max_wc_ratio, density_kg_m3, batch_volume) and approved_by/approved_at are all on `productions`. All 6 register fields are `Rule::requiredIf(type === 'mix_design')` in Store/UpdateProductionRequest; spec fields stay nullable. Mix codes come from `CodeGenerator::next('MIX', …)` — PRD sequence untouched. Material lines of a mix carry `constituent_role` (cement/water/fine_aggregate/coarse_aggregate/admixture/other); it is null on every product line. A mix is pickable as a sub-production line with no extra code — the cost ladder, cycle detection and snapshot-before-write all apply unchanged.

## MixDesign.php ↔ computeMixAnalysis() parity
`app/Support/MixDesign.php` is the single source of truth for proportions and compliance: `constituents()` (qty ÷ Σ material qty × 100, sorted by ROLE_ORDER then line id), `totalMassKg()` (kg + Tonne×1000), `computedWcRatio()` (water role ÷ cement role), `batchQuantities()`/`batchCount()` (ceil(volume ÷ batch_volume)) and `warnings()` (codes `no_materials`, `zero_quantity`, `mass_density_mismatch` ±3% vs density on uom m³, `wc_over_max`, `strength_below_grade`, `spec_incomplete`). `production-core.ts` exports `computeMixAnalysis()`/`computeConstituents()`/`computeBatchQuantities()`/`computeBatchCount()` which MUST reproduce every number and warning code exactly — the same rule as computeLadder ↔ ProductionCosting::breakdown. Never inline the formulas anywhere else.

## Mix UI surfaces
`mix-fields.tsx` holds the shared register + spec field panels (used by BOTH CreateProductionDialog and the show editor — never fork them); `mix-panels.tsx` holds the proportions report (with print), batch scaling calculator, compliance warnings and the one-click Designate button (POST productions/{id}/approve — a plain stamp of approved_by/approved_at, no review workflow yet). `productions.tsx` renders three tabs (All / Products / Mix Designs): the exact 7-column register table only on the Mix Designs tab, cost columns plus a type badge on the others. Sidebar "Mix Designs" links to `productions.url({ query: { type: 'mix_design' } })` — Wayfinder's `RouteQueryOptions` needs the `query` wrapper.

## Labor lines carry headcount, quantity and utilization
ProductionBuilder shows three inputs on a labor line — No. of labor (integer 0–999, default 1), Qty/unit (editable; it is the rate-periods per unit of output, e.g. hours) and Utilization (≥0, no cap) — and the show editor + CreateProductionDialog submit quantity_per_unit, utilization_factor and no_of_labor exactly as edited. Never force quantity_per_unit to 1 for labor again. There is no `= X hrs` hint: the ×8 hours-per-day concept was removed. Legacy rows were deliberately NOT backfilled, so pre-existing lines sit at qty=1 and cost utilization × rate instead of utilization × 8 × rate. Display every line cost with computeLineCost() from production-core — never inline a second copy of the formula.
