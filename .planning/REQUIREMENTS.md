# Requirements: Drink Recipe Scaler

**Defined:** 2026-02-20
**Core Value:** Accurate ingredient scaling with practical unit display — enter a recipe, set your multiplier, get usable measurements instantly.

## v1 Requirements

Requirements for initial release. Each maps to roadmap phases.

### Ingredient Entry

- [ ] **INGR-01**: User can select ingredient amount, unit, and name via dropdowns
- [ ] **INGR-02**: App ships with built-in list of common drink ingredients across all beverage types
- [ ] **INGR-03**: User can add and remove ingredient rows from a recipe
- [ ] **INGR-04**: User can add custom ingredients beyond the built-in list
- [ ] **INGR-05**: Ingredients are organized by category (spirits, mixers, sugars, garnishes, coffee, tea, etc.)

### Scaling

- [ ] **SCALE-01**: User can scale a recipe by specifying number of drinks
- [ ] **SCALE-02**: User can scale a recipe by specifying number of people/guests

### Unit Display

- [ ] **UNIT-01**: Scaled amounts display in practical, normalized units (2 tbsp instead of 0.125 cups)
- [ ] **UNIT-02**: Both metric and imperial units shown simultaneously (side-by-side)

### Input / Data

- [x] **DATA-01**: Support common volume units as input (oz, ml, tsp, tbsp, cup, cl, dash)
- [x] **DATA-02**: All math uses decimal-safe arithmetic (no floating point errors)
- [x] **DATA-03**: Fluid ounces and weight ounces are distinct unit entries

## v2 Requirements

### Scaling Enhancements

- **SCALE-03**: Non-linear scaling warnings for ingredients like bitters/aromatics

### Unit Display Enhancements

- **UNIT-03**: Fraction display (1/4, 1/2 instead of decimals)

## Out of Scope

| Feature | Reason |
|---------|--------|
| Recipe library / saving recipes | This is a calculator, not a cookbook |
| User accounts / login | No persistence needed for calculator use case |
| Social sharing | Personal tool, not a social platform |
| Step-by-step instructions | Just ingredients and amounts |
| Shopping list generation | Not needed for calculator use case |
| ABV / dilution tracking | Scope creep — transforms app into a different product |

## Traceability

Which phases cover which requirements. Updated during roadmap creation.

| Requirement | Phase | Status |
|-------------|-------|--------|
| INGR-01 | Phase 2 | Pending |
| INGR-02 | Phase 3 | Pending |
| INGR-03 | Phase 2 | Pending |
| INGR-04 | Phase 4 | Pending |
| INGR-05 | Phase 3 | Pending |
| SCALE-01 | Phase 2 | Pending |
| SCALE-02 | Phase 4 | Pending |
| UNIT-01 | Phase 2 | Pending |
| UNIT-02 | Phase 2 | Pending |
| DATA-01 | Phase 1 | Complete |
| DATA-02 | Phase 1 | Complete |
| DATA-03 | Phase 1 | Complete |

**Coverage:**
- v1 requirements: 12 total
- Mapped to phases: 12
- Unmapped: 0

---
*Requirements defined: 2026-02-20*
*Last updated: 2026-02-20 — traceability filled after roadmap creation*
