import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { api } from '../lib/api';
import { useLanguage } from './LanguageContext';

const PlayerContext = createContext(null);

export function PlayerProvider({ children, onLibraryChange, onToast }) {
  const { t } = useLanguage();
  const audioRef = useRef(null);
  const audioCtxRef = useRef(null);
  const analyserRef = useRef(null);
  const sourceRef = useRef(null);

  const [queue, setQueue] = useState([]);
  const [queueIndex, setQueueIndex] = useState(-1);
  const [currentTrack, setCurrentTrack] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolumeState] = useState(() => {
    const raw = localStorage.getItem('sonora_volume');
    if (raw === null || raw === '') return 0.78;
    const saved = Number(raw);
    return Number.isFinite(saved) && saved >= 0 && saved <= 1 ? saved : 0.78;
  });
  const [isMuted, setIsMuted] = useState(false);
  const [shuffle, setShuffle] = useState(false);
  const [repeatMode, setRepeatMode] = useState('off'); // 'off' | 'all' | 'one'
  const [likedIds, setLikedIds] = useState(new Set());
  const [rightPanel, setRightPanel] = useState('now'); // null | 'now' | 'queue'

  const ensureAudioGraph = useCallback(() => {
    if (!audioRef.current || audioCtxRef.current) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 128;
      analyser.smoothingTimeConstant = 0.82;
      const source = ctx.createMediaElementSource(audioRef.current);
      source.connect(analyser);
      analyser.connect(ctx.destination);
      audioCtxRef.current = ctx;
      analyserRef.current = analyser;
      sourceRef.current = source;
    } catch {
      // Visualizer fallback gracefully if Web Audio fails
    }
  }, []);

  const syncLikedIds = useCallback(async () => {
    try {
      const data = await api.likes();
      setLikedIds(new Set(data.tracks.map((t) => Number(t.id))));
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    syncLikedIds();
  }, [syncLikedIds]);

  const playTrackInternal = useCallback(
    async (track, nextQueue = null, index = 0) => {
      if (!track) return;
      if (nextQueue) {
        setQueue(nextQueue);
        setQueueIndex(index);
      }
      setCurrentTrack(track);
      setCurrentTime(0);
      setDuration(track.duration_sec || 0);

      const audio = audioRef.current;
      if (!audio) return;
      audio.src = track.audio_url;
      audio.volume = isMuted ? 0 : volume;
      ensureAudioGraph();
      if (audioCtxRef.current?.state === 'suspended') {
        audioCtxRef.current.resume().catch(() => {});
      }
      try {
        await audio.play();
        setIsPlaying(true);
      } catch {
        setIsPlaying(false);
      }

      api.recordPlay(track.id).catch(() => {});
    },
    [ensureAudioGraph, isMuted, volume]
  );

  const playTrack = useCallback(
    (track, list = null) => {
      if (list && list.length) {
        const idx = list.findIndex((t) => Number(t.id) === Number(track.id));
        playTrackInternal(track, list, idx >= 0 ? idx : 0);
      } else {
        playTrackInternal(track, [track], 0);
      }
    },
    [playTrackInternal]
  );

  const togglePlay = useCallback(async () => {
    const audio = audioRef.current;
    if (!audio || !currentTrack) return;
    ensureAudioGraph();
    if (audioCtxRef.current?.state === 'suspended') {
      audioCtxRef.current.resume().catch(() => {});
    }
    if (audio.paused) {
      try {
        await audio.play();
        setIsPlaying(true);
      } catch {
        setIsPlaying(false);
      }
    } else {
      audio.pause();
      setIsPlaying(false);
    }
  }, [currentTrack, ensureAudioGraph]);

  const playNext = useCallback(() => {
    if (!queue.length) return;
    if (repeatMode === 'one' && currentTrack) {
      const audio = audioRef.current;
      if (audio) {
        audio.currentTime = 0;
        audio.play().catch(() => {});
      }
      return;
    }

    let nextIdx = queueIndex + 1;
    if (shuffle && queue.length > 1) {
      do {
        nextIdx = Math.floor(Math.random() * queue.length);
      } while (nextIdx === queueIndex);
    } else if (nextIdx >= queue.length) {
      if (repeatMode === 'all') nextIdx = 0;
      else {
        setIsPlaying(false);
        return;
      }
    }
    setQueueIndex(nextIdx);
    playTrackInternal(queue[nextIdx], null, nextIdx);
  }, [currentTrack, playTrackInternal, queue, queueIndex, repeatMode, shuffle]);

  const playPrev = useCallback(() => {
    const audio = audioRef.current;
    if (audio && audio.currentTime > 3) {
      audio.currentTime = 0;
      setCurrentTime(0);
      return;
    }
    if (!queue.length) return;
    const prevIdx = queueIndex > 0 ? queueIndex - 1 : queue.length - 1;
    setQueueIndex(prevIdx);
    playTrackInternal(queue[prevIdx], null, prevIdx);
  }, [playTrackInternal, queue, queueIndex]);

  const seek = useCallback((sec) => {
    const audio = audioRef.current;
    if (!audio || !Number.isFinite(sec)) return;
    const clamped = Math.max(0, Math.min(audio.duration || sec, sec));
    audio.currentTime = clamped;
    setCurrentTime(clamped);
  }, []);

  const setVolume = useCallback((val) => {
    const clamped = Math.max(0, Math.min(1, val));
    setVolumeState(clamped);
    setIsMuted(clamped === 0);
    localStorage.setItem('sonora_volume', String(clamped));
    if (audioRef.current) audioRef.current.volume = clamped;
  }, []);

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      if (audioRef.current) audioRef.current.volume = next ? 0 : volume;
      return next;
    });
  }, [volume]);

  const cycleRepeat = useCallback(() => {
    setRepeatMode((prev) => (prev === 'off' ? 'all' : prev === 'all' ? 'one' : 'off'));
  }, []);

  const addToQueue = useCallback(
    (track) => {
      setQueue((prev) => {
        if (!prev.length) {
          playTrackInternal(track, [track], 0);
          return [track];
        }
        return [...prev, track];
      });
      onToast?.(t('addedToQueueToast', { title: track.title }));
    },
    [onToast, playTrackInternal, t]
  );

  const removeFromQueue = useCallback(
    (idx) => {
      setQueue((prev) => {
        if (idx === queueIndex) return prev;
        const copy = prev.filter((_, i) => i !== idx);
        if (idx < queueIndex) setQueueIndex((q) => Math.max(0, q - 1));
        return copy;
      });
    },
    [queueIndex]
  );

  const toggleLike = useCallback(
    async (track) => {
      if (!track) return false;
      const id = Number(track.id);
      const wasLiked = likedIds.has(id);
      try {
        if (wasLiked) {
          await api.unlikeTrack(id);
          setLikedIds((prev) => {
            const next = new Set(prev);
            next.delete(id);
            return next;
          });
          onToast?.(t('removedLikeToast'));
        } else {
          await api.likeTrack(id);
          setLikedIds((prev) => new Set(prev).add(id));
          onToast?.(t('addedLikeToast'));
        }
        onLibraryChange?.();
        return !wasLiked;
      } catch (err) {
        onToast?.(err.message || t('likeErrorToast'), 'error');
        return wasLiked;
      }
    },
    [likedIds, onLibraryChange, onToast, t]
  );

  const isLiked = useCallback((trackId) => likedIds.has(Number(trackId)), [likedIds]);

  // Keep audio element synced
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = isMuted ? 0 : volume;
  }, [isMuted, volume]);

  // Global keyboard shortcuts
  useEffect(() => {
    const handler = (e) => {
      const tag = e.target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || e.target?.isContentEditable) {
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        togglePlay();
      } else if (e.key === 'm' || e.key === 'M') {
        toggleMute();
      } else if (e.key === 'ArrowRight' && currentTrack) {
        seek(currentTime + 5);
      } else if (e.key === 'ArrowLeft' && currentTrack) {
        seek(currentTime - 5);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [currentTime, currentTrack, seek, toggleMute, togglePlay]);

  return (
    <PlayerContext.Provider
      value={{
        audioRef,
        analyserRef,
        queue,
        queueIndex,
        currentTrack,
        isPlaying,
        currentTime,
        duration,
        volume,
        isMuted,
        shuffle,
        repeatMode,
        rightPanel,
        setRightPanel,
        setShuffle,
        cycleRepeat,
        playTrack,
        togglePlay,
        playNext,
        playPrev,
        seek,
        setVolume,
        toggleMute,
        addToQueue,
        removeFromQueue,
        toggleLike,
        isLiked,
        syncLikedIds,
      }}
    >
      {children}
      <audio
        ref={audioRef}
        crossOrigin="anonymous"
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || currentTrack?.duration_sec || 0)}
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        onEnded={playNext}
        className="hidden"
      />
    </PlayerContext.Provider>
  );
}

export function usePlayer() {
  return useContext(PlayerContext);
}
