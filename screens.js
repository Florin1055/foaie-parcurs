import React, { useState, useEffect } from 'react';
import { Text, View, TextInput, TouchableOpacity, Switch, StyleSheet } from 'react-native';
import { formatRouteWithHq } from './logic';

const e = React.createElement;

export const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#f1f5f9', paddingTop: 28 },
  topBar: { backgroundColor: '#0f172a', paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: '#1e293b' },
  topBarTitle: { color: '#f8fafc', fontSize: 17, fontWeight: '800', letterSpacing: 0.3 },
  topBarSubRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 },
  infoPill: { backgroundColor: '#1e293b', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20, borderWidth: 1, borderColor: '#334155' },
  infoPillText: { color: '#93c5fd', fontSize: 12, fontWeight: '700' },
  content: { flex: 1, paddingHorizontal: 14, paddingTop: 12 },
  card: { backgroundColor: '#ffffff', borderRadius: 14, padding: 16, marginBottom: 14, shadowColor: '#0f172a', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 6, elevation: 3, borderWidth: 1, borderColor: '#e2e8f0' },
  accordionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  accordionTitle: { flex: 1, fontSize: 13, fontWeight: '800', color: '#1d4ed8', letterSpacing: 0.1, paddingRight: 8 },
  accordionArrow: { fontSize: 13, fontWeight: '800', color: '#2563eb', backgroundColor: '#eff6ff', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: '#0f172a', marginBottom: 12, letterSpacing: 0.2 },
  label: { fontSize: 12, fontWeight: '700', color: '#475569', marginBottom: 5, marginTop: 10, textTransform: 'uppercase', letterSpacing: 0.4 },
  input: { borderWidth: 1.5, borderColor: '#e2e8f0', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 11, fontSize: 15, color: '#0f172a', backgroundColor: '#f8fafc', marginBottom: 4 },
  switchRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 14, paddingVertical: 8, borderTopWidth: 1, borderBottomWidth: 1, borderColor: '#f1f5f9' },
  btnPrimary: { backgroundColor: '#2563eb', paddingVertical: 14, borderRadius: 10, alignItems: 'center', marginTop: 12, shadowColor: '#1d4ed8', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.2, shadowRadius: 4, elevation: 2 },
  btnDanger: { backgroundColor: '#ef4444', paddingVertical: 13, borderRadius: 10, alignItems: 'center', marginTop: 12 },
  btnText: { color: '#ffffff', fontWeight: '800', fontSize: 15, letterSpacing: 0.3 },
  btnSecondary: { backgroundColor: '#eff6ff', paddingVertical: 12, borderRadius: 10, alignItems: 'center', marginBottom: 8, borderWidth: 1, borderColor: '#bfdbfe' },
  btnSecondaryText: { color: '#1d4ed8', fontWeight: '700', fontSize: 14 },
  listItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
  itemTitle: { fontSize: 15, fontWeight: '700', color: '#0f172a' },
  itemSub: { fontSize: 13, color: '#64748b', marginTop: 3 },
  actionChipEdit: { backgroundColor: '#eff6ff', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8, marginBottom: 5, borderWidth: 1, borderColor: '#bfdbfe' },
  actionChipDel: { backgroundColor: '#fef2f2', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8, borderWidth: 1, borderColor: '#fecaca' },
  editText: { color: '#2563eb', fontWeight: '700', fontSize: 12 },
  deleteText: { color: '#dc2626', fontWeight: '700', fontSize: 12 },
  summaryLine: { fontSize: 14, color: '#334155', marginBottom: 5, lineHeight: 20 },
  rowTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  badgePill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  badgeText: { color: '#ffffff', fontSize: 10, fontWeight: '800', letterSpacing: 0.5 },
  navBar: { flexDirection: 'row', backgroundColor: '#1e293b', marginHorizontal: 14, marginTop: 12, borderRadius: 12, padding: 4, borderWidth: 1.5, borderColor: '#334155', shadowColor: '#0f172a', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.15, shadowRadius: 4, elevation: 3 },
  navBtn: { flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: 8, borderRightWidth: 1, borderRightColor: '#334155' },
  navBtnLast: { borderRightWidth: 0 },
  navBtnActive: { backgroundColor: '#2563eb', borderRightWidth: 0, shadowColor: '#1d4ed8', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.3, shadowRadius: 2, elevation: 2 },
  navText: { fontSize: 13, color: '#cbd5e1', fontWeight: '700' },
  navActive: { color: '#ffffff', fontWeight: '800' },
  holidayChip: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fef3c7', borderWidth: 1, borderColor: '#fcd34d', borderRadius: 20, paddingHorizontal: 10, paddingVertical: 5, marginRight: 6, marginBottom: 6 },
  holidayChipText: { color: '#92400e', fontSize: 12, fontWeight: '700' },
});
export function SetariTab({ settings, saveSettings, canDeleteCar, onDeleteCar, cars, activeCarId, onSelectCar, onAddCar }) {
  const [expandedCarId, setExpandedCarId] = useState(null);
  const [holStart, setHolStart] = useState('');
  const [holEnd, setHolEnd] = useState('');
  const [newDriverName, setNewDriverName] = useState('');
  const [newDriverDate, setNewDriverDate] = useState('');

  const items = String(settings.nonWorkingDays || '')
    .split(',')
    .map((x) => x.trim())
    .filter(Boolean);

  const driverHist = settings.driverHistory && settings.driverHistory.length > 0
    ? settings.driverHistory
    : new Array({ id: 'init_drv', name: settings.driver || 'Popescu Ion', fromDate: '01.01.2000' });

  const handleAddDriverChange = () => {
    const nm = newDriverName.trim();
    const dt = newDriverDate.trim();
    if (!nm || !dt) return;
    const nextHist = driverHist
      .concat({ id: Date.now().toString(), name: nm, fromDate: dt })
      .sort((a, b) => {
        const pa = String(a.fromDate || '').split('.');
        const pb = String(b.fromDate || '').split('.');
        const ka = (parseInt(pa[2], 10) || 0) * 10000 + (parseInt(pa[1], 10) || 0) * 100 + (parseInt(pa[0], 10) || 0);
        const kb = (parseInt(pb[2], 10) || 0) * 10000 + (parseInt(pb[1], 10) || 0) * 100 + (parseInt(pb[0], 10) || 0);
        return ka - kb;
      });
    const latestDriver = nextHist[nextHist.length - 1].name;
    saveSettings({ ...settings, driver: latestDriver, driverHistory: nextHist });
    setNewDriverName('');
    setNewDriverDate('');
  };

  const handleRemoveDriverHistory = (idToRemove) => {
    if (driverHist.length <= 1) return;
    const nextHist = driverHist.filter((x) => x.id !== idToRemove);
    const latestDriver = nextHist[nextHist.length - 1].name;
    saveSettings({ ...settings, driver: latestDriver, driverHistory: nextHist });
  };

  const handleAddHolidayItem = () => {
    const s = holStart.trim();
    const end = holEnd.trim();
    if (!s) return;
    const token = end ? s + ' - ' + end : s;
    const nextList = items.concat(token).join(', ');
    saveSettings({ ...settings, nonWorkingDays: nextList });
    setHolStart('');
    setHolEnd('');
  };

  const handleRemoveHolidayItem = (idxToRemove) => {
    const nextList = items.filter((_, idx) => idx !== idxToRemove).join(', ');
    saveSettings({ ...settings, nonWorkingDays: nextList });
  };

  const fleetList = cars || new Array();

  return e(View, null,
    e(Text, { style: { ...styles.sectionTitle, marginLeft: 2, marginBottom: 10 } }, 'Firme & Masini Introduse (' + fleetList.length + ')'),
    fleetList.map((c) => {
      const isCurrent = c.id === activeCarId;
      const isOpen = isCurrent && expandedCarId === c.id;

      return e(View, {
        key: c.id,
        style: isOpen
          ? { ...styles.card, borderWidth: 2, borderColor: '#2563eb' }
          : isCurrent
            ? { ...styles.card, borderWidth: 1.5, borderColor: '#93c5fd', backgroundColor: '#f8fafc' }
            : styles.card,
      },
        e(TouchableOpacity, {
          style: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
          onPress: () => {
            if (isOpen) {
              setExpandedCarId(null);
            } else {
              if (!isCurrent && onSelectCar) onSelectCar(c.id);
              setExpandedCarId(c.id);
            }
          },
        },
          e(View, { style: { flex: 1, paddingRight: 8 } },
            e(View, { style: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6 } },
              e(Text, { style: { fontSize: 15, fontWeight: '800', color: isCurrent ? '#1d4ed8' : '#0f172a' } }, (isCurrent ? '✓ ' : '') + (c.settings.company || 'Firma nesetata')),
              e(View, { style: { backgroundColor: isCurrent ? '#2563eb' : '#334155', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 } },
                e(Text, { style: { color: '#ffffff', fontSize: 11, fontWeight: '800' } }, c.settings.plate || 'Nr. Auto')
              )
            ),
            e(Text, { style: { fontSize: 12, color: '#475569', marginTop: 4 } }, 'Sofer: ' + (c.settings.driver || '-') + ' • Sediu: ' + (c.settings.hqLocation || '-') + ' • ' + (c.settings.consumption || '7.5') + ' L/100km')
          ),
          e(Text, { style: styles.accordionArrow }, isOpen ? '▲' : '▼')
        ),

        isOpen && e(View, { style: { marginTop: 12, paddingTop: 10, borderTopWidth: 1, borderTopColor: '#e2e8f0' } },
          e(Text, { style: styles.label }, 'Firma / Unitate'),
          e(TextInput, { style: styles.input, value: settings.company, onChangeText: (v) => saveSettings({ ...settings, company: v }) }),
          e(Text, { style: styles.label }, 'Locatie Sediu / Parcare (Plecare si Sosire)'),
          e(TextInput, { style: styles.input, value: settings.hqLocation, placeholder: 'Ex: Sediu Pantelimon', onChangeText: (v) => saveSettings({ ...settings, hqLocation: v }) }),
          e(Text, { style: styles.label }, 'Nr. Inmatriculare'),
          e(TextInput, { style: styles.input, value: settings.plate, onChangeText: (v) => saveSettings({ ...settings, plate: v }) }),

          e(Text, { style: styles.label }, 'Sofer Curent: ' + (settings.driver || '')),
          e(View, { style: { flexDirection: 'row', gap: 8, alignItems: 'center', marginTop: 4 } },
            e(TextInput, { style: { ...styles.input, flex: 1.3, marginBottom: 0 }, placeholder: 'Nume sofer nou', value: newDriverName, onChangeText: setNewDriverName }),
            e(TextInput, { style: { ...styles.input, flex: 1, marginBottom: 0 }, placeholder: 'De la (ZZ.LL.AAAA)', value: newDriverDate, onChangeText: setNewDriverDate }),
            e(TouchableOpacity, {
              style: { backgroundColor: '#2563eb', paddingHorizontal: 14, paddingVertical: 12, borderRadius: 10 },
              onPress: handleAddDriverChange,
            }, e(Text, { style: { color: '#fff', fontWeight: '800', fontSize: 16 } }, '+'))
          ),
          e(View, { style: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 8 } },
            driverHist.map((dItem) => e(TouchableOpacity, {
              key: dItem.id,
              style: { ...styles.holidayChip, backgroundColor: '#dbeafe', borderColor: '#93c5fd' },
              onPress: () => handleRemoveDriverHistory(dItem.id),
            }, e(Text, { style: { ...styles.holidayChipText, color: '#1e3a8a' } }, dItem.name + ' (din ' + dItem.fromDate + ')' + (driverHist.length > 1 ? '  ✕' : ''))))
          ),

          e(Text, { style: styles.label }, 'Kilometraj Initial'),
          e(TextInput, { style: styles.input, keyboardType: 'numeric', value: settings.initialKm, onChangeText: (v) => saveSettings({ ...settings, initialKm: v }) }),
          e(Text, { style: styles.label }, 'Combustibil Initial Rezervor (L)'),
          e(TextInput, { style: styles.input, keyboardType: 'numeric', value: settings.initialFuel, onChangeText: (v) => saveSettings({ ...settings, initialFuel: v }) }),
          e(Text, { style: styles.label }, 'Consum Normat (L / 100 km)'),
          e(TextInput, { style: styles.input, keyboardType: 'numeric', value: settings.consumption, onChangeText: (v) => saveSettings({ ...settings, consumption: v }) }),
          e(View, { style: styles.switchRow },
            e(Text, { style: { fontSize: 14, fontWeight: '700', color: '#1e293b' } }, 'Include weekend-urile'),
            e(Switch, { value: settings.includeWeekends, trackColor: { false: '#cbd5e1', true: '#93c5fd' }, thumbColor: settings.includeWeekends ? '#2563eb' : '#f8fafc', onValueChange: (v) => saveSettings({ ...settings, includeWeekends: v }) })
          ),
          e(Text, { style: styles.label }, 'Zile Nelucratoare / Intervale Concediu'),
          e(View, { style: { flexDirection: 'row', gap: 8, alignItems: 'center', marginTop: 4 } },
            e(TextInput, { style: { ...styles.input, flex: 1, marginBottom: 0 }, placeholder: 'De la (ZZ.LL.AAAA)', value: holStart, onChangeText: setHolStart }),
            e(TextInput, { style: { ...styles.input, flex: 1, marginBottom: 0 }, placeholder: 'Pana la (optional)', value: holEnd, onChangeText: setHolEnd }),
            e(TouchableOpacity, {
              style: { backgroundColor: '#16a34a', paddingHorizontal: 14, paddingVertical: 12, borderRadius: 10 },
              onPress: handleAddHolidayItem,
            }, e(Text, { style: { color: '#fff', fontWeight: '800', fontSize: 16 } }, '+'))
          ),
          e(View, { style: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 10 } },
            items.map((item, idx) => e(TouchableOpacity, {
              key: item + '_' + idx,
              style: styles.holidayChip,
              onPress: () => handleRemoveHolidayItem(idx),
            }, e(Text, { style: styles.holidayChipText }, item + '  ✕')))
          ),

          e(TouchableOpacity, {
            style: styles.btnPrimary,
            onPress: () => setExpandedCarId(null),
          }, e(Text, { style: styles.btnText }, 'Modifica')),

          canDeleteCar && e(TouchableOpacity, {
            style: styles.btnDanger,
            onPress: () => { setExpandedCarId(null); onDeleteCar(); },
          }, e(Text, { style: styles.btnText }, 'Sterge aceasta masina'))
        )
      );
    }),
    e(TouchableOpacity, {
      style: { backgroundColor: '#16a34a', paddingVertical: 13, borderRadius: 12, alignItems: 'center', marginTop: 4, shadowColor: '#15803d', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.2, shadowRadius: 4, elevation: 2 },
      onPress: () => {
        if (onAddCar) {
          const newId = onAddCar();
          if (newId) setExpandedCarId(newId);
        }
      },
    }, e(Text, { style: { color: '#ffffff', fontSize: 14, fontWeight: '800' } }, '+ Masina noua'))
  );
}export function TraseeTab({ routes, settings, newRouteName, setNewRouteName, newRouteKm, setNewRouteKm, handleAddRoute, handleDeleteRoute }) {
  const [expanded, setExpanded] = useState(routes.length === 0);
  const hq = settings?.hqLocation || 'Sediu';

  return e(View, null,
    e(View, { style: styles.card },
      e(TouchableOpacity, { style: styles.accordionHeader, onPress: () => setExpanded(!expanded) },
        e(Text, { style: styles.accordionTitle }, '+ Destinatie Noua (' + hq + ')'),
        e(Text, { style: styles.accordionArrow }, expanded ? '▲' : '▼')
      ),
      expanded && e(View, { style: { marginTop: 8 } },
        e(Text, { style: styles.label }, 'Nume Destinatie'),
        e(TextInput, { style: styles.input, placeholder: 'Ex: Brasov', value: newRouteName, onChangeText: setNewRouteName }),
        e(Text, { style: styles.label }, 'Distanta Totala Dus-Intors (km)'),
        e(TextInput, { style: styles.input, placeholder: 'Ex: 340', keyboardType: 'numeric', value: newRouteKm, onChangeText: setNewRouteKm }),
        e(TouchableOpacity, { style: styles.btnPrimary, onPress: () => { handleAddRoute(); setExpanded(false); } }, e(Text, { style: styles.btnText }, '+ Adauga Traseu'))
      )
    ),
    e(View, { style: styles.card },
      e(Text, { style: styles.sectionTitle }, 'Trasee Firma: ' + (settings.company || '') + ' (' + routes.length + ')'),
      routes.length === 0 && e(Text, { style: styles.itemSub }, 'Nu exista trasee adaugate pentru aceasta firma. Apasa pe + Destinatie Noua de mai sus.'),
      routes.map((r) => e(View, { key: r.id, style: styles.listItem },
        e(View, { style: { flex: 1, paddingRight: 8 } },
          e(Text, { style: styles.itemTitle }, formatRouteWithHq(r.name, hq)),
          e(Text, { style: styles.itemSub }, r.km + ' km (dus-intors)')
        ),
        e(TouchableOpacity, { style: styles.actionChipDel, onPress: () => handleDeleteRoute(r.id) }, e(Text, { style: styles.deleteText }, 'Sterge'))
      ))
    )
  );
}

export function BonuriTab({ receipts, recDate, setRecDate, recTime, setRecTime, recLiters, setRecLiters, recStation, setRecStation, recStationKm, setRecStationKm, editingReceiptId, handleStartEditReceipt, handleCancelEditReceipt, handleAddReceipt, handleDeleteReceipt }) {
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    if (editingReceiptId) setExpanded(true);
  }, [editingReceiptId]);

  return e(View, null,
    e(View, { style: styles.card },
      e(TouchableOpacity, { style: styles.accordionHeader, onPress: () => setExpanded(!expanded) },
        e(Text, { style: { ...styles.accordionTitle, color: editingReceiptId ? '#d97706' : '#1d4ed8' } }, editingReceiptId ? 'Modifica Bon Alimentare' : '+ Bon Alimentare Nou'),
        e(Text, { style: styles.accordionArrow }, expanded ? '▲' : '▼')
      ),
      expanded && e(View, { style: { marginTop: 8 } },
        e(Text, { style: styles.label }, 'Data (ZZ.LL.AAAA)'),
        e(TextInput, { style: styles.input, value: recDate, onChangeText: setRecDate }),
        e(Text, { style: styles.label }, 'Ora (HH:MM)'),
        e(TextInput, { style: styles.input, value: recTime, onChangeText: setRecTime }),
        e(Text, { style: styles.label }, 'Litri Alimentati'),
        e(TextInput, { style: styles.input, keyboardType: 'numeric', value: recLiters, onChangeText: setRecLiters, placeholder: '45' }),
        e(Text, { style: styles.label }, 'Locatia Benzinariei'),
        e(TextInput, { style: styles.input, value: recStation, onChangeText: setRecStation, placeholder: 'OMV Pantelimon' }),
        e(Text, { style: styles.label }, 'Distanta Sediu - Benzinarie dus-intors (km)'),
        e(TextInput, { style: styles.input, keyboardType: 'numeric', value: recStationKm, onChangeText: setRecStationKm, placeholder: '4' }),
        e(TouchableOpacity, {
          style: { ...styles.btnPrimary, backgroundColor: editingReceiptId ? '#d97706' : '#2563eb' },
          onPress: () => { handleAddReceipt(); setExpanded(false); },
        }, e(Text, { style: styles.btnText }, editingReceiptId ? 'Salveaza Modificarile' : '+ Salveaza Bonul')),
        editingReceiptId && e(TouchableOpacity, {
          style: { ...styles.btnSecondary, marginTop: 10, marginBottom: 0 },
          onPress: () => { handleCancelEditReceipt(); setExpanded(false); },
        }, e(Text, { style: styles.btnSecondaryText }, 'Anuleaza Editarea'))
      )
    ),
    e(View, { style: styles.card },
      e(Text, { style: styles.sectionTitle }, 'Istoric Bonuri (' + receipts.length + ')'),
      receipts.slice().reverse().map((rec, i) => {
        const realIdx = receipts.length - i;
        return e(View, { key: rec.id, style: styles.listItem },
          e(View, { style: { flex: 1, paddingRight: 8 } },
            e(Text, { style: styles.itemTitle }, '#' + realIdx + ' • ' + rec.date + ' (' + rec.time + ') — ' + rec.liters + ' L'),
            e(Text, { style: styles.itemSub }, rec.station + ' (' + (rec.stationKm || 4) + ' km dus-intors)')
          ),
          e(View, { style: { alignItems: 'flex-end' } },
            e(TouchableOpacity, { style: styles.actionChipEdit, onPress: () => handleStartEditReceipt(rec) }, e(Text, { style: styles.editText }, 'Modifica')),
            e(TouchableOpacity, { style: styles.actionChipDel, onPress: () => handleDeleteReceipt(rec.id) }, e(Text, { style: styles.deleteText }, 'Sterge'))
          )
        );
      })
    )
  );
}

export function FoaieTab({ batches, receiptCount, handleExportBatchPdf }) {
  const waitMsg = receiptCount === 1
    ? 'Ai introdus 1 bon. Astept urmatorul bon de alimentare ca sa generez fisele.'
    : 'Adauga cel putin 2 bonuri in tab-ul Bonuri pentru a genera fisele.';

  if (!batches || batches.length === 0) {
    return e(View, { style: styles.card },
      e(Text, { style: styles.sectionTitle }, 'Generare Fise pe Bonuri'),
      e(Text, { style: styles.itemSub }, waitMsg)
    );
  }

  const enriched = batches.map((b, idx) => {
    const prev = idx > 0 ? batches.slice(idx - 1, idx).pop() : null;
    const isLocked = Boolean(prev && (!prev.generated || prev.needsRegen));
    const priority = !b.generated ? 0 : b.needsRegen ? 1 : 2;
    return { ...b, isLocked, prevBatch: prev, priority };
  });

  const sortedForDisplay = enriched.slice().sort((a, b) => {
    if (a.priority !== b.priority) return a.priority - b.priority;
    return a.receiptIndex - b.receiptIndex;
  });

  return e(View, null,
    sortedForDisplay.map((b) => {
      const daysCount = new Set(b.rows.map((r) => r.date)).size;
      const badgeColor = b.isLocked ? '#64748b' : b.needsRegen ? '#7c3aed' : b.generated ? '#d97706' : '#16a34a';
      const badgeLabel = b.isLocked
        ? 'BLOCAT • BON #' + b.prevBatch.receiptIndex
        : b.needsRegen ? 'DE REGENERAT' : b.generated ? 'GENERAT OK' : 'NOU';
      const btnLabel = b.isLocked
        ? 'Genereaza intai Bon #' + b.prevBatch.receiptIndex + ' (' + b.prevBatch.receiptDate + ')'
        : b.needsRegen
          ? 'Regenereaza fise modificate (' + b.receiptDate + ')'
          : (b.generated ? 'Regenereaza fise bon ' : 'Genereaza fise bon ') + b.receiptDate;

      const cardStyle = b.needsRegen && !b.isLocked
        ? { ...styles.card, borderWidth: 2, borderColor: '#7c3aed' }
        : !b.generated && !b.isLocked
          ? { ...styles.card, borderWidth: 1.5, borderColor: '#86efac' }
          : styles.card;

      return e(View, { key: b.receiptId, style: cardStyle },
        e(View, { style: { alignItems: 'flex-start', marginBottom: 6 } },
          e(View, { style: { ...styles.badgePill, backgroundColor: badgeColor } },
            e(Text, { style: styles.badgeText }, badgeLabel)
          )
        ),
        e(Text, { style: { fontSize: 16, fontWeight: '800', color: '#0f172a', marginBottom: 8 } }, 'Bon #' + b.receiptIndex + ' • ' + b.receiptDate),
        e(Text, { style: styles.summaryLine }, 'Perioada: ' + b.summary.period),
        e(Text, { style: styles.summaryLine }, 'Statie: ' + b.receiptStation + ' (' + b.receiptLiters + ' L)'),
        e(Text, { style: styles.summaryLine }, 'Parcurs: ' + b.summary.totalKm + ' km • ' + daysCount + ' zile / fise'),
        e(TouchableOpacity, {
          style: { ...styles.btnPrimary, backgroundColor: badgeColor, opacity: b.isLocked ? 0.65 : 1 },
          disabled: b.isLocked,
          onPress: () => handleExportBatchPdf(b),
        }, e(Text, { style: styles.btnText }, btnLabel))
      );
    })
  );
}

