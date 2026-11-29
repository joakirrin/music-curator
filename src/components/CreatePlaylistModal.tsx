// src/components/CreatePlaylistModal.tsx
/**
 * Modal for creating a new playlist
 * Allows user to name the playlist, add description, and select songs
 * 
 * NOW PASSES FULL SONG OBJECTS (not just IDs)
 */

import { useState, useEffect } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { Check } from "lucide-react";
import { sheetBtn, sheetInput, sheetLabel } from "./sheetStyles";
import type { Song } from "../types/song";
import type { Playlist, CreatePlaylistInput } from "../types/playlist";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  songs: Song[];
  existingPlaylists: Playlist[];
  onCreatePlaylist: (input: CreatePlaylistInput) => void;
};

export function CreatePlaylistModal({
  open,
  onOpenChange,
  songs,
  existingPlaylists,
  onCreatePlaylist,
}: Props) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [isPublic, setIsPublic] = useState(false);
  const [selectedSongIds, setSelectedSongIds] = useState<Set<string>>(new Set());
  const [error, setError] = useState("");
  const [mode, setMode] = useState<"empty" | "select" | "keep">("keep");

  // Helper: check if playlist name already exists (case-insensitive, trimmed)
  const playlistNameExists = (candidate: string) => {
    const trimmed = candidate.trim().toLowerCase();
    if (!trimmed) return false;
    return existingPlaylists.some(
      (p) => p.name.trim().toLowerCase() === trimmed
    );
  };

  // Get songs marked as "keep"
  const keepSongs = songs.filter((s) => s.feedback === "keep");

  // Reset form when modal opens/closes - COMBINED LOGIC
  useEffect(() => {
    if (open) {
      // Reset form fields
      setName("");
      setDescription("");
      setIsPublic(false);
      setError("");
      
      // Determine default mode
      const defaultMode = keepSongs.length > 0 ? "keep" : "empty";
      setMode(defaultMode);
      
      // Set initial selected songs based on mode
      if (defaultMode === "keep") {
        const ids = songs
          .filter((s) => s.feedback === "keep" && s.verificationStatus !== "failed")
          .map((s) => s.id);
        setSelectedSongIds(new Set(ids));
      } else {
        setSelectedSongIds(new Set());
      }
    }
  }, [open, keepSongs.length, songs]); // Re-run when modal opens or song list changes

  // Handle mode changes (when user clicks mode buttons)
  useEffect(() => {
    if (!open) return; // Only run when modal is open
    
    if (mode === "keep") {
      const ids = songs
        .filter((s) => s.feedback === "keep" && s.verificationStatus !== "failed")
        .map((s) => s.id);
      setSelectedSongIds(new Set(ids));
    } else if (mode === "empty") {
      setSelectedSongIds(new Set());
    }
    // For "select", we don't auto-change current selection
  }, [mode, open, songs]); // Re-run when mode, modal state, or songs change

  const handleCreate = () => {
    const trimmedName = name.trim();

    // Validation
    if (!trimmedName) {
      setError("Playlist name is required");
      return;
    }

    if (trimmedName.length > 100) {
      setError("Playlist name must be 100 characters or less");
      return;
    }

    if (playlistNameExists(trimmedName)) {
      setError("A playlist with this name already exists");
      return;
    }

    // Get full song objects (not just IDs!)
    const selectedSongs = songs.filter(song => selectedSongIds.has(song.id));

    // Create playlist
    onCreatePlaylist({
      name: trimmedName,
      description: description.trim() || undefined,
      songs: selectedSongs, // Full Song objects!
      isPublic,
    });

    // Close modal
    onOpenChange(false);

    // Show success message
    const songCount = selectedSongs.length;
    alert(
      `✅ Playlist "${trimmedName}" created with ${songCount} song${
        songCount !== 1 ? "s" : ""
      }!`
    );
  };

  const toggleSong = (songId: string) => {
    setSelectedSongIds((prev) => {
      const next = new Set(prev);
      if (next.has(songId)) {
        next.delete(songId);
      } else {
        next.add(songId);
      }
      return next;
    });
  };

  const selectAll = () => {
    const allSongIds = songs
      .filter((s) => s.verificationStatus !== "failed")
      .map((s) => s.id);
    setSelectedSongIds(new Set(allSongIds));
  };

  const deselectAll = () => {
    setSelectedSongIds(new Set());
  };

  const seg = (active: boolean) =>
    `flex-1 min-h-[38px] rounded-lg px-2 text-[15px] font-semibold ${
      active ? "bg-white text-fonea-ink shadow-[0_1px_2px_rgba(27,31,59,0.2)]" : "text-fonea-ink-2"
    }`;
  const selectableSongs = songs.filter((s) => s.verificationStatus !== "failed");

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-fonea-ink/55 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
        <Dialog.Content className="fixed z-50 inset-x-0 bottom-0 sm:inset-x-auto sm:bottom-auto sm:left-1/2 sm:top-1/2 sm:-translate-x-1/2 sm:-translate-y-1/2 w-full sm:w-[90vw] sm:max-w-[560px] max-h-[92vh] overflow-y-auto rounded-t-[20px] sm:rounded-2xl bg-white text-fonea-ink px-4 pt-3 pb-6 sm:p-6 shadow-2xl duration-200 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0">
          <div className="sm:hidden mx-auto mb-3 h-[5px] w-10 rounded-full bg-fonea-rule" aria-hidden="true" />
          <Dialog.Title className="text-xl font-extrabold tracking-tight mb-1">
            New playlist
          </Dialog.Title>

          <Dialog.Description className="text-[15px] text-fonea-ink-2 mb-4 leading-snug">
            Playlists are saved only in this browser. Clearing the browser cache deletes them, so export to Spotify or YouTube to keep a copy.
          </Dialog.Description>

          <div className="space-y-4">
            {/* Playlist Name */}
            <div>
              <label htmlFor="playlist-name" className={sheetLabel}>
                Name
              </label>
              <input
                id="playlist-name"
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setError("");
                }}
                placeholder="My Awesome Playlist"
                className={sheetInput}
                maxLength={100}
              />
              <p className="text-xs text-fonea-ink-2 mt-1 tabular-nums">{name.length}/100 characters</p>
              {error && (
                <p className="text-sm font-semibold text-fonea-magenta mt-1" role="alert">
                  {error}
                </p>
              )}
            </div>

            {/* Description */}
            <div>
              <label htmlFor="playlist-description" className={sheetLabel}>
                Description (optional)
              </label>
              <textarea
                id="playlist-description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="What's this playlist about?"
                rows={2}
                className={`${sheetInput} py-2 resize-none`}
                maxLength={300}
              />
            </div>

            {/* Public/Private */}
            <div>
              <div className="flex rounded-[10px] bg-fonea-paper p-[3px]" role="group" aria-label="Visibility">
                <button type="button" aria-pressed={!isPublic} onClick={() => setIsPublic(false)} className={seg(!isPublic)}>
                  Private
                </button>
                <button type="button" aria-pressed={isPublic} onClick={() => setIsPublic(true)} className={seg(isPublic)}>
                  Public
                </button>
              </div>
              <p className="text-xs text-fonea-ink-2 mt-1">Public applies on Spotify when you export.</p>
            </div>

            {/* Mode Selection */}
            <div>
              <span className={sheetLabel}>Initial songs</span>
              <div className="flex rounded-[10px] bg-fonea-paper p-[3px]" role="group" aria-label="Initial songs">
                {keepSongs.length > 0 && (
                  <button type="button" aria-pressed={mode === "keep"} onClick={() => setMode("keep")} className={seg(mode === "keep")}>
                    Kept ({keepSongs.length})
                  </button>
                )}
                <button type="button" aria-pressed={mode === "select"} onClick={() => setMode("select")} className={seg(mode === "select")}>
                  Choose
                </button>
                <button type="button" aria-pressed={mode === "empty"} onClick={() => setMode("empty")} className={seg(mode === "empty")}>
                  Empty
                </button>
              </div>
            </div>

            {/* Song Selection */}
            {mode === "select" && (
              <div className="rounded-xl border-[1.5px] border-fonea-rule">
                <div className="flex items-center justify-between px-2.5 py-1 border-b-[1.5px] border-fonea-rule text-sm font-semibold">
                  <span className="tabular-nums">{selectedSongIds.size} selected</span>
                  <span className="flex">
                    <button type="button" onClick={selectAll} className="min-h-[40px] px-2 font-bold text-fonea-teal">
                      Select all
                    </button>
                    <button type="button" onClick={deselectAll} className="min-h-[40px] px-2 font-bold text-fonea-ink-2">
                      Clear
                    </button>
                  </span>
                </div>
                <div className="max-h-56 overflow-y-auto divide-y-[1.5px] divide-fonea-paper">
                  {selectableSongs.map((song) => {
                    const checked = selectedSongIds.has(song.id);
                    return (
                      <label key={song.id} className="flex items-center gap-2.5 px-2.5 min-h-[48px] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleSong(song.id)}
                          className="sr-only peer"
                        />
                        <span
                          className={`w-6 h-6 rounded-md grid place-items-center flex-none peer-focus-visible:outline peer-focus-visible:outline-[3px] peer-focus-visible:outline-[#2f5bff] ${
                            checked ? "bg-fonea-teal text-white" : "border-2 border-fonea-rule"
                          }`}
                          aria-hidden="true"
                        >
                          {checked && <Check className="h-4 w-4" />}
                        </span>
                        <span className="min-w-0 text-[15px]">
                          <b className="block font-semibold truncate">{song.title}</b>
                          <span className="block text-[13px] text-fonea-ink-2 truncate">{song.artist}</span>
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Footer buttons */}
          <div className="mt-6 flex flex-col gap-2">
            <button
              type="button"
              onClick={handleCreate}
              className={`${sheetBtn.base} ${sheetBtn.ink}`}
              disabled={!name.trim()}
            >
              Create playlist
            </button>
            <Dialog.Close asChild>
              <button type="button" className={`${sheetBtn.base} ${sheetBtn.line}`}>
                Cancel
              </button>
            </Dialog.Close>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
