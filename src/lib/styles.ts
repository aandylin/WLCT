import { StyleSheet } from 'react-native';
import { C } from './theme';

export const st = StyleSheet.create({
  label: { color: C.dim, fontSize: 13, fontWeight: '600', marginBottom: 6 },
  input: {
    backgroundColor: C.card, color: C.text, borderRadius: 10, borderWidth: 1,
    borderColor: C.border, padding: 14, fontSize: 18,
  },
  chip: {
    backgroundColor: C.card, borderRadius: 16, paddingHorizontal: 14, paddingVertical: 8,
    marginRight: 8, borderWidth: 1, borderColor: C.border,
  },
  chipTxt: { color: C.text, fontSize: 13, fontWeight: '600' },
  hint: { color: C.good, fontSize: 13, marginTop: 10 },
  primary: { backgroundColor: C.accent, borderRadius: 12, padding: 16, alignItems: 'center', marginTop: 20 },
  primaryBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', 
    backgroundColor: C.accent, paddingVertical: 6, paddingHorizontal: 16, borderRadius: 12,
    gap: 8, marginTop: 12,
  },
  primaryTxt: { color: '#fff', fontWeight: '800', fontSize: 16 },
  row: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: C.card, borderRadius: 10,
    padding: 14, marginBottom: 8,
  },
  rowMain: { color: C.text, fontSize: 16, fontWeight: '600' },
  dim: { color: C.dim, fontSize: 14 },
  secHead: {
    flexDirection: 'row', justifyContent: 'space-between', paddingTop: 16, paddingBottom: 8,
    backgroundColor: C.bg,
  },
  secTitle: { color: C.text, fontWeight: '800', fontSize: 15 },
  stat: { flex: 1, backgroundColor: C.card, borderRadius: 10, padding: 12, marginRight: 8 },
  statVal: { color: C.text, fontSize: 18, fontWeight: '800' },
  statLbl: { color: C.dim, fontSize: 12, fontWeight: '600', marginTop: 4 },
  chart: {
    flexDirection: 'row', alignItems: 'flex-end', height: 190, backgroundColor: C.card,
    borderRadius: 10, padding: 12, marginTop: 4,
  },
  barCol: { flex: 1, alignItems: 'center', justifyContent: 'flex-end' },
  bar: { width: '60%', borderRadius: 4 },
  barVal: { color: C.dim, fontSize: 10, marginBottom: 4 },
  barLbl: { color: C.dim, fontSize: 9, marginTop: 4 },
  empty: { color: C.dim, fontSize: 15, textAlign: 'center', marginTop: 48, paddingHorizontal: 24, lineHeight: 22 },

});
