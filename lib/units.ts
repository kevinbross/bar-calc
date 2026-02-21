/**
 * Unit type system with explicit fl oz vs oz wt separation.
 * VolumeUnit and WeightUnit are distinct discriminated union types —
 * the compiler prevents accidental interchange at compile time.
 */

// Volume units: liquid measure (fl_oz) is distinct from weight (oz_wt)
export type VolumeUnit =
  | 'tsp'
  | 'tbsp'
  | 'fl_oz'
  | 'cup'
  | 'pint'
  | 'quart'
  | 'ml'
  | 'cl'
  | 'L'
  | 'dash'
  | 'barspoon'
  | 'drop';

// Weight units: oz_wt is explicitly weight, not fluid ounces
export type WeightUnit = 'oz_wt' | 'g' | 'kg' | 'lb';

// Union of all supported units
export type Unit = VolumeUnit | WeightUnit;

/**
 * Bar-specific units (dash, drop, barspoon) are not in the `convert` package.
 * These constants define their ml equivalents for manual conversion.
 */
export const BAR_UNIT_TO_ML: Record<'dash' | 'drop' | 'barspoon', number> = {
  dash: 0.625,
  drop: 0.05,
  barspoon: 5.0,
};

/** Bar units as a typed array for iteration */
export const BAR_UNITS = ['dash', 'drop', 'barspoon'] as const;
export type BarUnit = (typeof BAR_UNITS)[number];

/**
 * Type guards to distinguish volume from weight at runtime.
 */
export function isVolumeUnit(unit: string): unit is VolumeUnit {
  const volumeUnits: string[] = [
    'tsp',
    'tbsp',
    'fl_oz',
    'cup',
    'pint',
    'quart',
    'ml',
    'cl',
    'L',
    'dash',
    'barspoon',
    'drop',
  ];
  return volumeUnits.includes(unit);
}

export function isWeightUnit(unit: string): unit is WeightUnit {
  const weightUnits: string[] = ['oz_wt', 'g', 'kg', 'lb'];
  return weightUnits.includes(unit);
}

/**
 * Maps internal unit identifiers to the string names used by the `convert` npm package.
 * Bar units (dash, drop, barspoon) are NOT in this map — they use BAR_UNIT_TO_ML instead.
 *
 * Verified against convert v6 source. Short identifiers are used where available.
 */
export const UNIT_TO_CONVERT_NAME: Record<Exclude<Unit, BarUnit>, string> = {
  // Volume — US customary
  tsp: 'tsp',
  tbsp: 'tbsp',
  fl_oz: 'fl oz',
  cup: 'cup',
  pint: 'pint',
  quart: 'quart',
  // Volume — metric
  ml: 'mL',
  cl: 'cl',
  L: 'L',
  // Weight
  oz_wt: 'oz',
  g: 'g',
  kg: 'kg',
  lb: 'lb',
};
