import {
  isVolumeUnit,
  isWeightUnit,
  BAR_UNIT_TO_ML,
  UNIT_TO_CONVERT_NAME,
  type Unit,
} from '../units';

describe('isVolumeUnit', () => {
  it('returns true for fl_oz', () => {
    expect(isVolumeUnit('fl_oz')).toBe(true);
  });

  it('returns false for oz_wt', () => {
    expect(isVolumeUnit('oz_wt')).toBe(false);
  });

  it('returns true for all volume units', () => {
    const volumeUnits = ['tsp', 'tbsp', 'fl_oz', 'cup', 'pint', 'quart', 'ml', 'cl', 'L', 'dash', 'barspoon', 'drop'];
    for (const unit of volumeUnits) {
      expect(isVolumeUnit(unit)).toBe(true);
    }
  });

  it('returns false for weight units', () => {
    expect(isVolumeUnit('g')).toBe(false);
    expect(isVolumeUnit('kg')).toBe(false);
    expect(isVolumeUnit('lb')).toBe(false);
  });
});

describe('isWeightUnit', () => {
  it('returns true for oz_wt', () => {
    expect(isWeightUnit('oz_wt')).toBe(true);
  });

  it('returns false for fl_oz', () => {
    expect(isWeightUnit('fl_oz')).toBe(false);
  });

  it('returns true for all weight units', () => {
    const weightUnits = ['oz_wt', 'g', 'kg', 'lb'];
    for (const unit of weightUnits) {
      expect(isWeightUnit(unit)).toBe(true);
    }
  });

  it('returns false for volume units', () => {
    expect(isWeightUnit('tsp')).toBe(false);
    expect(isWeightUnit('fl_oz')).toBe(false);
    expect(isWeightUnit('ml')).toBe(false);
  });
});

describe('BAR_UNIT_TO_ML', () => {
  it('dash equals 0.625 ml', () => {
    expect(BAR_UNIT_TO_ML.dash).toBe(0.625);
  });

  it('barspoon equals 5.0 ml', () => {
    expect(BAR_UNIT_TO_ML.barspoon).toBe(5.0);
  });

  it('drop equals 0.05 ml', () => {
    expect(BAR_UNIT_TO_ML.drop).toBe(0.05);
  });
});

describe('UNIT_TO_CONVERT_NAME', () => {
  it('every key in UNIT_TO_CONVERT_NAME is a valid Unit', () => {
    // These are the non-bar units that map to convert package names
    const allMappedKeys = Object.keys(UNIT_TO_CONVERT_NAME);
    for (const key of allMappedKeys) {
      // Each key must pass at least one type guard (volume or weight)
      // Note: bar units (dash, drop, barspoon) are NOT in this map — they use BAR_UNIT_TO_ML
      const isValid = isVolumeUnit(key) || isWeightUnit(key);
      expect(isValid).toBe(true);
    }
  });

  it('fl_oz maps to "fl oz" (not "fluid ounces")', () => {
    expect(UNIT_TO_CONVERT_NAME.fl_oz).toBe('fl oz');
  });

  it('oz_wt maps to "oz"', () => {
    expect(UNIT_TO_CONVERT_NAME.oz_wt).toBe('oz');
  });

  it('ml maps to "mL"', () => {
    expect(UNIT_TO_CONVERT_NAME.ml).toBe('mL');
  });

  it('has entries for all non-bar volume and weight units', () => {
    const expectedKeys: Unit[] = [
      'tsp', 'tbsp', 'fl_oz', 'cup', 'pint', 'quart',
      'ml', 'cl', 'L',
      'oz_wt', 'g', 'kg', 'lb',
    ];
    for (const key of expectedKeys) {
      expect(UNIT_TO_CONVERT_NAME).toHaveProperty(key);
    }
  });
});
