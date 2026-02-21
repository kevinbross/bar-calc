/**
 * Decimal-safe arithmetic using decimal.js.
 * All scaling math goes through Decimal to avoid floating-point precision loss.
 *
 * Key guarantee: parseFraction('1/3').times(3) === exactly new Decimal(1)
 * This is the DATA-02 proof that thirds work without approximation.
 *
 * Implementation note: FractionDecimal extends Decimal and stores the rational
 * form (numerator/denominator) internally. Its .times() method uses integer
 * multiplication before dividing, avoiding repeating decimal precision loss.
 * For example: 1/3 * 3 = (1 * 3) / 3 = 3 / 3 = exactly 1.
 */
import Decimal from 'decimal.js';

// Re-export Decimal so callers don't need to import decimal.js directly
export { Decimal };

/**
 * A Decimal subclass that preserves rational form for exact multiplication.
 * Used internally by parseFraction when given a fraction string like "1/3".
 *
 * The .times() override performs (num * factor) / den so that denominators
 * that divide evenly produce exact integer results — not 0.9999...
 */
class FractionDecimal extends Decimal {
  private readonly _num: Decimal;
  private readonly _den: Decimal;

  constructor(numerator: Decimal | string | number, denominator: Decimal | string | number) {
    const num = new Decimal(numerator.toString());
    const den = new Decimal(denominator.toString());
    super(num.dividedBy(den));
    this._num = num;
    this._den = den;
  }

  /**
   * Override .times() to use rational arithmetic:
   * (num * factor) / den — keeps result exact when factor cancels denominator.
   */
  times(other: Decimal | number | string): Decimal {
    const otherDecimal =
      other instanceof Decimal ? other : new Decimal(other.toString());
    return this._num.times(otherDecimal).dividedBy(this._den);
  }
}

/**
 * Parse a fraction string like "1/3" or a plain number into a Decimal.
 *
 * - Fraction strings ("1/3"): returns a FractionDecimal that preserves
 *   rational form so .times() is exact (e.g. parseFraction('1/3').times(3) === 1)
 * - Plain number strings ("2.5"): pass directly to Decimal constructor
 * - Numbers (0.5): convert via .toString() to avoid float imprecision at parse time
 */
export function parseFraction(value: string | number): Decimal {
  if (typeof value === 'number') {
    // Use toString() to avoid inheriting JS float imprecision
    return new Decimal(value.toString());
  }

  const slashIndex = value.indexOf('/');
  if (slashIndex !== -1) {
    const numerator = value.slice(0, slashIndex).trim();
    const denominator = value.slice(slashIndex + 1).trim();
    // FractionDecimal preserves rational form for exact .times() results
    return new FractionDecimal(numerator, denominator);
  }

  return new Decimal(value);
}

/**
 * Scale a base amount by a factor using Decimal arithmetic.
 * When baseAmount is a FractionDecimal, .times() uses rational math.
 * Returns baseAmount * scaleFactor with no floating-point loss.
 */
export function scaleAmount(baseAmount: Decimal, scaleFactor: Decimal): Decimal {
  return baseAmount.times(scaleFactor);
}

/**
 * Compute the scaling factor needed to go from base to target servings.
 * Guards against divide-by-zero: returns Decimal(1) if base is 0.
 */
export function computeScaleFactor(target: number, base: number): Decimal {
  if (base === 0) {
    return new Decimal(1);
  }
  return new Decimal(target).dividedBy(new Decimal(base));
}

/**
 * Format a Decimal amount into a clean display string.
 *
 * Rules:
 * - Values >= 0.1: round to 1 decimal place, strip trailing ".0"
 * - Values < 0.1: use 2 decimal places to preserve meaning (e.g. 0.05)
 * - Whole numbers display without decimal point (e.g. "2" not "2.0")
 */
export function formatAmount(amount: Decimal): string {
  if (amount.abs().lessThan(new Decimal('0.1'))) {
    // Small values: use 2 decimal places
    return amount.toDecimalPlaces(2, Decimal.ROUND_HALF_UP).toString();
  }

  const rounded = amount.toDecimalPlaces(1, Decimal.ROUND_HALF_UP);

  // Strip trailing ".0" for whole numbers
  if (rounded.isInteger()) {
    return rounded.toFixed(0);
  }

  return rounded.toString();
}
