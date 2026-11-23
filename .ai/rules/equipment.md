---
paths:
  - 'resources/js/pages/equipment/**'
  - 'resources/js/components/equipment/**'
---

# Equipment

## Equipment dialogs/types live in components/equipment
Equipment type, rate-history type, EquipmentFormDialog and AdjustCostsDialog (not AdjustRateDialog — it also edits fuel/maintenance and works for owned units) are exported from resources/js/components/equipment/equipment-dialogs.tsx. Import them, don't redefine.

## No capacity or operator cost on equipment
The Equipment type has no capacity and no operator_rate_per_hour (labor is a future module). Operating cost = fuel + maintenance. EquipmentRate.rate is nullable — owned units record null rate entries with fuel/maintenance only, so render rate with a null guard (entry.rate !== null ? currency(entry.rate) : '—').

## Adjust dialog posts all fields to equipment/{id}/rates
AdjustCostsDialog pre-fills rate (rented only), fuel, and maintenance from the equipment; changing any of them appends a history entry.
