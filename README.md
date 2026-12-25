# Sonora — Aplikasi Streaming Musik Mirip Spotify + Database SQLite

Aplikasi web full-stack streaming musik terinspirasi dari Spotify, lengkap dengan **database relasional SQLite**, **12 lagu WAV asli yang bisa langsung diputar**, **HTTP 206 Range streaming (seek lancar)**, **playlist CRUD**, **upload lagu baru**, **lirik & visualizer audio real-time**, dan **Database Explorer** langsung di dalam aplikasi.

## Fitur Utama
- **Pemutar Musik Lengkap**: Play/Pause, Next/Previous, Shuffle, Repeat (`off`/`all`/`one`), seek bar interaktif, volume slider & mute, shortcut keyboard (`Spasi`, `M`, `←`, `→`).
- **Audio Visualizer Real-Time**: Spektrum frekuensi live menggunakan Web Audio API (`AnalyserNode`).
- **Manajemen Playlist**: Buat playlist baru, edit nama & deskripsi, hapus playlist, tambah & hapus lagu.
- **Lagu Disukai & Ikuti Artis**: Tersimpan permanen di database SQLite.
- **Upload Lagu Baru**: Unggah file MP3/WAV/OGG/M4A/FLAC beserta cover art & lirik langsung ke database.
- **Pencarian Langsung & Filter Genre**: Cari berdasarkan judul lagu, artis, album, genre, atau potongan lirik.
- **Database Explorer**: Lihat isi ke-10 tabel SQLite, jumlah baris, kolom & primary key, serta `schema.sql` secara live dari sidebar **Database SQLite**.
- **Autentikasi Pengguna**: Register & login dengan password ter-hash (`scrypt` + salt acak) dan session token.

## Struktur Database (`database/sonora.db`)
Skema lengkap tersimpan di [`database/schema.sql`](database/schema.sql) dan data awal di [`database/seed.sql`](database/seed.sql):
1. `users` — akun pengguna (`password_hash` aman dengan `scrypt`)
2. `sessions` — token sesi login
3. `artists` — data artis & pendengar bulanan
4. `albums` — album studio & tahun rilis
5. `tracks` — katalog lagu, durasi, BPM, lirik, `play_count`, URL audio
6. `playlists` — playlist pengguna & unggulan
7. `playlist_tracks` — relasi banyak-ke-banyak lagu dalam playlist (berurutan)
8. `liked_tracks` — lagu yang disukai pengguna
9. `play_history` — riwayat pemutaran lagu
10. `followed_artists` — artis yang diikuti pengguna

## Akun Demo
- **Email**: `demo@sonora.app`
- **Password**: `sonora123`

## Cara Menjalankan
```bash
# 1. Install dependencies (sudah dilakukan)
npm install

# 2. Jalankan mode produksi (backend + frontend dalam 1 server)
npm run build
npm start
# Buka http://localhost:3001

# Atau mode development (hot reload)
npm run dev
# Frontend: http://localhost:5173 | Backend API: http://localhost:3001
```

## Reset Database / Generate Ulang Audio
```bash
npm run db:init -- --reset
npm run assets:generate
```
