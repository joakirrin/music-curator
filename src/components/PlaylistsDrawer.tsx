// src/components/PlaylistsDrawer.tsx
import { useEffect, useRef, useState } from 'react';
import type { Playlist } from '@/types/playlist';
import type { Song } from '@/types/song';
import { formatDistanceToNow } from 'date-fns';
import { PlaylistDetailModal } from './PlaylistDetailModal';
import { PushPlaylistModal } from './PushPlaylistModal';
import { spotifyAuth } from '@/services/spotifyAuth';
import { Info, Plus, X, Youtube } from 'lucide-react';
import { formatPlaylistDuration } from '@/utils/playlistView';
import { PlaylistMosaic } from './PlaylistMosaic';
import { PlaylistStatusBadges } from './PlaylistBadges';
import { SpotifyMark } from './FoneaSheet';

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  playlists: Playlist[];
  onDeletePlaylist: (id: string) => void;
  onOpenCreatePlaylist: () => void;
  onImportYouTube?: () => void;
  onRemoveSongFromPlaylist: (playlistId: string, songId: string) => void;
  onMarkAsSynced: (playlistId: string, spotifyPlaylistId: string, spotifyUrl: string) => void;
  onUpdatePlaylistSongs: (playlistId: string, updatedSongs: Song[]) => void;
  onPlaylistUpdate: (playlist: Playlist) => void;
};

export const PlaylistsDrawer = ({
  open,
  onOpenChange,
  playlists,
  onDeletePlaylist,
  onOpenCreatePlaylist,
  onImportYouTube,
  onRemoveSongFromPlaylist,
  onMarkAsSynced,
  onUpdatePlaylistSongs,
  onPlaylistUpdate,
}: Props) => {
  const drawerRef = useRef<HTMLDivElement>(null);
  
  // State for playlist detail modal
  const [selectedPlaylistId, setSelectedPlaylistId] = useState<string | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  
  // State for push to Spotify modal
  const [playlistToPush, setPlaylistToPush] = useState<string | null>(null);
  const [isPushModalOpen, setIsPushModalOpen] = useState(false);

  // CRITICAL FIX: Reset modal state when drawer closes
  useEffect(() => {
    if (!open) {
      setIsDetailModalOpen(false);
      setSelectedPlaylistId(null);
      setIsPushModalOpen(false);
      setPlaylistToPush(null);
    }
  }, [open]);

  // Close on Escape key - but only if modals are not open
  useEffect(() => {
    if (!open) return;

    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isDetailModalOpen && !isPushModalOpen) {
        onOpenChange(false);
      }
    };

    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [open, isDetailModalOpen, isPushModalOpen, onOpenChange]);

  // Click outside to close - but NOT if modals are open
  useEffect(() => {
    if (!open) return;

    const handleClickOutside = (e: MouseEvent) => {
      // CRITICAL: Don't close drawer if modals are open!
      if (isDetailModalOpen || isPushModalOpen) return;
      
      if (drawerRef.current && !drawerRef.current.contains(e.target as Node)) {
        onOpenChange(false);
      }
    };

    const timer = setTimeout(() => {
      document.addEventListener('mousedown', handleClickOutside);
    }, 100);

    return () => {
      clearTimeout(timer);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [open, isDetailModalOpen, isPushModalOpen, onOpenChange]);

  const formatTimestamp = (isoString: string) => {
    try {
      return formatDistanceToNow(new Date(isoString), { addSuffix: true });
    } catch {
      return 'Unknown';
    }
  };

  const confirmDelete = (playlist: Playlist) => {
    if (window.confirm(
      `⚠️ Delete playlist "${playlist.name}"?\n\n` +
      `This will NOT delete songs from your library.\n` +
      (playlist.synced ? `The playlist will remain on Spotify.` : '')
    )) {
      setIsDetailModalOpen(false);
      onDeletePlaylist(playlist.id);
    }
  };

  const handlePlaylistClick = (playlistId: string) => {
    setSelectedPlaylistId(playlistId);
    setIsDetailModalOpen(true);
  };

const handlePushToSpotify = async (e: React.MouseEvent, playlistId: string) => {
  e.stopPropagation(); // Prevent opening detail modal
  
  // Check if user is logged in to Spotify
  const token = await spotifyAuth.getAccessToken();
  
  if (!token) {
    // Not logged in → redirect to Spotify login
    const confirmLogin = window.confirm(
      '🔐 Login to Spotify required\n\n' +
      'You need to connect your Spotify account to export playlists.\n\n' +
      'Click OK to login now.'
    );
    
    if (confirmLogin) {
      await spotifyAuth.login();
    }
    return;
  }
  
  // User is logged in → proceed with export
  setPlaylistToPush(playlistId);
  setIsPushModalOpen(true);
};

  const handlePushSuccess = (playlistId: string, spotifyPlaylistId: string, spotifyUrl: string) => {
    onMarkAsSynced(playlistId, spotifyPlaylistId, spotifyUrl);
    setIsPushModalOpen(false);
    setPlaylistToPush(null);
  };

  const selectedPlaylist = selectedPlaylistId 
    ? playlists.find(p => p.id === selectedPlaylistId) || null 
    : null;
    
  const playlistToPushObj = playlistToPush
    ? playlists.find(p => p.id === playlistToPush) || null
    : null;

  if (!open) return null;

  return (
    <>
      {/* Backdrop */}
      <div className="fixed inset-0 bg-fonea-ink/55 z-40" />

      {/* Drawer */}
      <div
        ref={drawerRef}
        role="dialog"
        aria-modal="true"
        aria-label="Playlists"
        className="fixed top-0 right-0 h-full w-full md:w-[600px] lg:w-[700px] bg-fonea-paper text-fonea-ink shadow-2xl z-50 flex flex-col"
      >
        {/* Header */}
        <div className="flex items-center justify-between bg-fonea-ink text-white pl-4 pr-2 py-3">
          <div>
            <h2 className="text-[22px] font-extrabold tracking-tight leading-tight">Playlists</h2>
            <p className="text-[13px] text-[#b9bfdc] tabular-nums">
              {playlists.length} playlist{playlists.length !== 1 ? 's' : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="w-11 h-11 grid place-items-center rounded-[10px]"
            aria-label="Close playlists"
          >
            <X className="h-6 w-6" aria-hidden="true" />
          </button>
        </div>

        {/* Notice */}
        <p className="mx-4 mt-3 rounded-[10px] bg-fonea-warn-tint px-3 py-2 text-sm font-semibold text-[#4d3800] flex items-start gap-2">
          <Info className="h-4 w-4 mt-0.5 flex-none" aria-hidden="true" />
          Songs in playlists are saved permanently. Even if deleted from the library, they stay in playlists.
        </p>

        {/* Actions */}
        <div className="flex gap-2 px-4 pt-3">
          <button
            type="button"
            onClick={onOpenCreatePlaylist}
            className="flex-1 min-h-[44px] rounded-[10px] bg-fonea-sun text-fonea-ink font-bold text-sm inline-flex items-center justify-center gap-1.5 shadow-[0_2px_0_#c99600]"
          >
            <Plus className="h-[18px] w-[18px]" aria-hidden="true" />
            New playlist
          </button>
          {onImportYouTube && (
            <button
              type="button"
              onClick={onImportYouTube}
              className="flex-1 min-h-[44px] rounded-[10px] border-[1.5px] border-fonea-rule bg-white font-bold text-sm inline-flex items-center justify-center gap-1.5"
            >
              <Youtube className="h-[18px] w-[18px] text-fonea-magenta" aria-hidden="true" />
              Import from YouTube
            </button>
          )}
        </div>

        {/* Content - scrollable */}
        <div className="flex-1 overflow-y-auto px-4 py-3">
          {playlists.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center px-4 pb-16">
              <h3 className="text-xl font-extrabold tracking-tight mb-1">No playlists yet</h3>
              <p className="text-fonea-ink-2 mb-5 max-w-sm">
                Keep the songs you like, then save them as your first playlist.
              </p>
              <button
                type="button"
                onClick={onOpenCreatePlaylist}
                className="min-h-[50px] rounded-xl bg-fonea-ink text-white font-extrabold px-6"
              >
                Create your first playlist
              </button>
            </div>
          ) : (
            <ul className="flex flex-col gap-2">
              {playlists.map((playlist) => {
                const songCount = playlist.songs.length;
                const durationText = formatPlaylistDuration(playlist.songs);

                return (
                  <li key={playlist.id} className="rounded-[10px] bg-white shadow-[0_1px_2px_rgba(27,31,59,0.12)]">
                    <button
                      type="button"
                      onClick={() => handlePlaylistClick(playlist.id)}
                      className="w-full grid grid-cols-[56px_1fr_72px] gap-3 items-center p-2.5 text-left"
                    >
                      <PlaylistMosaic songs={playlist.songs} />
                      <span className="min-w-0">
                        <span className="block font-bold truncate">{playlist.name}</span>
                        {playlist.description && (
                          <span className="block text-[13px] text-fonea-ink-2 line-clamp-2">{playlist.description}</span>
                        )}
                        <span className="block text-[13px] text-fonea-ink-2 mt-0.5">
                          {playlist.isPublic ? 'Public' : 'Private'}
                          {durationText ? ` · ${durationText}` : ''}
                          {` · Created ${formatTimestamp(playlist.createdAt)}`}
                        </span>
                        <span className="block mt-1.5">
                          <PlaylistStatusBadges playlist={playlist} />
                        </span>
                      </span>
                      <span className="ticket-perf self-stretch grid place-content-center text-center text-xs text-fonea-ink-2">
                        <b className="block text-xl text-fonea-ink font-extrabold tabular-nums">{songCount}</b>
                        {songCount === 1 ? 'song' : 'songs'}
                      </span>
                    </button>

                    <div className="border-t-[1.5px] border-fonea-paper px-2.5 py-1.5">
                      {playlist.synced && playlist.spotifyUrl ? (
                        <a
                          href={playlist.spotifyUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="min-h-[44px] inline-flex items-center gap-2 px-1 text-sm font-bold"
                        >
                          <SpotifyMark className="w-4 h-4" />
                          Open in Spotify
                        </a>
                      ) : (
                        <button
                          type="button"
                          onClick={(e) => handlePushToSpotify(e, playlist.id)}
                          disabled={songCount === 0}
                          className="min-h-[44px] inline-flex items-center gap-2 px-1 text-sm font-bold disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          <SpotifyMark className="w-4 h-4" />
                          Push to Spotify
                        </button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>

      {/* Playlist Detail Modal */}
      <PlaylistDetailModal
        open={isDetailModalOpen}
        onOpenChange={setIsDetailModalOpen}
        playlist={selectedPlaylist}
        onRemoveSong={onRemoveSongFromPlaylist}
        onPlaylistUpdate={onPlaylistUpdate}
        onDeletePlaylist={confirmDelete}
      />

      {/* Push to Spotify Modal */}
      <PushPlaylistModal
        open={isPushModalOpen}
        onOpenChange={setIsPushModalOpen}
        playlist={playlistToPushObj}
        onSuccess={handlePushSuccess}
        onUpdatePlaylistSongs={onUpdatePlaylistSongs}
      />
    </>
  );
};
