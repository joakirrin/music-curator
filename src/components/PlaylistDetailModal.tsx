// src/components/PlaylistDetailModal.tsx
/**
 * Playlist detail: songs, export actions and playlist options.
 * Restyled in roadmap 1.4b part 2a (design A "Entrada"); behavior unchanged except
 * that "Delete playlist" now lives in the options menu, as in the design.
 */

import { useState } from 'react';
import { Check, MoreVertical, Music, Trash2 } from 'lucide-react';
import { ExportYouTubeModal } from './ExportYouTubeModal';
import { PlaylistBadges, PlaylistStatusBadges } from './PlaylistBadges';
import { FoneaSheet, SpotifyMark } from './FoneaSheet';
import { PlaylistMosaic } from './PlaylistMosaic';
import { formatPlaylistDuration, songCountLabel } from '@/utils/playlistView';
import type { Playlist } from '@/types/playlist';

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  playlist: Playlist | null;
  onRemoveSong: (playlistId: string, songId: string) => void;
  onPlaylistUpdate: (playlist: Playlist) => void;
  onSpotifyExport?: () => void; // Callback to export to Spotify
  onDeletePlaylist?: (playlist: Playlist) => void;
};

const formatDuration = (seconds?: number) => {
  if (!seconds) return null;
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
};

export const PlaylistDetailModal = ({
  open,
  onOpenChange,
  playlist,
  onRemoveSong,
  onPlaylistUpdate,
  onSpotifyExport,
  onDeletePlaylist,
}: Props) => {
  const [isExportYouTubeModalOpen, setIsExportYouTubeModalOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const handleRemove = (songId: string) => {
    if (!playlist) return;

    const song = playlist.songs.find((s) => s.id === songId);
    const songName = song ? `"${song.title}" by ${song.artist}` : 'this song';

    if (
      window.confirm(`Remove ${songName} from "${playlist.name}"?\n\n` + `The song will stay in your library.`)
    ) {
      onRemoveSong(playlist.id, songId);
    }
  };

  if (!open || !playlist) return null;

  const totalDuration = formatPlaylistDuration(playlist.songs);
  const songCount = playlist.songs.length;
  const hasAnySongs = songCount > 0;
  const spotifyUrl = playlist.spotifyUrl;
  const youtubeUrl = playlist.platformPlaylists?.youtube?.url;
  const menuItem = 'w-full min-h-[44px] flex items-center gap-2.5 px-2.5 rounded-lg text-left text-[15px] font-semibold hover:bg-fonea-paper';

  return (
    <>
      <FoneaSheet
        size="lg"
        title={
          <span className="flex items-center gap-3">
            <PlaylistMosaic songs={playlist.songs} className="w-14 h-14" />
            <span className="min-w-0">
              <span className="block truncate">{playlist.name}</span>
              <span className="block text-[13px] font-normal tracking-normal text-fonea-ink-2 tabular-nums">
                {songCountLabel(songCount)}
                {totalDuration ? ` · ${totalDuration}` : ''}
                {playlist.isPublic ? ' · Public' : ' · Private'}
              </span>
            </span>
          </span>
        }
        onClose={() => onOpenChange(false)}
        dismissible={!isExportYouTubeModalOpen}
      >
        {playlist.description && (
          <p className="text-[15px] text-fonea-ink-2 line-clamp-2 mb-2">{playlist.description}</p>
        )}

        <div className="mb-3">
          <PlaylistStatusBadges playlist={playlist} />
        </div>

        {hasAnySongs && (
          <div className="flex items-start gap-2 mb-4">
            <div className="flex-1">
              <PlaylistBadges
                playlist={playlist}
                onSpotifyClick={onSpotifyExport}
                onYouTubeClick={() => setIsExportYouTubeModalOpen(true)}
              />
            </div>
            <div className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((v) => !v)}
                aria-expanded={menuOpen}
                aria-haspopup="menu"
                aria-label="Playlist options"
                className="w-11 h-11 grid place-items-center rounded-[10px] border-[1.5px] border-fonea-rule bg-white"
              >
                <MoreVertical className="h-5 w-5" aria-hidden="true" />
              </button>
              {menuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 top-12 z-10 w-56 rounded-xl bg-white p-1.5 shadow-[0_16px_32px_-12px_rgba(27,31,59,0.45),0_0_0_1px_#d5d9e4]"
                >
                  {spotifyUrl && (
                    <a role="menuitem" href={spotifyUrl} target="_blank" rel="noopener noreferrer" className={menuItem}>
                      <SpotifyMark className="h-[18px] w-[18px] text-fonea-ink-2" />
                      Open in Spotify
                    </a>
                  )}
                  {youtubeUrl && (
                    <a role="menuitem" href={youtubeUrl} target="_blank" rel="noopener noreferrer" className={menuItem}>
                      <Music className="h-[18px] w-[18px] text-fonea-ink-2" aria-hidden="true" />
                      Open on YouTube
                    </a>
                  )}
                  {onDeletePlaylist && (
                    <>
                      {(spotifyUrl || youtubeUrl) && <hr className="my-1.5 mx-1 border-fonea-rule" />}
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setMenuOpen(false);
                          onDeletePlaylist(playlist);
                        }}
                        className={`${menuItem} text-fonea-magenta`}
                      >
                        <Trash2 className="h-[18px] w-[18px]" aria-hidden="true" />
                        Delete playlist
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {!hasAnySongs ? (
          <div className="py-10 text-center">
            <p className="font-bold mb-1">This playlist is empty</p>
            <p className="text-sm text-fonea-ink-2">
              Add songs from your library with "Add to playlist" in a song's details.
            </p>
            {onDeletePlaylist && (
              <button
                type="button"
                onClick={() => onDeletePlaylist(playlist)}
                className="mt-4 min-h-[44px] inline-flex items-center gap-1.5 font-bold text-fonea-magenta"
              >
                <Trash2 className="h-[18px] w-[18px]" aria-hidden="true" />
                Delete playlist
              </button>
            )}
          </div>
        ) : (
          <ul className="space-y-2">
            {playlist.songs.map((song) => (
              <li
                key={song.id}
                className="flex items-center gap-3 rounded-[10px] bg-white p-2.5 shadow-[0_1px_2px_rgba(27,31,59,0.12)] border border-fonea-rule"
              >
                {song.albumArtUrl ? (
                  <img src={song.albumArtUrl} alt="" className="w-[52px] h-[52px] rounded-md object-cover flex-none" />
                ) : (
                  <span className="w-[52px] h-[52px] rounded-md bg-fonea-paper grid place-items-center flex-none">
                    <Music className="h-5 w-5 text-fonea-ink-2" aria-hidden="true" />
                  </span>
                )}

                <div className="min-w-0 flex-1">
                  <h3 className="font-bold leading-tight truncate">{song.title}</h3>
                  <p className="text-sm text-fonea-ink-2 truncate">
                    {song.artist}
                    {song.album ? ` · ${song.album}` : ''}
                  </p>
                  <p className="flex items-center gap-2 text-xs text-fonea-ink-2 tabular-nums">
                    {song.verificationStatus === 'verified' && (
                      <span className="inline-flex items-center gap-1 font-semibold text-fonea-teal">
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        Verified
                      </span>
                    )}
                    {song.duration ? <span>{formatDuration(song.duration)}</span> : null}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => handleRemove(song.id)}
                  aria-label={`Remove ${song.title} from playlist`}
                  className="min-h-[44px] px-3 rounded-[7px] border-[1.5px] border-fonea-rule bg-white text-[13px] font-bold flex-none"
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
        )}
      </FoneaSheet>

      {/* Export YouTube Modal */}
      <ExportYouTubeModal
        isOpen={isExportYouTubeModalOpen}
        onClose={() => setIsExportYouTubeModalOpen(false)}
        playlist={playlist}
        onExportComplete={(updatedPlaylist) => {
          onPlaylistUpdate(updatedPlaylist);
          setIsExportYouTubeModalOpen(false);
        }}
      />
    </>
  );
};
