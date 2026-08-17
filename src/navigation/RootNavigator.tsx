import { createNativeStackNavigator } from '@react-navigation/native-stack';
import TabNavigator from './TabNavigator';
import MovieDetailScreen from '../screens/MovieDetailScreen';
import AddManualScreen from '../screens/AddManualScreen';
import StatsScreen from '../screens/StatsScreen';
import type { RootStackParamList } from './types';

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function RootNavigator() {
  return (
    <Stack.Navigator>
      <Stack.Screen name="Tabs" component={TabNavigator} options={{ headerShown: false }} />
      <Stack.Screen name="MovieDetail" component={MovieDetailScreen} options={{ title: 'Movie Detail' }} />
      <Stack.Screen name="AddManual" component={AddManualScreen} options={{ title: 'Add Manually' }} />
      <Stack.Screen name="Stats" component={StatsScreen} options={{ title: 'Library Stats' }} />
    </Stack.Navigator>
  );
}
