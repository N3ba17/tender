---
paths:
  - resources/js/pages/materials.tsx
  - resources/js/pages/productions.tsx
---

# Pages

## Wayfinder .form() on parameterized routes
For routes with params, call the form helper on the route function, not its return value: MaterialController.update.form(material.id), NOT MaterialController.update(material.id).form(). Regenerate wayfinder with --with-form (formVariants) so .form() helpers exist.

## Total Cost column shows unit_cost; whole row navigates
The productions index "Total Cost" column must show `unit_cost` (the show page's bottom-right stat card value = Unit Rate + Margin), NOT `total_cost` (the batch total). `combinedTotal` KPI also sums `unit_cost`. There are no Qty/Action columns — the whole row is clickable (row onClick with an anchor-check guard so the name `<Link>` handles right-click/keyboard) and navigates to productionShow. Status renders as dot + label; numerics are right-aligned mono.
