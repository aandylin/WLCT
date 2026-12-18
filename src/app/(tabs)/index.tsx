import React from 'react';
import { FlatList, Text } from 'react-native';
import { Screen } from '@/components/Screen';
import { st } from '@/lib/styles';
import type { Post } from '@/lib/types';

// Phase 6 fills this from Supabase: posts from people you follow (RLS does the filtering).
const posts: Post[] = [];

export default function HomeScreen() {
  return (
    <Screen title="Home">
      <FlatList
        data={posts}
        keyExtractor={(p) => p.id}
        contentContainerStyle={{ padding: 16 }}
        renderItem={({ item }) => <Text style={st.rowMain}>{item.username}: {item.caption}</Text>}
        ListEmptyComponent={
          <Text style={st.empty}>
            Your feed is empty. Meals and workouts shared by people you follow will show up here.
          </Text>
        }
      />
    </Screen>
  );
}
