import { Play, Search, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import TrackList from '../components/TrackList';
import { useLanguage } from '../context/LanguageContext';
import { usePlayer } from '../context/PlayerContext';
import { api } from '../lib/api';
import { GENRE_STYLES } from '../lib/format';

export default function SearchPage({
  query,
  setQuery,
  onNavigate,
  playlists,
  onAddToPlaylist,
}) {
  const { t, formatNum, getGenreTag } = useLanguage();
  const [selectedGenre, setSelectedGenre] = useState('');
  const [genres, setGenres] = useState([]);
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const { playTrack } = usePlayer();

  useEffect(() => {
    api
      .search('')
      .then((res) => setGenres(res.genres || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed && !selectedGenre) {
      setResults(null);
      return;
    }

    const timer = setTimeout(() => {
      setLoading(true);
      api
        .search(trimmed, selectedGenre)
        .then((res) => setResults(res))
        .catch(() => {})
        .finally(() => setLoading(false));
    }, 180);

    return () => clearTimeout(timer);
  }, [query, selectedGenre]);

  return (
    <div className="space-y-7 px-6 pb-12 pt-4">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-3xl font-extrabold tracking-tight text-white">
          {selectedGenre ? `${t('genrePrefix')}: ${selectedGenre}` : t('searchTitle')}
        </h1>
        {selectedGenre && (
          <button
            onClick={() => setSelectedGenre('')}
            className="flex items-center gap-1 rounded-full bg-obsidian-700 px-3 py-1 text-xs font-semibold text-white transition hover:bg-obsidian-600"
          >
            <X className="h-3.5 w-3.5" />
            {t('clearFilter')}
          </button>
        )}
      </div>

      {/* Inline Search */}
      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
        <input
          value={query}
          onChange={(e) => {
            setSelectedGenre('');
            setQuery(e.target.value);
          }}
          placeholder={t('searchPlaceholder')}
          className="w-full rounded-full border border-white/10 bg-obsidian-750 py-2.5 pl-10 pr-9 text-sm text-white outline-none transition placeholder:text-neutral-400 focus:border-white/30 focus:bg-obsidian-700"
        />
        {query && (
          <button
            onClick={() => setQuery('')}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {loading && <p className="text-sm text-neutral-400">{t('searchingDb')}</p>}

      {!results ? (
        <section>
          <h2 className="mb-4 text-xl font-bold text-white">{t('browseGenres')}</h2>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {genres.map((g) => {
              const style = GENRE_STYLES[g.genre] || {
                from: '#1e3a8a',
                to: '#3b82f6',
                tag: '',
              };
              return (
                <button
                  key={g.genre}
                  onClick={() => setSelectedGenre(g.genre)}
                  style={{
                    background: `linear-gradient(135deg, ${style.from}, ${style.to})`,
                  }}
                  className="group relative flex h-32 flex-col justify-between overflow-hidden rounded-xl p-4 text-left shadow-lg transition hover:scale-[1.02]"
                >
                  <div>
                    <p className="text-lg font-extrabold text-white">{g.genre}</p>
                    <p className="text-xs font-medium text-white/80">
                      {getGenreTag(g.genre, style.tag)}
                    </p>
                  </div>
                  <span className="text-xs font-bold text-white/90">
                    {t('songsCount', { count: g.track_count })}
                  </span>
                  <div className="absolute -bottom-3 -right-3 h-20 w-20 rotate-12 rounded-xl bg-white/15 transition group-hover:rotate-6" />
                </button>
              );
            })}
          </div>
        </section>
      ) : (
        <div className="space-y-8">
          {results.tracks?.length === 0 &&
            results.artists?.length === 0 &&
            results.albums?.length === 0 &&
            results.playlists?.length === 0 && (
              <div className="rounded-xl bg-obsidian-800 py-14 text-center">
                <p className="text-base font-bold text-white">
                  {t('noResults', { q: query || selectedGenre })}
                </p>
                <p className="mt-1 text-sm text-neutral-400">{t('tryOtherKeywords')}</p>
              </div>
            )}

          {results.tracks?.length > 0 && (
            <section>
              <h2 className="mb-3 text-xl font-bold text-white">
                {t('songsHeading', { count: results.tracks.length })}
              </h2>
              <TrackList
                tracks={results.tracks}
                playlists={playlists}
                onNavigate={onNavigate}
                onAddToPlaylist={onAddToPlaylist}
              />
            </section>
          )}

          {results.artists?.length > 0 && (
            <section>
              <h2 className="mb-3 text-xl font-bold text-white">{t('artistsHeading')}</h2>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-6">
                {results.artists.map((ar) => (
                  <div
                    key={ar.id}
                    onClick={() => onNavigate({ page: 'artist', id: ar.id })}
                    className="group cursor-pointer rounded-xl bg-obsidian-800 p-3.5 transition hover:bg-obsidian-700"
                  >
                    <img
                      src={ar.avatar_url}
                      alt={ar.name}
                      className="mb-3 aspect-square w-full rounded-full object-cover shadow-lg"
                    />
                    <p className="truncate text-sm font-bold text-white">{ar.name}</p>
                    <p className="text-xs text-neutral-400">
                      {formatNum(ar.monthly_listeners)} {t('listeners')}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {results.albums?.length > 0 && (
            <section>
              <h2 className="mb-3 text-xl font-bold text-white">{t('albumsHeading')}</h2>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-6">
                {results.albums.map((al) => (
                  <div
                    key={al.id}
                    onClick={() => onNavigate({ page: 'album', id: al.id })}
                    className="group cursor-pointer rounded-xl bg-obsidian-800 p-3.5 transition hover:bg-obsidian-700"
                  >
                    <div className="relative mb-3">
                      <img
                        src={al.cover_url}
                        alt={al.title}
                        className="aspect-square w-full rounded-lg object-cover shadow-lg"
                      />
                      <button
                        onClick={async (e) => {
                          e.stopPropagation();
                          const d = await api.album(al.id);
                          if (d.tracks?.length) playTrack(d.tracks[0], d.tracks);
                        }}
                        className="absolute bottom-2 right-2 flex h-10 w-10 items-center justify-center rounded-full bg-accent text-black opacity-0 shadow-xl transition group-hover:opacity-100"
                      >
                        <Play className="h-4 w-4 fill-current" />
                      </button>
                    </div>
                    <p className="truncate text-sm font-bold text-white">{al.title}</p>
                    <p className="truncate text-xs text-neutral-400">{al.artist_name}</p>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
