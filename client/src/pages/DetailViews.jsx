import {
  BadgeCheck,
  Check,
  Edit3,
  Heart,
  Play,
  Plus,
  Shuffle,
  Trash2,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import TrackList from '../components/TrackList';
import { useLanguage } from '../context/LanguageContext';
import { usePlayer } from '../context/PlayerContext';
import { api } from '../lib/api';

export function PlaylistPage({
  id,
  onNavigate,
  playlists,
  onAddToPlaylist,
  onLibraryChange,
  onToast,
}) {
  const { t } = useLanguage();
  const [playlist, setPlaylist] = useState(null);
  const [tracks, setTracks] = useState([]);
  const [allTracks, setAllTracks] = useState([]);
  const [editing, setEditing] = useState(false);
  const [nameDraft, setNameDraft] = useState('');
  const [descDraft, setDescDraft] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const { playTrack, setShuffle } = usePlayer();

  const load = async () => {
    const data = await api.playlist(id);
    setPlaylist(data.playlist);
    setTracks(data.tracks || []);
    setNameDraft(data.playlist.name);
    setDescDraft(data.playlist.description || '');
  };

  useEffect(() => {
    load().catch(() => {});
    api
      .tracks()
      .then((d) => setAllTracks(d.tracks || []))
      .catch(() => {});
  }, [id]);

  if (!playlist) return <div className="p-6 text-sm text-neutral-400">{t('loadingPlaylist')}</div>;

  const saveEdit = async (e) => {
    e.preventDefault();
    await api.updatePlaylist(playlist.id, { name: nameDraft, description: descDraft });
    setEditing(false);
    await load();
    onLibraryChange?.();
    onToast?.(t('playlistUpdated'));
  };

  const handleDelete = async () => {
    if (!window.confirm(t('confirmDeletePlaylist', { name: playlist.name }))) return;
    await api.deletePlaylist(playlist.id);
    onLibraryChange?.();
    onToast?.(t('playlistDeleted'));
    onNavigate({ page: 'home' });
  };

  const handleRemoveTrack = async (track) => {
    await api.removeTrackFromPlaylist(playlist.id, track.id);
    await load();
    onLibraryChange?.();
    onToast?.(t('removedFromPlaylistToast', { title: track.title }));
  };

  const handleAddTrack = async (track) => {
    const res = await api.addTrackToPlaylist(playlist.id, track.id);
    await load();
    onLibraryChange?.();
    onToast?.(
      res.already_exists
        ? t('alreadyInPlaylist', { title: track.title })
        : t('addedToPlaylist', { title: track.title, name: playlist.name })
    );
  };

  const inPlaylistIds = new Set(tracks.map((tr) => Number(tr.id)));
  const suggestions = allTracks.filter((tr) => !inPlaylistIds.has(Number(tr.id)));

  return (
    <div className="pb-12">
      {/* Hero Banner */}
      <div
        className="flex flex-col gap-6 px-6 pb-7 pt-8 sm:flex-row sm:items-end"
        style={{
          background: `linear-gradient(180deg, ${playlist.accent_color || '#1b4332'} 0%, rgba(18,18,18,0.85) 100%)`,
        }}
      >
        <img
          src={playlist.cover_url || '/media/covers/playlist-1.svg'}
          alt={playlist.name}
          className="h-44 w-44 shrink-0 rounded-xl object-cover shadow-2xl shadow-black/60 sm:h-52 sm:w-52"
        />
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold uppercase tracking-wider text-white/80">
            {t('playlistWord')}
          </p>
          {editing ? (
            <form onSubmit={saveEdit} className="mt-2 space-y-2 max-w-md">
              <input
                value={nameDraft}
                onChange={(e) => setNameDraft(e.target.value)}
                required
                className="w-full rounded-lg bg-black/40 px-3 py-1.5 text-2xl font-extrabold text-white outline-none ring-1 ring-white/20 focus:ring-accent"
              />
              <input
                value={descDraft}
                onChange={(e) => setDescDraft(e.target.value)}
                placeholder={t('descriptionPlaceholder')}
                className="w-full rounded-lg bg-black/40 px-3 py-1.5 text-sm text-neutral-200 outline-none ring-1 ring-white/20 focus:ring-accent"
              />
              <div className="flex gap-2">
                <button
                  type="submit"
                  className="flex items-center gap-1 rounded-full bg-accent px-4 py-1 text-xs font-bold text-black"
                >
                  <Check className="h-3.5 w-3.5" /> {t('save')}
                </button>
                <button
                  type="button"
                  onClick={() => setEditing(false)}
                  className="rounded-full bg-white/10 px-4 py-1 text-xs font-semibold text-white"
                >
                  {t('cancel')}
                </button>
              </div>
            </form>
          ) : (
            <>
              <h1 className="mt-1 text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
                {playlist.name}
              </h1>
              {playlist.description && (
                <p className="mt-2 max-w-2xl text-sm text-white/80">{playlist.description}</p>
              )}
              <p className="mt-3 text-xs font-semibold text-white/75">
                {playlist.owner_name} • {t('songsCount', { count: tracks.length })}
              </p>
            </>
          )}
        </div>
      </div>

      {/* Action Bar */}
      <div className="flex flex-wrap items-center gap-3 px-6 py-5">
        <button
          disabled={!tracks.length}
          onClick={() => {
            setShuffle(false);
            playTrack(tracks[0], tracks);
          }}
          className="flex h-12 w-12 items-center justify-center rounded-full bg-accent text-black shadow-lg transition hover:scale-105 hover:bg-accent-bright disabled:opacity-40"
        >
          <Play className="h-5 w-5 translate-x-[1px] fill-current" />
        </button>
        <button
          disabled={!tracks.length}
          onClick={() => {
            setShuffle(true);
            playTrack(tracks[Math.floor(Math.random() * tracks.length)], tracks);
          }}
          title={t('shuffle')}
          className="flex h-10 w-10 items-center justify-center rounded-full text-neutral-300 transition hover:bg-white/10 hover:text-white disabled:opacity-40"
        >
          <Shuffle className="h-5 w-5" />
        </button>
        <button
          onClick={() => setShowAdd((s) => !s)}
          className="flex items-center gap-1.5 rounded-full border border-white/15 px-4 py-1.5 text-xs font-bold text-white transition hover:border-white/40"
        >
          <Plus className="h-4 w-4" />
          {t('addSongs')}
        </button>
        <button
          onClick={() => setEditing(true)}
          className="flex items-center gap-1.5 rounded-full border border-white/15 px-3.5 py-1.5 text-xs font-semibold text-neutral-200 transition hover:border-white/40 hover:text-white"
        >
          <Edit3 className="h-3.5 w-3.5" />
          {t('edit')}
        </button>
        <button
          onClick={handleDelete}
          className="ml-auto flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold text-neutral-400 transition hover:bg-red-500/15 hover:text-red-400"
        >
          <Trash2 className="h-3.5 w-3.5" />
          {t('deletePlaylist')}
        </button>
      </div>

      {/* Track list */}
      <div className="px-6">
        <TrackList
          tracks={tracks}
          playlists={playlists}
          onNavigate={onNavigate}
          onAddToPlaylist={onAddToPlaylist}
          onRemoveFromPlaylist={handleRemoveTrack}
        />

        {showAdd && (
          <div className="mt-8 rounded-xl border border-white/10 bg-obsidian-800/80 p-5">
            <h3 className="mb-3 text-base font-bold text-white">
              {t('addSongsTo', { name: playlist.name })}
            </h3>
            {suggestions.length === 0 ? (
              <p className="text-xs text-neutral-400">{t('allTracksAdded')}</p>
            ) : (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {suggestions.map((tr) => (
                  <div
                    key={tr.id}
                    className="flex items-center justify-between gap-3 rounded-lg bg-obsidian-750 p-2"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <img src={tr.cover_url} alt={tr.title} className="h-10 w-10 rounded object-cover" />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-white">{tr.title}</p>
                        <p className="truncate text-xs text-neutral-400">{tr.artist_name}</p>
                      </div>
                    </div>
                    <button
                      onClick={() => handleAddTrack(tr)}
                      className="shrink-0 rounded-full border border-white/25 px-3 py-1 text-xs font-bold text-white transition hover:border-accent hover:bg-accent hover:text-black"
                    >
                      {t('addBtn')}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export function LikedPage({ onNavigate, playlists, onAddToPlaylist, refreshKey }) {
  const { t } = useLanguage();
  const [tracks, setTracks] = useState([]);
  const { playTrack, setShuffle } = usePlayer();

  useEffect(() => {
    api
      .likes()
      .then((d) => setTracks(d.tracks || []))
      .catch(() => {});
  }, [refreshKey]);

  return (
    <div className="pb-12">
      <div className="flex flex-col gap-6 bg-gradient-to-b from-indigo-700 via-violet-900/80 to-obsidian-850 px-6 pb-7 pt-8 sm:flex-row sm:items-end">
        <div className="flex h-44 w-44 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 via-violet-500 to-teal-200 shadow-2xl sm:h-52 sm:w-52">
          <Heart className="h-20 w-20 fill-white text-white" />
        </div>
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-white/80">
            {t('playlistWord')}
          </p>
          <h1 className="mt-1 text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
            {t('likedSongs')}
          </h1>
          <p className="mt-3 text-xs font-semibold text-white/75">
            {t('savedSongsCount', { count: tracks.length })}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-3 px-6 py-5">
        <button
          disabled={!tracks.length}
          onClick={() => {
            setShuffle(false);
            playTrack(tracks[0], tracks);
          }}
          className="flex h-12 w-12 items-center justify-center rounded-full bg-accent text-black shadow-lg transition hover:scale-105 hover:bg-accent-bright disabled:opacity-40"
        >
          <Play className="h-5 w-5 translate-x-[1px] fill-current" />
        </button>
        <button
          disabled={!tracks.length}
          onClick={() => {
            setShuffle(true);
            playTrack(tracks[Math.floor(Math.random() * tracks.length)], tracks);
          }}
          className="flex h-10 w-10 items-center justify-center rounded-full text-neutral-300 transition hover:bg-white/10 hover:text-white disabled:opacity-40"
        >
          <Shuffle className="h-5 w-5" />
        </button>
      </div>

      <div className="px-6">
        <TrackList
          tracks={tracks}
          playlists={playlists}
          onNavigate={onNavigate}
          onAddToPlaylist={onAddToPlaylist}
        />
      </div>
    </div>
  );
}

export function AlbumPage({ id, onNavigate, playlists, onAddToPlaylist }) {
  const { t } = useLanguage();
  const [album, setAlbum] = useState(null);
  const [tracks, setTracks] = useState([]);
  const { playTrack } = usePlayer();

  useEffect(() => {
    api
      .album(id)
      .then((d) => {
        setAlbum(d.album);
        setTracks(d.tracks || []);
      })
      .catch(() => {});
  }, [id]);

  if (!album) return <div className="p-6 text-sm text-neutral-400">{t('loadingAlbum')}</div>;

  return (
    <div className="pb-12">
      <div
        className="flex flex-col gap-6 px-6 pb-7 pt-8 sm:flex-row sm:items-end"
        style={{
          background: `linear-gradient(180deg, ${album.accent_color || '#1f2937'} 0%, rgba(18,18,18,0.9) 100%)`,
        }}
      >
        <img
          src={album.cover_url}
          alt={album.title}
          className="h-44 w-44 shrink-0 rounded-xl object-cover shadow-2xl sm:h-52 sm:w-52"
        />
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-white/80">
            {t('albumWord')}
          </p>
          <h1 className="mt-1 text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
            {album.title}
          </h1>
          <p className="mt-3 flex items-center gap-2 text-xs font-semibold text-white/85">
            <button
              onClick={() => onNavigate({ page: 'artist', id: album.artist_id })}
              className="hover:underline"
            >
              {album.artist_name}
            </button>
            • {album.release_year} • {album.genre} • {t('songsCount', { count: tracks.length })}
          </p>
        </div>
      </div>

      <div className="px-6 py-5">
        <button
          disabled={!tracks.length}
          onClick={() => playTrack(tracks[0], tracks)}
          className="flex h-12 w-12 items-center justify-center rounded-full bg-accent text-black shadow-lg transition hover:scale-105 hover:bg-accent-bright disabled:opacity-40"
        >
          <Play className="h-5 w-5 translate-x-[1px] fill-current" />
        </button>
      </div>

      <div className="px-6">
        <TrackList
          tracks={tracks}
          playlists={playlists}
          onNavigate={onNavigate}
          onAddToPlaylist={onAddToPlaylist}
          showAlbum={false}
        />
      </div>
    </div>
  );
}

export function ArtistPage({ id, onNavigate, playlists, onAddToPlaylist, onLibraryChange, onToast }) {
  const { t, formatNum } = useLanguage();
  const [artist, setArtist] = useState(null);
  const [tracks, setTracks] = useState([]);
  const [albums, setAlbums] = useState([]);
  const { playTrack } = usePlayer();

  useEffect(() => {
    api
      .artist(id)
      .then((d) => {
        setArtist(d.artist);
        setTracks(d.tracks || []);
        setAlbums(d.albums || []);
      })
      .catch(() => {});
  }, [id]);

  if (!artist) return <div className="p-6 text-sm text-neutral-400">{t('loadingArtist')}</div>;

  const toggleFollow = async () => {
    if (artist.is_followed) {
      await api.unfollowArtist(artist.id);
      setArtist((a) => ({ ...a, is_followed: false }));
      onToast?.(t('unfollowedToast', { name: artist.name }));
    } else {
      await api.followArtist(artist.id);
      setArtist((a) => ({ ...a, is_followed: true }));
      onToast?.(t('followedToast', { name: artist.name }));
    }
    onLibraryChange?.();
  };

  return (
    <div className="pb-12">
      <div
        className="flex flex-col gap-6 px-6 pb-8 pt-10 sm:flex-row sm:items-end"
        style={{
          background: `linear-gradient(180deg, ${artist.banner_color || '#1f4e3d'} 0%, rgba(18,18,18,0.92) 100%)`,
        }}
      >
        <img
          src={artist.avatar_url}
          alt={artist.name}
          className="h-44 w-44 shrink-0 rounded-full object-cover shadow-2xl"
        />
        <div>
          {Boolean(artist.verified) && (
            <div className="mb-1 flex items-center gap-1.5 text-xs font-bold text-sky-400">
              <BadgeCheck className="h-4 w-4" /> {t('verifiedArtist')}
            </div>
          )}
          <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-6xl">
            {artist.name}
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-white/80">{artist.bio}</p>
          <p className="mt-2 text-xs font-semibold text-white/75">
            {t('monthlyListeners', { count: formatNum(artist.monthly_listeners) })}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-4 px-6 py-5">
        <button
          disabled={!tracks.length}
          onClick={() => playTrack(tracks[0], tracks)}
          className="flex h-12 w-12 items-center justify-center rounded-full bg-accent text-black shadow-lg transition hover:scale-105 hover:bg-accent-bright"
        >
          <Play className="h-5 w-5 translate-x-[1px] fill-current" />
        </button>
        <button
          onClick={toggleFollow}
          className={`rounded-full px-5 py-1.5 text-xs font-bold transition ${
            artist.is_followed
              ? 'border border-accent bg-accent/15 text-accent'
              : 'border border-white/30 text-white hover:border-white'
          }`}
        >
          {artist.is_followed ? t('following') : t('follow')}
        </button>
      </div>

      <div className="space-y-8 px-6">
        <section>
          <h2 className="mb-3 text-xl font-bold text-white">{t('popularTracks')}</h2>
          <TrackList
            tracks={tracks}
            playlists={playlists}
            onNavigate={onNavigate}
            onAddToPlaylist={onAddToPlaylist}
          />
        </section>

        {albums.length > 0 && (
          <section>
            <h2 className="mb-3 text-xl font-bold text-white">{t('discography')}</h2>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-6">
              {albums.map((al) => (
                <div
                  key={al.id}
                  onClick={() => onNavigate({ page: 'album', id: al.id })}
                  className="cursor-pointer rounded-xl bg-obsidian-800 p-3.5 transition hover:bg-obsidian-700"
                >
                  <img
                    src={al.cover_url}
                    alt={al.title}
                    className="mb-2.5 aspect-square w-full rounded-lg object-cover"
                  />
                  <p className="truncate text-sm font-bold text-white">{al.title}</p>
                  <p className="text-xs text-neutral-400">
                    {al.release_year} • {al.genre}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
