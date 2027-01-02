import React, { useState, useEffect } from 'react';
import { Text, View, TouchableOpacity, ScrollView, Alert, SafeAreaView, Modal } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Print from 'expo-print';
import { DEFAULT_SETTINGS, DEFAULT_ROUTES, parseRoDate, formatRoDate, timeToMinutes, generateAllReceiptBatches, buildPdfHtml } from './logic';
import { styles, SetariTab, TraseeTab, BonuriTab, FoaieTab } from './screens';

const e = React.createElement;
const FLEET_KEY = '@fp_fleet_v2';
const OLD_KEYS = { S: '@fp_s1', R: '@fp_r1', B: '@fp_b1' };
const firstOf = (arr) => (arr && arr.length ? arr.slice(0, 1).pop() : undefined);
const normComp = (name) => String(name || '').trim().toUpperCase();

function createNewCar(idx) {
  return {
    id: Date.now().toString() + '_' + idx,
    settings: { ...DEFAULT_SETTINGS, company: 'SC FIRMA ' + idx + ' SRL', plate: 'B-' + (100 + idx) + '-XYZ' },
    routes: new Array(),
    receipts: new Array(),
  };
}

export default function App() {
  const [tab, setTab] = useState('foaie');
  const [cars, setCars] = useState(new Array(createNewCar(1)));
  const [activeId, setActiveId] = useState(null);
  const [carMenuOpen, setCarMenuOpen] = useState(false);

  const [newRouteName, setNewRouteName] = useState('');
  const [newRouteKm, setNewRouteKm] = useState('');
  const [recDate, setRecDate] = useState(formatRoDate(new Date()));
  const [recTime, setRecTime] = useState('08:30');
  const [recLiters, setRecLiters] = useState('');
  const [recStation, setRecStation] = useState('');
  const [recStationKm, setRecStationKm] = useState('4');
  const [editingReceiptId, setEditingReceiptId] = useState(null);

  useEffect(() => {
    (async () => {
      try {
        const savedFleet = await AsyncStorage.getItem(FLEET_KEY);
        if (savedFleet) {
          const parsed = JSON.parse(savedFleet);
          if (parsed.cars && parsed.cars.length > 0) {
            setCars(parsed.cars);
            setActiveId(parsed.activeId || firstOf(parsed.cars).id);
            return;
          }
        }
        const s = await AsyncStorage.getItem(OLD_KEYS.S);
        const r = await AsyncStorage.getItem(OLD_KEYS.R);
        const b = await AsyncStorage.getItem(OLD_KEYS.B);
        const firstCar = {
          id: 'car_1',
          settings: s ? { ...DEFAULT_SETTINGS, ...JSON.parse(s) } : DEFAULT_SETTINGS,
          routes: r ? JSON.parse(r) : DEFAULT_ROUTES,
          receipts: b ? JSON.parse(b) : new Array(),
        };
        setCars(new Array(firstCar));
        setActiveId('car_1');
      } catch (err) {}
    })();
  }, new Array());
  const persistFleet = async (nextCars, nextActiveId) => {
    setCars(nextCars);
    setActiveId(nextActiveId);
    await AsyncStorage.setItem(FLEET_KEY, JSON.stringify({ cars: nextCars, activeId: nextActiveId }));
  };

  const currentCar = cars.find((c) => c.id === activeId) || firstOf(cars);
  const settings = currentCar.settings;
  const currentCompKey = normComp(settings.company);
  const sameCompanyCars = cars.filter((c) => normComp(c.settings.company) === currentCompKey);
  const routes = (sameCompanyCars.find((c) => c.routes && c.routes.length > 0) || currentCar).routes || new Array();
  const receipts = currentCar.receipts || new Array();

  const updateCurrentCar = (patch) => {
    const nextCars = cars.map((c) => (c.id === currentCar.id ? { ...c, ...patch } : c));
    persistFleet(nextCars, currentCar.id);
  };

  const saveSettings = (u) => {
    const targetKey = normComp(u.company);
    const existingPeer = cars.find((c) => c.id !== currentCar.id && normComp(c.settings.company) === targetKey && c.routes && c.routes.length > 0);
    const syncedRoutes = existingPeer ? existingPeer.routes : currentCar.routes;
    const nextCars = cars.map((c) => (c.id === currentCar.id ? { ...c, settings: u, routes: syncedRoutes } : c));
    persistFleet(nextCars, currentCar.id);
  };

  const saveRoutes = (u) => {
    const compKey = normComp(currentCar.settings.company);
    const nextCars = cars.map((c) => (normComp(c.settings.company) === compKey ? { ...c, routes: u } : c));
    persistFleet(nextCars, currentCar.id);
  };

  const handleAddCar = () => {
    const nextCar = createNewCar(cars.length + 1);
    const nextCars = cars.concat(nextCar);
    persistFleet(nextCars, nextCar.id);
    setTab('setari');
    Alert.alert('Masina noua adaugata', 'Completeaza firma, numarul auto si sediul pentru noua masina.');
    return nextCar.id;
  };

  const handleDeleteCar = () => {
    if (cars.length <= 1) return;
    Alert.alert('Confirmare', 'Stergi definitiv masina ' + settings.plate + ' si toate bonurile ei?', new Array(
      { text: 'Anuleaza', style: 'cancel' },
      { text: 'Sterge', style: 'destructive', onPress: () => { const nextCars = cars.filter((c) => c.id !== currentCar.id); persistFleet(nextCars, firstOf(nextCars).id); } }
    ));
  };

  const saveReceipts = (u, changedFromDateStr = null) => {
    const sorted = u.slice().sort((a, b) => (parseRoDate(a.date)?.getTime() || 0) - (parseRoDate(b.date)?.getTime() || 0) || timeToMinutes(a.time) - timeToMinutes(b.time));
    const cutoffMs = changedFromDateStr ? (parseRoDate(changedFromDateStr)?.getTime() || 0) : null;
    const finalList = cutoffMs !== null
      ? sorted.map((r) => (r.generated && (parseRoDate(r.date)?.getTime() || 0) >= cutoffMs ? { ...r, needsRegen: true } : r))
      : sorted;
    updateCurrentCar({ receipts: finalList });
  };

  const handleAddRoute = () => {
    const km = parseFloat(newRouteKm.replace(',', '.'));
    if (!newRouteName.trim() || isNaN(km) || km <= 0) return Alert.alert('Eroare', 'Completeaza destinatia si km.');
    saveRoutes(routes.concat({ id: Date.now().toString(), name: newRouteName.trim(), km }));
    setNewRouteName(''); setNewRouteKm('');
  };

  const handleStartEditReceipt = (rec) => {
    setEditingReceiptId(rec.id); setRecDate(rec.date); setRecTime(rec.time);
    setRecLiters(String(rec.liters)); setRecStation(rec.station); setRecStationKm(String(rec.stationKm || 4));
  };

  const handleCancelEditReceipt = () => {
    setEditingReceiptId(null); setRecLiters(''); setRecStation(''); setRecStationKm('4');
  };

  const handleAddReceipt = () => {
    const d = parseRoDate(recDate);
    const l = parseFloat(recLiters.replace(',', '.'));
    const stKm = parseFloat(recStationKm.replace(',', '.')) || 4;
    if (!d || isNaN(l) || l <= 0 || !recStation.trim()) return Alert.alert('Eroare', 'Verifica data, litrii si benzinaria.');
    const cleanDateStr = formatRoDate(d);
    if (editingReceiptId) {
      const oldRec = receipts.find((r) => r.id === editingReceiptId);
      const oldMs = oldRec ? (parseRoDate(oldRec.date)?.getTime() || d.getTime()) : d.getTime();
      const earliestStr = oldMs < d.getTime() ? oldRec.date : cleanDateStr;
      const updated = receipts.map((r) => (r.id === editingReceiptId ? { ...r, date: cleanDateStr, time: recTime.trim() || '12:00', liters: l, station: recStation.trim(), stationKm: stKm } : r));
      saveReceipts(updated, earliestStr);
      handleCancelEditReceipt();
      Alert.alert('Actualizat', 'Bonul a fost modificat!');
      return;
    }
    saveReceipts(receipts.concat({ id: Date.now().toString(), date: cleanDateStr, time: recTime.trim() || '12:00', liters: l, station: recStation.trim(), stationKm: stKm, generated: false, needsRegen: false, generatedSignature: '' }), cleanDateStr);
    setRecLiters(''); setRecStation('');
    Alert.alert('Succes', 'Bon salvat pentru ' + settings.plate + '!');
  };
  const handleExportBatchPdf = async (batch) => {
    try {
      await Print.printAsync({ html: buildPdfHtml(settings, batch.summary, batch.rows) });
      const updatedReceipts = receipts.map((r) => (r.id === batch.receiptId ? { ...r, generated: true, needsRegen: false, generatedSignature: batch.signature } : r));
      saveReceipts(updatedReceipts, null);
    } catch (err) { Alert.alert('Eroare PDF', 'Nu s-a putut deschide previzualizarea PDF.'); }
  };

  const batches = generateAllReceiptBatches(settings, routes, receipts);

  return e(SafeAreaView, { style: styles.safeArea },
    e(View, { style: { flexDirection: 'row', backgroundColor: '#0f172a', paddingHorizontal: 14, paddingTop: 10, paddingBottom: 6, alignItems: 'center', gap: 10 } },
      e(TouchableOpacity, { style: { flex: 1, backgroundColor: '#1e293b', paddingVertical: 11, paddingHorizontal: 14, borderRadius: 12, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderWidth: 1, borderColor: '#334155' }, onPress: () => setCarMenuOpen(true) },
        e(Text, { style: { color: '#f8fafc', fontSize: 15, fontWeight: '800' }, numberOfLines: 1 }, (settings.plate || 'Nr. Auto') + '  (' + cars.length + ')'),
        e(Text, { style: { color: '#60a5fa', fontSize: 13, fontWeight: 'bold', marginLeft: 6 } }, '▼')
      ),
      e(TouchableOpacity, { style: { backgroundColor: '#16a34a', paddingVertical: 11, paddingHorizontal: 12, borderRadius: 12 }, onPress: handleAddCar }, e(Text, { style: { color: '#ffffff', fontSize: 12, fontWeight: '800' } }, '+ Masina noua'))
    ),
    e(Modal, { visible: carMenuOpen, transparent: true, animationType: 'fade', onRequestClose: () => setCarMenuOpen(false) },
      e(TouchableOpacity, { style: { flex: 1, backgroundColor: 'rgba(15,23,42,0.65)', justifyContent: 'center', padding: 20 }, activeOpacity: 1, onPress: () => setCarMenuOpen(false) },
        e(View, { style: { backgroundColor: '#ffffff', borderRadius: 16, padding: 18, maxHeight: '72%' } },
          e(Text, { style: styles.sectionTitle }, 'Selecteaza Vehicul (' + cars.length + ')'),
          e(ScrollView, null, cars.map((c) => {
            const isSelected = c.id === currentCar.id;
            return e(TouchableOpacity, { key: c.id, style: { paddingVertical: 13, paddingHorizontal: 14, borderRadius: 12, marginBottom: 8, backgroundColor: isSelected ? '#eff6ff' : '#f8fafc', borderWidth: 1.5, borderColor: isSelected ? '#2563eb' : '#e2e8f0' }, onPress: () => { setEditingReceiptId(null); setCarMenuOpen(false); persistFleet(cars, c.id); } },
              e(Text, { style: { fontSize: 15, fontWeight: '800', color: isSelected ? '#1d4ed8' : '#0f172a' } }, (isSelected ? '✓  ' : '') + (c.settings.plate || 'Nr. Auto')),
              e(Text, { style: { fontSize: 12, color: '#64748b', marginTop: 3 } }, (c.settings.company || '') + ' • ' + (c.settings.driver || ''))
            );
          })),
          e(TouchableOpacity, { style: { ...styles.btnSecondary, marginTop: 8, marginBottom: 0 }, onPress: () => setCarMenuOpen(false) }, e(Text, { style: styles.btnSecondaryText }, 'Inchide'))
        )
      )
    ),
    e(View, { style: styles.topBar },
      e(Text, { style: styles.topBarTitle }, settings.company),
      e(View, { style: styles.topBarSubRow },
        e(View, { style: styles.infoPill }, e(Text, { style: styles.infoPillText }, settings.plate)),
        e(View, { style: styles.infoPill }, e(Text, { style: styles.infoPillText }, settings.driver)),
        e(View, { style: styles.infoPill }, e(Text, { style: styles.infoPillText }, settings.consumption + ' L/100km'))
      )
    ),
    e(View, { style: styles.navBar },
      e(TouchableOpacity, { style: new Array(styles.navBtn, tab === 'foaie' && styles.navBtnActive), onPress: () => setTab('foaie') }, e(Text, { style: new Array(styles.navText, tab === 'foaie' && styles.navActive) }, 'Foaie')),
      e(TouchableOpacity, { style: new Array(styles.navBtn, tab === 'bonuri' && styles.navBtnActive), onPress: () => setTab('bonuri') }, e(Text, { style: new Array(styles.navText, tab === 'bonuri' && styles.navActive) }, 'Bonuri')),
      e(TouchableOpacity, { style: new Array(styles.navBtn, tab === 'trasee' && styles.navBtnActive), onPress: () => setTab('trasee') }, e(Text, { style: new Array(styles.navText, tab === 'trasee' && styles.navActive) }, 'Trasee')),
      e(TouchableOpacity, { style: new Array(styles.navBtn, styles.navBtnLast, tab === 'setari' && styles.navBtnActive), onPress: () => setTab('setari') }, e(Text, { style: new Array(styles.navText, tab === 'setari' && styles.navActive) }, 'Setari'))
    ),
    e(ScrollView, { style: styles.content, contentContainerStyle: { paddingBottom: 80 } },
      tab === 'setari' && e(SetariTab, { settings, saveSettings, canDeleteCar: cars.length > 1, onDeleteCar: handleDeleteCar, cars, activeCarId: currentCar.id, onSelectCar: (id) => { setEditingReceiptId(null); persistFleet(cars, id); }, onAddCar: handleAddCar }),
      tab === 'trasee' && e(TraseeTab, { routes, settings, newRouteName, setNewRouteName, newRouteKm, setNewRouteKm, handleAddRoute, handleDeleteRoute: (id) => saveRoutes(routes.filter((x) => x.id !== id)) }),
      tab === 'bonuri' && e(BonuriTab, { receipts, recDate, setRecDate, recTime, setRecTime, recLiters, setRecLiters, recStation, setRecStation, recStationKm, setRecStationKm, editingReceiptId, handleStartEditReceipt, handleCancelEditReceipt, handleAddReceipt, handleDeleteReceipt: (id) => { const target = receipts.find((x) => x.id === id); if (editingReceiptId === id) handleCancelEditReceipt(); saveReceipts(receipts.filter((x) => x.id !== id), target?.date || '01.01.2000'); } }),
      tab === 'foaie' && e(FoaieTab, { batches, receiptCount: receipts.length, handleExportBatchPdf })
    )
  );
}
