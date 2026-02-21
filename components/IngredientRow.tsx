/**
 * IngredientRow: Single ingredient input row.
 *
 * Contains:
 *   - Amount TextInput (accepts plain numbers and fractions like "1/3")
 *   - Unit Picker (all supported units from lib/units.ts)
 *   - Name TextInput (free-form ingredient name)
 *   - Remove button (X)
 *
 * Does NOT compute scaled results — that logic lives in the parent screen.
 */
import { Picker } from '@react-native-picker/picker';
import { Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Unit } from '../lib/units';

/** All units exposed in the picker, grouped for readability */
const UNIT_OPTIONS: { label: string; value: Unit }[] = [
  // Imperial volume
  { label: 'tsp', value: 'tsp' },
  { label: 'tbsp', value: 'tbsp' },
  { label: 'fl oz', value: 'fl_oz' },
  { label: 'cup', value: 'cup' },
  { label: 'pint', value: 'pint' },
  { label: 'quart', value: 'quart' },
  // Metric volume
  { label: 'ml', value: 'ml' },
  { label: 'cl', value: 'cl' },
  { label: 'L', value: 'L' },
  // Bar units
  { label: 'dash', value: 'dash' },
  { label: 'drop', value: 'drop' },
  { label: 'barspoon', value: 'barspoon' },
  // Weight
  { label: 'oz (wt)', value: 'oz_wt' },
  { label: 'g', value: 'g' },
  { label: 'kg', value: 'kg' },
  { label: 'lb', value: 'lb' },
];

export interface IngredientRowData {
  id: string;
  rawAmount: string;
  unit: Unit;
  name: string;
}

interface IngredientRowProps {
  row: IngredientRowData;
  onUpdate: (id: string, patch: Partial<IngredientRowData>) => void;
  onRemove: (id: string) => void;
}

export default function IngredientRow({ row, onUpdate, onRemove }: IngredientRowProps) {
  return (
    <View className="mb-3 p-3 bg-white rounded-lg border border-gray-200 shadow-sm">
      {/* Row header: amount + unit + remove button */}
      <View className="flex-row items-center gap-2">
        {/* Amount input */}
        <TextInput
          className="w-16 border border-gray-300 rounded-md px-2 py-1.5 text-sm text-gray-900 bg-white"
          placeholder="1/3"
          value={row.rawAmount}
          onChangeText={(text: string) => onUpdate(row.id, { rawAmount: text })}
          keyboardType="decimal-pad"
          returnKeyType="done"
          accessibilityLabel="Ingredient amount"
        />

        {/* Unit picker */}
        <View className="flex-1 border border-gray-300 rounded-md bg-white overflow-hidden">
          <Picker
            selectedValue={row.unit}
            onValueChange={(val: Unit) => onUpdate(row.id, { unit: val })}
            style={{ height: 36, fontSize: 13 }}
            itemStyle={{ fontSize: 13, height: 36 }}
            accessibilityLabel="Ingredient unit"
          >
            {UNIT_OPTIONS.map((opt) => (
              <Picker.Item key={opt.value} label={opt.label} value={opt.value} />
            ))}
          </Picker>
        </View>

        {/* Remove button */}
        <TouchableOpacity
          onPress={() => onRemove(row.id)}
          className="w-8 h-8 rounded-full bg-red-100 items-center justify-center"
          accessibilityLabel="Remove ingredient"
        >
          <Text className="text-red-600 font-bold text-base">×</Text>
        </TouchableOpacity>
      </View>

      {/* Name input */}
      <TextInput
        className="mt-2 border border-gray-300 rounded-md px-2 py-1.5 text-sm text-gray-900 bg-white"
        placeholder="Ingredient name (e.g. Gin)"
        value={row.name}
        onChangeText={(text: string) => onUpdate(row.id, { name: text })}
        returnKeyType="done"
        accessibilityLabel="Ingredient name"
      />
    </View>
  );
}
