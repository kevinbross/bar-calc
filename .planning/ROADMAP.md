# Roadmap: Drink Recipe Scaler

## Overview

A cross-platform mobile calculator built in 4 phases: math core first (where the hard problems live), then a working UI wired to that core, then the full ingredient library, then the enhancements that round out the experience. Each phase delivers something verifiable. The math is tested before any interface exists.

## Phases

**Phase Numbering:**
- Integer phases (1, 2, 3): Planned milestone work
- Decimal phases (2.1, 2.2): Urgent insertions (marked with INSERTED)

Decimal phases appear between their surrounding integers in numeric order.

- [x] **Phase 1: Foundation** - Math engine, unit system, and decimal-safe arithmetic — all pure functions
- [ ] **Phase 2: Core UI** - Working single-screen app: ingredient rows, scale control, dual-unit output
- [ ] **Phase 3: Ingredient Library** - Built-in ingredient data across all beverage categories with picker
- [ ] **Phase 4: Enhancements** - Custom ingredients and people-mode scaling

## Phase Details

### Phase 1: Foundation
**Goal**: The calculation engine is correct, tested, and ready to wire up — no UI yet
**Depends on**: Nothing (first phase)
**Requirements**: DATA-01, DATA-02, DATA-03
**Success Criteria** (what must be TRUE):
  1. `scale(1/3 oz, 3x)` returns `1 fl oz`, not a floating-point approximation
  2. `fl oz` and `oz wt` are distinct unit entries — no silent wrong conversions possible
  3. Normalization converts 3 tsp to 1 tbsp, 16 tbsp to 1 cup, 1000 ml to 1 L automatically
  4. All common volume units (oz, ml, tsp, tbsp, cup, cl, dash) round-trip correctly through the converter
**Plans:** 2 plans

Plans:
- [x] 01-01-PLAN.md — Project scaffolding, unit type system, and decimal-safe scaler
- [x] 01-02-PLAN.md — Unit converter with convert() wrapper and normalizer with step-up logic

---

### Phase 2: Core UI
**Goal**: Users can enter ingredients, set a scale factor, and see normalized dual-unit results on screen
**Depends on**: Phase 1
**Requirements**: INGR-01, INGR-03, SCALE-01, UNIT-01, UNIT-02
**Success Criteria** (what must be TRUE):
  1. User can add and remove ingredient rows, each with amount, unit, and name dropdowns
  2. User sets a "number of drinks" multiplier and all rows update instantly
  3. Scaled amounts show in practical units (2 tbsp, not 0.125 cups)
  4. Both metric and imperial values display side by side for every ingredient — no toggle needed
**Plans:** 2 plans

Plans:
- [ ] 02-01-PLAN.md — Expo SDK 55 scaffold with NativeWind v4 config on existing project
- [ ] 02-02-PLAN.md — Ingredient row, scale control, result display, and math engine wiring

---

### Phase 3: Ingredient Library
**Goal**: The built-in ingredient picker covers cocktails, coffee, smoothies, teas, and mocktails
**Depends on**: Phase 2
**Requirements**: INGR-02, INGR-05
**Success Criteria** (what must be TRUE):
  1. User can open a picker and find common spirits, mixers, sugars, and garnishes without typing
  2. User can find coffee, tea, and smoothie ingredients in the same picker
  3. Ingredients are organized by category so the picker is scannable, not a flat wall of text
**Plans**: TBD

Plans:
- [ ] 03-01: Ingredient data file and category-organized picker component

---

### Phase 4: Enhancements
**Goal**: Users can add their own ingredients and scale by number of people instead of drinks
**Depends on**: Phase 3
**Requirements**: INGR-04, SCALE-02
**Success Criteria** (what must be TRUE):
  1. User can add a custom ingredient name that appears alongside built-in ingredients
  2. User can switch to "people" mode and enter a guest count — the app scales correctly
  3. Custom ingredients persist within the session (no account needed)
**Plans**: TBD

Plans:
- [ ] 04-01: Custom ingredient entry and people-mode scaling

---

## Progress

**Execution Order:**
Phases execute in numeric order: 1 -> 2 -> 3 -> 4

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 1. Foundation | 2/2 | Complete | 2026-02-20 |
| 2. Core UI | 0/2 | Not started | - |
| 3. Ingredient Library | 0/1 | Not started | - |
| 4. Enhancements | 0/1 | Not started | - |
