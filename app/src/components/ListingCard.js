import React, { memo } from 'react';
import { View, Text, Image, Pressable, Linking, StyleSheet } from 'react-native';
import { colors, formatPrice, formatArea, formatRooms, formatFloor, timeAgo } from '../theme';

export const openUrl = (url) => Linking.openURL(url).catch(() => {});

function ListingCard({ item, onPress, compared, onToggleCompare }) {
  const meta = [formatArea(item.area), formatRooms(item.rooms), formatFloor(item.floor)].filter(Boolean).join(' · ');
  const place = [item.district, item.street].filter(Boolean).join(', ');
  return (
    <Pressable onPress={() => onPress(item)} style={({ pressed }) => [styles.card, compared && styles.cardOn, pressed && { opacity: 0.9 }]}>
      {item.image ? (
        <Image source={{ uri: item.image }} style={styles.image} />
      ) : (
        <View style={[styles.image, styles.placeholder]} />
      )}
      <View style={styles.body}>
        <View style={styles.row}>
          <Text style={styles.price}>{formatPrice(item.price)}</Text>
          {item.pricePerM2 ? <Text style={styles.ppm}>{formatPrice(item.pricePerM2)}/m²</Text> : null}
        </View>
        <Text style={styles.meta}>{meta}</Text>
        {place ? <Text style={styles.place} numberOfLines={1}>{place}</Text> : null}
        <Text style={styles.title} numberOfLines={2}>{item.title}</Text>

        {/* Każde źródło to aktywny link do ogłoszenia w danym serwisie */}
        <View style={styles.links}>
          {item.sources.map((s) => (
            <Pressable key={s.offerId} onPress={() => openUrl(s.url)} style={styles.link} hitSlop={4}>
              <Text style={styles.linkText}>{s.label} ↗</Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.footer}>
          <Pressable onPress={() => onToggleCompare(item)} style={[styles.cmp, compared && styles.cmpOn]} hitSlop={6}>
            <Text style={[styles.cmpText, compared && styles.cmpTextOn]}>{compared ? '✓ Do porównania' : '+ Porównaj'}</Text>
          </Pressable>
          <Text style={styles.date}>{timeAgo(item.createdAt)}</Text>
        </View>
      </View>
    </Pressable>
  );
}

export default memo(ListingCard);

const styles = StyleSheet.create({
  card: { backgroundColor: colors.card, borderRadius: 14, marginHorizontal: 12, marginBottom: 12, overflow: 'hidden', borderWidth: 1, borderColor: colors.line },
  cardOn: { borderColor: colors.accent, borderWidth: 2 },
  image: { width: '100%', height: 160, backgroundColor: colors.line },
  placeholder: { backgroundColor: colors.accentSoft },
  body: { padding: 12, gap: 3 },
  row: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
  price: { fontSize: 20, fontWeight: '700', color: colors.text },
  ppm: { fontSize: 13, color: colors.muted },
  meta: { fontSize: 14, color: colors.text, fontWeight: '500' },
  place: { fontSize: 13, color: colors.muted },
  title: { fontSize: 13, color: colors.muted, marginTop: 2 },
  links: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 },
  link: { backgroundColor: colors.accentSoft, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 7 },
  linkText: { fontSize: 13, color: colors.accent, fontWeight: '600' },
  footer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 10 },
  cmp: { borderWidth: 1, borderColor: colors.accent, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 7 },
  cmpOn: { backgroundColor: colors.accent },
  cmpText: { fontSize: 13, color: colors.accent, fontWeight: '600' },
  cmpTextOn: { color: '#fff' },
  date: { fontSize: 12, color: colors.muted },
});
