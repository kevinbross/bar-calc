# Project State

## Project Reference

See: .planning/PROJECT.md (updated 2026-02-20)

**Core value:** Accurate ingredient scaling with practical unit display — enter a recipe, set your multiplier, get usable measurements instantly.
**Current focus:** Phase 2 — UI Layer (Plan 02-01 complete, Plan 02-02 next)

## Current Position

Phase: 2 of 4 (Core UI) — In progress
Plan: 1 of 2 in phase 2
Status: In progress — 02-01 complete, ready for 02-02
Last activity: 2026-02-21 — Completed 02-01-PLAN.md (Expo + NativeWind foundation)

Progress: [███░░░░░░░] ~37% (3 of ~8 estimated plans total)

## Performance Metrics

**Velocity:**
- Total plans completed: 3
- Average duration: 6 min
- Total execution time: 18 min

**By Phase:**

| Phase | Plans | Completed | Avg/Plan |
|-------|-------|-----------|----------|
| 01-foundation | 2 | 2 | 5 min |
| 02-core-ui | 2 | 1 | 8 min |

**Recent Trend:**
- Last 5 plans: 7 min, 3 min, 8 min
- Trend: Stable

*Updated after each plan completion*

## Accumulated Context

### Decisions

- Stack: Expo SDK 54 (stable) + NativeWind v4 + `convert` npm package + `decimal.js`
  - Note: Expo SDK 55 only exists as canary/preview — using 54.0.33 (latest stable)
- Architecture: Pure-function `lib/` layer built first — math testable without any UI
- Phase 1 mandate: `fl oz` vs `oz wt` ambiguity and float precision MUST be resolved before UI
- **[01-01]** FractionDecimal subclass approach: parseFraction('1/3') stores rational form, .times() computes (num * factor) / den — exact integer result
- **[01-01]** convert v6 uses SHORT unit identifiers: `fl oz` (not 'fluid ounces'), `mL` (not 'milliliters'), `oz` (not 'ounces'). UNIT_TO_CONVERT_NAME map verified.
- **[01-01]** Bar units (dash, drop, barspoon) not in convert package — handled via BAR_UNIT_TO_ML manual constants
- **[01-02]** convert() returns BestConversion<number,...> not number — must cast `as unknown as number` in TypeScript strict mode
- **[01-02]** tbsp step-up threshold = 4 (not 16): 4+ tbsp normalizes to cups, producing 0.25 cup for 4 tbsp
- **[01-02]** cl is input-only: normalizer always converts cl -> ml (never displays in cl)
- **[01-02]** fl_oz excluded from IMPERIAL_CHAIN: stays as fl_oz regardless of amount
- **[02-01]** tailwindcss pinned to v3 (^3.4.17) — NativeWind v4 requires Tailwind v3, not v4
- **[02-01]** jsxImportSource: nativewind in Babel — required for className prop on RN core components
- **[02-01]** Jest roots confined to lib/ — Expo/RN files excluded from test runner (Node env incompatible with RN)
- **[02-01]** @lib/* TypeScript path alias configured — Plan 02-02 can import lib functions directly

### Pending Todos

None.

### Blockers/Concerns

- Validate fraction rendering for thirds (1/3, 2/3) in Phase 2 UI — scaler is exact, UI display not yet built
- **RESOLVED [01-01]:** convert package bar unit coverage — confirmed NOT supported; BAR_UNIT_TO_ML handles dash/drop/barspoon
- **RESOLVED [01-02]:** All Phase 1 math engine success criteria met (105 tests passing, zero TS errors)
- **RESOLVED [02-01]:** Expo SDK 55 not stable — using 54.0.33; upgrade path clear when 55 releases

## Phase 1 Completion Summary

All four Phase 1 ROADMAP success criteria proven by tests:
1. `scale(1/3 oz, 3x)` returns `1 fl oz` — FractionDecimal exact arithmetic + convertUnit round-trip
2. `fl oz` and `oz wt` are distinct types — compiler-enforced discriminated union
3. Normalization: 3 tsp -> 1 tbsp, 16 tbsp -> 1 cup, 1000 ml -> 1 L — normalizer tests
4. All common volume units round-trip correctly — 7 units tested in converter

**lib/ layer is production-ready.** Phase 2 UI can import parseFraction, scaleAmount, computeScaleFactor, formatAmount, convertUnit, normalize directly.

## Phase 2 Progress

**02-01 Complete:** Expo 54 + NativeWind v4 foundation
- Expo dev server launchable via `npm start`
- NativeWind className prop configured (babel + metro + tailwind)
- src/app/ routing directory with _layout.tsx and placeholder index.tsx
- @react-native-picker/picker installed for unit selection
- All 105 lib/ tests still pass

**02-02 Next:** UI components and math engine wiring

## Session Continuity

Last session: 2026-02-21
Stopped at: Completed 02-01-PLAN.md (Expo + NativeWind foundation)
Resume file: None
