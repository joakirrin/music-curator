// src/components/Header.tsx
// Redesign (roadmap 1.4b): navy shell. Desktop keeps the account and guide buttons in the bar;
// on phones they move into the menu sheet together with the library actions.
import { useState } from "react";
import { motion } from "framer-motion";
import { Menu } from "lucide-react";
import { FoneaLogo } from "./FoneaLogo";
import { SpotifyLoginButton } from "./SpotifyLoginButton";
import { YouTubeLoginButton } from "./YouTubeLoginButton";
import { MobileMenu } from "./MobileMenu";

type HeaderProps = {
  onOpenGuide: () => void;
  playlistsCount: number;
  onOpenPlaylists: () => void;
  onImportYouTube: () => void;
  /** Only passed when the library has songs */
  onNewSession?: () => void;
  onDeleteAll?: () => void;
};

export const Header = ({
  onOpenGuide,
  playlistsCount,
  onOpenPlaylists,
  onImportYouTube,
  onNewSession,
  onDeleteAll,
}: HeaderProps) => {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <motion.header
      initial={{ y: -12, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.3 }}
      className="bg-fonea-ink text-white"
    >
      <div className="container mx-auto px-4 py-3 sm:py-4">
        <div className="flex items-center justify-between gap-4">
          <FoneaLogo
            className="h-9 w-9 sm:h-11 sm:w-11"
            labelClassName="text-2xl sm:text-3xl font-extrabold tracking-tight text-white"
          />

          {/* Desktop: accounts and guide stay in the bar */}
          <div className="hidden sm:flex items-center gap-3">
            <YouTubeLoginButton />
            <SpotifyLoginButton />
            <button
              onClick={onOpenGuide}
              className="flex items-center gap-2 px-3 py-2 min-h-[44px] rounded-xl border border-fonea-ink-2 bg-transparent text-white text-sm font-semibold hover:bg-fonea-ink-3 transition-colors"
              title="Open getting started guide"
            >
              Guide
            </button>
          </div>

          {/* Phone: one menu button */}
          <button
            onClick={() => setMenuOpen(true)}
            className="sm:hidden w-11 h-11 grid place-items-center rounded-xl hover:bg-fonea-ink-3"
            aria-label="Open menu"
            aria-expanded={menuOpen}
          >
            <Menu className="h-6 w-6" aria-hidden="true" />
          </button>
        </div>
      </div>

      <MobileMenu
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        onOpenGuide={onOpenGuide}
        playlistsCount={playlistsCount}
        onOpenPlaylists={onOpenPlaylists}
        onImportYouTube={onImportYouTube}
        onNewSession={onNewSession}
        onDeleteAll={onDeleteAll}
      />
    </motion.header>
  );
};
