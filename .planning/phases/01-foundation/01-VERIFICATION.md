---
phase: 01-foundation
verified: 2026-02-21T01:05:22Z
status: passed
score: 4/4 must-haves verified
gaps: []
---

# Phase 1: Foundation Verification Report

**Phase Goal:** The calculation engine is correct, tested, and ready to wire up -- no UI yet
**Verified:** 2026-02-21T01:05:22Z
**Status:** PASSED
**Re-verification:** No -- initial verification

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | scale(1/3 oz, 3x) returns 1 fl oz, not a floating-point approximation | VERIFIED | scaler.test.ts lines 10-14, 34-38: parseFraction("1/3").times(3).equals(new Decimal(1)) passes via FractionDecimal rational arithmetic |
| 2 | fl oz and oz wt are distinct unit entries -- no silent wrong conversions | VERIFIED | units.ts lines 8-23: VolumeUnit contains fl_oz; WeightUnit contains oz_wt; isVolumeUnit("oz_wt") returns false (units.test.ts line 14) |
| 3 | Normalization converts 3 tsp to 1 tbsp, 16 tbsp to 1 cup, 1000 ml to 1 L | VERIFIED | normalizer.test.ts lines 22-25 (3 tsp to tbsp), 56-60 (16 tbsp to cup), 138-142 (1000 ml to L) -- all passing |
| 4 | All common volume units round-trip correctly through the converter | VERIFIED | converter.test.ts round-trip suite: tsp, tbsp, fl_oz, cup, pint, quart, L, cl, dash -- all passing |

**Score:** 4/4 truths verified

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| lib/units.ts | VolumeUnit, WeightUnit, Unit; BAR_UNIT_TO_ML; type guards; UNIT_TO_CONVERT_NAME | VERIFIED | 91 lines, real implementation, all exports present, no stubs |
| lib/scaler.ts | FractionDecimal; parseFraction, scaleAmount, computeScaleFactor, formatAmount | VERIFIED | 115 lines, FractionDecimal with rational arithmetic, all exports present |
| lib/converter.ts | toMl, fromMl, convertUnit; ml-bridge; bar unit fallback | VERIFIED | 100 lines, real convert() calls, bar unit routing, cross-type guard |
| lib/normalizer.ts | normalize, normalizeImperial, normalizeMetric; IMPERIAL_CHAIN | VERIFIED | 139 lines, recursive step-up logic, real implementation |
| lib/__tests__/units.test.ts | Type guard and constant validation tests | VERIFIED | 103 lines, 15 tests covering guards, constants, mapping |
| lib/__tests__/scaler.test.ts | Decimal-safe math tests including thirds precision | VERIFIED | 89 lines, 18 tests, DATA-02 thirds test present and passing |
| lib/__tests__/converter.test.ts | Round-trip conversion tests for all unit types | VERIFIED | 185 lines, 37 tests: spike + round-trips + bar units + cross-type guard |
| lib/__tests__/normalizer.test.ts | Step-up threshold and integration tests | VERIFIED | 280 lines, 35 tests, full pipeline integration test at end |

### Key Link Verification

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| lib/scaler.ts | decimal.js | import Decimal from 'decimal.js' | WIRED | Line 13; Decimal used throughout and re-exported for callers |
| lib/converter.ts | convert (npm) | import convert from 'convert' | WIRED | Line 16; called at lines 40, 61, 99 with real unit name lookups |
| lib/converter.ts | lib/units.ts | UNIT_TO_CONVERT_NAME, BAR_UNIT_TO_ML | WIRED | Line 17; both maps used in toMl/fromMl routing logic |
| lib/normalizer.ts | lib/converter.ts | toMl, fromMl | WIRED | Line 22; both called in normalizeImperial step-up at lines 87-88 |
| lib/normalizer.ts | lib/scaler.ts | Decimal, formatAmount | WIRED | Lines 19-20; Decimal for amounts; formatAmount in makeResult |

### Requirements Coverage

| Requirement | Description | Status | Evidence |
|-------------|-------------|--------|----------|
| DATA-01 | Support common volume units (oz, ml, tsp, tbsp, cup, cl, dash) | SATISFIED | VolumeUnit union in units.ts; converter.test.ts round-trips all listed units |
| DATA-02 | All math uses decimal-safe arithmetic (no floating point errors) | SATISFIED | FractionDecimal rational arithmetic; parseFraction("1/3").times(3) === exactly 1; 18 scaler tests pass |
| DATA-03 | Fluid ounces and weight ounces are distinct unit entries | SATISFIED | fl_oz in VolumeUnit; oz_wt in WeightUnit; compiler enforces separation at call sites |

### Anti-Patterns Found

| File | Pattern | Severity | Impact |
|------|---------|----------|--------|
| None | -- | -- | Zero TODO/FIXME/placeholder/stub patterns found across all 4 source files |

grep for TODO, FIXME, placeholder, return null, return {} across lib/*.ts returned 0 matches.

### Human Verification Required

None. Phase 1 is a pure-function math layer with no UI, no external services, and no real-time
behavior. All four success criteria are fully verifiable by running the test suite.

### Gaps Summary

No gaps. All four observable truths are backed by passing tests, real implementations, and verified wiring.

**Thirds precision (DATA-02):** FractionDecimal stores numerator and denominator separately and
overrides .times() to compute (num * factor) / den. parseFraction("1/3").times(3) computes
(1 * 3) / 3 = 1 exactly -- no repeating decimal approximation. Two independent tests in
scaler.test.ts prove this, and the integration test in normalizer.test.ts exercises the full
parseFraction -> scaleAmount -> normalize pipeline.

**fl_oz / oz_wt separation (DATA-03):** Enforced at two levels. TypeScript discriminated unions
prevent compile-time confusion (assigning 'fl_oz' to a WeightUnit parameter is a type error).
Runtime isVolumeUnit and isWeightUnit guards prevent runtime confusion. units.test.ts validates
both directions, including that isVolumeUnit('oz_wt') returns false.

**Normalization step-up:** IMPERIAL_CHAIN in normalizer.ts drives recursive threshold-based
step-up. normalizer.test.ts covers all three mandated thresholds (3 tsp -> tbsp, 16 tbsp -> cup,
1000 ml -> L), multi-step chains (48 tsp through tbsp to cup), edge cases, bar unit passthrough
(dash/drop/barspoon never step up), fl_oz passthrough, and the full integration pipeline.

**Round-trip correctness (DATA-01):** converter.test.ts covers toMl/fromMl round-trips for tsp,
tbsp, fl_oz, cup, pint, quart, L, cl, and dash. All return within toBeCloseTo(1, 1) of the
original value, confirming no precision loss through the ml bridge.

**Test run:** 105 tests, 4 suites, 0 failures, 0 skipped.
**Typecheck:** npx tsc --noEmit exits 0, zero type errors.

---

_Verified: 2026-02-21T01:05:22Z_
_Verifier: Claude (gsd-verifier)_
