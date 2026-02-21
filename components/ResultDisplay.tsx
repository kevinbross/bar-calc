/**
 * ResultDisplay: Read-only display of scaled imperial and metric amounts.
 *
 * Shows "--  |  --" when amounts are null (empty/invalid input).
 * Shows "{imperial}  |  {metric}" when both values are present.
 */
import { Text, View } from 'react-native';

interface ResultDisplayProps {
  imperialDisplay: string | null;
  metricDisplay: string | null;
}

export default function ResultDisplay({ imperialDisplay, metricDisplay }: ResultDisplayProps) {
  const imperialText = imperialDisplay ?? '--';
  const metricText = metricDisplay ?? '--';

  return (
    <View className="flex-row items-center py-1 px-2 bg-gray-50 rounded-md mt-1">
      <Text className="text-sm text-gray-500 mr-1">Result:</Text>
      <Text className="text-sm font-medium text-blue-700 flex-1">
        {imperialText}
        <Text className="text-gray-400">  |  </Text>
        {metricText}
      </Text>
    </View>
  );
}
