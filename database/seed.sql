-- ============================================================
-- SONORA SEED DATA (Referensi katalog musik awal)
-- Catatan:password_hash demo user dibuat dinamis via crypto.scryptSync
-- saat server/init-db.js dijalankan agar aman dengan salt acak.
-- ============================================================

-- Artis unggulan (6 artis lokal & indie modern)
INSERT OR IGNORE INTO artists (id, name, bio, avatar_url, banner_color, verified, monthly_listeners) VALUES
(1, 'Senja Analog', 'Kolektif lo-fi & chillhop asal Bandung yang meramu suara hujan, piano hangat, dan beat santai untuk teman belajar maupun bekerja malam.', '/media/covers/artist-1.svg', '#264653', 1, 842500),
(2, 'Neon Jakarta', 'Duo synthwave & retropop yang terinspirasi lampu jalan Sudirman saat tengah malam, memadukan arpeggio analog dan drum elektronik tajam.', '/media/covers/artist-2.svg', '#4a1d6b', 1, 1294000),
(3, 'Laras Hati', 'Penyanyi-penulis lagu akustik indie dengan petikan gitar lembut dan lirik reflektif tentang pulang, kopi sore, dan ruang tenang.', '/media/covers/artist-3.svg', '#7f4f24', 1, 615300),
(4, 'Ruang Resonansi', 'Produser deep house & ambient elektronik yang fokus pada tekstur atmosferik, bass dalam, dan progresi akord yang mengalir.', '/media/covers/artist-4.svg', '#14532d', 1, 503200),
(5, 'Kopi & Vinyl', 'Kuartet jazz cafe & bossa nova yang menghidupkan kembali nuansa klasik piringan hitam dengan sentuhan modern yang ringan.', '/media/covers/artist-5.svg', '#7c2d12', 1, 419800),
(6, 'Awan Timur', 'Proyek dream pop & city pop bernuansa nostalgik, cocok menemani perjalanan pulang di sore hari atau akhir pekan di pesisir.', '/media/covers/artist-6.svg', '#1e3a5f', 1, 956400);

-- Album (6 album studio)
INSERT OR IGNORE INTO albums (id, artist_id, title, cover_url, release_year, genre, accent_color) VALUES
(1, 1, 'Catatan Hujan Tengah Malam', '/media/covers/album-1.svg', 2025, 'Lo-Fi', '#2a9d8f'),
(2, 2, 'Jalan Sudirman 2088', '/media/covers/album-2.svg', 2026, 'Synthwave', '#a855f7'),
(3, 3, 'Pulang Sebelum Senja', '/media/covers/album-3.svg', 2025, 'Akustik', '#d97706'),
(4, 4, 'Gema Ruang Kosong', '/media/covers/album-4.svg', 2026, 'Elektronik', '#10b981'),
(5, 5, 'Sore di Meja Sudut', '/media/covers/album-5.svg', 2024, 'Jazz', '#ea580c'),
(6, 6, 'Langit Jingga Pesisir', '/media/covers/album-6.svg', 2026, 'City Pop', '#3b82f6');

-- Lagu (12 track lengkap dengan file WAV asli di /media/audio/)
INSERT OR IGNORE INTO tracks (id, album_id, artist_id, title, duration_sec, audio_url, cover_url, genre, bpm, lyrics, play_count, track_number) VALUES
(1, 1, 1, 'Rintik di Jendela', 24, '/api/stream/track-01-lofi-rain.wav', '/media/covers/album-1.svg', 'Lo-Fi', 78,
'Lampu meja masih menyala pelan
Rintik turun di kaca depan
Secangkir teh mulai menghangat
Malam ini biarlah terasa lambat

Tutup mata, tarik napas dalam
Biarkan resah larut dalam diam
Esok hari masih panjang terbentang
Sekarang cukup nikmati suara tenang', 184320, 1),

(2, 1, 1, 'Lampu Kuning Kamar', 24, '/api/stream/track-02-lofi-lamp.wav', '/media/covers/album-1.svg', 'Lo-Fi', 82,
'Detak jam dinding bersahut-sahutan
Lembar catatan penuh coretan
Cahaya kuning jatuh di lantai
Menemani pikiran yang mulai santai

Di antara jeda suara kota
Ada ruang kecil untuk bermimpi
Jangan terburu mengejar pagi
Nikmati saja irama malam ini', 142100, 2),

(3, 2, 2, 'Neon Sudirman', 24, '/api/stream/track-03-synth-neon.wav', '/media/covers/album-2.svg', 'Synthwave', 118,
'Lampu biru menyapu aspal basah
Bayangan gedung menari di kaca
Kita melaju tanpa melihat jam
Kota ini tak pernah benar-benar diam

Synth berdenyut di dalam dada
Jalanan kosong serasa milik kita
Terus berlari menuju cakrawala
Sampai mentari menyapa jakarta', 312450, 1),

(4, 2, 2, 'Bayang Kota 2088', 24, '/api/stream/track-04-synth-city.wav', '/media/covers/album-2.svg', 'Synthwave', 122,
'Sinyal radio datang dari masa depan
Di langit ungu bintang bermunculan
Jejak cahaya jadi peta perjalanan
Menembus malam tanpa keraguan

Naikkan volume, biarkan bas menggema
Setiap sudut kota berubah jadi panggung
Di balik kabut neon yang menyala
Kita temukan mimpi yang tergantung', 228900, 2),

(5, 3, 3, 'Gitar di Beranda', 24, '/api/stream/track-05-acoustic-porch.wav', '/media/covers/album-3.svg', 'Akustik', 92,
'Angin sore mampir di beranda rumah
Daun mangga jatuh satu per satu
Senar gitar bergetar perlahan
Membawa pulang cerita masa lalu

Tak perlu janji yang terlalu tinggi
Cukup duduk bersama secangkir kopi
Tertawa ringan sampai hari berganti
Sederhana saja, hati terasa terisi', 165800, 1),

(6, 3, 3, 'Kopi Hitam Pagi', 24, '/api/stream/track-06-acoustic-morning.wav', '/media/covers/album-3.svg', 'Akustik', 88,
'Sinar hangat masuk lewat celah tirai
Aroma kopi membangunkan mimpi
Burung bernyanyi di dahan cemara
Menyambut langkah baru hari ini

Biarlah kemarin jadi pelajaran
Simpan hangatnya dalam ingatan
Hari ini terbuka luas di depan
Mulai lagi dengan penuh senyuman', 119400, 2),

(7, 4, 4, 'Denyut Tengah Malam', 24, '/api/stream/track-07-house-pulse.wav', '/media/covers/album-4.svg', 'Elektronik', 120,
'Gelombang bas merambat di ruang gelap
Cahaya hijau berputar perlahan
Lepaskan beban yang tadi membebani
Biarkan tubuh mengikuti getaran

Satu ketukan, dua langkah maju
Semua suara menyatu jadi satu
Tak ada jarak di lantai ini
Hanya musik dan energi murni', 274600, 1),

(8, 4, 4, 'Ruang Biru Hening', 24, '/api/stream/track-08-ambient-space.wav', '/media/covers/album-4.svg', 'Elektronik', 72,
'Melayang pelan di antara awan sunyi
Gema jauh seperti ombak di pantai
Waktu terasa berhenti sejenak
Memberi ruang untuk jiwa beristirahat

Hening bukanlah kosong tanpa arti
Di dalamnya ada cahaya kecil
Menuntun pikiran kembali jernih
Seperti langit biru setelah badai', 98200, 2),

(9, 5, 5, 'Jazz Meja Sudut', 24, '/api/stream/track-09-jazz-corner.wav', '/media/covers/album-5.svg', 'Jazz', 96,
'Dentum kontrabas di sudut kafe tua
Aroma kayu manis dan espresso hangat
Tuts piano menari bebas tanpa rencana
Menghapus lelah yang sempat melekat

Di luar sana hujan masih bercerita
Di dalam sini lagu tak pernah usai
Biarlah malam berjalan semestinya
Dengan irama jazz yang lembut dan santai', 134700, 1),

(10, 5, 5, 'Senyum Bossa Nova', 24, '/api/stream/track-10-bossa-smile.wav', '/media/covers/album-5.svg', 'Jazz', 108,
'Langkah ringan menyusuri trotoar sore
Payung warna-warni lewat di samping kita
Irama bossa lembut mengalir pelan
Membuat hari biasa terasa istimewa

Satu senyuman cukup mengubah suasana
Seperti akord mayor di tengah hujan
Tak butuh alasan untuk merasa bahagia
Dengarkan saja melodi yang menenangkan', 109350, 2),

(11, 6, 6, 'Pantai Saat Senja', 24, '/api/stream/track-11-citypop-coast.wav', '/media/covers/album-6.svg', 'City Pop', 112,
'Langit jingga memantul di permukaan laut
Jendela mobil terbuka diterpa angin
Kaset lama berputar di dashboard tua
Menyanyikan rindu yang sempat terpendam

Ombak berkejaran menuju tepi pasir
Tertawa keras tanpa takut hari berakhir
Ini musim panas yang takkan terlupa
Tersimpan rapi dalam lagu berdua', 256900, 1),

(12, 6, 6, 'Kereta Terakhir', 24, '/api/stream/track-12-dreampop-train.wav', '/media/covers/album-6.svg', 'City Pop', 104,
'Stasiun tenang di ujung hari panjang
Lampu peron memanjang di rel besi
Wajah kota meluncur di luar kaca
Menemani lagu di dalam earphone ini

Sampai bertemu di pemberhentian nanti
Membawa kisah baru yang lebih berarti
Biar kereta melaju menembus malam
Membawa pulang hati yang kini tenteram', 193400, 2);

-- Playlist unggulan (dimiliki oleh user demo id=1)
INSERT OR IGNORE INTO playlists (id, user_id, name, description, cover_url, accent_color, is_public, is_featured) VALUES
(1, 1, 'Fokus & Ngoding Malam', 'Kombinasi lo-fi hangat, piano, dan ambient elektronik agar tetap fokus saat kerja atau belajar.', '/media/covers/playlist-1.svg', '#1b4332', 1, 1),
(2, 1, 'Perjalanan Malam Kota', 'Synthwave dan city pop enerjik untuk menemani berkendara atau naik kereta malam.', '/media/covers/playlist-2.svg', '#581c87', 1, 1),
(3, 1, 'Santai Sore di Kafe', 'Petikan akustik, jazz lembut, dan bossa nova ringan untuk menikmati kopi sore.', '/media/covers/playlist-3.svg', '#9a3412', 1, 1),
(4, 1, 'Top Hits Sonora', 'Lagu-lagu paling sering diputar di Sonora minggu ini.', '/media/covers/playlist-4.svg', '#1d4ed8', 1, 1);

-- Isi playlist
INSERT OR IGNORE INTO playlist_tracks (playlist_id, track_id, position) VALUES
(1, 1, 1), (1, 2, 2), (1, 8, 3), (1, 9, 4),
(2, 3, 1), (2, 4, 2), (2, 11, 3), (2, 12, 4), (2, 7, 5),
(3, 5, 1), (3, 6, 2), (3, 9, 3), (3, 10, 4),
(4, 3, 1), (4, 7, 2), (4, 11, 3), (4, 4, 4), (4, 12, 5), (4, 1, 6);

-- Lagu disukai awal
INSERT OR IGNORE INTO liked_tracks (user_id, track_id) VALUES
(1, 1), (1, 3), (1, 5), (1, 11);

-- Artis diikuti awal
INSERT OR IGNORE INTO followed_artists (user_id, artist_id) VALUES
(1, 1), (1, 2), (1, 6);

-- Riwayat pemutaran awal
INSERT OR IGNORE INTO play_history (user_id, track_id, played_at, completed) VALUES
(1, 3, datetime('now', '-2 hours'), 1),
(1, 1, datetime('now', '-1 hours'), 1),
(1, 11, datetime('now', '-40 minutes'), 1),
(1, 9, datetime('now', '-15 minutes'), 1);
