import { Check, Globe, Keyboard, X } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

export default function SettingsModal({ onClose, onLanguageChange }) {
  const { lang, setLang, languages, t } = useLanguage();

  const handleSelect = (code) => {
    setLang(code);
    const msgs = {
      en: 'Language changed to English',
      zh: '语言已切换为简体中文',
      id: 'Bahasa diubah ke Bahasa Indonesia',
    };
    onLanguageChange?.(msgs[code]);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-white/10 bg-obsidian-800 p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="mb-5 flex items-start justify-between gap-3">
          <div>
            <h2 className="text-xl font-extrabold text-white">{t('settingsTitle')}</h2>
            <p className="mt-0.5 text-xs text-neutral-400">{t('settingsSubtitle')}</p>
          </div>
          <button
            onClick={onClose}
            aria-label={t('close')}
            className="rounded-full p-1.5 text-neutral-400 transition hover:bg-obsidian-700 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Language Section */}
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold text-white">
            <Globe className="h-4 w-4 text-accent" />
            <span>{t('displayLanguage')}</span>
          </div>
          <p className="text-xs leading-relaxed text-neutral-400">{t('displayLanguageDesc')}</p>

          <div className="grid grid-cols-1 gap-2 pt-1">
            {languages.map((item) => {
              const active = lang === item.code;
              return (
                <button
                  key={item.code}
                  onClick={() => handleSelect(item.code)}
                  className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left transition ${
                    active
                      ? 'border-accent bg-accent/15'
                      : 'border-white/10 bg-obsidian-900/70 hover:border-white/25 hover:bg-obsidian-750'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-xs font-extrabold ${
                        active ? 'bg-accent text-black' : 'bg-obsidian-700 text-neutral-200'
                      }`}
                    >
                      {item.badge}
                    </span>
                    <div>
                      <p className="text-sm font-bold text-white">{item.native}</p>
                      <p className="text-xs text-neutral-400">{item.desc}</p>
                    </div>
                  </div>
                  {active && (
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent text-black">
                      <Check className="h-3.5 w-3.5 stroke-[3]" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Shortcuts Reminder */}
        <div className="mt-6 rounded-xl border border-white/5 bg-obsidian-900/70 p-4">
          <div className="mb-2.5 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-neutral-400">
            <Keyboard className="h-3.5 w-3.5" />
            <span>{t('shortcutsTitle')}</span>
          </div>
          <div className="grid grid-cols-1 gap-1.5 text-xs text-neutral-300">
            <div className="flex items-center justify-between">
              <span>{t('shortcutPlayPause')}</span>
              <kbd className="rounded bg-obsidian-700 px-2 py-0.5 font-mono text-[11px] text-white">Space</kbd>
            </div>
            <div className="flex items-center justify-between">
              <span>{t('shortcutSeek')}</span>
              <kbd className="rounded bg-obsidian-700 px-2 py-0.5 font-mono text-[11px] text-white">← / →</kbd>
            </div>
            <div className="flex items-center justify-between">
              <span>{t('shortcutMute')}</span>
              <kbd className="rounded bg-obsidian-700 px-2 py-0.5 font-mono text-[11px] text-white">M</kbd>
            </div>
          </div>
        </div>

        <button
          onClick={onClose}
          className="mt-5 w-full rounded-full bg-white py-2.5 text-sm font-bold text-black transition hover:scale-[1.01]"
        >
          {t('close')}
        </button>
      </div>
    </div>
  );
}
