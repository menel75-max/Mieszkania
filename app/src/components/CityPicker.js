import React, { useMemo, useState } from 'react';
import { Modal, View, Text, TextInput, FlatList, Pressable, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '../theme';

const fold = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ł/g, 'l');

export default function CityPicker({ visible, cities, current, onSelect, onClose }) {
  const [q, setQ] = useState('');
  const list = useMemo(() => cities.filter((c) => fold(c.name).includes(fold(q))), [cities, q]);
  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.heading}>Wybierz miasto</Text>
          <Pressable onPress={onClose} hitSlop={12}><Text style={styles.close}>Zamknij</Text></Pressable>
        </View>
        <TextInput value={q} onChangeText={setQ} placeholder="Szukaj miasta…" style={styles.input} autoCorrect={false} />
        <FlatList
          data={list}
          keyExtractor={(c) => c.slug}
          keyboardShouldPersistTaps="handled"
          renderItem={({ item }) => (
            <Pressable onPress={() => { setQ(''); onSelect(item); }} style={styles.item}>
              <Text style={[styles.name, item.slug === current && styles.active]}>{item.name}</Text>
              <Text style={styles.count}>{item.count} ofert</Text>
            </Pressable>
          )}
          ItemSeparatorComponent={() => <View style={styles.sep} />}
        />
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16 },
  heading: { fontSize: 20, fontWeight: '700', color: colors.text },
  close: { color: colors.accent, fontSize: 15, fontWeight: '600' },
  input: { marginHorizontal: 16, marginBottom: 8, backgroundColor: colors.card, borderRadius: 10, padding: 12, fontSize: 16, borderWidth: 1, borderColor: colors.line },
  item: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 14 },
  name: { fontSize: 16, color: colors.text },
  active: { color: colors.accent, fontWeight: '700' },
  count: { fontSize: 13, color: colors.muted },
  sep: { height: 1, backgroundColor: colors.line, marginLeft: 16 },
});
