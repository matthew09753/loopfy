import {
  Clock,
  Heart,
  ListPlus,
  Pause,
  Play,
  Plus,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { usePlayer } from '../context/PlayerContext';
import { formatTime } from '../lib/format';

export default function TrackList({
  tracks,
  playlists = [],
  onNavigate,
  onAddToPlaylist,
  onRemoveFromPlaylist,
  showAlbum = true,
  showPlays = true,
}) {
  const { t, formatNum } = useLanguage();
  const { currentTrack, isPlaying, playTrack, togglePlay, toggleLike, isLiked, addToQueue } =
    usePlayer();
  const [menuTrackId, setMenuTrackId] = useState(null);

  if (!tracks?.length) {
    return (
      <div className="rounded-xl bg-obsidian-800/50 py-12 text-center text-sm text-neutral-400">
        {t('emptyList')}
      </div>
    );
  }

  return (
    <div className="w-full">
      {/* Header Row */}
      <div
        className={`grid items-center gap-4 border-b border-white/10 px-4 pb-2 text-xs font-semibold uppercase tracking-wider text-neutral-400 ${
          showAlbum && showPlays
            ? 'grid-cols-[28px_minmax(0,2.2fr)_minmax(0,1.2fr)_100px_130px]'
            : 'grid-cols-[28px_minmax(0,2.5fr)_130px]'
        }`}
      >
        <span className="text-center">#</span>
        <span>{t('colTitle')}</span>
        {showAlbum && <span className="hidden md:block">{t('colAlbum')}</span>}
        {showPlays && <span className="hidden lg:block text-right">{t('colPlays')}</span>}
        <span className="flex items-center justify-end pr-2">
          <Clock className="h-4 w-4" />
        </span>
      </div>

      {/* Rows */}
      <div className="mt-1 flex flex-col">
        {tracks.map((track, idx) => {
          const isCurrent = Number(currentTrack?.id) === Number(track.id);
          const liked = isLiked(track.id);

          return (
            <div
              key={`${track.id}-${idx}`}
              onDoubleClick={() => (isCurrent ? togglePlay() : playTrack(track, tracks))}
              className={`group relative grid items-center gap-4 rounded-lg px-4 py-2 transition hover:bg-white/10 ${
                showAlbum && showPlays
                  ? 'grid-cols-[28px_minmax(0,2.2fr)_minmax(0,1.2fr)_100px_130px]'
                  : 'grid-cols-[28px_minmax(0,2.5fr)_130px]'
              } ${isCurrent ? 'bg-white/[0.06]' : ''}`}
            >
              {/* Index / Play / Equalizer */}
              <div className="flex items-center justify-center">
                <button
                  onClick={() => (isCurrent ? togglePlay() : playTrack(track, tracks))}
                  className="flex h-6 w-6 items-center justify-center text-sm text-neutral-400"
                >
                  {isCurrent && isPlaying ? (
                    <>
                      <span className="flex items-end gap-[2px] group-hover:hidden">
                        <span className="eq-bar" />
                        <span className="eq-bar" />
                        <span className="eq-bar" />
                      </span>
                      <Pause className="hidden h-4 w-4 fill-white text-white group-hover:block" />
                    </>
                  ) : (
                    <>
                      <span className={`group-hover:hidden ${isCurrent ? 'text-accent font-bold' : ''}`}>
                        {idx + 1}
                      </span>
                      <Play className="hidden h-4 w-4 fill-white text-white group-hover:block" />
                    </>
                  )}
                </button>
              </div>

              {/* Cover + Title + Artist */}
              <div className="flex min-w-0 items-center gap-3 overflow-hidden">
                <img
                  src={track.cover_url || '/media/covers/album-1.svg'}
                  alt={track.title}
                  className="h-10 w-10 shrink-0 rounded object-cover bg-obsidian-700"
                />
                <div className="min-w-0 flex-1 overflow-hidden">
                  <p
                    onClick={() => (isCurrent ? togglePlay() : playTrack(track, tracks))}
                    className={`cursor-pointer truncate text-sm font-semibold ${
                      isCurrent ? 'text-accent' : 'text-white'
                    }`}
                  >
                    {track.title}
                  </p>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onNavigate?.({ page: 'artist', id: track.artist_id });
                    }}
                    className="block max-w-full truncate text-left text-xs text-neutral-400 hover:text-white hover:underline"
                  >
                    {track.artist_name}
                  </button>
                </div>
              </div>

              {/* Album */}
              {showAlbum && (
                <button
                  onClick={() =>
                    track.album_id && onNavigate?.({ page: 'album', id: track.album_id })
                  }
                  className="hidden md:block truncate text-left text-xs text-neutral-400 hover:text-white hover:underline"
                >
                  {track.album_title || track.genre}
                </button>
              )}

              {/* Play count */}
              {showPlays && (
                <span className="hidden lg:block text-right text-xs tabular-nums text-neutral-400">
                  {formatNum(track.play_count)}
                </span>
              )}

              {/* Actions + Duration */}
              <div className="flex items-center justify-end gap-2">
                <button
                  onClick={() => toggleLike(track)}
                  title={liked ? t('removeLike') : t('addLike')}
                  className={`transition hover:scale-110 ${
                    liked
                      ? 'text-accent opacity-100'
                      : 'text-neutral-400 opacity-0 group-hover:opacity-100 hover:text-white'
                  }`}
                >
                  <Heart className={`h-4 w-4 ${liked ? 'fill-accent' : ''}`} />
                </button>

                <button
                  onClick={() => addToQueue(track)}
                  title={t('addToQueue')}
                  className="text-neutral-400 opacity-0 transition hover:text-white group-hover:opacity-100"
                >
                  <ListPlus className="h-4 w-4" />
                </button>

                {onAddToPlaylist && playlists.length > 0 && (
                  <div className="relative">
                    <button
                      onClick={() =>
                        setMenuTrackId((prev) => (prev === track.id ? null : track.id))
                      }
                      title={t('addToPlaylist')}
                      className="text-neutral-400 opacity-0 transition hover:text-white group-hover:opacity-100"
                    >
                      <Plus className="h-4 w-4" />
                    </button>

                    {menuTrackId === track.id && (
                      <div
                        className="absolute right-0 top-7 z-40 w-48 rounded-xl border border-white/10 bg-obsidian-700 p-1.5 shadow-2xl"
                        onMouseLeave={() => setMenuTrackId(null)}
                      >
                        <p className="px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-neutral-400">
                          {t('saveToPlaylist')}
                        </p>
                        {playlists.map((pl) => (
                          <button
                            key={pl.id}
                            onClick={() => {
                              onAddToPlaylist(pl.id, track);
                              setMenuTrackId(null);
                            }}
                            className="w-full truncate rounded-lg px-2.5 py-1.5 text-left text-xs font-medium text-neutral-100 transition hover:bg-white/10"
                          >
                            {pl.name}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {onRemoveFromPlaylist && (
                  <button
                    onClick={() => onRemoveFromPlaylist(track)}
                    title={t('removeFromPlaylist')}
                    className="text-neutral-400 opacity-0 transition hover:text-red-400 group-hover:opacity-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}

                <span className="w-10 text-right text-xs tabular-nums text-neutral-400">
                  {formatTime(track.duration_sec)}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
