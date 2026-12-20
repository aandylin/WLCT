import { Ionicons } from '@expo/vector-icons';
import { Link } from 'expo-router';
import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Screen } from '@/components/Screen';
import { C } from '@/lib/theme';
import { st } from '@/lib/styles';
import { useAppStore } from '@/store/AppStore';

// Phase 5 adds auth and a real profile row. Phase 6 adds trend charts and your own posts.
export default function ProfileScreen() {
  const { sets, meals } = useAppStore();
  const workoutDays = new Set(sets.map((x) => x.date)).size;

  return (
    <Screen title="Profile">
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        <View style={s.top}>
          <View style={s.avatar}>
            <Ionicons name="person" size={36} color={C.dim} />
          </View>
          <View>
            <Text style={s.name}>You</Text>
            <Text style={st.dim}>Sign in coming soon</Text>
          </View>
        </View>

        <View style={{ flexDirection: 'row', marginTop: 20 }}>
          <View style={st.stat}><Text style={st.statVal}>{workoutDays}</Text><Text style={st.statLbl}>Workout days</Text></View>
          <View style={st.stat}><Text style={st.statVal}>{sets.length}</Text><Text style={st.statLbl}>Sets logged</Text></View>
          <View style={st.stat}><Text style={st.statVal}>{meals.length}</Text><Text style={st.statLbl}>Meals logged</Text></View>
        </View>

        {__DEV__ && (
          <Link href="/supabase-check" style={{ color: C.accent, marginTop: 20, fontSize: 15 }}>
            Dev: Supabase check
          </Link>
        )}

        <Text style={[st.label, { marginTop: 28 }]}>Trends</Text>
        <Text style={st.dim}>Weekly volume and calorie charts will appear here.</Text>

        <Text style={[st.label, { marginTop: 28 }]}>Posts</Text>
        <Text style={st.dim}>Your shared workouts and meals will appear here.</Text>
      </ScrollView>
    </Screen>
  );
}

const s = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center' },
  avatar: {
    width: 72, height: 72, borderRadius: 36, backgroundColor: C.card, borderWidth: 1,
    borderColor: C.border, alignItems: 'center', justifyContent: 'center', marginRight: 16,
  },
  name: { color: C.text, fontSize: 20, fontWeight: '800' },
});
