import React from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet } from 'react-native';
import { colors, formatPrice, formatArea, formatRooms, formatFloor, timeAgo } from '../theme';
import { openUrl } from '../components/ListingCard';

// better: 'low' = niższa wartość jest lepsza, 'high' = wyższa jest lepsza, null = bez oceny
const ROWS = [
  ['Cena', (l) => l.price, formatPrice, 'low'],
  ['Cena za m²', (l) => l.pricePerM2, formatPrice, 'low'],
  ['Metraż', (l) => l.area, formatArea, 'high'],
  ['Pokoje', (l) => l.rooms, formatRooms, 'high'],
  ['Piętro', (l) => l.floor, formatFloor, null],
  ['Dzielnica', (l) => l.district, (v) => v, null],
  ['Ulica', (l) => l.street, (v) => v, null],
  ['Dodano', (l) => l.createdAt, timeAgo, null],
  ['Liczba serwisów', (l) => l.sources.length, (v) => String(v), null],
];

export default function CompareScreen({ items, onBack, onOpen }) {
  const [a, b] = items;
  const diff = a.price - b.price;
  return (
    <View style={styles.container}>
      <Pressable onPress={onBack} style={styles.back} hitSlop={10}><Text style={styles.backText}>‹ Wróć</Text></Pressable>
      <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
        <Text style={styles.h1}>Porównanie</Text>
        {diff !== 0 ? (
          <Text style={styles.summary}>
            Oferta {diff < 0 ? 'A' : 'B'} jest tańsza o {formatPrice(Math.abs(diff))}
            {a.pricePerM2 && b.pricePerM2 ? ` (różnica ${formatPrice(Math.abs(a.pricePerM2 - b.pricePerM2))}/m²)` : ''}.
          </Text>
        ) : <Text style={styles.summary}>Obie oferty mają tę samą cenę.</Text>}

        <View style={styles.table}>
          <View style={styles.row}>
            <View style={styles.key} />
            {[a, b].map((l, i) => (
              <Pressable key={l.id} style={styles.cell} onPress={() => onOpen(l)}>
                <Text style={styles.tag}>{i === 0 ? 'A' : 'B'}</Text>
                <Text style={styles.ttl} numberOfLines={3}>{l.title}</Text>
              </Pressable>
            ))}
          </View>
          {ROWS.map(([label, get, fmt, better]) => {
            const va = get(a), vb = get(b);
            const win = better && va != null && vb != null && va !== vb
              ? ((better === 'low') === (va < vb) ? 0 : 1) : -1;
            return (
              <View key={label} style={styles.row}>
                <Text style={styles.key}>{label}</Text>
                {[va, vb].map((v, i) => (
                  <Text key={i} style={[styles.cell, styles.val, win === i && styles.win]}>
                    {v == null ? '—' : fmt(v) || '—'}
                  </Text>
                ))}
              </View>
            );
          })}
          <View style={styles.row}>
            <Text style={styles.key}>Ogłoszenia</Text>
            {[a, b].map((l) => (
              <View key={l.id} style={[styles.cell, { gap: 6 }]}>
                {l.sources.map((s) => (
                  <Pressable key={s.offerId} onPress={() => openUrl(s.url)} style={styles.link}>
                    <Text style={styles.linkText} numberOfLines={1}>{s.label} ↗</Text>
                    <Text style={styles.linkPrice}>{formatPrice(s.price)}</Text>
                  </Pressable>
                ))}
              </View>
            ))}
          </View>
        </View>
        <Text style={styles.legend}>Pogrubione na zielono: korzystniejsza wartość.</Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  back: { paddingHorizontal: 16, paddingVertical: 10 },
  backText: { fontSize: 17, color: colors.accent, fontWeight: '600' },
  h1: { fontSize: 26, fontWeight: '800', color: colors.text, paddingHorizontal: 16 },
  summary: { fontSize: 15, color: colors.text, paddingHorizontal: 16, marginTop: 6, marginBottom: 12 },
  table: { marginHorizontal: 12, backgroundColor: colors.card, borderRadius: 14, borderWidth: 1, borderColor: colors.line, overflow: 'hidden' },
  row: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: colors.line, paddingVertical: 10, paddingHorizontal: 8 },
  key: { width: 88, fontSize: 12, color: colors.muted, paddingTop: 2 },
  cell: { flex: 1, paddingHorizontal: 4 },
  val: { fontSize: 14, color: colors.text },
  win: { color: colors.accent, fontWeight: '800' },
  tag: { fontSize: 12, fontWeight: '800', color: colors.accent },
  ttl: { fontSize: 13, color: colors.text, fontWeight: '600' },
  link: { backgroundColor: colors.accentSoft, borderRadius: 8, padding: 7 },
  linkText: { fontSize: 12, color: colors.accent, fontWeight: '700' },
  linkPrice: { fontSize: 11, color: colors.muted },
  legend: { fontSize: 12, color: colors.muted, paddingHorizontal: 16, marginTop: 8 },
});
