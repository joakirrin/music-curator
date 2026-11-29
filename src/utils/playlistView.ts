// Pure helpers for how playlists are shown (roadmap 1.4b part 2a)
import type { Playlist } from '@/types/playlist';
import type { Song } from '@/types/song';

/** Total length as "1h 5m", "12m" or "<1m"; null when no song has a duration. */
export function formatPlaylistDuration(songs: Song[]): string | null {
  const totalSeconds = songs.reduce((acc, song) => {
    if (song.durationMs) return acc + Math.floor(song.durationMs / 1000);
    if (song.duration) return acc + song.duration;
    return acc;
  }, 0);

  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);

  if (hours > 0) return `${hours}h ${minutes}m`;
  if (minutes > 0) return `${minutes}m`;
  if (totalSeconds > 0) return '<1m';
  return null;
}

/** Where a playlist lives outside Fonea. */
export function getPlaylistStatus(playlist: Playlist): { spotify: boolean; youtube: boolean } {
  return {
    spotify: !!playlist.spotifyUrl,
    youtube: !!playlist.platformPlaylists?.youtube?.id,
  };
}

/** Album art URLs for the 2x2 cover; a missing cover is undefined so the UI draws a tile. */
export function getMosaicCovers(songs: Song[]): (string | undefined)[] {
  return Array.from({ length: 4 }, (_, i) => songs[i]?.albumArtUrl || undefined);
}

/** "12 songs", "1 song" */
export function songCountLabel(count: number): string {
  return `${count} song${count === 1 ? '' : 's'}`;
}
