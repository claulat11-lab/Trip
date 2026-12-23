/* Ramalan dari Open-Meteo: harian, bagian hari, resume, dan anjuran. */
import { wg } from './rupa.js';
import { selisih, hariIni, keDate } from './core.js';
export const BAGIAN = ['pagi', 'siang', 'sore', 'malam'];
const JAM = [[6, 11], [11, 15], [15, 18], [18, 24]];
const kunci = (a, o) => `triphq:wx:${a.toFixed(2)},${o.toFixed(2)}`;
export function simpanan(d) { if (d?.lat == null) return null; try { return JSON.parse(localStorage.getItem(kunci(d.lat, d.lon))); } catch { return null; } }
export async function ambil(d) {
  const u = `https://api.open-meteo.com/v1/forecast?latitude=${d.lat}&longitude=${d.lon}&timezone=auto&forecast_days=16&daily=weather_code,temperature_2m_max,temperature_2m_min,apparent_temperature_max,precipitation_sum,precipitation_probability_max,uv_index_max,wind_gusts_10m_max&hourly=temperature_2m,precipitation_probability,weather_code`;
  const r = await fetch(u); if (!r.ok) throw new Error('cuaca'); const j = await r.json(), D = j.daily, H = j.hourly;
  const days = D.time.map((t, i) => ({
    d: t, c: D.weather_code[i], hi: D.temperature_2m_max[i], lo: D.temperature_2m_min[i], fe: D.apparent_temperature_max[i], mm: D.precipitation_sum[i], pr: D.precipitation_probability_max[i], uv: D.uv_index_max[i], gs: D.wind_gusts_10m_max[i],
    pt: JAM.map(([a, b]) => { const ix = Array.from({ length: b - a }, (_, k) => i * 24 + a + k).filter(k => H.temperature_2m[k] != null); return ix.length ? { t: Math.max(...ix.map(k => H.temperature_2m[k])), r: Math.max(...ix.map(k => H.precipitation_probability[k] ?? 0)), c: Math.max(...ix.map(k => H.weather_code[k] ?? 0)) } : null; })
  })).filter(x => x.hi != null && x.lo != null && x.c != null);
  const w = { at: Date.now(), tz: j.timezone, off: j.utc_offset_seconds, days }; try { localStorage.setItem(kunci(d.lat, d.lon), JSON.stringify(w)); } catch { /* penuh: tampilkan saja */ }
  return w;
}
export const G = d => wg(d.c);
const cap = s => s[0].toUpperCase() + s.slice(1), jn = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' dan ' + a.at(-1), pr = d => d.pr ?? 0;
export const namaHari = s => { const k = selisih(s, hariIni()); return k === 0 ? 'hari ini' : k === 1 ? 'besok' : k > 1 && k < 7 ? keDate(s).toLocaleDateString('id-ID', { weekday: 'long' }) : keDate(s).toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short' }); };
export const basah = d => pr(d) >= 50 || (d.mm ?? 0) >= 3 || ['rain', 'heavy', 'storm'].includes(G(d));
export function resume(d) {
  const N = cap(namaHari(d.d)), hi = Math.round(d.hi), g = G(d), f = d.fe != null && d.fe >= d.hi + 2 ? `, terasa seperti ${Math.round(d.fe)}°` : '';
  let s = { sun: `${N} cerah, paling panas ${hi}°${f}. Pas buat jalan-jalan.`, part: `${N} cerah berawan, paling panas ${hi}°${f}.`, cloud: `${N} mendung, paling panas ${hi}°${f}.`, fog: `${N} berkabut, paling panas ${hi}°${f}.`, driz: `${N} bisa gerimis, paling panas ${hi}°${f}. Masih nyaman buat jalan.`, rain: `${N} kemungkinan hujan, paling panas ${hi}°${f}.`, heavy: `${N} hujannya bisa deras, paling panas ${hi}°${f}. Jangan padatkan jadwal luar ruangan.`, storm: `${N} ada potensi hujan petir, paling panas ${hi}°${f}. Siapkan rencana dalam ruangan.`, snow: `${N} bisa turun salju, paling hangat ${hi}°.` }[g];
  if (d.pt.every(Boolean)) {
    const w = BAGIAN.filter((_, i) => d.pt[i].r >= 50), dry = BAGIAN.filter((_, i) => d.pt[i].r < 40), mx = Math.max(...d.pt.map(p => p.r));
    s += w.length === 4 ? ' Hujan bisa hampir seharian.' : w.length ? ` Paling rawan hujan ${jn(w)} (sampai ${mx}%)${dry.length ? `, jadi ${jn(dry)} lebih enak buat keluar.` : '.'}` : mx < 30 ? ' Kecil kemungkinan hujan.' : ` Peluang hujan paling tinggi ${mx}%.`;
  }
  return s;
}
export function mingguan(ds) {
  if (ds.length < 3) return ''; const w = ds.filter(basah), nilai = d => pr(d) + (d.mm || 0) * 2, o = [...ds].sort((a, b) => nilai(a) - nilai(b));
  return (w.length === 0 ? `${ds.length} hari ke depan tidak ada hujan berarti.` : w.length === ds.length ? `${ds.length} hari ke depan kemungkinan hujan setiap hari, jadi payung taruh di tas terus.` : `Dalam ${ds.length} hari ke depan ada ${w.length} hari yang kemungkinan hujan: ${jn(w.map(d => namaHari(d.d)))}.`) + (nilai(o.at(-1)) - nilai(o[0]) >= 20 ? ` Paling enak buat jalan ${namaHari(o[0].d)}.` : '');
}
export function anjuran(d) {
  const o = [], g = G(d), f = d.fe ?? d.hi;
  if (g === 'storm') o.push(['petir', 'Awas petir', 'Kalau sudah gemuruh, masuk ke dalam gedung. Tunda naik perahu dan main di tempat terbuka.']);
  if (pr(d) >= 70 || ['heavy', 'storm'].includes(g)) o.push(['payung', 'Payung wajib', 'Bawa jas hujan juga kalau mau naik motor.']); else if (pr(d) >= 40 || basah(d) || g === 'driz') o.push(['payung', 'Bawa payung lipat', 'Buat jaga-jaga, taruh saja di tas.']);
  if (d.uv != null && d.uv >= 5) o.push(['matahari', d.uv >= 7.5 ? 'Sunscreen jangan lupa' : 'Tetap pakai sunscreen', `Indeks UV ${Math.round(d.uv)}${d.uv >= 7.5 ? ', sangat tinggi. Ulangi tiap 2 jam dan pakai topi.' : '. Cukup terik kalau lama di luar.'}`]);
  if (f >= 35) o.push(['minum', 'Banyak minum', `Terasa sampai ${Math.round(f)}°. Bawa botol minum dan sering istirahat di tempat teduh.`]);
  if (f >= 31) o.push(['baju', 'Baju tipis yang menyerap keringat', 'Bawa outer tipis untuk ruangan ber-AC.']); else if (d.lo <= 5) o.push(['baju', 'Jaket tebal', `Suhu bisa turun sampai ${Math.round(d.lo)}°. Bawa sarung tangan dan syal.`]); else if (d.lo <= 18) o.push(['baju', 'Bawa jaket', `Suhu bisa turun sampai ${Math.round(d.lo)}°.`]);
  if (!o.length) o.push(['ok', 'Aman buat jalan', 'Tidak perlu persiapan khusus.']);
  return o;
}
