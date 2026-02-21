import { Decimal } from 'decimal.js';
import {
  parseFraction,
  scaleAmount,
  computeScaleFactor,
  formatAmount,
} from '../scaler';

describe('parseFraction', () => {
  it('parses "1/3" exactly — times(3) equals exactly 1 (DATA-02 critical test)', () => {
    const oneThird = parseFraction('1/3');
    const result = oneThird.times(3);
    expect(result.equals(new Decimal(1))).toBe(true);
  });

  it('parses "1/2" to 0.5', () => {
    expect(parseFraction('1/2').equals(new Decimal(0.5))).toBe(true);
  });

  it('parses number 0.5 to Decimal 0.5', () => {
    expect(parseFraction(0.5).equals(new Decimal('0.5'))).toBe(true);
  });

  it('parses plain string "2.5" to Decimal 2.5', () => {
    expect(parseFraction('2.5').equals(new Decimal('2.5'))).toBe(true);
  });

  it('parses whole number string "3" to Decimal 3', () => {
    expect(parseFraction('3').equals(new Decimal(3))).toBe(true);
  });
});

describe('scaleAmount', () => {
  it('scales 1/3 by 3 equals exactly 1 (DATA-02 proof)', () => {
    const oneThird = parseFraction('1/3');
    const result = scaleAmount(oneThird, new Decimal(3));
    expect(result.equals(new Decimal(1))).toBe(true);
  });

  it('scales 2 by 1.5 equals exactly 3', () => {
    const result = scaleAmount(new Decimal(2), new Decimal(1.5));
    expect(result.equals(new Decimal(3))).toBe(true);
  });

  it('scales 0 by any factor equals 0', () => {
    const result = scaleAmount(new Decimal(0), new Decimal(5));
    expect(result.equals(new Decimal(0))).toBe(true);
  });
});

describe('computeScaleFactor', () => {
  it('returns Decimal(3) for target=3, base=1', () => {
    expect(computeScaleFactor(3, 1).equals(new Decimal(3))).toBe(true);
  });

  it('returns Decimal(1) for zero base (divide-by-zero guard)', () => {
    expect(computeScaleFactor(5, 0).equals(new Decimal(1))).toBe(true);
  });

  it('computes fractional scale factor correctly', () => {
    expect(computeScaleFactor(1, 2).equals(new Decimal('0.5'))).toBe(true);
  });
});

describe('formatAmount', () => {
  it('rounds 3.3333 to "3.3"', () => {
    expect(formatAmount(new Decimal('3.3333'))).toBe('3.3');
  });

  it('formats whole number 4 as "4" (no decimal point)', () => {
    expect(formatAmount(new Decimal(4))).toBe('4');
  });

  it('formats 1.5 as "1.5"', () => {
    expect(formatAmount(new Decimal(1.5))).toBe('1.5');
  });

  it('formats small value 0.05 as "0.05" (2 decimal places)', () => {
    expect(formatAmount(new Decimal(0.05))).toBe('0.05');
  });

  it('rounds 2.05 to "2.1" (1 decimal place for values >= 0.1)', () => {
    expect(formatAmount(new Decimal('2.05'))).toBe('2.1');
  });

  it('formats 2.0 as "2" (strips trailing .0)', () => {
    expect(formatAmount(new Decimal('2.0'))).toBe('2');
  });
});
