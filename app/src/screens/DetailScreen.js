import React, { useEffect, useState } from 'react';
import { View, Text, Image, ScrollView, Pressable, Linking, ActivityIndicator, StyleSheet } from 'react-native';
import { fetchListing } from '../api';
import { colors, formatPrice, formatArea, formatRooms, formatFloor, timeAgo } from '../theme';

export default function DetailScreen({ listing, onBack }) {
  const [full, setFull] = useState(listing);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    fetchListing(listing.id).then((d) => alive && setFull(d)).catch(() => {}).finally(() => alive && setLoading(false));
    return () => { alive = false; };
  }, [listing.id]);

  const l = full;
  const facts = [
    ['Metraż', formatArea(l.area)],
    ['Pokoje', formatRooms(l.rooms)],
    ['Piętro', formatFloor(l.floor)],
    ['Cena za m²', l.pricePerM2 ? formatPrice(l.pricePerM2) : null],
    ['Dzielnica', l.district],
    ['Ulica', l.street],
    ['Dodano', timeAgo(l.createdAt)],
  ].filter(([, v]) => v);

  return (
    <View style={styles.container}>
      <Pressable onPress={onBack} style={styles.back} hitSlop={10}><Text style={styles.backText}>‹ Wróć</Text></Pressable>
      <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
        {l.image ? <Image source={{ uri: l.image }} style={styles.image} /> : null}
        <View style={styles.section}>
          <Text style={styles.price}>{formatPrice(l.price)}</Text>
          {l.priceMax && l.priceMax !== l.price ? (
            <Text style={styles.range}>W innych serwisach do {formatPrice(l.priceMax)}</Text>
          ) : null}
          <Text style={styles.title}>{l.title}</Text>
        </View>

        <View style={styles.facts}>
          {facts.map(([k, v]) => (
            <View key={k} style={styles.fact}><Text style={styles.factKey}>{k}</Text><Text style={styles.factVal}>{v}</Text></View>
          ))}
        </View>

        <View style={styles.section}>
          <Text style={styles.h2}>Dostępne w {l.sources.length} {l.sources.length === 1 ? 'serwisie' : 'serwisach'}</Text>
          {l.sources.map((s, i) => (
            <Pressable key={s.offerId} onPress={() => Linking.openURL(s.url)} style={styles.source}>
              <View>
                <Text style={styles.sourceName}>{s.label}</Text>
                {i === 0 && l.sources.length > 1 ? <Text style={styles.best}>najniższa cena</Text> : null}
              </View>
              <Text style={styles.sourcePrice}>{formatPrice(s.price)} ›</Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.section}>
          <Text style={styles.h2}>Opis</Text>
          {loading ? <ActivityIndicator color={colors.accent} /> : <Text style={styles.desc}>{l.description || 'Brak opisu.'}</Text>}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  back: { paddingHorizontal: 16, paddingVertical: 10 },
  backText: { fontSize: 17, color: colors.accent, fontWeight: '600' },
  image: { width: '100%', height: 240, backgroundColor: colors.line },
  section: { paddingHorizontal: 16, paddingTop: 16 },
  price: { fontSize: 28, fontWeight: '800', color: colors.text },
  range: { fontSize: 13, color: colors.muted, marginTop: 2 },
  title: { fontSize: 16, color: colors.text, marginTop: 6 },
  facts: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 12, paddingTop: 12 },
  fact: { width: '50%', padding: 4 },
  factKey: { fontSize: 12, color: colors.muted },
  factVal: { fontSize: 15, color: colors.text, fontWeight: '600' },
  h2: { fontSize: 17, fontWeight: '700', color: colors.text, marginBottom: 8 },
  source: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: colors.card, borderRadius: 12, padding: 14, marginBottom: 8, borderWidth: 1, borderColor: colors.line },
  sourceName: { fontSize: 15, fontWeight: '600', color: colors.text },
  best: { fontSize: 11, color: colors.accent, marginTop: 2 },
  sourcePrice: { fontSize: 15, color: colors.accent, fontWeight: '600' },
  desc: { fontSize: 14, lineHeight: 21, color: colors.text },
});
