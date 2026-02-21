/**
 * Tests for lib/normalizer.ts
 *
 * Covers:
 * 1. Imperial step-up logic: tsp->tbsp, tbsp->cup, cup->quart
 * 2. Multi-step normalization (tsp all the way to cup)
 * 3. Metric normalization: ml->L
 * 4. cl input converts to ml first
 * 5. Bar units never step up
 * 6. fl_oz stays as fl_oz
 * 7. Display string formatting
 * 8. Integration test: parseFraction -> scaleAmount -> normalize
 */

import { Decimal } from '../scaler';
import { parseFraction, scaleAmount } from '../scaler';
import { normalize, normalizeImperial, normalizeMetric } from '../normalizer';

// ─── Imperial step-up: tsp → tbsp ────────────────────────────────────────────

describe('normalizeImperial: tsp -> tbsp', () => {
  it('3 tsp normalizes to ~1 tbsp', () => {
    const result = normalize(new Decimal(3), 'tsp');
    expect(result.unit).toBe('tbsp');
    expect(result.amount.toNumber()).toBeCloseTo(1, 1);
  });

  it('6 tsp normalizes to ~2 tbsp', () => {
    const result = normalize(new Decimal(6), 'tsp');
    expect(result.unit).toBe('tbsp');
    expect(result.amount.toNumber()).toBeCloseTo(2, 1);
  });

  it('2 tsp stays as tsp (below threshold)', () => {
    const result = normalize(new Decimal(2), 'tsp');
    expect(result.unit).toBe('tsp');
    expect(result.amount.toNumber()).toBe(2);
  });

  it('1 tsp stays as tsp', () => {
    const result = normalize(new Decimal(1), 'tsp');
    expect(result.unit).toBe('tsp');
    expect(result.amount.toNumber()).toBe(1);
  });
});

// ─── Imperial step-up: tbsp → cup ────────────────────────────────────────────

describe('normalizeImperial: tbsp -> cup', () => {
  it('4 tbsp normalizes to ~0.25 cup', () => {
    const result = normalize(new Decimal(4), 'tbsp');
    expect(result.unit).toBe('cup');
    expect(result.amount.toNumber()).toBeCloseTo(0.25, 1);
  });

  it('16 tbsp normalizes to ~1 cup', () => {
    const result = normalize(new Decimal(16), 'tbsp');
    expect(result.unit).toBe('cup');
    expect(result.amount.toNumber()).toBeCloseTo(1, 1);
  });

  it('5 tbsp normalizes to cups', () => {
    const result = normalize(new Decimal(5), 'tbsp');
    expect(result.unit).toBe('cup');
    // 5 tbsp ≈ 0.3125 cup
    expect(result.amount.toNumber()).toBeCloseTo(0.3, 1);
  });

  it('3 tbsp stays as tbsp (below threshold)', () => {
    const result = normalize(new Decimal(3), 'tbsp');
    expect(result.unit).toBe('tbsp');
    expect(result.amount.toNumber()).toBe(3);
  });
});

// ─── Imperial step-up: cup → quart ───────────────────────────────────────────

describe('normalizeImperial: cup -> quart', () => {
  it('4 cups normalizes to ~1 quart', () => {
    const result = normalize(new Decimal(4), 'cup');
    expect(result.unit).toBe('quart');
    expect(result.amount.toNumber()).toBeCloseTo(1, 1);
  });

  it('3 cups stays as cups (below threshold)', () => {
    const result = normalize(new Decimal(3), 'cup');
    expect(result.unit).toBe('cup');
    expect(result.amount.toNumber()).toBe(3);
  });
});

// ─── quart: no further step-up ───────────────────────────────────────────────

describe('normalizeImperial: quart stays as quart', () => {
  it('8 quart stays as quart (no gallon step-up)', () => {
    const result = normalize(new Decimal(8), 'quart');
    expect(result.unit).toBe('quart');
    expect(result.amount.toNumber()).toBe(8);
  });
});

// ─── Multi-step normalization: tsp → cup ─────────────────────────────────────

describe('normalizeImperial: multi-step', () => {
  it('48 tsp steps up through tbsp to cup', () => {
    const result = normalize(new Decimal(48), 'tsp');
    // 48 tsp -> 16 tbsp -> 1 cup
    expect(result.unit).toBe('cup');
    expect(result.amount.toNumber()).toBeCloseTo(1, 1);
  });

  it('96 tsp steps up through tbsp to 2 cups', () => {
    const result = normalize(new Decimal(96), 'tsp');
    expect(result.unit).toBe('cup');
    expect(result.amount.toNumber()).toBeCloseTo(2, 1);
  });
});

// ─── fl_oz: no step-up ───────────────────────────────────────────────────────

describe('normalizeImperial: fl_oz stays as fl_oz', () => {
  it('8 fl_oz stays as fl_oz', () => {
    const result = normalize(new Decimal(8), 'fl_oz');
    expect(result.unit).toBe('fl_oz');
    expect(result.amount.toNumber()).toBe(8);
  });

  it('100 fl_oz stays as fl_oz (not in chain)', () => {
    const result = normalize(new Decimal(100), 'fl_oz');
    expect(result.unit).toBe('fl_oz');
    expect(result.amount.toNumber()).toBe(100);
  });
});

// ─── Metric normalization: ml → L ────────────────────────────────────────────

describe('normalizeMetric: ml -> L', () => {
  it('1000 ml normalizes to 1 L', () => {
    const result = normalize(new Decimal(1000), 'ml');
    expect(result.unit).toBe('L');
    expect(result.amount.toNumber()).toBe(1);
  });

  it('1500 ml normalizes to 1.5 L', () => {
    const result = normalize(new Decimal(1500), 'ml');
    expect(result.unit).toBe('L');
    expect(result.amount.toNumber()).toBe(1.5);
  });

  it('500 ml stays as ml (below threshold)', () => {
    const result = normalize(new Decimal(500), 'ml');
    expect(result.unit).toBe('ml');
    expect(result.amount.toNumber()).toBe(500);
  });

  it('999 ml stays as ml (just below threshold)', () => {
    const result = normalize(new Decimal(999), 'ml');
    expect(result.unit).toBe('ml');
    expect(result.amount.toNumber()).toBe(999);
  });
});

// ─── cl input converts to ml ─────────────────────────────────────────────────

describe('normalizeMetric: cl converts to ml', () => {
  it('5 cl converts to 50 ml (below L threshold)', () => {
    const result = normalize(new Decimal(5), 'cl');
    expect(result.unit).toBe('ml');
    expect(result.amount.toNumber()).toBeCloseTo(50, 1);
  });

  it('100 cl converts to 1000 ml, then steps to 1 L', () => {
    const result = normalize(new Decimal(100), 'cl');
    expect(result.unit).toBe('L');
    expect(result.amount.toNumber()).toBeCloseTo(1, 1);
  });
});

// ─── Bar units: no step-up ───────────────────────────────────────────────────

describe('normalize: bar units never step up', () => {
  it('10 dashes stays as dash', () => {
    const result = normalize(new Decimal(10), 'dash');
    expect(result.unit).toBe('dash');
    expect(result.amount.toNumber()).toBe(10);
  });

  it('3 barspoons stays as barspoon', () => {
    const result = normalize(new Decimal(3), 'barspoon');
    expect(result.unit).toBe('barspoon');
    expect(result.amount.toNumber()).toBe(3);
  });

  it('20 drops stays as drop', () => {
    const result = normalize(new Decimal(20), 'drop');
    expect(result.unit).toBe('drop');
    expect(result.amount.toNumber()).toBe(20);
  });
});

// ─── Display string format ────────────────────────────────────────────────────

describe('normalize: display field', () => {
  it('formats "1 tbsp" for 3 tsp', () => {
    const result = normalize(new Decimal(3), 'tsp');
    expect(result.display).toBe('1 tbsp');
  });

  it('formats "500 ml" for 500 ml', () => {
    const result = normalize(new Decimal(500), 'ml');
    expect(result.display).toBe('500 ml');
  });

  it('formats "1 L" for 1000 ml', () => {
    const result = normalize(new Decimal(1000), 'ml');
    expect(result.display).toBe('1 L');
  });

  it('formats "2 cup" for 2 cups (whole number, no decimal)', () => {
    const result = normalize(new Decimal(2), 'cup');
    expect(result.display).toBe('2 cup');
  });

  it('formats "0.3 cup" for 5 tbsp', () => {
    const result = normalize(new Decimal(5), 'tbsp');
    // 5 tbsp ≈ 0.3125 cup -> formatted as "0.3 cup"
    expect(result.display).toMatch(/^0\.3 cup$/);
  });

  it('formats "10 dash" for 10 dashes', () => {
    const result = normalize(new Decimal(10), 'dash');
    expect(result.display).toBe('10 dash');
  });
});

// ─── Integration test: parseFraction -> scaleAmount -> normalize ──────────────

describe('integration: full pipeline', () => {
  it('1/3 tsp * 9 -> normalizes to 1 tbsp', () => {
    const base = parseFraction('1/3');        // FractionDecimal(1, 3)
    const scaled = scaleAmount(base, new Decimal(9)); // 1/3 * 9 = exactly 3
    const result = normalize(scaled, 'tsp');         // 3 tsp -> 1 tbsp
    expect(result.unit).toBe('tbsp');
    expect(result.amount.toNumber()).toBeCloseTo(1, 1);
    expect(result.display).toBe('1 tbsp');
  });

  it('1/2 cup * 2 -> 1 cup, stays as cup', () => {
    const base = parseFraction('1/2');
    const scaled = scaleAmount(base, new Decimal(2)); // 1 cup
    const result = normalize(scaled, 'cup');
    expect(result.unit).toBe('cup');
    expect(result.amount.toNumber()).toBeCloseTo(1, 1);
  });

  it('100 ml * 10 -> 1 L via step-up', () => {
    const base = parseFraction('100');
    const scaled = scaleAmount(base, new Decimal(10)); // 1000 ml
    const result = normalize(scaled, 'ml');
    expect(result.unit).toBe('L');
    expect(result.amount.toNumber()).toBe(1);
    expect(result.display).toBe('1 L');
  });
});

// ─── normalizeImperial and normalizeMetric direct calls ───────────────────────

describe('normalizeImperial direct', () => {
  it('normalizeImperial(3, tsp) returns tbsp', () => {
    const result = normalizeImperial(new Decimal(3), 'tsp');
    expect(result.unit).toBe('tbsp');
  });
});

describe('normalizeMetric direct', () => {
  it('normalizeMetric(1000, ml) returns L', () => {
    const result = normalizeMetric(new Decimal(1000), 'ml');
    expect(result.unit).toBe('L');
  });
});
