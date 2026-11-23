---
paths:
  - 'resources/js/pages/materials/**'
  - 'resources/js/components/materials/**'
---

# Materials

## Materials pages share dialogs/types from components/materials
Material types, currency helper, ChangeBadge/RiskBadge, and MaterialFormDialog + AdjustPriceDialog are shared in resources/js/components/materials/material-dialogs.tsx — import them there instead of redefining. Edit and Delete actions live on the show page (materials/show.tsx); the index page only offers adjust-price, history, and a view link.

## Material codes are always present
code is a required, auto-generated string (MAT-001, …). The form has no code input — do not add one back.
