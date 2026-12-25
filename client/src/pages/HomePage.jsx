import { Play, Pause } from 'lucide-react';
import { useEffect, useState } from 'react';
import TrackList from '../components/TrackList';
import { useLanguage } from '../context/LanguageContext';
import { usePlayer } from '../context/PlayerContext';
import { api } from '../lib/api';

export default function HomePage({ onNavigate, playlists, onAddToPlaylist, refreshKey }) {
  const { t, getGreeting, formatNum } = useLanguage();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const { currentTrack, isPlaying, playTrack, togglePlay } = usePlayer();

  useEffect(() => {
    let active = true;
    api
      .home()
      .then((res) => active && setData(res))
      .catch(() => {})
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [refreshKey]);

  if (loading || !data) {
    return (
      <div className="space-y-6 p-6">
        <div className="h-9 w-64 animate-pulse rounded-lg bg-obsidian-750" />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-16 animate-pulse rounded-lg bg-obsidian-750" />
          ))}
        </div>
      </div>
    );
  }

  const quickPicks = data.featured_playlists.slice(0, 4).concat(data.albums.slice(0, 2));

  return (
    <div className="space-y-9 px-6 pb-12 pt-4">
      {/* Greeting + Quick picks */}
      <section>
        <h1 className="mb-5 text-3xl font-extrabold tracking-tight text-white">
          {getGreeting()}
        </h1>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {quickPicks.slice(0, 6).map((item) => {
            const isPlaylist = 'owner_name' in item;
            const title = item.name || item.title;
            return (
              <div
                key={`${isPlaylist ? 'pl' : 'al'}-${item.id}`}
                onClick={() =>
                  onNavigate({ page: isPlaylist ? 'playlist' : 'album', id: Number(item.id) })
                }
                className="group relative flex h-16 cursor-pointer items-center gap-3 overflow-hidden rounded-lg bg-white/[0.07] pr-3 transition hover:bg-white/[0.14]"
              >
                <img
                  src={item.cover_url || '/media/covers/album-1.svg'}
                  alt={title}
                  className="h-16 w-16 shrink-0 object-cover shadow-lg"
                />
                <span className="truncate text-sm font-bold text-white">{title}</span>
                <button
                  onClick={async (e) => {
                    e.stopPropagation();
                    const detail = isPlaylist
                      ? await api.playlist(item.id)
                      : await api.album(item.id);
                    if (detail.tracks?.length) playTrack(detail.tracks[0], detail.tracks);
                  }}
                  className="ml-auto flex h-10 w-10 shrink-0 translate-y-1 items-center justify-center rounded-full bg-accent text-black opacity-0 shadow-xl shadow-black/50 transition group-hover:translate-y-0 group-hover:opacity-100 hover:scale-105 hover:bg-accent-bright"
                >
                  <Play className="h-5 w-5 translate-x-[1px] fill-current" />
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Featured Playlists */}
      <section>
        <div className="mb-4 flex items-end justify-between">
          <h2 className="text-xl font-extrabold tracking-tight text-white">
            {t('featuredPlaylists')}
          </h2>
        </div>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {data.featured_playlists.map((pl) => (
            <MediaCard
              key={pl.id}
              image={pl.cover_url}
              title={pl.name}
              subtitle={pl.description || t('songsCount', { count: pl.track_count })}
              onClick={() => onNavigate({ page: 'playlist', id: Number(pl.id) })}
              onPlay={async () => {
                const detail = await api.playlist(pl.id);
                if (detail.tracks?.length) playTrack(detail.tracks[0], detail.tracks);
              }}
            />
          ))}
        </div>
      </section>

      {/* Popular Tracks Table */}
      <section>
        <div className="mb-4 flex items-end justify-between">
          <h2 className="text-xl font-extrabold tracking-tight text-white">
            {t('popularInSonora')}
          </h2>
          <span className="text-xs font-semibold text-neutral-400">{t('basedOnPlays')}</span>
        </div>
        <TrackList
          tracks={data.popular_tracks}
          playlists={playlists}
          onNavigate={onNavigate}
          onAddToPlaylist={onAddToPlaylist}
        />
      </section>

      {/* Albums */}
      <section>
        <h2 className="mb-4 text-xl font-extrabold tracking-tight text-white">
          {t('studioAlbums')}
        </h2>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {data.albums.map((al) => (
            <MediaCard
              key={al.id}
              image={al.cover_url}
              title={al.title}
              subtitle={`${al.release_year} • ${al.artist_name}`}
              onClick={() => onNavigate({ page: 'album', id: Number(al.id) })}
              onPlay={async () => {
                const detail = await api.album(al.id);
                if (detail.tracks?.length) playTrack(detail.tracks[0], detail.tracks);
              }}
            />
          ))}
        </div>
      </section>

      {/* Artists */}
      <section>
        <h2 className="mb-4 text-xl font-extrabold tracking-tight text-white">
          {t('featuredArtists')}
        </h2>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {data.artists.map((ar) => (
            <MediaCard
              key={ar.id}
              image={ar.avatar_url}
              title={ar.name}
              subtitle={`${formatNum(ar.monthly_listeners)} ${t('listeners')}`}
              round
              onClick={() => onNavigate({ page: 'artist', id: Number(ar.id) })}
              onPlay={async () => {
                const detail = await api.artist(ar.id);
                if (detail.tracks?.length) {
                  const first = detail.tracks[0];
                  if (Number(currentTrack?.id) === Number(first.id)) togglePlay();
                  else playTrack(first, detail.tracks);
                }
              }}
              isPlayingHere={isPlaying && Number(currentTrack?.artist_id) === Number(ar.id)}
            />
          ))}
        </div>
      </section>
    </div>
  );
}

function MediaCard({ image, title, subtitle, round = false, onClick, onPlay, isPlayingHere = false }) {
  return (
    <div
      onClick={onClick}
      className="group cursor-pointer rounded-xl bg-obsidian-800 p-3.5 transition hover:bg-obsidian-700"
    >
      <div
        className="relative mb-3 overflow-hidden shadow-lg shadow-black/40"
        style={{ borderRadius: round ? '9999px' : '0.625rem' }}
      >
        <img
          src={image || '/media/covers/album-1.svg'}
          alt={title}
          className="aspect-square w-full object-cover transition duration-300 group-hover:scale-[1.03]"
        />
        <button
          onClick={(e) => {
            e.stopPropagation();
            onPlay?.();
          }}
          className={`absolute bottom-2.5 right-2.5 flex h-11 w-11 items-center justify-center rounded-full bg-accent text-black shadow-xl shadow-black/60 transition hover:scale-105 hover:bg-accent-bright ${
            isPlayingHere
              ? 'translate-y-0 opacity-100'
              : 'translate-y-2 opacity-0 group-hover:translate-y-0 group-hover:opacity-100'
          }`}
        >
          {isPlayingHere ? (
            <Pause className="h-5 w-5 fill-current" />
          ) : (
            <Play className="h-5 w-5 translate-x-[1px] fill-current" />
          )}
        </button>
      </div>
      <p className="truncate text-sm font-bold text-white">{title}</p>
      <p className="mt-1 line-clamp-2 text-xs text-neutral-400">{subtitle}</p>
    </div>
  );
}
