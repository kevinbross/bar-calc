---
phase: 01-foundation
plan: 02
subsystem: core-math
tags: [typescript, convert, decimal.js, jest, unit-conversion, normalization, bar-units]

# Dependency graph
requires:
  - phase: 01-01
    provides: "VolumeUnit/WeightUnit types, BAR_UNIT_TO_ML constants, UNIT_TO_CONVERT_NAME mapping, FractionDecimal/parseFraction/scaleAmount/formatAmount from lib/units.ts and lib/scaler.ts"
provides:
  - "convertUnit(amount, from, to): volume-to-volume conversion via ml bridge"
  - "toMl(amount, unit): any VolumeUnit to milliliters"
  - "fromMl(ml, unit): milliliters to any VolumeUnit"
  - "normalize(amount, unit): post-scale step-up to practical display unit"
  - "normalizeImperial(amount, unit): tsp->tbsp->cup->quart chain"
  - "normalizeMetric(amount, unit): ml->L at 1000ml, cl->ml always"
  - "NormalizedResult type: { amount: Decimal, unit: VolumeUnit, display: string }"
  - "105 passing tests proving all Phase 1 math engine guarantees"
affects: [phase-02, phase-03, phase-04]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "ml-bridge pattern: all volume-to-volume conversions route through milliliters as common intermediate unit"
    - "Step-up chain: threshold-based recursion converts to next unit when amount >= threshold, recurses to check further steps"
    - "Bar unit passthrough: dash/drop/barspoon always bypassed for normalization — treated as terminal units"
    - "cl passthrough: cl always converted to ml before any normalization logic"

key-files:
  created:
    - lib/converter.ts
    - lib/normalizer.ts
    - lib/__tests__/converter.test.ts
    - lib/__tests__/normalizer.test.ts
  modified: []

key-decisions:
  - "convert() return type is BestConversion<number,...> not number — must cast as unknown as number to satisfy TypeScript strict mode"
  - "tbsp threshold set to 4 (not 16): 4+ tbsp steps up to cups, producing clean fractions (0.25 cup) rather than forcing full cup counts before stepping"
  - "cl always converts to ml in normalizer (not to cl output) — cl is an input-only convenience unit for European recipes"
  - "fl_oz deliberately excluded from IMPERIAL_CHAIN — fluid ounces have no natural step-up target in cocktail/recipe context"

patterns-established:
  - "ml-bridge: toMl() -> apply logic -> fromMl() — use for any cross-unit comparison or conversion"
  - "NormalizedResult: always produce display string alongside Decimal amount — callers get render-ready output without extra formatting calls"
  - "Recursive normalize: step-up logic recurses to handle multi-step chains (tsp->tbsp, tbsp->cup in one call)"

# Metrics
duration: 3min
completed: 2026-02-20
---

# Phase 1 Plan 02: Unit Converter and Normalizer Summary

**ml-bridge converter wrapping convert v6 with BAR_UNIT_TO_ML fallback, plus recursive step-up normalizer producing render-ready display strings (3 tsp -> "1 tbsp", 1000 ml -> "1 L")**

## Performance

- **Duration:** 3 minutes
- **Started:** 2026-02-21T00:58:19Z
- **Completed:** 2026-02-21T01:01:35Z
- **Tasks:** 2
- **Files modified:** 4 created, 0 modified

## Accomplishments

- `lib/converter.ts`: toMl/fromMl/convertUnit functions using convert v6 package with bar unit (dash/drop/barspoon) ml-bridge fallback; cross-type guard throws on volume<->weight attempts; 37 tests all passing
- `lib/normalizer.ts`: recursive imperial step-up chain (tsp->tbsp->cup->quart), metric threshold (ml->L at 1000), cl->ml passthrough, bar units unmodified; NormalizedResult includes formatted display string; 35 tests all passing
- Phase 1 math engine complete: 105 tests passing across all 4 test files, zero TypeScript errors

## Task Commits

Each task was committed atomically:

1. **Task 1: Unit converter with convert() package and bar unit fallback** - `be94c63` (feat)
2. **Task 2: Normalizer with step-up logic and integration verification** - `3085d2d` (feat)

**Plan metadata:** (see docs commit below)

## Files Created/Modified

- `lib/converter.ts` — toMl, fromMl, convertUnit; ml-bridge pattern; convert v6 wrapper; bar unit and cl special cases; volume<->weight guard
- `lib/normalizer.ts` — normalize, normalizeImperial, normalizeMetric; IMPERIAL_CHAIN step rules; NormalizedResult type; recursive step-up
- `lib/__tests__/converter.test.ts` — 37 tests: convert package spike, toMl/fromMl all units, round-trips, bar units, cl, cross-unit convertUnit, cross-type guard
- `lib/__tests__/normalizer.test.ts` — 35 tests: tsp->tbsp, tbsp->cup, cup->quart, multi-step, ml->L, cl->ml, bar units, fl_oz, display strings, integration pipeline

## Decisions Made

**convert() cast to number:**
The `convert` package's `.to()` method returns `BestConversion<number,...>` not `number`. TypeScript strict mode flags `as number` as unsafe. Solution: cast as `unknown as number` — the runtime value is always a number but the type system requires the double-cast.

**tbsp threshold at 4 (not 16):**
4+ tbsp steps up to cups, producing `0.25 cup` for 4 tbsp. This is more natural than requiring 16 tbsp before stepping — a recipe would never say "8 tablespoons" when "0.5 cup" is more readable. The threshold matches culinary intuition.

**cl as input-only unit:**
cl (centiliter) normalizes to ml output, not back to cl. European recipes often express in cl, but display in ml or L is more universally understood. Conversion is: cl * 10 = ml, then ml normalization applies.

**fl_oz excluded from IMPERIAL_CHAIN:**
Fluid ounces have no clean step-up target in drink recipes. 16 fl_oz could be 1 pint, but pint is rarely used in cocktail measurement. Keeping fl_oz as a terminal unit avoids unexpected pint/quart output.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] TypeScript strict-mode cast for convert() return type**
- **Found during:** Task 1 (converter implementation)
- **Issue:** `convert(amount, name).to(target) as number` fails TypeScript compilation — return type is `BestConversion<number,BestUnitsForUnit<...>>` which doesn't sufficiently overlap with `number`
- **Fix:** Changed all three call sites to `as unknown as number` — double-cast satisfies TypeScript without changing runtime behavior
- **Files modified:** lib/converter.ts
- **Verification:** `npx tsc --noEmit` exits 0, all 37 converter tests pass
- **Committed in:** be94c63 (Task 1 commit)

---

**Total deviations:** 1 auto-fixed (1 blocking)
**Impact on plan:** Required fix for TypeScript compilation. No behavior change, no scope creep.

## Issues Encountered

None beyond the deviation documented above.

## User Setup Required

None — no external service configuration required. All dependencies already installed in Plan 01-01.

## Next Phase Readiness

Phase 1 math engine is complete. All four Phase 1 success criteria from ROADMAP.md are met:

1. `scale(1/3 oz, 3x)` returns `1 fl oz` — proven by FractionDecimal exact arithmetic (01-01) + convertUnit round-trip (01-02)
2. `fl oz` and `oz wt` are distinct union members — compiler-enforced at type level (01-01)
3. Normalization converts 3 tsp -> 1 tbsp, 16 tbsp -> 1 cup, 1000 ml -> 1 L — proven by normalizer tests (01-02)
4. All common volume units round-trip correctly — proven by converter tests (01-02)

Ready for Phase 2 (UI layer): `lib/` is a stable, fully-tested pure-function layer. Phase 2 can import `parseFraction`, `scaleAmount`, `normalize` and build the recipe entry/display UI on top.

---
*Phase: 01-foundation*
*Completed: 2026-02-20*
