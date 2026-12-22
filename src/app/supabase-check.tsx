import { router } from 'expo-router';
import React, { useState } from 'react';
import { ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { st } from '@/lib/styles';
import { supabase, supabaseConfigured } from '@/lib/supabase';
import { C } from '@/lib/theme';
import { today } from '@/lib/utils';

// Developer-only page for verifying the Supabase setup. Reachable from Profile in dev builds.
// Delete this file (and the Profile link) once real auth screens exist in phase 5.
export default function SupabaseCheck() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [log, setLog] = useState<string[]>([]);
  const say = (line: string) => setLog((l) => [...l, line]);

  const connection = async () => {
    setLog([]);
    say(supabaseConfigured ? 'OK  .env values found' : 'FAIL .env values missing (restart with: npx expo start -c)');
    if (!supabaseConfigured) return;
    // Signed out, the policies should let nothing through: zero rows, or "permission denied".
    // Either result proves the URL and key work. A network or key problem looks different.
    const { data, error, status } = await supabase.from('exercises').select('id').limit(1);
    if (!error) say(`OK  reached the database (signed out sees ${data.length} exercises, expected 0)`);
    else if (error.code === '42501' || /permission denied/i.test(error.message)) {
      say('OK  reached the database (signed-out access is blocked, as intended)');
    } else {
      say(`FAIL reaching the database: ${error.message || '(no message)'} | code ${error.code || '-'} | HTTP ${status}`);
    }
  };

  const signUp = async () => {
    const username = email.split('@')[0].toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 20);
    const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { username } } });
    if (error) return say(`FAIL sign up: ${error.message}`);
    if (!data.session) say('OK  account created, but email confirmation is on. Confirm via email or turn it off for testing, then Sign in.');
    else say(`OK  signed up and signed in as ${data.user?.email}`);
  };

  const signIn = async () => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) say(`FAIL sign in: ${error.message}`);
    else say(`OK  signed in as ${data.user.email}`);
  };

  const signedInTests = async () => {
    const { data: u } = await supabase.auth.getUser();
    if (!u.user) return say('FAIL not signed in');
    const uidv = u.user.id;

    const ex = await supabase.from('exercises').select('id', { count: 'exact' }).limit(1);
    say(ex.error ? `FAIL exercises: ${ex.error.message || '(no message)'} | code ${ex.error.code || '-'} | HTTP ${ex.status}` : `OK  exercises visible: ${ex.count} (expected 13 from the seed)`);

    const pr = await supabase.from('profiles').select('username').eq('id', uidv).single();
    say(pr.error ? `FAIL profile row: ${pr.error.message}` : `OK  profile auto-created: @${pr.data.username}`);

    const meal = await supabase.from('meals').insert({ eaten_on: today(), notes: 'supabase check' }).select('id').single();
    if (meal.error) return say(`FAIL insert meal: ${meal.error.message}`);
    const mid = meal.data.id as string;
    say('OK  inserted a test meal (user_id filled in by the database)');

    const item = await supabase.from('meal_items').insert({ meal_id: mid, name: 'Test food', calories: 250, protein_g: 20, carbs_g: 25, fat_g: 8 });
    say(item.error ? `FAIL insert meal item: ${item.error.message}` : 'OK  inserted a test food item');

    const tot = await supabase.from('meal_totals').select('calories,protein_g').eq('meal_id', mid).single();
    say(tot.error ? `FAIL meal_totals view: ${tot.error.message}` : `OK  meal_totals view: ${tot.data.calories} kcal, ${tot.data.protein_g} g protein (expected 250 / 20)`);

    const del = await supabase.from('meals').delete().eq('id', mid);
    say(del.error ? `FAIL cleanup: ${del.error.message}` : 'OK  deleted the test meal (items removed by cascade)');
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    say('OK  signed out');
  };

  const Btn = ({ label, onPress }: { label: string; onPress: () => void }) => (
    <TouchableOpacity style={[st.chip, { marginBottom: 8 }]} onPress={onPress}>
      <Text style={st.chipTxt}>{label}</Text>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
      <ScrollView contentContainerStyle={{ padding: 16 }} keyboardShouldPersistTaps="handled">
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={{ color: C.accent, fontSize: 16, marginBottom: 12 }}>‹ Back</Text>
        </TouchableOpacity>
        <Text style={{ color: C.text, fontSize: 22, fontWeight: '800', marginBottom: 12 }}>Supabase check</Text>

        <Text style={st.label}>Test email</Text>
        <TextInput style={st.input} value={email} onChangeText={setEmail} autoCapitalize="none"
          keyboardType="email-address" placeholder="you@example.com" placeholderTextColor={C.dim} />
        <Text style={[st.label, { marginTop: 12 }]}>Test password (6+ characters)</Text>
        <TextInput style={st.input} value={password} onChangeText={setPassword} secureTextEntry
          autoCapitalize="none" placeholder="password" placeholderTextColor={C.dim} />

        <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 16 }}>
          <Btn label="1. Test connection" onPress={connection} />
          <Btn label="2. Sign up" onPress={signUp} />
          <Btn label="Sign in" onPress={signIn} />
          <Btn label="3. Run signed-in tests" onPress={signedInTests} />
          <Btn label="Sign out" onPress={signOut} />
        </View>

        <View style={{ marginTop: 12 }}>
          {log.map((l, i) => (
            <Text key={i} style={{ color: l.startsWith('FAIL') ? '#ff6b6b' : C.good, fontSize: 14, marginBottom: 6 }}>{l}</Text>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
