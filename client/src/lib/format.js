export function formatTime(seconds) {
  const s = Math.max(0, Math.floor(Number(seconds) || 0));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function formatNumber(num) {
  return new Intl.NumberFormat('id-ID').format(Number(num) || 0);
}

export function formatBytes(bytes) {
  const b = Number(bytes) || 0;
  if (b < 1024) return `${b} B`;
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
  return `${(b / (1024 * 1024)).toFixed(2)} MB`;
}

export function getGreeting() {
  const h = new Date().getHours();
  if (h < 11) return 'Selamat pagi';
  if (h < 15) return 'Selamat siang';
  if (h < 18) return 'Selamat sore';
  return 'Selamat malam';
}

export const GENRE_STYLES = {
  'Lo-Fi': { from: '#134e4a', to: '#0f766e', tag: 'Tenang & Fokus' },
  Synthwave: { from: '#581c87', to: '#be185d', tag: 'Retro Neon' },
  Akustik: { from: '#78350f', to: '#d97706', tag: 'Hangat & Organik' },
  Elektronik: { from: '#064e3b', to: '#10b981', tag: 'Beat & Atmosfer' },
  Jazz: { from: '#7c2d12', to: '#ea580c', tag: 'Klasik Kafe' },
  'City Pop': { from: '#1e3a8a', to: '#2563eb', tag: 'Senja & Nostalgia' },
  Pop: { from: '#831843', to: '#db2777', tag: 'Populer' },
};
