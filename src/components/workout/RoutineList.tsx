import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { PromptModal } from '@/components/PromptModal';
import { confirmAction, notify } from '@/lib/dialog';
import { st } from '@/lib/styles';
import { C } from '@/lib/theme';
import type { Routine } from '@/lib/types';
import { useAppStore } from '@/store/AppStore';

type PromptState = { mode: 'new' } | { mode: 'rename'; id: string; name: string } | null;

function RoutineCard({ r }: { r: Routine }) {
  const { startWorkout, deleteRoutine } = useAppStore();
  const names = r.exercises.slice(0, 3).map((e) => e.name).join(', ');
  const more = r.exercises.length > 3 ? ` +${r.exercises.length - 3} more` : '';

  return (
    <View style={s.card}>
      <View style={s.cardTop}>
        <TouchableOpacity style={{ flex: 1 }} onPress={() => router.push(`/routine/${r.id}`)}>
          <Text style={st.rowMain}>{r.name}</Text>
          <Text style={[st.dim, { marginTop: 2 }]} numberOfLines={2}>
            {r.exercises.length ? `${names}${more}` : 'No exercises yet'}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => router.push(`/routine/${r.id}`)} accessibilityLabel={`Edit ${r.name}`} style={s.icon}>
          <Ionicons name="create-outline" size={20} color={C.dim} />
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => confirmAction('Delete routine?', `${r.name} will be removed.`, 'Delete', () => deleteRoutine(r.id), true)}
          accessibilityLabel={`Delete ${r.name}`}
          style={s.icon}
        >
          <Ionicons name="trash-outline" size={20} color={C.dim} />
        </TouchableOpacity>
      </View>
      <TouchableOpacity
        style={[s.startBtn, !r.exercises.length && { opacity: 0.4 }]}
        disabled={!r.exercises.length}
        onPress={() => startWorkout({ title: r.name, exercises: r.exercises })}
      >
        <Text style={{ color: C.accent, fontWeight: '800' }}>Start routine</Text>
      </TouchableOpacity>
    </View>
  );
}

export function RoutineList() {
  const { routines, folders, addFolder, renameFolder, deleteFolder } = useAppStore();
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const [prompt, setPrompt] = useState<PromptState>(null);

  const unfiled = routines.filter((r) => !r.folderId || !folders.some((f) => f.id === r.folderId));
  const empty = routines.length === 0 && folders.length === 0;

  return (
    <View>
      <View style={s.headRow}>
        <Text style={s.heading}>Routines</Text>
        <TouchableOpacity style={s.folderBtn} onPress={() => setPrompt({ mode: 'new' })} accessibilityLabel="New folder">
          <Ionicons name="folder-outline" size={18} color={C.accent} />
          <Text style={{ color: C.accent, fontWeight: '800', marginLeft: 4 }}>+</Text>
        </TouchableOpacity>
      </View>

      <View style={{ flexDirection: 'row', marginBottom: 12 }}>
        <TouchableOpacity style={[s.action, { marginRight: 8 }]} onPress={() => router.push('/routine/new')}>
          <Ionicons name="add" size={18} color={C.text} />
          <Text style={s.actionTxt}>New Routine</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={s.action}
          onPress={() => notify('Explore is coming next', 'Ready-made programs like push/pull/legs and the Arnold split arrive in the next phase.')}
        >
          <Ionicons name="compass-outline" size={18} color={C.text} />
          <Text style={s.actionTxt}>Explore</Text>
        </TouchableOpacity>
      </View>

      {empty && <Text style={[st.dim, { marginTop: 4 }]}>No routines yet. Create one, or add a folder to organize them.</Text>}

      {folders.map((f) => {
        const inside = routines.filter((r) => r.folderId === f.id);
        const closed = collapsed[f.id];
        return (
          <View key={f.id} style={{ marginBottom: 8 }}>
            <View style={s.folderRow}>
              <TouchableOpacity
                style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}
                onPress={() => setCollapsed((c) => ({ ...c, [f.id]: !c[f.id] }))}
                accessibilityLabel={`${closed ? 'Expand' : 'Collapse'} folder ${f.name}`}
              >
                <Ionicons name={closed ? 'chevron-forward' : 'chevron-down'} size={18} color={C.dim} />
                <Ionicons name="folder" size={18} color={C.accent} style={{ marginLeft: 6, marginRight: 8 }} />
                <Text style={st.rowMain}>{f.name}</Text>
                <Text style={[st.dim, { marginLeft: 8 }]}>{inside.length}</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => router.push(`/routine/new?folderId=${f.id}`)} accessibilityLabel={`New routine in ${f.name}`} style={s.icon}>
                <Ionicons name="add" size={22} color={C.dim} />
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setPrompt({ mode: 'rename', id: f.id, name: f.name })} accessibilityLabel={`Rename ${f.name}`} style={s.icon}>
                <Ionicons name="create-outline" size={20} color={C.dim} />
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() =>
                  confirmAction('Delete folder?', `${f.name} will be removed. Its ${inside.length} routine(s) are kept and moved out of the folder.`, 'Delete folder', () => deleteFolder(f.id), true)}
                accessibilityLabel={`Delete folder ${f.name}`}
                style={s.icon}
              >
                <Ionicons name="trash-outline" size={20} color={C.dim} />
              </TouchableOpacity>
            </View>
            {!closed && inside.length === 0 && <Text style={[st.dim, { marginLeft: 12, marginBottom: 6 }]}>Empty folder.</Text>}
            {!closed && inside.map((r) => <RoutineCard key={r.id} r={r} />)}
          </View>
        );
      })}

      {unfiled.length > 0 && folders.length > 0 && <Text style={[st.label, { marginTop: 8 }]}>Not in a folder</Text>}
      {unfiled.map((r) => <RoutineCard key={r.id} r={r} />)}

      <PromptModal
        visible={prompt !== null}
        title={prompt?.mode === 'rename' ? 'Rename folder' : 'New folder'}
        initial={prompt?.mode === 'rename' ? prompt.name : ''}
        placeholder="e.g. Push Pull Legs"
        confirmLabel={prompt?.mode === 'rename' ? 'Save' : 'Create'}
        onCancel={() => setPrompt(null)}
        onSubmit={(v) => {
          if (prompt?.mode === 'rename') renameFolder(prompt.id, v);
          else addFolder(v);
          setPrompt(null);
        }}
      />
    </View>
  );
}

const s = StyleSheet.create({
  headRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  heading: { color: C.text, fontSize: 20, fontWeight: '800' },
  folderBtn: {
    flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: C.accent,
    borderRadius: 8, paddingHorizontal: 12, paddingVertical: 6,
  },
  action: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: C.card,
    borderRadius: 10, borderWidth: 1, borderColor: C.border, paddingVertical: 12,
  },
  actionTxt: { color: C.text, fontWeight: '700', marginLeft: 6 },
  folderRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10 },
  icon: { padding: 6, marginLeft: 2 },
  card: { backgroundColor: C.card, borderRadius: 12, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: C.border },
  cardTop: { flexDirection: 'row', alignItems: 'flex-start' },
  startBtn: { marginTop: 12, borderTopWidth: 1, borderTopColor: C.border, paddingTop: 12, alignItems: 'center' },
});
