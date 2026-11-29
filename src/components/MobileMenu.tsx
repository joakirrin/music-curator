// src/components/MobileMenu.tsx
// Phone-only menu sheet (roadmap 1.4b): accounts, playlists, import, guide, new session and Delete all.
import { useEffect } from "react";
import { BookOpen, ListMusic, RotateCcw, Trash2, Youtube, X } from "lucide-react";
import { SpotifyLoginButton } from "./SpotifyLoginButton";
import { YouTubeLoginButton } from "./YouTubeLoginButton";

type Props = {
  open: boolean;
  onClose: () => void;
  onOpenGuide: () => void;
  playlistsCount: number;
  onOpenPlaylists: () => void;
  onImportYouTube: () => void;
  onNewSession?: () => void;
  onDeleteAll?: () => void;
};

export function MobileMenu({
  open,
  onClose,
  onOpenGuide,
  playlistsCount,
  onOpenPlaylists,
  onImportYouTube,
  onNewSession,
  onDeleteAll,
}: Props) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  // Every action closes the menu first, then runs
  const run = (action: () => void) => () => {
    onClose();
    action();
  };

  const item =
    "w-full min-h-[52px] flex items-center gap-3 px-2 text-left text-base font-semibold border-b border-fonea-ink-3";

  return (
    <div className="sm:hidden fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Menu">
      <button className="absolute inset-0 bg-black/50" aria-label="Close menu" onClick={onClose} />
      <div className="absolute inset-x-0 bottom-0 max-h-[90vh] overflow-y-auto rounded-t-2xl bg-fonea-ink text-white px-4 pt-3 pb-8 shadow-2xl">
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-lg font-extrabold">Menu</h2>
          <button onClick={onClose} className="w-11 h-11 grid place-items-center rounded-xl" aria-label="Close menu">
            <X className="h-6 w-6" aria-hidden="true" />
          </button>
        </div>

        <p className="text-sm text-[#b9bfdc] mb-2">Accounts</p>
        <div className="flex flex-wrap gap-2 mb-4">
          <SpotifyLoginButton />
          <YouTubeLoginButton />
        </div>

        <button className={item} onClick={run(onOpenPlaylists)}>
          <ListMusic className="h-5 w-5 text-[#b9bfdc]" aria-hidden="true" />
          Playlists
          <span className="ml-auto text-sm text-[#b9bfdc] tabular-nums">{playlistsCount}</span>
        </button>
        <button className={item} onClick={run(onImportYouTube)}>
          <Youtube className="h-5 w-5 text-[#b9bfdc]" aria-hidden="true" />
          Import from YouTube
        </button>
        <button className={item} onClick={run(onOpenGuide)}>
          <BookOpen className="h-5 w-5 text-[#b9bfdc]" aria-hidden="true" />
          Guide
        </button>
        {onNewSession && (
          <button className={item} onClick={run(onNewSession)}>
            <RotateCcw className="h-5 w-5 text-[#b9bfdc]" aria-hidden="true" />
            <span>
              Start new session
              <span className="block text-xs font-normal text-[#b9bfdc]">Clears the chat and the library. Playlists stay.</span>
            </span>
          </button>
        )}
        {onDeleteAll && (
          <button className={`${item} mt-4 border-b-0 text-[#ff8fbb]`} onClick={run(onDeleteAll)}>
            <Trash2 className="h-5 w-5" aria-hidden="true" />
            <span>
              Delete all songs
              <span className="block text-xs font-normal">Empties the library. Playlists stay.</span>
            </span>
          </button>
        )}
      </div>
    </div>
  );
}
