/**
 * Unit conversion module.
 *
 * Wraps the `convert` npm package for standard volume/weight unit conversions,
 * with a manual ml-bridge fallback for bar-specific units (dash, drop, barspoon)
 * that are not in the convert package.
 *
 * All conversions route through ml as the common intermediate unit.
 *
 * Exports:
 *   toMl(amount, unit) — convert any volume unit to milliliters
 *   fromMl(ml, unit)   — convert milliliters to any volume unit
 *   convertUnit(amount, from, to) — convert between any two volume units
 */

import convert from 'convert';
import { VolumeUnit, WeightUnit, BAR_UNIT_TO_ML, UNIT_TO_CONVERT_NAME, isVolumeUnit, isWeightUnit } from './units';

/**
 * Convert any volume amount to milliliters.
 *
 * Routing logic:
 *   - Bar units (dash/drop/barspoon): use BAR_UNIT_TO_ML manual constants
 *   - cl: direct multiply by 10 (cl is just ml/10, avoids convert package)
 *   - All others: look up convert package name and call convert()
 */
export function toMl(amount: number, unit: VolumeUnit): number {
  // Bar units are not in the convert package — use manual ml constants
  if (unit === 'dash' || unit === 'drop' || unit === 'barspoon') {
    return amount * BAR_UNIT_TO_ML[unit];
  }

  // cl: centiliter = 10ml, no need for convert package
  if (unit === 'cl') {
    return amount * 10;
  }

  // Standard volume unit: route through convert package
  const convertName = UNIT_TO_CONVERT_NAME[unit];
  return convert(amount, convertName as any).to('mL' as any) as unknown as number;
}

/**
 * Convert milliliters to any volume unit.
 *
 * Inverse of toMl — uses the same routing logic in reverse.
 */
export function fromMl(ml: number, targetUnit: VolumeUnit): number {
  // Bar units
  if (targetUnit === 'dash' || targetUnit === 'drop' || targetUnit === 'barspoon') {
    return ml / BAR_UNIT_TO_ML[targetUnit];
  }

  // cl
  if (targetUnit === 'cl') {
    return ml / 10;
  }

  // Standard volume unit: route through convert package
  const convertName = UNIT_TO_CONVERT_NAME[targetUnit];
  return convert(ml, 'mL' as any).to(convertName as any) as unknown as number;
}

/**
 * Convert between any two volume units via the ml bridge.
 *
 * Algorithm: fromMl(toMl(amount, fromUnit), toUnit)
 *
 * Throws if fromUnit and toUnit are in different type categories
 * (volume vs weight). Volume-to-weight conversion requires density data
 * and is not supported.
 */
export function convertUnit(amount: number, fromUnit: VolumeUnit | WeightUnit, toUnit: VolumeUnit | WeightUnit): number {
  const fromIsVolume = isVolumeUnit(fromUnit);
  const toIsVolume = isVolumeUnit(toUnit);
  const fromIsWeight = isWeightUnit(fromUnit);
  const toIsWeight = isWeightUnit(toUnit);

  // Guard: cross-type conversions are not supported
  if (fromIsVolume && toIsWeight) {
    throw new Error(
      `Cannot convert volume unit '${fromUnit}' to weight unit '${toUnit}' without density data.`
    );
  }
  if (fromIsWeight && toIsVolume) {
    throw new Error(
      `Cannot convert weight unit '${fromUnit}' to volume unit '${toUnit}' without density data.`
    );
  }

  // Volume-to-volume: use ml bridge
  if (fromIsVolume && toIsVolume) {
    return fromMl(toMl(amount, fromUnit as VolumeUnit), toUnit as VolumeUnit);
  }

  // Weight-to-weight: use convert package directly
  const fromConvertName = UNIT_TO_CONVERT_NAME[fromUnit as WeightUnit];
  const toConvertName = UNIT_TO_CONVERT_NAME[toUnit as WeightUnit];
  return convert(amount, fromConvertName as any).to(toConvertName as any) as unknown as number;
}
