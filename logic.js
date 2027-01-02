export { buildPdfHtml } from './pdfTemplate';

const nth = (arr, idx) => {
  if (!arr || !arr.length) return undefined;
  return idx < 0 ? arr[arr.length + idx] : arr[idx];
};

export const DEFAULT_SETTINGS = {
  company: 'SC EXEMPLU SRL',
  plate: 'B-123-ABC',
  driver: 'Popescu Ion',
  driverHistory: new Array({ id: 'init_drv', name: 'Popescu Ion', fromDate: '01.01.2000' }),
  hqLocation: 'Sediu Pantelimon',
  initialKm: '100000',
  initialFuel: '7.5',
  consumption: '7.5',
  includeWeekends: false,
  nonWorkingDays: '01.01, 02.01, 06.01, 07.01, 24.01, 01.05, 01.06, 15.08, 30.11, 01.12, 25.12, 26.12',
};

export const DEFAULT_ROUTES = new Array(
  { id: '1', name: 'Delfinul', km: 14 },
  { id: '2', name: 'Ploiesti', km: 130 },
  { id: '3', name: 'Otopeni', km: 45 },
  { id: '4', name: 'Bucuresti Centru', km: 25 }
);

export function formatRouteWithHq(destName, hqName) {
  const hq = (hqName || 'Sediu').trim();
  const dest = (destName || '').trim();
  return hq + ' - ' + dest + ' / ' + dest + ' - ' + hq;
}

export function parseRoDate(str) {
  if (!str) return null;
  const cleanStr = String(str).trim().replace(/[/\-]/g, '.');
  const parts = cleanStr.split('.');
  if (parts.length !== 3) return null;
  const day = parseInt(nth(parts, 0), 10);
  const month = parseInt(nth(parts, 1), 10);
  const year = parseInt(nth(parts, 2), 10);
  if (!day || !month || !year || year < 2000) return null;
  const d = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
  return isNaN(d.getTime()) ? null : d;
}

export function formatRoDate(date) {
  const d = String(date.getUTCDate()).padStart(2, '0');
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const y = date.getUTCFullYear();
  return d + '.' + m + '.' + y;
}

export function getDriverForDate(settings, dateStr) {
  const fallback = settings?.driver || 'Popescu Ion';
  const list = settings?.driverHistory;
  if (!list || !list.length) return fallback;
  const target = parseRoDate(dateStr);
  if (!target) return fallback;
  const tMs = target.getTime();

  const sorted = list.slice().sort((a, b) => (parseRoDate(a.fromDate)?.getTime() || 0) - (parseRoDate(b.fromDate)?.getTime() || 0));
  let chosen = nth(sorted, 0)?.name || fallback;
  for (let i = 0; i < sorted.length; i++) {
    const item = nth(sorted, i);
    const dItem = parseRoDate(item.fromDate);
    if (dItem && dItem.getTime() <= tMs) {
      chosen = item.name;
    }
  }
  return chosen || fallback;
}

export function timeToMinutes(timeStr) {
  if (!timeStr || !String(timeStr).includes(':')) return 720;
  const parts = String(timeStr).split(':');
  return (parseInt(nth(parts, 0), 10) || 0) * 60 + (parseInt(nth(parts, 1), 10) || 0);
}

function parseNonWorkingRules(rawStr) {
  const exactTokens = new Set();
  const ranges = new Array();
  if (!rawStr) return { exactTokens, ranges };

  String(rawStr)
    .split(/[,;\n]+/)
    .map((x) => x.trim())
    .filter(Boolean)
    .forEach((item) => {
      if (item.includes('-')) {
        const bounds = item.split('-').map((s) => s.trim());
        const d1 = parseRoDate(nth(bounds, 0));
        const d2 = parseRoDate(nth(bounds, 1));
        if (d1 && d2) {
          const sMs = Math.min(d1.getTime(), d2.getTime());
          const eMs = Math.max(d1.getTime(), d2.getTime());
          ranges.push({ startMs: sMs, endMs: eMs });
          return;
        }
      }
      const norm = item.replace(/[/\-]/g, '.');
      const p = norm.split('.');
      if (p.length >= 2) {
        const dd = String(parseInt(nth(p, 0), 10) || 0).padStart(2, '0');
        const mm = String(parseInt(nth(p, 1), 10) || 0).padStart(2, '0');
        if (dd !== '00' && mm !== '00') {
          if (p.length === 3 && nth(p, 2).length === 4) {
            exactTokens.add(dd + '.' + mm + '.' + nth(p, 2));
          } else {
            exactTokens.add(dd + '.' + mm);
          }
        }
      }
    });
  return { exactTokens, ranges };
}
function isHolidayDate(dateObj, rules) {
  if (!rules) return false;
  const fullStr = formatRoDate(dateObj);
  const shortStr = fullStr.slice(0, 5);
  if (rules.exactTokens.has(fullStr) || rules.exactTokens.has(shortStr)) return true;
  const ms = dateObj.getTime();
  for (let i = 0; i < rules.ranges.length; i++) {
    const r = nth(rules.ranges, i);
    if (ms >= r.startMs - 43200000 && ms <= r.endMs + 43200000) return true;
  }
  return false;
}

function getAllDaysInclusive(dStart, dEnd, includeWeekends, rules) {
  const result = new Array();
  const startMs = Date.UTC(dStart.getUTCFullYear(), dStart.getUTCMonth(), dStart.getUTCDate(), 12, 0, 0);
  const endMs = Date.UTC(dEnd.getUTCFullYear(), dEnd.getUTCMonth(), dEnd.getUTCDate(), 12, 0, 0);
  const oneDayMs = 24 * 60 * 60 * 1000;

  if (startMs >= endMs) return new Array(new Date(endMs));

  for (let ms = startMs + oneDayMs; ms < endMs; ms += oneDayMs) {
    const dt = new Date(ms);
    const dw = dt.getUTCDay();
    const weekendOk = includeWeekends || (dw !== 0 && dw !== 6);
    if (weekendOk && !isHolidayDate(dt, rules)) {
      result.push(dt);
    }
  }
  result.push(new Date(endMs));
  return result;
}

function selectChronologicalDays(eligibleDays, tripCount) {
  if (eligibleDays.length <= 2 || tripCount <= 1) {
    return new Array(nth(eligibleDays, -1));
  }
  const desiredCount = Math.max(2, Math.min(eligibleDays.length, Math.ceil(tripCount / 2)));
  if (desiredCount >= eligibleDays.length) return eligibleDays;

  const chosen = new Array();
  const step = (eligibleDays.length - 1) / (desiredCount - 1);
  for (let i = 0; i < desiredCount - 1; i++) {
    const idx = Math.round(i * step);
    const dayObj = nth(eligibleDays, idx);
    if (chosen.length === 0 || dayObj.getTime() > nth(chosen, -1).getTime()) chosen.push(dayObj);
  }
  const finalDay = nth(eligibleDays, -1);
  if (chosen.length === 0 || finalDay.getTime() > nth(chosen, -1).getTime()) chosen.push(finalDay);
  return chosen;
}

function expandRoundTripToLegs(destName, hqName, totalKm, refuelAmount) {
  const hq = (hqName || 'Sediu').trim();
  const dest = (destName || '').trim();
  const kmOut = Math.floor(totalKm / 2);
  const kmBack = totalKm - kmOut;
  return new Array(
    { name: hq + ' - ' + dest, km: kmOut, refueled: refuelAmount || 0 },
    { name: dest + ' - ' + hq, km: kmBack, refueled: 0 }
  );
}

export function generateAllReceiptBatches(settings, routes, receipts) {
  const startKm = parseFloat(settings.initialKm) || 0;
  const initFuel = parseFloat(settings.initialFuel) || 0;
  const cons = parseFloat(settings.consumption) || 7.5;
  const hqName = settings.hqLocation || 'Sediu';
  const holidayRules = parseNonWorkingRules(settings.nonWorkingDays);

  if (!receipts || receipts.length < 2 || !routes || routes.length === 0 || cons <= 0) return new Array();

  const reserveFuel = Number(((100 * cons) / 100).toFixed(2));

  const sortedReceipts = receipts.slice().sort((a, b) => {
    const ta = parseRoDate(a.date)?.getTime() || 0;
    const tb = parseRoDate(b.date)?.getTime() || 0;
    return ta !== tb ? ta - tb : timeToMinutes(a.time) - timeToMinutes(b.time);
  });

  const sortedRoutes = routes.slice().sort((a, b) => b.km - a.km);
  const minKm = nth(sortedRoutes, -1).km;

  let km = startKm;
  let fuel = Math.max(reserveFuel, Number(initFuel.toFixed(2)));
  const batches = new Array();

  for (let idx = 1; idx < sortedReceipts.length; idx++) {
    const olderRec = nth(sortedReceipts, idx - 1);
    const newerRec = nth(sortedReceipts, idx);
    const dOlder = parseRoDate(olderRec.date);
    const dNewer = parseRoDate(newerRec.date);
    if (!dOlder || !dNewer) continue;

    const batchStartKm = km;
    const rows = new Array();
    let totKm = 0;
    let totRef = idx === 1 ? olderRec.liters : 0;
    let totCons = 0;

    if (idx === 1) {
      const st1Km = Math.max(2, Number(olderRec.stationKm) || 4);
      const dOlderStr = formatRoDate(dOlder);
      const drv1 = getDriverForDate(settings, dOlderStr);
      expandRoundTripToLegs(olderRec.station, hqName, st1Km, olderRec.liters).forEach((leg) => {
        const used = Number(((leg.km * cons) / 100).toFixed(2));
        fuel = Math.max(0, Number((fuel - used + leg.refueled).toFixed(2)));
        rows.push({ date: dOlderStr, driverName: drv1, route: leg.name, kmStart: km, kmEnd: km + leg.km, km: leg.km, consumed: used, refueled: leg.refueled, fuelLeft: fuel });
        km += leg.km;
        totKm += leg.km;
        totCons += used;
      });
    }

    const st2Km = Math.max(2, Number(newerRec.stationKm) || 4);
    const usableFuel = Math.max(0, Number((fuel - reserveFuel).toFixed(2)));
    const targetKm = Math.max(st2Km, Math.round((usableFuel * 100) / cons));
    const roundTrips = new Array();
    let rem = Math.max(0, targetKm - st2Km);
    let rIdx = idx % sortedRoutes.length;

    while (rem >= minKm && roundTrips.length < 40) {
      let picked = null;
      for (let a = 0; a < sortedRoutes.length; a++) {
        const cand = nth(sortedRoutes, (rIdx + a) % sortedRoutes.length);
        if (cand.km <= rem + 5) {
          picked = cand;
          rIdx = (rIdx + a + 1) % sortedRoutes.length;
          break;
        }
      }
      if (!picked) break;
      roundTrips.push({ dest: picked.name, km: picked.km, refueled: 0 });
      rem -= picked.km;
    }

    const eligibleDays = getAllDaysInclusive(dOlder, dNewer, settings.includeWeekends, holidayRules);
    const activeDays = selectChronologicalDays(eligibleDays, roundTrips.length + 1);
    const buckets = activeDays.map((d) => ({ date: d, trips: new Array() }));

    roundTrips.forEach((rt, i) => {
      const bIdx = Math.floor((i * buckets.length) / roundTrips.length);
      nth(buckets, bIdx).trips.push(rt);
    });

    const lastBucket = nth(buckets, -1);
    const mins = timeToMinutes(newerRec.time);
    const stationTrip = { dest: newerRec.station, km: st2Km + rem, refueled: newerRec.liters };

    if (mins < 720) lastBucket.trips.unshift(stationTrip);
    else if (mins > 960) lastBucket.trips.push(stationTrip);
    else lastBucket.trips.splice(Math.floor(lastBucket.trips.length / 2), 0, stationTrip);

    buckets.forEach((b) => {
      const dateStr = formatRoDate(b.date);
      const drvDay = getDriverForDate(settings, dateStr);
      b.trips.forEach((rt) => {
        expandRoundTripToLegs(rt.dest, hqName, rt.km, rt.refueled).forEach((leg) => {
          const used = Number(((leg.km * cons) / 100).toFixed(2));
          fuel = Math.max(0, Number((fuel - used).toFixed(2)));
          if (leg.refueled > 0) {
            fuel = Number((fuel + leg.refueled).toFixed(2));
            totRef += leg.refueled;
          }
          rows.push({ date: dateStr, driverName: drvDay, route: leg.name, kmStart: km, kmEnd: km + leg.km, km: leg.km, consumed: used, refueled: leg.refueled, fuelLeft: fuel });
          km += leg.km;
          totKm += leg.km;
          totCons += used;
        });
      });
    });

    const periodStr = formatRoDate(dOlder) + ' - ' + formatRoDate(dNewer);
    const driversSig = rows.map((r) => r.driverName).join(',');
    const currentSig = new Array(
      periodStr,
      olderRec.date, olderRec.time, olderRec.liters, olderRec.station, olderRec.stationKm,
      newerRec.date, newerRec.time, newerRec.liters, newerRec.station, newerRec.stationKm,
      settings.nonWorkingDays || '', settings.includeWeekends ? '1' : '0',
      driversSig, batchStartKm, km, rows.length
    ).join('|');
    const isGenerated = Boolean(newerRec.generated);
    const needsRegen = isGenerated && (Boolean(newerRec.needsRegen) || (Boolean(newerRec.generatedSignature) && newerRec.generatedSignature !== currentSig));

    batches.push({
      receiptId: newerRec.id,
      receiptIndex: idx + 1,
      receiptDate: formatRoDate(dNewer),
      receiptStation: newerRec.station,
      receiptLiters: newerRec.liters,
      generated: isGenerated,
      needsRegen,
      signature: currentSig,
      rows,
      summary: {
        period: periodStr,
        startKm: batchStartKm,
        endKm: km,
        totalKm: totKm,
        totalRefueled: Number(totRef.toFixed(2)),
        totalConsumed: Number(totCons.toFixed(2)),
        finalFuel: fuel,
      },
    });
  }

  return batches;
}
