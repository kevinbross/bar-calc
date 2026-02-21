/**
 * Post-scale normalization module.
 *
 * Converts raw scaled amounts to the most practical human-readable unit
 * by "stepping up" when amounts exceed natural thresholds.
 *
 * Imperial step-up chain:  tsp -> tbsp -> cup -> quart (stop; no gallon)
 * Metric step-up:          ml -> L (at 1000ml threshold)
 * cl:                      always converts to ml first, then normalizes
 * Bar units (dash/drop/barspoon): never step up — stay as-is
 * fl_oz:                   not in chain — stays as fl_oz regardless of amount
 *
 * Exports:
 *   normalize(amount, unit) — main entry point
 *   normalizeImperial(amount, unit) — imperial-only normalization
 *   normalizeMetric(amount, unit) — metric-only normalization
 */

import { Decimal } from './scaler';
import { formatAmount } from './scaler';
import { VolumeUnit, BAR_UNITS } from './units';
import { toMl, fromMl } from './converter';

/** Result type: normalized amount, final unit, and pre-formatted display string */
export interface NormalizedResult {
  amount: Decimal;
  unit: VolumeUnit;
  display: string;
}

/** Helper to build a NormalizedResult with formatted display */
function makeResult(amount: Decimal, unit: VolumeUnit): NormalizedResult {
  return {
    amount,
    unit,
    display: `${formatAmount(amount)} ${unit}`,
  };
}

/**
 * Imperial step-up chain definition.
 * Each entry says: "if amount >= thresholdToNext, convert to next unit."
 * The conversion uses toMl/fromMl to ensure consistent unit math.
 */
interface StepRule {
  unit: VolumeUnit;
  thresholdToNext: number;
  next: VolumeUnit;
}

const IMPERIAL_CHAIN: StepRule[] = [
  { unit: 'tsp', thresholdToNext: 3, next: 'tbsp' },
  { unit: 'tbsp', thresholdToNext: 4, next: 'cup' },
  { unit: 'cup', thresholdToNext: 4, next: 'quart' },
  // quart: stop — no gallon in drink recipes
];

/**
 * Normalize an imperial volume amount by stepping up through the chain.
 *
 * - Bar units (dash/drop/barspoon): return as-is, no step-up
 * - fl_oz: not in chain, return as-is
 * - quart and beyond: return as-is
 * - Otherwise: if amount >= threshold, convert and recurse for further step-ups
 */
export function normalizeImperial(amount: Decimal, unit: VolumeUnit): NormalizedResult {
  // Bar units never step up
  const isBarUnit = (BAR_UNITS as readonly string[]).includes(unit);
  if (isBarUnit) {
    return makeResult(amount, unit);
  }

  // Find this unit's step rule
  const step = IMPERIAL_CHAIN.find((s) => s.unit === unit);

  // Not in chain (fl_oz, pint, quart): return as-is
  if (!step) {
    return makeResult(amount, unit);
  }

  // Below threshold: return as-is
  if (amount.lt(new Decimal(step.thresholdToNext))) {
    return makeResult(amount, unit);
  }

  // At or above threshold: convert to next unit via ml bridge
  const mlValue = toMl(amount.toNumber(), unit);
  const nextAmount = new Decimal(fromMl(mlValue, step.next));

  // Recurse to check for further step-ups
  return normalizeImperial(nextAmount, step.next);
}

/**
 * Normalize a metric volume amount.
 *
 * - cl: convert to ml first (1 cl = 10 ml), then normalize as ml
 * - ml >= 1000: step up to L
 * - Otherwise: return as-is
 */
export function normalizeMetric(amount: Decimal, unit: VolumeUnit): NormalizedResult {
  // cl always converts to ml for storage/display
  if (unit === 'cl') {
    const mlAmount = amount.times(new Decimal(10));
    return normalizeMetric(mlAmount, 'ml');
  }

  // ml threshold: 1000ml = 1L
  if (unit === 'ml' && amount.gte(new Decimal(1000))) {
    const lAmount = amount.dividedBy(new Decimal(1000));
    return makeResult(lAmount, 'L');
  }

  return makeResult(amount, unit);
}

/**
 * Main normalization entry point.
 *
 * Routes to the appropriate normalizer based on unit type:
 *   - Imperial: tsp, tbsp, fl_oz, cup, pint, quart
 *   - Metric:   ml, cl, L
 *   - Bar:      dash, drop, barspoon (returned as-is)
 */
export function normalize(amount: Decimal, unit: VolumeUnit): NormalizedResult {
  const imperialUnits: VolumeUnit[] = ['tsp', 'tbsp', 'fl_oz', 'cup', 'pint', 'quart'];
  const metricUnits: VolumeUnit[] = ['ml', 'cl', 'L'];

  if (imperialUnits.includes(unit)) {
    return normalizeImperial(amount, unit);
  }

  if (metricUnits.includes(unit)) {
    return normalizeMetric(amount, unit);
  }

  // Bar units (dash, drop, barspoon): no normalization
  return makeResult(amount, unit);
}
