import React, { useEffect, useState } from 'react';
import { Modal, View, Text, TextInput, Pressable, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, ROOM_OPTS, FLOOR_OPTS, DAYS_OPTS, EMPTY_FILTERS } from '../theme';

const PRICE_PRESETS = [400000, 600000, 800000, 1000000, 1500000];
const short = (v) => (v >= 1e6 ? `${String(v / 1e6).replace('.', ',')} mln` : `${v / 1000} tys.`);
const group = (n) => String(n).replace(/\D/g, '').replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

function Chips({ options, selected, onToggle }) {
  return (
    <View style={styles.chips}>
      {options.map((o) => {
        const active = Array.isArray(selected) ? selected.includes(o.v) : selected === o.v;
        return (
          <Pressable key={String(o.v)} onPress={() => onToggle(o.v)} style={[styles.chip, active && styles.chipOn]}>
            <Text style={[styles.chipText, active && styles.chipTextOn]}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export default function FilterSheet({ visible, value, onApply, onClose }) {
  const [f, setF] = useState(value);
  useEffect(() => { if (visible) setF(value); }, [visible, value]);

  const toggle = (key) => (v) =>
    setF((p) => ({ ...p, [key]: p[key].includes(v) ? p[key].filter((x) => x !== v) : [...p[key], v].sort((a, b) => a - b) }));

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <Pressable onPress={onClose} hitSlop={12}><Text style={styles.link}>Anuluj</Text></Pressable>
          <Text style={styles.heading}>Filtry</Text>
          <Pressable onPress={() => setF(EMPTY_FILTERS)} hitSlop={12}><Text style={styles.link}>Wyczyść</Text></Pressable>
        </View>
        <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
          <Text style={styles.label}>Cena (zł)</Text>
          <View style={styles.priceRow}>
            <TextInput style={styles.input} placeholder="od" keyboardType="number-pad" value={group(f.minPrice)}
              onChangeText={(t) => setF({ ...f, minPrice: t.replace(/\D/g, '') })} />
            <Text style={styles.dash}>–</Text>
            <TextInput style={styles.input} placeholder="do" keyboardType="number-pad" value={group(f.maxPrice)}
              onChangeText={(t) => setF({ ...f, maxPrice: t.replace(/\D/g, '') })} />
          </View>
          <Text style={styles.hint}>Szybko: cena do</Text>
          <Chips options={PRICE_PRESETS.map((v) => ({ v, label: short(v) }))} selected={Number(f.maxPrice)}
            onToggle={(v) => setF({ ...f, maxPrice: Number(f.maxPrice) === v ? '' : String(v) })} />

          <Text style={styles.label}>Liczba pokoi</Text>
          <Chips options={ROOM_OPTS} selected={f.rooms} onToggle={toggle('rooms')} />

          <Text style={styles.label}>Piętro</Text>
          <Chips options={FLOOR_OPTS} selected={f.floors} onToggle={toggle('floors')} />
          <Text style={styles.hint}>Oferty bez podanego piętra są ukrywane, gdy ten filtr jest włączony.</Text>

          <Text style={styles.label}>Dodane</Text>
          <Chips options={DAYS_OPTS} selected={f.maxDays} onToggle={(v) => setF({ ...f, maxDays: v })} />
        </ScrollView>
        <Pressable onPress={() => onApply(f)} style={styles.apply}><Text style={styles.applyText}>Pokaż oferty</Text></Pressable>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16 },
  heading: { fontSize: 18, fontWeight: '700', color: colors.text },
  link: { color: colors.accent, fontSize: 15, fontWeight: '600' },
  body: { paddingHorizontal: 16, paddingBottom: 24 },
  label: { fontSize: 15, fontWeight: '700', color: colors.text, marginTop: 18, marginBottom: 8 },
  hint: { fontSize: 12, color: colors.muted, marginTop: 8, marginBottom: 4 },
  priceRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  input: { flex: 1, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line, borderRadius: 10, padding: 12, fontSize: 16 },
  dash: { color: colors.muted },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { minWidth: 48, alignItems: 'center', paddingHorizontal: 14, paddingVertical: 10, borderRadius: 10, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.card },
  chipOn: { backgroundColor: colors.accent, borderColor: colors.accent },
  chipText: { fontSize: 14, color: colors.text },
  chipTextOn: { color: '#fff', fontWeight: '600' },
  apply: { margin: 16, backgroundColor: colors.accent, borderRadius: 12, padding: 15, alignItems: 'center' },
  applyText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});
