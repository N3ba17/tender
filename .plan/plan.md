# Plan: Roles → Approval workflow → Integrated features → Mix design

## Context (from analysis)

- **Works:** Materials / Equipment / Labor / Productions (recursive cost ladder) / Price-Request CRUD, Fortify auth + 2FA, 113/113 Pest tests green.
- **Broken model:** direct price/rate endpoints (`materials/{id}/prices`, `labor/{id}/rates`, `equipment/{id}/rates`, `labor/bulk-adjust`) were deliberately deleted — regression tests assert 404/405 — but the **replacement approval workflow was never built**. `reviewed_by/at/notes` + `status ∈ {approved,rejected}` are never written → **costs are frozen after creation**.
- **Frontend:** 12 real TS errors (`materials.tsx:435` `AdjustPriceDialog` undefined, dead `bulk` buttons in `materials.tsx:257` / `labor.tsx:203`, `equipment.tsx:429` null, `production-dialogs.tsx:195`, `labor-dialogs.tsx:191`); 47 more TS errors from two orphan prototypes; hardcoded `/price-requests` URLs; equipment `rental_rate` mutable via PUT with no history row; owned equipment has an empty `equipment_rates` history.
- **Backend:** `users.role` column exists but zero authorization; 4 DB indexes silently dropped (`->index()` after `->constrained()`); 3 `HasFactory` models without factories; 5 orphan `Adjust*` FormRequests; N+1s; no transaction in `PriceAdjustmentController::store`.
- **Stale rules:** `.ai/rules/controllers.md`, `equipment.md`, `labor.md`, `materials.md` still mandate the deleted endpoints.

## Decisions (confirmed)

- Roles: **`user` (requester) / `approver` / `admin`** in the existing `users.role` string column.
- **Requesters cannot approve**; approvers/admins can. Separation of duties: an approver **cannot approve their own** request (blocked by policy + test).
- Roles assigned via an **admin UI page** (plus an artisan command for ops/first admin).
- Scope: approval flow + fixes + new features. `approval_temp.tsx` / `boq_template.tsx` are **reviewed later** — not touched in this pass (only excluded from typecheck so `ci:check` can go green).
- **Mix design (new production type):** concrete-grade specific (grade C30/37, target strength, slump, w/c, density, batch volume); proportions entered as **absolute qty per unit with derived %**; stored as `productions.type = 'mix_design'`; capabilities: usable as a sub-production line, proportions report view, batch scaling calculator, spec compliance warnings.
- **Labor calculation:** `line_cost = no_of_labor × quantity_per_unit × utilization_factor × rate` — the `× 8` magic number is deleted everywhere; `quantity_per_unit` becomes an editable "rate-periods per unit" field for labor; `no_of_labor` is a new integer column (0–999, default 1); `utilization_factor` loses its `max:1` cap (≥0 only); **no backfill**, so existing labor lines intentionally change cost.

## Permission matrix

| Capability | user | approver | admin |
|---|---|---|---|
| CRUD master profile fields (name, category, notes…) | ✓ | ✓ | ✓ |
| Change material/labor cost, equipment rental rate | ✗ (via price request) | ✗ (via price request) | ✗ (via price request) |
| Equipment fuel/maintenance (operating cost) direct edit | ✗ | ✓ | ✓ |
| Submit price-requests | ✓ | ✓ | ✓ |
| Approve / reject price-requests | ✗ | ✓ (not own) | ✓ (not own) |
| Delete pending price-requests | own only | own only | any |
| Manage users & roles | ✗ | ✗ | ✓ |

---

## Phase 0 — Baseline: make the existing app correct

1. **Fix the 12 real TS errors**
   - `resources/js/pages/materials.tsx`: drop the dead `adjust` branch (line 434-438) and the dead `bulk` dialog state (line 257) — replaced in 0.2/3.2.
   - `resources/js/pages/labor.tsx:203`: same for `bulk`.
   - `resources/js/pages/equipment.tsx:429`: null guard for `number | null`.
   - `resources/js/components/production/production-dialogs.tsx:195-196`: type the `resources` error key (`FormDataErrors` + index signature / cast).
   - `resources/js/components/labor/labor-dialogs.tsx:191`: fix the `never` narrowing on the category datalist value.
2. **Orphan prototypes:** add `resources/js/pages/approval_temp.tsx` and `resources/js/pages/boq_template.tsx` to `tsconfig.json` `exclude` (+ eslint ignore) with a `// pending prototype review` note. Files stay on disk, stop breaking `npm run types:check`, still build via the Inertia Vite plugin.
3. **Lint/format baseline (measured now):**
   - eslint: **71 errors** (31 auto-fixable → ~40 manual, mostly `curly`, `padding-line-between-statements`, `import/order`, unused `Link` in `price-requests/show.tsx`)
   - prettier: **21 files** (`npm run format` fixes all)
   - `npm run types:check`: 59 errors → 12 real (fixed in 0.1) + 47 from the two prototypes (excluded in 0.2)
   - phpstan (level 7) **crashes on `memory_limit=128M`** → run as `vendor/bin/phpstan analyse --memory-limit=-1` (or `php -d memory_limit=-1`), and fix the `types:check` composer script accordingly so `composer ci:check` is runnable
   - commands: `npm run lint -- --fix`, `npm run format`, `vendor/bin/pint --format agent`
4. **New migration** `add_history_indexes`:
   `material_prices.material_id`, `labor_rates.labor_id`, `equipment_rates.equipment_id`, `production_resources.production_id`, and `price_adjustment_items (resource_type, resource_id)` — each as a standalone `$table->index(...)` (never chained after `constrained()`).
5. **Missing factories:** `EquipmentRateFactory`, `PriceAdjustmentRequestFactory`, `PriceAdjustmentItemFactory` (models already declare `HasFactory`).
6. **Delete 5 orphan FormRequests:** `AdjustMaterialPriceRequest`, `AdjustEquipmentRateRequest`, `AdjustLaborRateRequest`, `BulkAdjustLaborRequest`, `BulkAdjustMaterialsRequest` (zero references; encode the removed direct-adjust model).
7. **PriceAdjustmentController hygiene:** wrap `store()` in `DB::transaction`; eager-load `user` for `priceHistory` in Material/Equipment/Labor `index` (N+1 on `recorded_by`); call `$item->getResource()` once in `show()`; **fix owned-equipment `current_price`** (`rental_rate ?? 0` → `EquipmentCosting` total rate, consistent with `ResourceRates::equipment`).
8. **Equipment update path**
   - `UpdateEquipmentRequest`: add `fuel_rate_per_hour`, `maintenance_rate_per_hour`; keep `rental_rate` for validation but have `EquipmentController::update` **not persist it** (rate changes flow only through approval).
   - When fuel/maintenance change (approver/admin only, see Phase 1), append an immutable `EquipmentRate` row (rate = current `rental_rate` for rented, `null` for owned) so `rate_history` never desyncs.
   - `EquipmentController::store`: seed the initial `EquipmentRate` for **owned** units too (null rate + fuel + maintenance), so owned history is no longer empty.
9. **Dashboard metric:** `totalMaterialsValue` sums unit prices — relabel to "sum of unit prices" (or drop) in `routes/web.php` + `dashboard.tsx`.
10. **Update stale `.ai/rules`:** `controllers.md` (remove the three deleted endpoints; document the approval workflow + policy), `equipment.md` / `labor.md` / `materials.md` (replace `AdjustPriceDialog`/`AdjustRateDialog`/`AdjustCostsDialog` language with "request change → price-requests/create"), and add `index.md` rows for `PriceAdjustmentController`, `app/Policies/**`, `routes/**`.

## Phase 1 — Roles & authorization

1. **`app/Models/User.php`**: `public const ROLES = ['user','approver','admin']`, `isAdmin()`, `isApprover()`, `canApprove()` (approver/admin), `canManageUsers()`. Keep string role (matches `Production::STATUSES` style).
2. **`app/Policies/PriceAdjustmentRequestPolicy.php`** (auto-discovered):
   - `viewAny`/`create` → any authenticated user
   - `approve` → `$user->canApprove() && $user->id !== $request->user_id`
   - `delete` → (`author && pending`) or `admin`
3. **`app/Http/Middleware/EnsureRole.php`**: aborts 403 unless `admin` — wraps user-management routes.
4. **Routes (`routes/web.php`, inside `auth`,`verified` + `EnsureRole:admin`)**:
   - `GET users` → `users.index`
   - `PATCH users/{user}/role` → `users.role`
5. **`app/Http/Controllers/UserController.php`** + `app/Http/Requests/UpdateUserRoleRequest.php`:
   - validate `role` in `User::ROLES`
   - refuse demoting yourself, refuse removing the **last** admin
6. **Ops:** `app/Console/PromoteUserCommand.php` (`php artisan user:role {email} {role}`) + `DatabaseSeeder` promotes `test@example.com` → `admin` so local dev isn't locked out.
7. **Shared props:** `HandleInertiaRequests` already shares the full user (role included) — add `role` to `resources/js/types/auth.ts` and share `can: { approve_price_requests, manage_users }` computed once per request.
8. **Frontend:**
   - `resources/js/pages/users/index.tsx` — table of users, role `<Select>`, save via Wayfinder `users.role` form; 403 flash handling.
   - Sidebar (`app-sidebar.tsx`): "Team" nav item rendered only when `auth.user.role === 'admin'`; show a role badge in `nav-user.tsx` / `user-info.tsx`.
   - Gate "Approve/Reject" UI by the shared `can` prop (Phase 2).
9. **Tests:** policy matrix (requester → 403 on approve; approver → 403 on own request), `/users` 403 for non-admin, role update validation, self-demotion and last-admin guards, seeder/command behavior.

## Phase 2 — Approval workflow (the missing feature)

1. **Routes:** `POST price-requests/{price_request}/approve` → `price-requests.approve`, `POST …/reject` → `price-requests.reject`.
2. **`app/Http/Requests/ReviewPriceAdjustmentRequest.php`:** `review_notes` required on reject, nullable/max:1000 on approve.
3. **`PriceAdjustmentController::approve()` / `reject()`** delegating to a private `review($priceRequest, $status)`:
   - `$this->authorize('approve', $priceRequest)`; flash error if not `pending`
   - `DB::transaction` per item:
     - `material` → create `MaterialPrice` (price = proposed, `effective_date` = today, `reason` = "Approved {ref}: {item reason}", `user_id` = reviewer) + `materials.current_price` update
     - `labor` → create `LaborRate` + `labor.current_rate` update
     - `equipment` (**rented only**) → create `EquipmentRate` (rate = proposed, fuel/maintenance carried from the equipment row) + `rental_rate` update
   - set `status`, `reviewed_by`, `reviewed_at`, `review_notes`; flash with applied-item count
   - redirect back to `price-requests.show`
4. **Create-side guard:** `StorePriceAdjustmentRequest` rejects `equipment` items whose unit is `owned` (nothing sensible to write) — error message tells the user to edit operating costs instead (approver) — plus filter owned units out of the picker payload in `PriceAdjustmentController::create`.
5. **Show page (`price-requests/show.tsx`):** Approve + Reject buttons (hidden without `can.approve`), reject opens a dialog requiring notes; review card renders for reviewed requests; replace `<a href="/price-requests">` with the Wayfinder route.
6. **Index page:** expose `can.approve` and a "Review" affordance on pending rows; keep status filters.
7. **Regenerate Wayfinder** (`php artisan wayfinder:generate --with-form`, plugin also runs on build) and replace hardcoded `/price-requests`, `/materials`, `/labor`, `/equipment` URLs in `dashboard.tsx`, `price-requests/*`, `app-sidebar.tsx`.
8. **Tests:** approve applies all three types + appends history + sets review fields; reject applies nothing; re-review of a non-pending request blocked; requester → 403; approver → 403 on own request; owned-equipment item rejected at store; flash/redirect assertions.

## Phase 3 — New features, integrated with the above

1. **Request-change entry points** (replaces the dead `AdjustPriceDialog` / `AdjustRateDialog` intent):
   - `materials.tsx`, `materials/show.tsx`, `labor.tsx`, `labor/show.tsx`, `equipment.tsx`, `equipment/show.tsx` get a "Request price/rate change" action → `price-requests/create?type=material|labor|equipment&id={id}` preselecting that resource in the picker.
2. **Bulk adjustment → one multi-item request:** index "Bulk Adjustment" buttons → `price-requests/create?bulk=material|labor`, which opens the **existing** bulk-% modal in `create.tsx`; submit creates a single request with N items (backend already supports it). Removes both dead buttons.
3. **Dashboard analytics** (extract the `routes/web.php` closure into `app/Http/Controllers/DashboardController.php` for testability):
   - existing 6 stats (corrected label) + `approvedLast30Days`, `costChangesLast30Days` from `material_prices`/`labor_rates`/`equipment_rates`
   - "Pending approvals" card links to `price-requests.index` filtered to pending (for approvers)
   - production status split (draft vs finalized) + a small recharts trend of recent approved changes
   - `DashboardTest` asserts every prop
4. **Users page** (from Phase 1) reachable from nav.
5. **Deferred until prototype review (next session):** BOQ / production cost report (`boq_template.tsx`) and the richer approval review screen (`approval_temp.tsx`). Both remain on disk, excluded from typecheck.

## Phase 4 — Production labor calculation fix (headcount + remove ×8)

**Confirmed:** `no_of_labor` added alongside `utilization_factor`; the `× 8` magic number is removed everywhere; **no backfill** — existing labor lines are accepted to change cost.

### 4.1 Current state (the mistakes)

- Labor line cost is `utilization_factor × 8 × rate` in **three** places: `ProductionCosting::resolveLine()` (`app/Support/ProductionCosting.php:106-111`), `ProductionResource::lineCostPerUnit()` (`app/Models/ProductionResource.php:54-64`), and the inline row display (`resources/js/components/production/production-builder.tsx:181-186`); `computeLadder()` (`production-core.ts:100-108`) uses `uf × 8 × rate` **and then also multiplies `waste_pct`** — a 4th, divergent implementation.
- Headcount is unrepresentable: `quantity_per_unit` is **forced to 1** for labor on submit (`productions/show.tsx:82`, `production-dialogs.tsx:69`) and defaulted in `buildSnapshots()` (`ProductionController.php:153`); the builder hides the qty input for labor and shows only `Utilization (0–1)` with a `= uf × 8 hrs` hint (`production-builder.tsx:220-243`).
- `utilization_factor` is capped at `max:1` by `StoreProductionRequest:41` / `UpdateProductionRequest`.
- Tests pinning the old math: `ProductionTest:226` (`0.5×8×50=200`), `:320`, `:342` (`1×8×50=400`), `:364` (uf defaults `1.00`).

### 4.2 New formula

```
labor line cost per unit = no_of_labor × quantity_per_unit × utilization_factor × rate
material / equipment / sub-production  = quantity_per_unit × rate × (1 + waste_pct/100)   (unchanged)
```

- `quantity_per_unit` for labor becomes a real, editable input = **rate-periods per unit of output** (8 when the labor's uom is `Hour`, 1 when it's `Day`) — the 8 now lives as data the estimator types, never as a constant.
- `rate` keeps its own `Labor::uom` (`Hour|Day|Week|Month`); no unit conversion anywhere.
- **Labor never gets `waste_pct`** (already forced to 0 on submit) — and the formula now agrees across all four implementations (fixes the `computeLadder` waste-parity bug).

### 4.3 Schema

One migration: `production_resources.no_of_labor` `unsignedSmallInteger` default `1`, nullable → set only on labor lines, `null` for others (mirrors `utilization_factor`). Model: fillable + `integer` cast; `lineCostPerUnit()` rewritten to the formula above.

**No backfill** (per decision): existing labor rows keep `quantity_per_unit = 1.00`, so their recomputed cost drops from `uf × 8 × rate` to `1 × 1 × uf × rate`. Accepted; noted in `.ai/rules/productions.md`.

### 4.4 Backend

- `StoreProductionRequest` / `UpdateProductionRequest`:
  - `resources.*.no_of_labor` → `['nullable', 'integer', 'min:0', 'max:999']`
  - `resources.*.utilization_factor` → `['nullable', 'numeric', 'min:0']` (**`max:1` removed**)
  - `quantity_per_unit` stays `required|numeric|min:0` — now sent for labor too
- `ProductionController::buildSnapshots()` (`:152-155`): pass `quantity_per_unit` through unchanged; `'utilization_factor' => labor ? ($entry['utilization_factor'] ?? 1) : null`; `'no_of_labor' => labor ? ($entry['no_of_labor'] ?? 1) : null`.
- `ProductionCosting::resolveLine()` labor branch → `round((N ?? 1) × qty × (uf ?? 1) × effectiveRate, 2)` (no waste, no 8); all other branches unchanged. Same change in `ProductionResource::lineCostPerUnit()`.
- `ProductionController::serialize()` includes `no_of_labor` on each line.

### 4.5 Frontend

- `production-core.ts`: add `no_of_labor: number` to `ProductionLine` and `LadderInput`; `computeLadder` labor branch → `N × qty × uf × rate`, **no waste on labor** (parity with backend).
- `production-builder.tsx`:
  - labor lines render three inputs: **No. of labor** (int, min 0, max 999, default 1), **Qty/unit** (same input as other lines, labelled `{uom} per unit` e.g. `Hour per unit`), **Utilization** (min 0, no max, default 1)
  - delete the `= X.X hrs` hint (the `× 8` concept)
  - inline row cost uses the new formula (`:181-186`)
  - `addFromPicker` seeds `quantity_per_unit: 1`, `no_of_labor: 1`, `utilization_factor: 1` for labor
- `productions/show.tsx:82-84` and `production-dialogs.tsx:69-71`: stop forcing `quantity_per_unit: 1` / `utilization_factor: ?? 1`; send `quantity_per_unit`, `utilization_factor`, `no_of_labor` as edited; `waste_pct` stays 0 for labor/equipment.

### 4.6 Tests

- Update `ProductionTest:226` (`0.5×8×50=200` → `1×1×0.5×50=25`), `:320`, `:342` (`1×8×50=400` → `1×1×1×50=50`), `:364` (uf defaults `1.00` **and** `no_of_labor` defaults `1`, qty stored as sent).
- New: headcount multiplies (`no_of_labor = 3` → 3× cost); qty now editable for labor and drives cost; `utilization_factor > 1` accepted; `no_of_labor` validation (`min:0`, `max:999`, non-integer rejected); labor lines never apply `waste_pct`; `lineCostPerUnit()` matches the controller breakdown for the same fixture.
- Existing non-labor ladder/cycle/snapshot tests must stay green untouched.

### 4.7 Rules

Update `.ai/rules/support.md` (labor formula, no magic `8`, `computeLadder` parity incl. "labor has no waste") and `.ai/rules/productions.md` (labor line fields: `no_of_labor` + `quantity_per_unit` + `utilization_factor`, no backfill caveat).

## Phase 5 — Mix design: a new *type* of production

**Confirmed:** concrete-grade specific · absolute qty per unit with derived % · stored as `productions.type = 'mix_design'` · all four capabilities (usable as sub-production, proportions report, batch scaling, spec compliance warnings).

### 5.1 Schema (one migration)

`productions` gains:
- `type` string(20) default `product`, indexed — existing rows stay `product`
- `grade` string nullable (e.g. `C30/37`) — **required when `type = mix_design`**
- `target_strength_mpa` decimal(6,2) nullable
- `slump_mm` decimal(6,1) nullable
- `wc_ratio` decimal(5,3) nullable (target design w/c)
- `max_wc_ratio` decimal(5,3) nullable (spec limit for warnings)
- `density_kg_m3` decimal(8,2) nullable (design density for mass balance)
- `batch_volume` decimal(8,3) nullable (default batch size, m³ — seeds the calculator)

`production_resources` gains one nullable column:
- `constituent_role` string(20) nullable ∈ `{cement, water, fine_aggregate, coarse_aggregate, admixture, other}` — only set on mix-design material lines; enables grouping in the report and auto w/c computation (`water L ÷ cement kg`). Null for all existing lines, so ordinary products are unaffected.

### 5.2 Backend

- `Production::TYPES = ['product', 'mix_design']`, `type` fillable + indexed scope `mixDesigns()`; code prefix switches: `CodeGenerator::next($type === 'mix_design' ? 'MIX' : 'PRD', new Production)` (existing `PRD-` sequence and its tests untouched).
- `StoreProductionRequest` / `UpdateProductionRequest`: accept `type` (`sometimes`, in TYPES) and the spec fields (`nullable` + numeric bounds); **`grade` required when `type === mix_design`** via `Rule::requiredIf`. `buildSnapshots()` is untouched — constituents are ordinary material lines, so snapshot-before-write, cycle checks, live-rate resolution and the whole `ProductionCosting::breakdown()` ladder apply as-is (mixing labor, plant equipment and sub-mixes cost exactly like any other production).
- New `app/Support/MixDesign.php` — the single source of truth for mix analysis, mirroring the `ProductionCosting` ↔ `computeLadder` convention:
  - `constituents()` — material lines with derived `pct` (qty ÷ Σ material qty × 100), grouped by `constituent_role`
  - `totalMassKg()` — Σ quantities whose uom is `kg`
  - `computedWcRatio()` — water ÷ cement when both roles present
  - `batchQuantities(float $volume)` / `batchCount()` — scaling math
  - `warnings()` → array of `{code, message}`: `no_materials` (elsewhere a validation error), `zero_quantity`, `mass_density_mismatch` (Σkg vs `density_kg_m3` × output uom, ±3%, only when uom is `m³`), `wc_over_max` (computed w/c > `max_wc_ratio`), `strength_below_grade` (`target_strength_mpa` < the cube value parsed from `C30/37`), `spec_incomplete` (grade set but strength/w/c missing)
- `ProductionController`: serialize `type` + all spec fields; `index` accepts `?type=mix_design|product` filter and keeps passing every production as `subProductions` (mix designs are therefore pickable as basket lines with **zero extra work** — `resource_type = 'production'` already covers them, and their `MIX-` code/name snapshot into the child line).

### 5.3 Frontend

- `productions.tsx`: type filter tabs (All / Products / Mix Designs), a `Mix` badge vs `Product` badge per row, and a "New Mix Design" button alongside "New Production".
- `production-dialogs.tsx` (`CreateProductionDialog`): a type chooser step, then the same `ProductionBuilder`; for mix design it additionally renders a **spec panel** (grade, target strength, slump, target w/c, max w/c, density, batch volume) and sets `type` in the form payload.
- `production-builder.tsx`: material lines in mix mode get a `constituent_role` select and a live **% share** column (derived, read-only); non-material lines unchanged.
- `productions/show.tsx` — for `type = mix_design` it gains three panels alongside the existing ladder:
  1. **Mix proportions report** — spec card with grade badge, constituents table (role, code, name, uom, qty/unit, % bar, line cost), grouped by role, plus a print button (`window.print()` + print styles).
  2. **Batch scaling calculator** — input required volume → per-constituent quantities (`qty_per_unit × V`), and batches derived from `batch_volume`.
  3. **Spec compliance warnings** — live list from `computeMixAnalysis()` (below), warning/ok styling per item.
- `production-core.ts`: add `computeMixAnalysis(lines, spec)` that **must mirror `MixDesign.php` exactly** (same rule as `computeLadder` ↔ `breakdown`), reusing the existing `computeLadder` for cost.
- Resource picker: production list shows the `MIX`/`PRD` prefix + type badge so mixes are distinguishable when added as sub-production lines.

### 5.4 Tests

- create a mix design (`MIX-001`, spec stored, `PRD-` sequence unaffected); `grade` required for mix type but optional for products
- constituents snapshot with `constituent_role`; ordinary product lines keep it null
- pick a mix design as a sub-production of a product → rate resolves live through the ladder, `rate_stale` still works
- `MixDesign` unit tests: derived % sums to 100, w/c computed from water/cement roles, `wc_over_max` + `strength_below_grade` + `mass_density_mismatch` fire, batch scaling math
- index `?type=` filter returns only the requested type

### 5.5 Rules

Extend `.ai/rules/productions.md` with the mix-design section (type discriminator, `MixDesign.php` as the analysis source of truth, `computeMixAnalysis` parity requirement, `constituent_role` only on mix lines) and register `app/Support/MixDesign.php` under the existing `support.md` row.

## Phase 6 — Verification gates

- `php artisan test --compact` (all new + existing 113 must pass)
- `vendor/bin/pint --dirty --format agent`
- `npm run types:check`, `npm run lint:check`, `npm run format:check`
- `composer ci:check` (eslint + prettier + tsc + pint + phpstan + tests) must be green
- `npm run build` so UI changes are visible

## Explicitly out of scope

- Editing/deleting `approval_temp.tsx` / `boq_template.tsx` content
- Reintroducing direct `materials/{id}/prices` etc. endpoints (tests forbid them)
- Roles beyond the three above; email notifications; DB-backed activity log
- Mix-design spec rules beyond w/c, strength-vs-grade, mass/density balance (exposure classes, minimum cement content, admixture dosage caps, trial-batch/lab results)
