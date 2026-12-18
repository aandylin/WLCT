import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Screen } from '@/components/Screen';
import { C } from '@/lib/theme';
import { st } from '@/lib/styles';
import { mealTotals, today } from '@/lib/utils';
import { useAppStore } from '@/store/AppStore';

const Macro = ({ label, value, unit }: { label: string; value: number; unit: string }) => (
  <View style={st.stat}>
    <Text style={st.statVal}>{value}{unit}</Text>
    <Text style={st.statLbl}>{label}</Text>
  </View>
);

// Phase 3 adds the manual "add food" form here. Phase 4 saves scanned meals into the same list.
export default function MealsScreen() {
  const { meals, delMeal } = useAppStore();
  const todays = meals.filter((m) => m.date === today()).sort((a, b) => b.ts - a.ts);
  const t = mealTotals(todays);

  return (
    <Screen title="Meals">
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        <Text style={st.label}>Today (approximate)</Text>
        <View style={s.totalsRow}>
          <Macro label="Calories" value={t.calories} unit="" />
          <Macro label="Protein" value={t.protein} unit="g" />
          <Macro label="Carbs" value={t.carbs} unit="g" />
          <Macro label="Fat" value={t.fat} unit="g" />
        </View>

        {todays.length === 0 && (
          <Text style={st.empty}>No meals logged today. Add food manually or scan a meal with the camera.</Text>
        )}
        {todays.map((m) => (
          <View key={m.id} style={st.row}>
            <View style={{ flex: 1 }}>
              <Text style={st.rowMain}>{m.items.map((i) => i.name).join(', ') || 'Meal'}</Text>
              <Text style={st.dim}>
                {Math.round(m.items.reduce((a, i) => a + i.calories, 0))} kcal
              </Text>
            </View>
            <TouchableOpacity onPress={() => delMeal(m.id)} accessibilityLabel="Delete meal">
              <Ionicons name="close" size={22} color={C.dim} />
            </TouchableOpacity>
          </View>
        ))}
      </ScrollView>
    </Screen>
  );
}

const s = StyleSheet.create({
  totalsRow: { flexDirection: 'row', marginBottom: 16 },
});
