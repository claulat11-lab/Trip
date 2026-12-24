# Trip HQ

Aplikasi web untuk merencanakan trip liburan atau dinas, di dalam maupun luar negeri. Gratis, tanpa login, dan data tersimpan di browser masing-masing pengguna.

## Isi

- Trip tipe Holiday atau Business dengan jumlah peserta bebas
- Itinerary, rute, cuaca, checklist, dan tempat makan
- Biaya multi mata uang, bagi biaya per item, utang, dompet, dan reimburse kantor
- Kontak darurat sesuai negara tujuan, KBRI/KJRI, dan hotline WNI
- Unduh Excel kapan saja, atau simpan sebagai record saat trip selesai
- Bagikan trip lewat link, lalu gabungkan lagi catatannya

## Menjalankan

Tidak perlu proses build. Taruh semua berkas di hosting statis. Untuk GitHub Pages: Settings, Pages, Deploy from a branch, `main`, folder `/ (root)`.

Mencoba di komputer sendiri:

```bash
python3 -m http.server 8000
```

## Berkas

| Berkas | Isi |
| --- | --- |
| `index.html`, `app.css`, `app.js` | Halaman, gaya, dan alur aplikasi |
| `core.js` | Hitungan biaya, utang, reimburse, kode berbagi |
| `laporan.js`, `xlsx.js` | Isi laporan dan pembuat file Excel |
| `darurat.js`, `data.js` | Nomor darurat, negara, mata uang, kota |
| `cuaca.js`, `rupa.js` | Cuaca, ikon, dan ilustrasi |
| `sw.js` | Supaya bisa dibuka tanpa internet |
| `video/` | Video interaktif, dibuka di `/video/` |

Setiap kali ada berkas yang berubah, naikkan `VERSI` di `sw.js` supaya pengguna lama mendapat versi baru.

## Sumber data

- Cuaca: Open-Meteo (CC BY 4.0)
- Pencarian tempat dan rute: Photon dan OSRM, data OpenStreetMap (ODbL)
- Kurs: fawazahmed0/exchange-api (CC0)
- Nomor darurat: Wikipedia (CC BY-SA), dicocokkan dengan saran perjalanan resmi untuk tujuan yang sering didatangi
- KBRI/KJRI dan hotline WNI: Kementerian Luar Negeri RI
- Negara: mledoze/countries (ODbL). Koordinat kota: Photon dan GeoNames (CC BY)
- Huruf: Plus Jakarta Sans (OFL)

Nomor darurat dicek 23 Desember 2026 dan bisa berubah. Kabari kalau ada yang salah.
