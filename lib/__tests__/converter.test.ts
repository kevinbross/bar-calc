/**
 * Tests for lib/converter.ts
 *
 * Covers:
 * 1. Spike: verify convert package unit string names work
 * 2. Round-trip tests: toMl -> fromMl for all standard volume units
 * 3. Bar unit conversion via BAR_UNIT_TO_ML constants
 * 4. cl handling
 * 5. Cross-unit convertUnit()
 * 6. Volume-to-weight throws
 */

import convert from 'convert';
import { UNIT_TO_CONVERT_NAME } from '../units';
import { convertUnit, toMl, fromMl } from '../converter';

// ─── Spike: verify convert v6 unit string names ───────────────────────────────

describe('convert package unit name spike', () => {
  it('converts tsp to mL correctly', () => {
    const result = convert(1, UNIT_TO_CONVERT_NAME['tsp'] as any).to('mL' as any);
    expect(result).toBeCloseTo(4.929, 1);
  });

  it('converts tbsp to mL correctly', () => {
    const result = convert(1, UNIT_TO_CONVERT_NAME['tbsp'] as any).to('mL' as any);
    expect(result).toBeCloseTo(14.787, 1);
  });

  it('converts fl_oz to mL correctly', () => {
    const result = convert(1, UNIT_TO_CONVERT_NAME['fl_oz'] as any).to('mL' as any);
    expect(result).toBeCloseTo(29.574, 1);
  });
});

// ─── toMl: standard volume units ─────────────────────────────────────────────

describe('toMl', () => {
  it('converts 1 tsp to ~4.9 mL', () => {
    expect(toMl(1, 'tsp')).toBeCloseTo(4.929, 1);
  });

  it('converts 1 tbsp to ~14.8 mL', () => {
    expect(toMl(1, 'tbsp')).toBeCloseTo(14.787, 1);
  });

  it('converts 1 fl_oz to ~29.6 mL', () => {
    expect(toMl(1, 'fl_oz')).toBeCloseTo(29.574, 1);
  });

  it('converts 1 cup to ~236.6 mL', () => {
    expect(toMl(1, 'cup')).toBeCloseTo(236.588, 1);
  });

  it('converts 1 pint to ~473.2 mL', () => {
    expect(toMl(1, 'pint')).toBeCloseTo(473.176, 1);
  });

  it('converts 1 quart to ~946.4 mL', () => {
    expect(toMl(1, 'quart')).toBeCloseTo(946.353, 1);
  });

  it('converts 1 L to 1000 mL', () => {
    expect(toMl(1, 'L')).toBeCloseTo(1000, 1);
  });

  it('converts 1 cl to 10 mL', () => {
    expect(toMl(1, 'cl')).toBe(10);
  });

  // Bar units
  it('converts 1 dash to 0.625 mL', () => {
    expect(toMl(1, 'dash')).toBe(0.625);
  });

  it('converts 1 barspoon to 5.0 mL', () => {
    expect(toMl(1, 'barspoon')).toBe(5.0);
  });

  it('converts 1 drop to 0.05 mL', () => {
    expect(toMl(1, 'drop')).toBe(0.05);
  });

  it('converts 2 dashes to 1.25 mL', () => {
    expect(toMl(2, 'dash')).toBe(1.25);
  });
});

// ─── fromMl: standard volume units ───────────────────────────────────────────

describe('fromMl', () => {
  it('converts 10 mL to 1 cl', () => {
    expect(fromMl(10, 'cl')).toBe(1);
  });

  it('converts 0.625 mL to 1 dash', () => {
    expect(fromMl(0.625, 'dash')).toBe(1);
  });

  it('converts 5.0 mL to 1 barspoon', () => {
    expect(fromMl(5.0, 'barspoon')).toBe(1);
  });

  it('converts 0.05 mL to 1 drop', () => {
    expect(fromMl(0.05, 'drop')).toBe(1);
  });
});

// ─── Round-trip: toMl -> fromMl should return ~original amount ────────────────

describe('round-trip toMl -> fromMl', () => {
  const ROUND_TRIP_UNITS: Array<'tsp' | 'tbsp' | 'fl_oz' | 'cup' | 'pint' | 'quart' | 'L'> = [
    'tsp',
    'tbsp',
    'fl_oz',
    'cup',
    'pint',
    'quart',
    'L',
  ];

  for (const unit of ROUND_TRIP_UNITS) {
    it(`round-trips 1 ${unit} through mL`, () => {
      const ml = toMl(1, unit);
      const back = fromMl(ml, unit);
      expect(back).toBeCloseTo(1, 1);
    });
  }

  it('round-trips 1 cl through mL', () => {
    const ml = toMl(1, 'cl');
    const back = fromMl(ml, 'cl');
    expect(back).toBe(1);
  });

  it('round-trips 1 dash through mL', () => {
    const ml = toMl(1, 'dash');
    const back = fromMl(ml, 'dash');
    expect(back).toBe(1);
  });
});

// ─── convertUnit: cross-unit conversion ──────────────────────────────────────

describe('convertUnit', () => {
  it('converts 3 tsp to ~1 tbsp', () => {
    expect(convertUnit(3, 'tsp', 'tbsp')).toBeCloseTo(1, 1);
  });

  it('converts 16 tbsp to ~1 cup', () => {
    expect(convertUnit(16, 'tbsp', 'cup')).toBeCloseTo(1, 1);
  });

  it('converts 1 fl_oz to ~29.6 ml', () => {
    expect(convertUnit(1, 'fl_oz', 'ml')).toBeCloseTo(29.574, 1);
  });

  it('converts 1 cup to ~236.6 ml', () => {
    expect(convertUnit(1, 'cup', 'ml')).toBeCloseTo(236.588, 1);
  });

  it('converts 4 tbsp to ~0.25 cup', () => {
    expect(convertUnit(4, 'tbsp', 'cup')).toBeCloseTo(0.25, 1);
  });

  it('converts bar units: 8 dashes to ml', () => {
    expect(convertUnit(8, 'dash', 'ml')).toBeCloseTo(5.0, 1);
  });

  it('converts ml back to barspoon', () => {
    expect(convertUnit(5.0, 'ml', 'barspoon')).toBeCloseTo(1, 1);
  });
});

// ─── Volume-to-weight guard ───────────────────────────────────────────────────

describe('cross-type conversion guard', () => {
  it('throws when converting volume to weight', () => {
    expect(() => convertUnit(1, 'fl_oz' as any, 'oz_wt' as any)).toThrow();
  });

  it('throws when converting weight to volume', () => {
    expect(() => convertUnit(1, 'oz_wt' as any, 'ml' as any)).toThrow();
  });
});
