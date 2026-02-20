# Phase 1: Foundation - Research

**Researched:** 2026-02-20
**Domain:** Decimal-safe arithmetic, unit conversion, unit normalization (pure TypeScript)
**Confidence:** HIGH (core libraries), MEDIUM (bar unit conventions and normalization thresholds)

---

## Summary

Phase 1 builds the math engine that every subsequent phase consumes — no UI, all pure functions. The two locked libraries (`decimal.js` and `convert`) are verified current as of research date, with one important update: `convert` has advanced from v5.14.1 to v6.0.0 (January 17, 2026). The breaking change in v6 is unrelated to this project (removed "pc" symbol for pica length), so v6 is safe and preferred.

The `convert` package covers all standard volume units (tsp, tbsp, fl oz, cup, pint, quart, gallon, ml, cl, L) with full type safety and a built-in `.to("best", "imperial")` normalization feature that returns the most human-readable unit. However, it does NOT support bar-specific units (dash, drop, barspoon) — these must be defined in a `barUnits.ts` wrapper. This was flagged in STATE.md and is now confirmed.

The key discretion decisions (step-up ceiling, metric normalization, decimal precision) are resolved below with specific, implementable rules. The normalization architecture uses `convert`'s built-in "best" feature for standard units, supplemented by manual lookup tables for bar units.

**Primary recommendation:** Build `lib/units.ts` (unit registry with bar unit constants), `lib/converter.ts` (wrapping `convert` + bar unit lookups), and `lib/scaler.ts` (decimal-safe arithmetic via `decimal.js`) as three independent pure-function modules. Wire them together in `lib/normalizer.ts`. Test everything with Jest before any UI exists.

---

## Standard Stack

### Core

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| `decimal.js` | 10.6.0 | Decimal-safe arithmetic for all scaling math | Avoids JS float errors (e.g., `1/3 * 3 = 0.9999...`). Arbitrary precision, immutable API, ships TypeScript types. Industry standard for money/measurement math in JS. |
| `convert` | 6.0.0 | Unit conversion math for standard volume units | Type-safe, zero-dependency, sub-microsecond, actively maintained (updated Jan 2026). Built-in "best" normalization for imperial and metric. |

### Supporting

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| `jest` + `@types/jest` | bundled with Expo | Unit testing pure functions | All lib/ modules must be tested in isolation. Phase 1 produces tests, not UI. |

### Alternatives Considered

| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| `decimal.js` | `big.js` | `big.js` is lighter but less feature-complete. `decimal.js` supports arbitrary rounding modes, which matters for display formatting decisions. Use `decimal.js`. |
| `decimal.js` | `bignumber.js` | Same author. `bignumber.js` uses arbitrary precision by default; `decimal.js` defaults to 20 significant digits which is more than enough for recipe scaling. Either works, but `decimal.js` is slightly more ergonomic for this use case. |
| `convert` v6 | `convert` v5.14.1 | v6 is strictly better; breaking change (removed "pc" pica symbol) has no impact here. Install v6. |
| `convert` | hand-rolled conversion table | Acceptable only for bar units not covered by `convert`. For standard units (tsp, tbsp, cup, oz, ml, L), do not hand-roll. |

**Installation:**
```bash
npm install decimal.js convert
```

> `jest` is already present in the Expo template — no installation needed for it.

---

## Architecture Patterns

### Recommended lib/ Structure

```
lib/
├── units.ts          # Unit type definitions, bar unit constants, conversion factors
├── converter.ts      # convert() wrapper + bar unit handling, fl oz vs oz wt separation
├── scaler.ts         # Decimal-safe multiplication/division using decimal.js
└── normalizer.ts     # Post-scale step-up logic (tsp → tbsp → cup, ml → L)
```

Each module has zero React imports. All are pure functions. All are tested independently.

### Pattern 1: Decimal-Safe Scaling

**What:** All scaling math uses `decimal.js`. Raw JS numbers are used only as inputs and final display values — never for intermediate arithmetic.

**When to use:** Every calculation that multiplies or divides an ingredient amount.

**Key rule:** Parse inputs as strings when possible. Numbers like `1/3` must be handled before passing to `Decimal`.

```typescript
// Source: decimal.js official README + TypeScript definitions (decimal.d.ts)
import Decimal from 'decimal.js';

// ALWAYS pass strings for fractional values to avoid float precision loss at input
export function scaleAmount(baseAmount: number, scaleFactor: number): Decimal {
  return new Decimal(baseAmount.toString()).times(new Decimal(scaleFactor.toString()));
}

export function computeScaleFactor(targetServings: number, baseServings: number): Decimal {
  if (baseServings === 0) return new Decimal(1);
  return new Decimal(targetServings.toString()).dividedBy(new Decimal(baseServings.toString()));
}

// Usage — verify 1/3 oz * 3 = exactly 1:
// new Decimal('0.3333333333333333').times('3') = '0.9999999999999999' — WRONG
// new Decimal('1').dividedBy('3').times('3')   = '1'                   — CORRECT
// Store as Decimal throughout; convert to number only at display time
```

**Critical rule on thirds:** Do NOT parse `1/3` as a JavaScript float first. Either:
1. Store ingredient amounts as `Decimal` from the moment of user input
2. Parse fraction strings (`"1/3"`) directly: split on `/`, `new Decimal(num).dividedBy(den)`

### Pattern 2: Unit Registry with Explicit fl oz vs oz wt

**What:** Units are defined as a discriminated union type. `fl oz` (volume) and `oz wt` (weight) are distinct entries that cannot be mixed.

**When to use:** Everywhere a unit is passed or stored.

```typescript
// Source: domain design — enforces DATA-03

export type VolumeUnit = 'tsp' | 'tbsp' | 'fl_oz' | 'cup' | 'pint' | 'quart' | 'ml' | 'cl' | 'L' | 'dash' | 'barspoon' | 'drop';
export type WeightUnit = 'oz_wt' | 'g' | 'kg' | 'lb';
export type Unit = VolumeUnit | WeightUnit;

// BAR UNIT CONSTANTS (not in `convert` package)
export const BAR_UNIT_TO_ML: Record<string, number> = {
  dash:     0.625,   // 1/8 tsp = 0.625ml (cocktail-society.com standard)
  drop:     0.05,    // 1 drop ≈ 0.05ml
  barspoon: 5.0,     // 1 barspoon = 5ml = 1 tsp (diffordsguide standard)
};

// Prevents accidental cross-type conversion:
export function isVolumeUnit(unit: Unit): unit is VolumeUnit { ... }
export function isWeightUnit(unit: Unit): unit is WeightUnit { ... }
```

### Pattern 3: convert() Wrapper with Bar Unit Fallback

**What:** All standard unit conversions route through `convert`. Bar units (dash, drop, barspoon) convert via ml as the bridge unit.

**When to use:** Any conversion between two units.

```typescript
// Source: convert v6 README (github.com/jonahsnider/convert)
import convert from 'convert';
import { BAR_UNIT_TO_ML } from './units';

export function toMl(amount: number, unit: VolumeUnit): number {
  if (unit in BAR_UNIT_TO_ML) {
    return amount * BAR_UNIT_TO_ML[unit as keyof typeof BAR_UNIT_TO_ML];
  }
  // convert uses string unit names — map our internal names to convert's
  const convertUnit = UNIT_TO_CONVERT_NAME[unit]; // e.g., 'fl_oz' → 'fluid ounces'
  return convert(amount, convertUnit as any).to('ml');
}

export function fromMl(ml: number, targetUnit: VolumeUnit): number {
  if (targetUnit in BAR_UNIT_TO_ML) {
    return ml / BAR_UNIT_TO_ML[targetUnit as keyof typeof BAR_UNIT_TO_ML];
  }
  const convertUnit = UNIT_TO_CONVERT_NAME[targetUnit];
  return convert(ml, 'ml').to(convertUnit as any);
}
```

### Pattern 4: Normalization Step-Up Logic

**What:** After scaling, run the result through a normalizer that steps up to the next practical unit.

**Decision: Step-up ceiling and rules (Claude's Discretion — DECIDED HERE):**

**Imperial chain:**
```
tsp → tbsp at ≥ 3 tsp (threshold: 3)
tbsp → cup at ≥ 4 tbsp (threshold: 4, not 16 — see note below)
cup → quart at ≥ 4 cups (threshold: 4)
quart → stop (do NOT step up to gallon for drink recipes)
```

> Note on tbsp→cup threshold: The decision is to step up at ≥4 tbsp (0.25 cup) rather than ≥16 tbsp (1 full cup). This means 4 tbsp → 0.25 cup, 8 tbsp → 0.5 cup. This produces practical output for batched drink recipes where measuring 8 tbsp is more tedious than 0.5 cup.

> Note on quart ceiling: Quart is the maximum for this app. Gallon amounts are unusual for cocktail batch work (a gallon of simple syrup would be for a restaurant, not a home bartender). If a result hits ≥4 quarts, display as `N quarts` not gallons.

**Metric chain:**
```
ml → L at ≥ 1000 ml (threshold: 1000)
L → stop (no further step-up)
cl → do NOT step up (cl is uncommon in US recipes; leave as ml or L)
```

> Decision: Do NOT apply step-up to cl. Convert cl inputs to ml on entry for storage, normalize to ml/L on display. This avoids displaying "1.5 cl" which is confusing to US users.

**Bar units (dash, drop, barspoon):**
```
dash → do NOT step up (dashes are always dashes — recipes specify them that way)
barspoon → do NOT step up
drop → do NOT step up
```

**Decimal precision for display (Claude's Discretion — DECIDED HERE):**
- Round to **1 decimal place** for display (e.g., `3.3 tbsp`, `1.5 L`)
- Exception: whole numbers display without decimal (e.g., `2 cups`, not `2.0 cups`)
- Exception: very small values (< 0.1 of the unit) display with 2 decimal places to preserve meaning
- Use `Decimal.toDecimalPlaces(1, Decimal.ROUND_HALF_UP)` then strip trailing `.0`

```typescript
// Source: decimal.js API (mikemcl.github.io/decimal.js)
export function formatAmount(amount: Decimal): string {
  const rounded = amount.toDecimalPlaces(1, Decimal.ROUND_HALF_UP);
  // Remove trailing .0 for whole numbers
  if (rounded.decimalPlaces() === 0) {
    return rounded.toFixed(0);
  }
  return rounded.toFixed(1);
}
```

### Recommended Project Structure (Phase 1 scope only)

```
lib/
├── units.ts          # VolumeUnit | WeightUnit types; BAR_UNIT_TO_ML; UNIT_TO_CONVERT_NAME map
├── converter.ts      # toMl(), fromMl(), convertVolume() — wraps convert + bar unit fallback
├── scaler.ts         # scaleAmount(), computeScaleFactor() — decimal.js arithmetic
└── normalizer.ts     # normalize() — post-scale step-up logic

lib/__tests__/
├── units.test.ts     # Type guard tests, constant sanity checks
├── converter.test.ts # Round-trip tests for all 12 units
├── scaler.test.ts    # scale(1/3, 3x) = 1; scale(1, 0.5x) = 0.5; etc.
└── normalizer.test.ts # 3 tsp → 1 tbsp; 16 tbsp → 1 cup; 1000 ml → 1 L; etc.
```

### Anti-Patterns to Avoid

- **Storing amounts as raw JS numbers:** Use `Decimal` throughout the calculation pipeline. Convert to `number` only for the final `convert()` call or display.
- **Parsing "1/3" as a JS float:** `1/3` in JS = `0.3333333333333333`. Instead, split fraction strings and construct `new Decimal(1).dividedBy(3)`.
- **Conflating fl oz and oz wt:** The TypeScript type system must make this mistake impossible to compile. Never use a generic `'oz'` unit string.
- **Applying step-up to bar units:** Dashes don't become teaspoons in a recipe. Bar units are display-terminal.
- **Normalizing on input:** Store in whatever unit the user entered. Normalize only for display.

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| tsp ↔ tbsp ↔ cup ↔ fl oz ↔ ml ↔ L conversion | Custom factor table | `convert` v6 | Handles all SI prefixes, edge cases between US/imperial/metric. |
| Arbitrary-precision multiplication | `amount * factor` | `decimal.js` | JS float arithmetic produces `0.600000000000001`. One line fix, zero maintenance. |
| "Best" unit for metric display (ml → L) | Custom threshold logic | `convert(n, 'ml').to("best", "metric")` | Returns `{ quantity, unit }` with correct threshold built-in. |
| Unit type validation | Runtime `typeof` checks | TypeScript discriminated union types | Compile-time errors before bugs reach runtime. |

**Key insight:** The `convert` package's `.to("best")` feature can handle imperial and metric "step up" normalization automatically. The only reason to write a custom normalizer at all is: (a) bar units, and (b) the `tbsp → cup` threshold decision differs from `convert`'s default. Write a thin wrapper that delegates to `convert` wherever possible.

---

## Common Pitfalls

### Pitfall 1: Thirds Precision Loss

**What goes wrong:** `1/3 oz` scaled by 3 returns `0.9999999999999999 oz` instead of `1 oz`.
**Why it happens:** JavaScript evaluates `1/3` as a float before `decimal.js` ever sees it. The float is already imprecise.
**How to avoid:** Store ingredient amounts as `Decimal` from input, OR parse fraction strings (`"1/3"`) by splitting: `new Decimal('1').dividedBy('3')`. Never pass `1/3` (the float result) to `new Decimal()`.
**Warning signs:** Any test of `scale(1/3 oz, 3x)` that passes `1/3` as a JS expression.

### Pitfall 2: convert() Unit String Names vs Internal Names

**What goes wrong:** `convert(amount, 'fl_oz')` throws or silently returns wrong results because `convert` uses different string identifiers than your internal unit type.
**Why it happens:** The `convert` package uses names like `"fluid ounces"` or `"US fluid ounces"` — not abbreviations. The TypeScript type system helps but exact string lookup matters.
**How to avoid:** Create a `UNIT_TO_CONVERT_NAME` mapping in `units.ts` that maps your internal unit identifiers to exact `convert` package strings. Verify this mapping with a unit test for every unit.
**Warning signs:** No explicit mapping table; assuming abbreviations work.

### Pitfall 3: Displaying "3.3333 tbsp" Instead of "3.3 tbsp"

**What goes wrong:** Decimal values are displayed with excessive precision after scaling.
**Why it happens:** `Decimal.toString()` and `.toNumber()` return full precision. Display formatting is forgotten.
**How to avoid:** All display paths call `formatAmount()` which rounds to 1 decimal place. The raw `Decimal` is never passed directly to a display component.
**Warning signs:** Any test case that checks output strings should never contain more than 1 decimal place.

### Pitfall 4: Missing the tbsp → cup Step-Up at Non-Whole Numbers

**What goes wrong:** 5 tbsp is left as "5 tbsp" instead of stepping up to "0.3 cup".
**Why it happens:** The step-up threshold check uses `>= 16` (1 full cup) instead of `>= 4` (0.25 cup). Or the threshold check never fires because it's integer-based.
**How to avoid:** The threshold is `>= 4 tbsp` → convert to cups regardless of whether the result is a whole number. The decision is to always step up, including to non-whole values.
**Warning signs:** Test case: `normalize(5, 'tbsp')` should return `{ amount: 0.3, unit: 'cup' }` (or similar with correct rounding).

### Pitfall 5: convert() v6 Import Syntax

**What goes wrong:** `import { convert } from 'convert'` fails; the package uses a default export.
**Why it happens:** `convert` uses `export default`. Named import syntax fails silently in some bundler configurations.
**How to avoid:** Use `import convert from 'convert'` (default import). Verify in a unit test before building the full converter.
**Warning signs:** TypeScript errors about named export, or `undefined` at runtime.

---

## Code Examples

Verified patterns from official sources:

### Decimal-Safe Fraction Scaling

```typescript
// Source: decimal.js README (github.com/MikeMcl/decimal.js)
import Decimal from 'decimal.js';

// Parse a fraction string like "1/3" safely
function parseFraction(value: string | number): Decimal {
  if (typeof value === 'number') {
    // Avoid passing raw float — convert to string first
    return new Decimal(value.toString());
  }
  if (typeof value === 'string' && value.includes('/')) {
    const [num, den] = value.split('/');
    return new Decimal(num.trim()).dividedBy(new Decimal(den.trim()));
  }
  return new Decimal(value);
}

// Scale an amount
export function scaleAmount(baseAmount: Decimal, scaleFactor: Decimal): Decimal {
  return baseAmount.times(scaleFactor);
}

// Compute scale factor
export function computeScaleFactor(target: number, base: number): Decimal {
  if (base === 0) return new Decimal(1);
  return new Decimal(target).dividedBy(new Decimal(base));
}

// Verify: parseFraction('1/3').times(3) → exactly 1
// parseFraction('1/3').times(3).equals(new Decimal(1)) === true
```

### Unit Conversion via convert Package

```typescript
// Source: convert v6 README (github.com/jonahsnider/convert)
import convert from 'convert';

// Basic usage:
convert(3, 'teaspoons').to('tablespoons');  // → 1
convert(16, 'tablespoons').to('cups');      // → 1
convert(1, 'fluid ounces').to('ml');        // → 29.5735...

// "best" normalization:
convert(3000, 'ml').to('best', 'metric');
// → { quantity: 3, unit: 'L', toString: () => '3 L' }

convert(48, 'teaspoons').to('best', 'imperial');
// → { quantity: 1, unit: 'cup', toString: () => '1 cup' }  (approx — verify exact threshold)
```

### Bar Unit Conversion (Hand-Rolled)

```typescript
// Source: domain constants — see bar unit research
// dash ≈ 0.625ml (1/8 tsp) per cocktail-society.com
// barspoon = 5ml (1 tsp) per diffordsguide.com
// drop ≈ 0.05ml (standard pharmaceutical drop)

export const BAR_UNIT_TO_ML: Record<string, number> = {
  dash:     0.625,
  barspoon: 5.0,
  drop:     0.05,
};

export function barUnitToMl(amount: number, unit: 'dash' | 'barspoon' | 'drop'): number {
  return amount * BAR_UNIT_TO_ML[unit];
}

export function mlToBarUnit(ml: number, unit: 'dash' | 'barspoon' | 'drop'): number {
  return ml / BAR_UNIT_TO_ML[unit];
}
```

### Normalization Step-Up

```typescript
// Source: domain decision (documented in CONTEXT.md and this research)

type NormalizedResult = { amount: Decimal; unit: VolumeUnit };

const IMPERIAL_CHAIN: Array<{ unit: VolumeUnit; thresholdToNext: number; next: VolumeUnit }> = [
  { unit: 'tsp',   thresholdToNext: 3,  next: 'tbsp'  },
  { unit: 'tbsp',  thresholdToNext: 4,  next: 'cup'   },
  { unit: 'cup',   thresholdToNext: 4,  next: 'quart' },
  // quart: no further step-up for drink recipes
];

export function normalizeImperial(amount: Decimal, unit: VolumeUnit): NormalizedResult {
  const step = IMPERIAL_CHAIN.find(s => s.unit === unit);
  if (!step) return { amount, unit };

  if (amount.gte(step.thresholdToNext)) {
    // Convert to next unit via ml bridge
    const inMl = fromUnitToMl(amount.toNumber(), unit);
    const inNext = fromMlToUnit(inMl, step.next);
    // Recurse to check if we should step up further
    return normalizeImperial(new Decimal(inNext), step.next);
  }
  return { amount, unit };
}

export function normalizeMetric(amount: Decimal, unit: 'ml' | 'L'): NormalizedResult {
  if (unit === 'ml' && amount.gte(1000)) {
    return { amount: amount.dividedBy(1000), unit: 'L' };
  }
  return { amount, unit };
}
```

### Display Formatting

```typescript
// Source: decimal.js API (mikemcl.github.io/decimal.js)
import Decimal from 'decimal.js';

export function formatAmount(amount: Decimal): string {
  // Round to 1 decimal place
  const rounded = amount.toDecimalPlaces(1, Decimal.ROUND_HALF_UP);
  // Strip trailing .0 for whole numbers (display "2 cups", not "2.0 cups")
  if (rounded.isInteger()) {
    return rounded.toFixed(0);
  }
  return rounded.toFixed(1);
}

// Examples:
// formatAmount(new Decimal(3.3333)) → "3.3"
// formatAmount(new Decimal(4))      → "4"
// formatAmount(new Decimal(1.5))    → "1.5"
// formatAmount(new Decimal(0.333))  → "0.3"
```

---

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| `convert-units` (abandoned) | `convert` by jonahsnider | 2024 ecosystem shift | `convert-units` is 8 years stale; `convert` v6 is the current standard |
| `convert` v5.14.1 | `convert` v6.0.0 | January 17, 2026 | v6 adds parsec unit, removes "pc" pica symbol — no impact for this project. Use v6. |
| Raw JS `*` for scaling | `decimal.js` `.times()` | Ongoing best practice | Eliminates float errors at no meaningful performance cost for recipe scaling |
| Storing fractions as floats | Parse fraction strings → Decimal | Best practice | Prevents precision loss before math begins |

**Deprecated/outdated:**
- `convert-units` npm: Do not use. Last published 8 years ago.
- JS `Number.toFixed()` for display: Unreliable — `(1.015).toFixed(2)` returns `"1.01"` in some engines due to float representation. Use `decimal.js`'s `.toFixed()` instead.

---

## Open Questions

1. **convert() exact unit string identifiers for tsp/tbsp/fl oz**
   - What we know: `convert` supports these units; the "best" feature includes them in imperial chain
   - What's unclear: Exact string literals expected by `convert` for teaspoon, tablespoon, fluid ounce (is it `"teaspoons"`, `"tsp"`, `"US teaspoons"`?)
   - Recommendation: First task in Phase 1 is a spike: install `convert` v6, run `convert(1, 'teaspoons').to('ml')` in a test and iterate until it compiles and returns correct value. TypeScript autocomplete will show valid unit names.

2. **convert() "best" imperial thresholds for tbsp → cup**
   - What we know: `.to("best", "imperial")` returns the most human-readable unit
   - What's unclear: Whether `convert`'s built-in threshold for tbsp→cup matches the decided threshold (≥4 tbsp). If convert steps up at ≥16 tbsp (1 full cup) but we want ≥4 tbsp (0.25 cup), we must NOT use `.to("best")` for tbsp normalization — use the manual step-up chain instead.
   - Recommendation: Write a test: `convert(4, 'tablespoons').to("best", "imperial")` — if it returns `{ unit: 'cup' }`, we can delegate to convert. If it returns `{ unit: 'tablespoons' }`, we write the manual chain.

3. **dash unit value**
   - What we know: ~0.625ml per most cocktail sources (1/8 tsp). Some sources say ~0.92ml.
   - What's unclear: There is no industry standard. Different dasher bottles produce different volumes.
   - Recommendation: Use 0.625ml (1/8 tsp) as the constant. This is the most widely cited "modern" standard and aligns with common bitters bottles. Document that dash is approximate in code comments.

---

## Sources

### Primary (HIGH confidence)

- `decimal.js` v10.6.0 — npm registry (verified: `npm view decimal.js version` = `10.6.0`, last modified Jul 2025)
- `convert` v6.0.0 — npm registry (verified: `npm view convert version` = `6.0.0`, last modified Jan 17, 2026)
- `convert` GitHub README — https://github.com/jonahsnider/convert — API syntax, `.to("best")` feature confirmed
- `convert` source `src/conversions/measures/volume.ts` — unit coverage: tsp, tbsp, fl oz, cup, pint, quart, gallon, ml, cl, L confirmed; dash/drop/barspoon NOT present
- `decimal.js` TypeScript definitions — https://app.unpkg.com/decimal.js@10.4.2/files/decimal.d.ts — constructor, `.times()`, `.dividedBy()`, `.toFixed()`, `.toDecimalPlaces()` verified
- `decimal.js` README — https://github.com/MikeMcl/decimal.js — string input recommendation confirmed

### Secondary (MEDIUM confidence)

- Dash measurement: cocktail-society.com "What is a Dash?" — 0.625ml (1/8 tsp) as most cited modern standard
- Barspoon = 5ml: diffordsguide.com "Measures and measuring" — confirms 5ml = 1 tsp = 1 barspoon
- `convert` v6.0.0 release notes — GitHub releases page — breaking change confirmed as "pc pica symbol removed" only

### Tertiary (LOW confidence)

- `convert` "best" threshold behavior for tbsp→cup: Not directly verified. Behavior inferred from volume.ts source showing imperial "best" chain includes teaspoon/tablespoon/cup/pint/quart/gallon. Actual threshold values not confirmed — must be validated in a test.

---

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — both libraries verified via npm registry with exact version numbers
- Architecture: HIGH — pure function pattern is well-established; file structure follows prior architecture research
- Bar unit constants: MEDIUM — dash=0.625ml is widely cited but not formally standardized; multiple sources agree
- Normalization thresholds: HIGH for tsp→tbsp (3 tsp = 1 tbsp is a kitchen fact), MEDIUM for tbsp→cup threshold (≥4 tbsp is a discretion decision, not a mathematical standard)
- convert() "best" behavior: LOW — must be confirmed in code spike; threshold behavior not verified from docs

**Research date:** 2026-02-20
**Valid until:** 2026-03-22 (30 days — both libraries are stable; `convert` active but non-breaking updates expected)
