import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View, Text, FlatList, Pressable, ActivityIndicator, RefreshControl, StyleSheet } from 'react-native';
import { fetchListings } from '../api';
import { colors, countFilters } from '../theme';
import ListingCard from '../components/ListingCard';
import SortBar from '../components/SortBar';

export default function ListingsScreen({ city, cityName, sort, filters, onSortChange, onCityPress, onFilterPress, onOpen, compareIds, onToggleCompare }) {
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const requestId = useRef(0);
  const nFilters = countFilters(filters);

  const load = useCallback(async (nextPage, replace) => {
    const id = ++requestId.current; // ignorujemy odpowiedzi z poprzedniego miasta/sortowania
    setLoading(true);
    setError(null);
    try {
      const data = await fetchListings({ city, sort, filters, page: nextPage });
      if (id !== requestId.current) return;
      setItems((prev) => (replace ? data.items : [...prev, ...data.items]));
      setTotal(data.total);
      setPage(nextPage);
      setPages(data.pages);
    } catch (e) {
      if (id === requestId.current) setError(e.message);
    } finally {
      if (id === requestId.current) { setLoading(false); setRefreshing(false); }
    }
  }, [city, sort, filters]);

  useEffect(() => { setItems([]); load(1, true); }, [load]);

  const onEndReached = () => { if (!loading && page < pages) load(page + 1, false); };
  const onRefresh = () => { setRefreshing(true); load(1, true); };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Pressable onPress={onCityPress} style={styles.cityBtn} hitSlop={8}>
          <Text style={styles.cityLabel}>Miasto</Text>
          <Text style={styles.city}>{cityName} ▾</Text>
        </Pressable>
        <View style={{ alignItems: 'flex-end' }}>
          <Pressable onPress={onFilterPress} style={[styles.filterBtn, nFilters > 0 && styles.filterOn]} hitSlop={6}>
            <Text style={[styles.filterText, nFilters > 0 && { color: '#fff' }]}>Filtry{nFilters ? ` (${nFilters})` : ''}</Text>
          </Pressable>
          <Text style={styles.total}>{total} {total === 1 ? 'mieszkanie' : total % 10 >= 2 && total % 10 <= 4 && (total % 100 < 12 || total % 100 > 14) ? 'mieszkania' : 'mieszkań'}</Text>
        </View>
      </View>
      <SortBar value={sort} onChange={onSortChange} />
      {error && !items.length ? (
        <View style={styles.center}>
          <Text style={styles.error}>Nie udało się pobrać ofert.{'\n'}{error}</Text>
          <Pressable onPress={() => load(1, true)} style={styles.retry}><Text style={styles.retryText}>Spróbuj ponownie</Text></Pressable>
        </View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(i) => i.id}
          renderItem={({ item }) => (
            <ListingCard item={item} onPress={onOpen} compared={compareIds.includes(item.id)} onToggleCompare={onToggleCompare} />
          )}
          extraData={compareIds}
          onEndReached={onEndReached}
          onEndReachedThreshold={0.6}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.accent} />}
          ListEmptyComponent={!loading ? <Text style={styles.empty}>{nFilters ? 'Brak ofert spełniających filtry.' : 'Brak ofert w tym mieście.'}</Text> : null}
          ListFooterComponent={loading && !refreshing ? <ActivityIndicator style={{ margin: 20 }} color={colors.accent} /> : null}
          contentContainerStyle={{ paddingTop: 4, paddingBottom: compareIds.length ? 96 : 24 }}
          initialNumToRender={6}
          windowSize={7}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', paddingHorizontal: 16, paddingTop: 8 },
  cityBtn: {},
  cityLabel: { fontSize: 12, color: colors.muted, textTransform: 'uppercase', letterSpacing: 0.5 },
  city: { fontSize: 26, fontWeight: '800', color: colors.text },
  total: { fontSize: 13, color: colors.muted, marginBottom: 5, marginTop: 6 },
  filterBtn: { borderWidth: 1, borderColor: colors.accent, borderRadius: 18, paddingHorizontal: 14, paddingVertical: 7 },
  filterOn: { backgroundColor: colors.accent },
  filterText: { color: colors.accent, fontWeight: '700', fontSize: 14 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  error: { textAlign: 'center', color: colors.warn, marginBottom: 12 },
  retry: { backgroundColor: colors.accent, borderRadius: 10, paddingHorizontal: 16, paddingVertical: 10 },
  retryText: { color: '#fff', fontWeight: '600' },
  empty: { textAlign: 'center', color: colors.muted, marginTop: 40 },
});
