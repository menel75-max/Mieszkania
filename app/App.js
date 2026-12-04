import React, { useEffect, useState } from 'react';
import { BackHandler, View, Text, Pressable, StyleSheet } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { fetchCities } from './src/api';
import { colors, EMPTY_FILTERS } from './src/theme';
import ListingsScreen from './src/screens/ListingsScreen';
import DetailScreen from './src/screens/DetailScreen';
import CompareScreen from './src/screens/CompareScreen';
import CityPicker from './src/components/CityPicker';
import FilterSheet from './src/components/FilterSheet';

const FALLBACK_CITIES = [{ slug: 'warszawa', name: 'Warszawa', count: 0 }];

export default function App() {
  const [cities, setCities] = useState(FALLBACK_CITIES);
  const [city, setCity] = useState(null);
  const [sort, setSort] = useState('newest');
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [selected, setSelected] = useState(null);
  const [compare, setCompare] = useState([]); // maks. 2 oferty
  const [comparing, setComparing] = useState(false);

  // Przywróć ostatnio wybrane miasto, sortowanie i filtry.
  useEffect(() => {
    (async () => {
      const [c, s, f] = await Promise.all(['city', 'sort', 'filters'].map((k) => AsyncStorage.getItem(k)));
      if (s) setSort(s);
      if (f) { try { setFilters({ ...EMPTY_FILTERS, ...JSON.parse(f) }); } catch {} }
      setCity(c || 'warszawa');
    })();
    fetchCities().then(setCities).catch(() => {});
  }, []);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (selected) { setSelected(null); return true; }
      if (comparing) { setComparing(false); return true; }
      return false;
    });
    return () => sub.remove();
  }, [selected, comparing]);

  const chooseCity = (c) => {
    setCity(c.slug);
    setPickerOpen(false);
    setCompare([]);
    AsyncStorage.setItem('city', c.slug);
  };
  const chooseSort = (s) => { setSort(s); AsyncStorage.setItem('sort', s); };
  const applyFilters = (f) => { setFilters(f); setFiltersOpen(false); AsyncStorage.setItem('filters', JSON.stringify(f)); };

  // Trzecia zaznaczona oferta zastępuje najstarszą z wybranych.
  const toggleCompare = (item) =>
    setCompare((prev) => (prev.some((p) => p.id === item.id)
      ? prev.filter((p) => p.id !== item.id)
      : [...prev, item].slice(-2)));

  const cityName = cities.find((c) => c.slug === city)?.name || city;
  const hidden = selected || comparing;

  return (
    <SafeAreaProvider>
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top', 'bottom']}>
        <StatusBar style="dark" />
        {city && (
          <View style={{ flex: 1, display: hidden ? 'none' : 'flex' }}>
            <ListingsScreen
              city={city}
              cityName={cityName}
              sort={sort}
              filters={filters}
              onSortChange={chooseSort}
              onCityPress={() => setPickerOpen(true)}
              onFilterPress={() => setFiltersOpen(true)}
              onOpen={setSelected}
              compareIds={compare.map((c) => c.id)}
              onToggleCompare={toggleCompare}
            />
            {compare.length > 0 && (
              <View style={styles.bar}>
                <Text style={styles.barText}>
                  {compare.length === 1 ? 'Wybierz jeszcze jedną ofertę' : '2 oferty wybrane'}
                </Text>
                <Pressable onPress={() => setCompare([])} hitSlop={8}><Text style={styles.barClear}>Wyczyść</Text></Pressable>
                <Pressable
                  disabled={compare.length < 2}
                  onPress={() => setComparing(true)}
                  style={[styles.barBtn, compare.length < 2 && { opacity: 0.4 }]}
                >
                  <Text style={styles.barBtnText}>Porównaj</Text>
                </Pressable>
              </View>
            )}
          </View>
        )}
        {comparing && !selected && compare.length === 2 && (
          <CompareScreen items={compare} onBack={() => setComparing(false)} onOpen={setSelected} />
        )}
        {selected && <DetailScreen listing={selected} onBack={() => setSelected(null)} />}
        <CityPicker visible={pickerOpen} cities={cities} current={city} onSelect={chooseCity} onClose={() => setPickerOpen(false)} />
        <FilterSheet visible={filtersOpen} value={filters} onApply={applyFilters} onClose={() => setFiltersOpen(false)} />
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: 'absolute', left: 12, right: 12, bottom: 12, flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: colors.text, borderRadius: 14, paddingVertical: 10, paddingHorizontal: 14,
    shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 10, elevation: 6,
  },
  barText: { flex: 1, color: '#fff', fontSize: 14 },
  barClear: { color: '#cfc9bf', fontSize: 14 },
  barBtn: { backgroundColor: colors.accent, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 9 },
  barBtnText: { color: '#fff', fontWeight: '700' },
});
