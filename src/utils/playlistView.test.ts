import { describe, it, expect } from 'vitest';
import type { Playlist } from '@/types/playlist';
import type { Song } from '@/types/song';
import { formatPlaylistDuration, getMosaicCovers, getPlaylistStatus, songCountLabel } from './playlistView';

const song = (extra: Partial<Song> = {}) => ({ id: 'a', title: 't', artist: 'x', ...extra }) as Song;
const playlist = (extra: Partial<Playlist> = {}) =>
  ({ id: 'p', name: 'P', songs: [], synced: false, createdAt: '', updatedAt: '', isPublic: false, ...extra }) as Playlist;

describe('formatPlaylistDuration', () => {
  it('returns null when no song has a duration', () => {
    expect(formatPlaylistDuration([song()])).toBeNull();
  });
  it('prefers durationMs and falls back to duration seconds', () => {
    expect(formatPlaylistDuration([song({ durationMs: 180000 }), song({ duration: 120 })])).toBe('5m');
  });
  it('shows hours and minutes', () => {
    expect(formatPlaylistDuration([song({ duration: 3900 })])).toBe('1h 5m');
  });
  it('shows <1m for very short totals', () => {
    expect(formatPlaylistDuration([song({ duration: 30 })])).toBe('<1m');
  });
});

describe('getPlaylistStatus', () => {
  it('is local by default', () => {
    expect(getPlaylistStatus(playlist())).toEqual({ spotify: false, youtube: false });
  });
  it('detects Spotify, YouTube and both', () => {
    const yt = { youtube: { id: 'y', url: 'u', synced: true } };
    expect(getPlaylistStatus(playlist({ spotifyUrl: 'https://s' }))).toEqual({ spotify: true, youtube: false });
    expect(getPlaylistStatus(playlist({ platformPlaylists: yt }))).toEqual({ spotify: false, youtube: true });
    expect(getPlaylistStatus(playlist({ spotifyUrl: 'https://s', platformPlaylists: yt }))).toEqual({
      spotify: true,
      youtube: true,
    });
  });
});

describe('getMosaicCovers', () => {
  it('always returns 4 slots', () => {
    expect(getMosaicCovers([])).toEqual([undefined, undefined, undefined, undefined]);
  });
  it('uses the first four album arts', () => {
    const songs = ['1', '2', '3', '4', '5'].map((n) => song({ albumArtUrl: n }));
    expect(getMosaicCovers(songs)).toEqual(['1', '2', '3', '4']);
  });
});

describe('songCountLabel', () => {
  it('pluralises', () => {
    expect(songCountLabel(1)).toBe('1 song');
    expect(songCountLabel(0)).toBe('0 songs');
    expect(songCountLabel(12)).toBe('12 songs');
  });
});
