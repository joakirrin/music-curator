// src/components/AddToPlaylistModal.tsx
// Add or remove one song from playlists. Restyled in roadmap 1.4b part 2a; behavior unchanged.
import { Check, Plus } from 'lucide-react';
import type { Playlist } from '@/types/playlist';
import { songCountLabel } from '@/utils/playlistView';
import { FoneaSheet } from './FoneaSheet';
import { sheetBtn } from './sheetStyles';
import { PlaylistMosaic } from './PlaylistMosaic';

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  songId: string;
  playlists: Playlist[];
  onTogglePlaylist: (playlistId: string, add: boolean) => void;
  onCreateNewPlaylist: () => void;
};

export const AddToPlaylistModal = ({
  open,
  onOpenChange,
  songId,
  playlists,
  onTogglePlaylist,
  onCreateNewPlaylist,
}: Props) => {
  const songInPlaylistIds = new Set(
    playlists.filter((p) => p.songs.some((s) => s.id === songId)).map((p) => p.id)
  );

  const handleToggle = (playlistId: string) => {
    onTogglePlaylist(playlistId, !songInPlaylistIds.has(playlistId));
  };

  const handleCreateNew = () => {
    onOpenChange(false);
    onCreateNewPlaylist();
  };

  if (!open) return null;

  return (
    <FoneaSheet
      z="z-50"
      title="Add to playlist"
      onClose={() => onOpenChange(false)}
      footer={
        <button type="button" onClick={() => onOpenChange(false)} className={`${sheetBtn.base} ${sheetBtn.ink}`}>
          Done
        </button>
      }
    >
      <p className="text-[15px] text-fonea-ink-2 mb-3">
        {songInPlaylistIds.size > 0
          ? `In ${songInPlaylistIds.size} playlist${songInPlaylistIds.size === 1 ? '' : 's'}. Tap to add or remove. Changes save right away.`
          : 'Tap to add or remove. Changes save right away.'}
      </p>

      {playlists.length > 0 && (
        <div className="rounded-xl border-[1.5px] border-fonea-rule mb-4 divide-y-[1.5px] divide-fonea-paper">
          {playlists.map((playlist) => {
            const isIn = songInPlaylistIds.has(playlist.id);
            return (
              <button
                key={playlist.id}
                type="button"
                onClick={() => handleToggle(playlist.id)}
                className="w-full min-h-[56px] flex items-center gap-3 px-2.5 py-2 text-left"
                aria-pressed={isIn}
              >
                <PlaylistMosaic songs={playlist.songs} className="w-9 h-9" />
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold truncate">{playlist.name}</span>
                  <span className="block text-[13px] text-fonea-ink-2 tabular-nums">
                    {songCountLabel(playlist.songs.length)}
                    {playlist.isPublic ? ' · Public' : ' · Private'}
                  </span>
                </span>
                <span
                  className={`w-6 h-6 rounded-md grid place-items-center flex-none ${
                    isIn ? 'bg-fonea-teal text-white' : 'border-2 border-fonea-rule'
                  }`}
                  aria-hidden="true"
                >
                  {isIn && <Check className="h-4 w-4" />}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {playlists.length === 0 && <p className="text-sm text-fonea-ink-2 mb-4">No playlists yet.</p>}

      <button type="button" onClick={handleCreateNew} className={`${sheetBtn.base} ${sheetBtn.line}`}>
        <Plus className="h-5 w-5" aria-hidden="true" />
        {playlists.length === 0 ? 'Create your first playlist' : 'New playlist'}
      </button>
    </FoneaSheet>
  );
};
