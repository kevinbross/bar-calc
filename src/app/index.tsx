/**
 * Main screen: Ingredient scaler
 *
 * Composes ScaleControl, IngredientRow list, ResultDisplay, and Add button.
 * Scaling logic is derived at render time (not stored in state).
 *
 * State:
 *   rows        — list of ingredient rows (id, rawAmount, unit, name)
 *   drinkCount  — scale multiplier (base = 1 drink)
 *
 * For each row, scaled results are computed inline:
 *   1. Guard empty/invalid input → show "--"
 *   2. parseFraction(rawAmount) → Decimal
 *   3. scaleAmount(base, factor) → scaled Decimal
 *   4. Dual-unit display via normalize() + convertUnit()
 */
import { ScrollView, Text, TouchableOpacity, View, SafeAreaView } from 'react-native';
import { useState, useMemo } from 'react';
import Decimal from 'decimal.js';

import { parseFraction, scaleAmount, computeScaleFactor } from '../../lib/scaler';
import { normalize } from '../../lib/normalizer';
import { convertUnit } from '../../lib/converter';
import { isVolumeUnit, isWeightUnit, VolumeUnit } from '../../lib/units';
import { formatAmount } from '../../lib/scaler';

import IngredientRow, { IngredientRowData } from '../../components/IngredientRow';
import ScaleControl from '../../components/ScaleControl';
import ResultDisplay from '../../components/ResultDisplay';

/** Imperial volume units (used to determine display routing) */
const IMPERIAL_VOLUME: VolumeUnit[] = ['tsp', 'tbsp', 'fl_oz', 'cup', 'pint', 'quart'];
const METRIC_VOLUME: VolumeUnit[] = ['ml', 'cl', 'L'];
const BAR_VOLUME: VolumeUnit[] = ['dash', 'drop', 'barspoon'];

/** Compute dual-unit display strings for a single scaled amount */
function computeDisplays(
  scaled: Decimal,
  unit: VolumeUnit
): { imperial: string; metric: string } {
  const isImperial = IMPERIAL_VOLUME.includes(unit);
  const isMetric = METRIC_VOLUME.includes(unit);
  const isBar = BAR_VOLUME.includes(unit);

  if (isImperial || isBar) {
    // Imperial column: normalize in the imperial system (bar stays as-is)
    const imperialResult = normalize(scaled, unit);

    // Metric column: convert to ml, then normalize
    const mlValue = convertUnit(scaled.toNumber(), unit, 'ml');
    const metricResult = normalize(new Decimal(mlValue), 'ml');

    return { imperial: imperialResult.display, metric: metricResult.display };
  }

  if (isMetric) {
    // Metric column: normalize directly
    const metricResult = normalize(scaled, unit);

    // Imperial column: convert to fl_oz, then normalize
    const flOzValue = convertUnit(scaled.toNumber(), unit, 'fl_oz');
    const imperialResult = normalize(new Decimal(flOzValue), 'fl_oz');

    return { imperial: imperialResult.display, metric: metricResult.display };
  }

  // Fallback: shouldn't reach here for volume units
  return { imperial: '?', metric: '?' };
}

export default function HomeScreen() {
  const [rows, setRows] = useState<IngredientRowData[]>([
    { id: '1', rawAmount: '', unit: 'fl_oz', name: '' },
  ]);
  const [drinkCount, setDrinkCount] = useState<number>(1);

  // Row operations
  const addRow = () => {
    setRows((prev) => [
      ...prev,
      { id: Date.now().toString(), rawAmount: '', unit: 'fl_oz', name: '' },
    ]);
  };

  const removeRow = (id: string) => {
    setRows((prev) => {
      if (prev.length <= 1) {
        // Keep at least one empty row
        return [{ id: Date.now().toString(), rawAmount: '', unit: 'fl_oz', name: '' }];
      }
      return prev.filter((r) => r.id !== id);
    });
  };

  const updateRow = (id: string, patch: Partial<IngredientRowData>) => {
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  };

  // Scale factor derived from drinkCount (base = 1 drink)
  const factor = useMemo(() => computeScaleFactor(drinkCount, 1), [drinkCount]);

  /**
   * Compute scaled display strings for each row.
   * Returns an array parallel to `rows`.
   */
  const scaledResults = useMemo(() => {
    return rows.map((row) => {
      // Guard: empty or whitespace-only amount
      if (!row.rawAmount.trim()) {
        return { imperial: null, metric: null };
      }

      // Guard: parse can throw on invalid input (e.g. "1/0", "abc")
      let base: Decimal;
      try {
        base = parseFraction(row.rawAmount);
        if (!base.isFinite() || base.isNaN()) {
          return { imperial: null, metric: null };
        }
      } catch {
        return { imperial: null, metric: null };
      }

      const scaled = scaleAmount(base, factor);

      // Volume unit: compute dual-unit display
      if (isVolumeUnit(row.unit)) {
        try {
          const { imperial, metric } = computeDisplays(scaled, row.unit as VolumeUnit);
          return { imperial, metric };
        } catch {
          return { imperial: null, metric: null };
        }
      }

      // Weight unit: show scaled amount in entered unit only
      if (isWeightUnit(row.unit)) {
        const display = `${formatAmount(scaled)} ${row.unit}`;
        return { imperial: display, metric: display };
      }

      return { imperial: null, metric: null };
    });
  }, [rows, factor]);

  return (
    <SafeAreaView className="flex-1 bg-gray-100">
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
        keyboardShouldPersistTaps="handled"
      >
        {/* Title */}
        <Text className="text-2xl font-bold text-gray-900 mb-1 text-center">
          Recipe Scaler
        </Text>
        <Text className="text-sm text-gray-500 mb-4 text-center">
          Enter ingredients and set the number of drinks
        </Text>

        {/* Drink count control */}
        <View className="bg-white rounded-xl border border-gray-200 mb-4 shadow-sm">
          <ScaleControl value={drinkCount} onChange={setDrinkCount} />
        </View>

        {/* Ingredient rows + results */}
        {rows.map((row, index) => {
          const result = scaledResults[index];
          return (
            <View key={row.id} className="mb-2">
              <IngredientRow
                row={row}
                onUpdate={updateRow}
                onRemove={removeRow}
              />
              <ResultDisplay
                imperialDisplay={result?.imperial ?? null}
                metricDisplay={result?.metric ?? null}
              />
            </View>
          );
        })}

        {/* Add ingredient button */}
        <TouchableOpacity
          onPress={addRow}
          className="mt-3 py-3 bg-blue-600 rounded-xl items-center"
          accessibilityLabel="Add ingredient"
        >
          <Text className="text-white font-semibold text-base">+ Add Ingredient</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}
