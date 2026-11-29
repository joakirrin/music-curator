// src/components/PlaylistBadges.tsx
/**
 * Playlist platform UI (roadmap 1.4b part 2a)
 * - PlaylistStatusBadges: where the playlist lives (Spotify / YouTube / only in Fonea)
 * - PlaylistBadges: the two export actions shown on the playlist detail
 */

import { Youtube } from 'lucide-react';
import type { Playlist } from '@/types/playlist';
import { getPlaylistStatus } from '@/utils/playlistView';
import { SpotifyMark } from './FoneaSheet';
import { sheetBtn } from './sheetStyles';

const badge = 'inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-xs font-bold';

export function PlaylistStatusBadges({ playlist }: { playlist: Playlist }) {
  const { spotify, youtube } = getPlaylistStatus(playlist);

  if (!spotify && !youtube) {
    return <span className={`${badge} bg-fonea-paper text-fonea-ink-2`}>Only in Fonea</span>;
  }

  return (
    <span className="inline-flex flex-wrap gap-1.5">
      {spotify && (
        <span className={`${badge} bg-fonea-teal-tint text-fonea-teal`}>
          <SpotifyMark className="w-3 h-3" />
          On Spotify
        </span>
      )}
      {youtube && (
        <span className={`${badge} bg-fonea-magenta-tint text-fonea-magenta`}>
          <Youtube className="w-3 h-3" aria-hidden="true" />
          On YouTube
        </span>
      )}
    </span>
  );
}

interface PlaylistBadgesProps {
  playlist: Playlist;
  onSpotifyClick?: () => void;
  onYouTubeClick?: () => void;
}

export function PlaylistBadges({ playlist, onSpotifyClick, onYouTubeClick }: PlaylistBadgesProps) {
  const { spotify, youtube } = getPlaylistStatus(playlist);
  const action = 'min-h-[44px] flex-1 rounded-[10px] px-3 text-sm font-bold inline-flex items-center justify-center gap-1.5';

  return (
    <div className="flex flex-wrap gap-2">
      <button
        type="button"
        onClick={onSpotifyClick}
        className={`${action} ${sheetBtn.sun}`}
        title={spotify ? 'Update on Spotify' : 'Export to Spotify'}
      >
        <SpotifyMark className="w-4 h-4" />
        {spotify ? 'Update on Spotify' : 'Export to Spotify'}
      </button>
      <button
        type="button"
        onClick={onYouTubeClick}
        className={`${action} ${sheetBtn.line}`}
        title={youtube ? 'Update on YouTube' : 'Export to YouTube'}
      >
        <Youtube className="w-4 h-4 text-fonea-magenta" aria-hidden="true" />
        {youtube ? 'Update on YouTube' : 'Export to YouTube'}
      </button>
    </div>
  );
}
