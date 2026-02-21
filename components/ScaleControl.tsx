/**
 * ScaleControl: Drink count stepper
 *
 * Renders [-] button, count display, [+] button.
 * Minimum value is 1.
 */
import { Text, TouchableOpacity, View } from 'react-native';

interface ScaleControlProps {
  value: number;
  onChange: (n: number) => void;
}

export default function ScaleControl({ value, onChange }: ScaleControlProps) {
  const decrement = () => {
    if (value > 1) onChange(value - 1);
  };

  const increment = () => {
    onChange(value + 1);
  };

  return (
    <View className="flex-row items-center justify-center py-3 gap-4">
      <Text className="text-base font-medium text-gray-700">Drinks:</Text>
      <TouchableOpacity
        onPress={decrement}
        className="w-9 h-9 rounded-full bg-gray-200 items-center justify-center"
        accessibilityLabel="Decrease drink count"
      >
        <Text className="text-xl font-bold text-gray-700">−</Text>
      </TouchableOpacity>
      <Text className="text-xl font-bold text-gray-900 w-8 text-center">{value}</Text>
      <TouchableOpacity
        onPress={increment}
        className="w-9 h-9 rounded-full bg-gray-200 items-center justify-center"
        accessibilityLabel="Increase drink count"
      >
        <Text className="text-xl font-bold text-gray-700">+</Text>
      </TouchableOpacity>
    </View>
  );
}
