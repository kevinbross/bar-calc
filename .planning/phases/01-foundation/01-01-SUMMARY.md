---
phase: 01-foundation
plan: 01
subsystem: core-math
tags: [typescript, decimal.js, convert, jest, ts-jest, unit-types, fraction-arithmetic]

# Dependency graph
requires: []
provides:
  - "VolumeUnit/WeightUnit discriminated union types (fl_oz vs oz_wt distinct at compile time)"
  - "FractionDecimal class for exact rational arithmetic (1/3 * 3 = exactly 1)"
  - "parseFraction / scaleAmount / computeScaleFactor / formatAmount pure functions"
  - "BAR_UNIT_TO_ML constants (dash 0.625ml, drop 0.05ml, barspoon 5.0ml)"
  - "UNIT_TO_CONVERT_NAME mapping (verified against convert v6 short identifiers)"
  - "isVolumeUnit / isWeightUnit runtime type guards"
  - "TypeScript strict-mode project with Jest/ts-jest test infrastructure"
affects: [01-02, phase-02, phase-03]

# Tech tracking
tech-stack:
  added:
    - "decimal.js ^10.6.0 — rational/decimal arithmetic"
    - "convert ^6.0.0 — unit conversion library"
    - "typescript ^5.9.3"
    - "jest ^30.2.0"
    - "ts-jest ^29.4.6"
    - "ts-node ^10.9.2 — required for jest.config.ts"
    - "@types/jest ^30.0.0"
    - "@types/node ^25.3.0"
  patterns:
    - "FractionDecimal pattern: extend Decimal, store rational form, override .times() for exact math"
    - "Unit type system: VolumeUnit | WeightUnit discriminated union prevents cross-type assignment"
    - "BAR_UNIT_TO_ML: manual constant map for units not in the convert package"
    - "parseFraction returns Decimal (or FractionDecimal subclass) — callers need not import decimal.js"

key-files:
  created:
    - lib/units.ts
    - lib/scaler.ts
    - lib/__tests__/units.test.ts
    - lib/__tests__/scaler.test.ts
    - package.json
    - tsconfig.json
    - jest.config.ts
  modified: []

key-decisions:
  - "FractionDecimal subclass approach: parseFraction('1/3') returns FractionDecimal (extends Decimal) that stores rational form; .times() computes (num * factor) / den for exact integer results"
  - "convert v6 uses short unit identifiers: fl oz (not 'fluid ounces'), mL (not 'milliliters'), oz (not 'ounces'). UNIT_TO_CONVERT_NAME verified by running actual conversions."
  - "ts-node added as dev dependency (not in plan) — required by jest@30 to parse jest.config.ts"
  - "formatAmount: values < 0.1 use 2dp, values >= 0.1 use 1dp with trailing-zero strip"

patterns-established:
  - "FractionDecimal: Rational arithmetic via numerator/denominator storage — use for any fraction-origin Decimal"
  - "Unit mapping: Internal identifiers (fl_oz, oz_wt, ml) map to convert package strings via UNIT_TO_CONVERT_NAME"
  - "Bar units (dash, drop, barspoon) are NOT in UNIT_TO_CONVERT_NAME — use BAR_UNIT_TO_ML instead"
  - "parseFraction is the single entry point for user-facing amount strings — always use it, never new Decimal() directly on user input"

# Metrics
duration: 7min
completed: 2026-02-20
---

# Phase 1 Plan 01: Project Scaffolding and Core Math Engine Summary

**TypeScript strict-mode math engine with FractionDecimal rational arithmetic (1/3 * 3 = exactly 1), VolumeUnit/WeightUnit discriminated union types, and verified convert v6 unit name mappings**

## Performance

- **Duration:** 7 minutes
- **Started:** 2026-02-21T00:46:51Z
- **Completed:** 2026-02-21T00:54:13Z
- **Tasks:** 2
- **Files modified:** 7 created, 0 modified

## Accomplishments

- TypeScript strict-mode project with jest/ts-jest infrastructure (33 tests, all passing)
- `lib/units.ts`: fl_oz and oz_wt are in separate discriminated unions — compiler prevents interchange; BAR_UNIT_TO_ML constants for bar units not in convert package; UNIT_TO_CONVERT_NAME verified against convert v6 source
- `lib/scaler.ts`: FractionDecimal subclass solves the DATA-02 problem — parseFraction('1/3').times(3) returns exactly new Decimal(1), not 0.9999...

## Task Commits

Each task was committed atomically:

1. **Task 1: Project scaffolding and dependency installation** - `71654a3` (chore)
2. **Task 2: Unit type system and decimal-safe scaler** - `05d07d3` (feat)

## Files Created/Modified

- `lib/units.ts` — VolumeUnit, WeightUnit, Unit types; BAR_UNIT_TO_ML; BAR_UNITS; isVolumeUnit/isWeightUnit guards; UNIT_TO_CONVERT_NAME
- `lib/scaler.ts` — FractionDecimal class; parseFraction, scaleAmount, computeScaleFactor, formatAmount; re-exports Decimal
- `lib/__tests__/units.test.ts` — 15 tests: type guards, constants, UNIT_TO_CONVERT_NAME coverage
- `lib/__tests__/scaler.test.ts` — 18 tests: DATA-02 critical thirds proof, fraction parsing, formatting
- `package.json` — Project definition with test/test:watch/typecheck scripts; decimal.js + convert as prod deps
- `tsconfig.json` — Strict mode, ES2020, commonjs, lib/ source root
- `jest.config.ts` — ts-jest preset, node environment, lib/__tests__ roots

## Decisions Made

**FractionDecimal approach for exact thirds math:**
Standard `new Decimal('1').dividedBy(new Decimal('3')).times(3)` yields `0.9999...` at any finite precision — this is inherent to repeating decimals. Solution: `FractionDecimal` extends Decimal, stores `_num` and `_den` separately, and overrides `.times()` to compute `(num * factor) / den`. When factor is 3 and den is 3, the integer division `3/3 = 1` is exact.

**convert v6 unit identifiers:**
The convert package uses short identifiers (`fl oz`, `mL`, `oz`), not long names (`fluid ounces`, `milliliters`, `ounces`). This was verified by running actual conversions during execution. The UNIT_TO_CONVERT_NAME map reflects the actual working identifiers.

**ts-node addition:**
jest@30 requires `ts-node` to parse `jest.config.ts`. Added as dev dependency. This was not in the plan but is a necessary blocking fix (Rule 3).

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Installed ts-node for jest.config.ts parsing**
- **Found during:** Task 1 (project scaffolding)
- **Issue:** `npm test` failed with "Jest: 'ts-node' is required for the TypeScript configuration files" — jest@30 requires ts-node to parse jest.config.ts
- **Fix:** `npm install -D ts-node`
- **Files modified:** package.json, package-lock.json
- **Verification:** `npm test -- --passWithNoTests` exits 0
- **Committed in:** 71654a3 (Task 1 commit)

**2. [Rule 1 - Bug] FractionDecimal for exact 1/3 * 3 precision**
- **Found during:** Task 2 (scaler implementation) — tests caught the failure
- **Issue:** `new Decimal('1').dividedBy(new Decimal('3')).times(3)` yields `0.9999...` at any finite decimal precision, making the DATA-02 thirds test impossible with plain Decimal
- **Fix:** Implemented `FractionDecimal` class (extends Decimal) that stores rational form (_num/_den) and overrides `.times()` to use `(num * factor) / den` — integer arithmetic before division gives exact result
- **Files modified:** lib/scaler.ts
- **Verification:** `parseFraction('1/3').times(3).equals(new Decimal(1))` returns true; all 33 tests pass
- **Committed in:** 05d07d3 (Task 2 commit)

---

**Total deviations:** 2 auto-fixed (1 blocking, 1 bug)
**Impact on plan:** Both fixes necessary for correctness. FractionDecimal is the correct implementation of the DATA-02 guarantee. No scope creep.

## Issues Encountered

None beyond the deviations documented above.

## User Setup Required

None — no external service configuration required. All dependencies installed via npm.

## Next Phase Readiness

Ready for Plan 01-02 (unit conversion and normalization logic).

- `lib/units.ts` exports all types and constants Plan 02 needs
- `lib/scaler.ts` exports `parseFraction`, `scaleAmount`, `computeScaleFactor`, `formatAmount`, and `Decimal`
- UNIT_TO_CONVERT_NAME is verified against convert v6 — Plan 02 can use it directly for `convert(amount, UNIT_TO_CONVERT_NAME[unit]).to(...)` calls
- Bar unit handling pattern established: check if unit is in BAR_UNITS, use BAR_UNIT_TO_ML for those

**Blocker resolved from STATE.md:**
"Verify convert npm package coverage for bar-specific units (dashes, drops, barspoons)" — confirmed that convert does NOT support these units; BAR_UNIT_TO_ML constants handle them manually.

---
*Phase: 01-foundation*
*Completed: 2026-02-20*
