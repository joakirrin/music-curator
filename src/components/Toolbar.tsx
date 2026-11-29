// src/components/Toolbar.tsx
// Desktop library actions (roadmap 1.4b). On phones these live in the menu sheet,
// the bottom bar (Chat, Create playlist) and the progress row (Refine).
import type { Song } from "../types/song";
import type { Playlist } from "../types/playlist";

type Props = {
  songs: Song[];
  playlists: Playlist[];
  onClear?: () => void;
  onExportFeedback: () => void;
  onOpenPlaylistsDrawer: () => void;
  onOpenCreatePlaylist: () => void;
  onOpenImportYouTube: () => void;
};

const outline =
  "min-h-[40px] px-3 rounded-xl border border-fonea-rule bg-fonea-stock text-fonea-ink text-sm font-semibold hover:border-fonea-ink transition-colors inline-flex items-center gap-2";

export default function Toolbar({
  songs,
  playlists,
  onClear,
  onExportFeedback,
  onOpenPlaylistsDrawer,
  onOpenCreatePlaylist,
  onOpenImportYouTube,
}: Props) {
  // Calculate Keep songs count for Create Playlist badge
  const keepCount = songs.filter((s) => s.feedback === "keep").length;

  return (
    <div className="hidden sm:block bg-fonea-paper">
      <div className="container mx-auto px-4 pt-4 flex items-center gap-2 flex-wrap">
        <button
          onClick={onExportFeedback}
          className="min-h-[40px] px-4 rounded-xl bg-fonea-sun text-fonea-ink text-sm font-bold shadow-[0_2px_0_#c99600] hover:brightness-105 transition"
        >
          Refine with Feedback
        </button>

        <button
          onClick={onOpenCreatePlaylist}
          className="min-h-[40px] px-4 rounded-xl bg-fonea-ink text-white text-sm font-bold hover:bg-fonea-ink-3 transition-colors inline-flex items-center gap-2"
        >
          Create Playlist
          {keepCount > 0 && (
            <span className="px-1.5 rounded-full bg-fonea-sun text-fonea-ink text-xs font-bold tabular-nums">{keepCount}</span>
          )}
        </button>

        {playlists.length > 0 && (
          <button onClick={onOpenPlaylistsDrawer} className={outline}>
            <span className="tabular-nums">{playlists.length}</span> playlist{playlists.length !== 1 ? "s" : ""}
          </button>
        )}

        <button onClick={onOpenImportYouTube} className={outline} title="Import a playlist from YouTube">
          Import from YouTube
        </button>

        {onClear && (
          <button
            onClick={onClear}
            className="ml-auto min-h-[40px] px-3 rounded-xl border border-fonea-magenta/40 bg-fonea-stock text-fonea-magenta text-sm font-semibold hover:bg-fonea-magenta-tint transition-colors"
          >
            Delete All
          </button>
        )}
      </div>
    </div>
  );
}
