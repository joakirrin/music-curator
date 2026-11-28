// src/App.tsx - FINAL VERSION with GDPR Compliance + Export Verification + AUDIO PREVIEW + CHAT UI
import { useMemo, useState, useCallback, useEffect, useRef } from "react";
import { spotifyAuth } from "./services/spotifyAuth";

import { Header } from "./components/Header";
import Toolbar from "./components/Toolbar";
import FilterBar from "./components/FilterBar";
import { ChatGPTSongRow } from "./components/ChatGPTSongRow";
import FailedTracksModal from "./components/FailedTracksModal";
import { ImportYouTubePlaylistModal } from "./components/ImportYouTubePlaylistModal";
import type { FilterType, VerificationFilterType, Song } from "./types/song";
import type { Playlist } from "./types/playlist";
import { useSongsState } from "./hooks/useLocalState";

// Playlist imports
import { usePlaylistsState } from "./hooks/usePlaylistsState";
import { CreatePlaylistModal } from "./components/CreatePlaylistModal";
import { PlaylistsDrawer } from "./components/PlaylistsDrawer";

// Guide / Empty state onboarding
import GuideDrawer from "@/components/GuideDrawer";
import EmptyState from "@/components/EmptyState";
import { useOnboardingFlag } from "@/hooks/useOnboardingFlag";
import "@/styles/guide.css";

// ✅ ANALYTICS & PRIVACY: GDPR-compliant setup
import { clarity } from "./services/analytics/clarity";
import { ANALYTICS_CONFIG, hasAnalyticsConsent } from "./config/analytics";
import { CookieConsentBanner } from "./components/CookieConsent";
import { PrivacyRouteHandler } from "./components/PrivacyRouteHandler";

// 🆕 NEW IMPORTS - Audio Preview System
import { AudioProvider } from "./contexts/AudioContext";
import { Toaster, toast } from "sonner";

// 🆕 PHASE 2: Chat UI Integration
import ChatPanel from "./components/ChatPanel";
import { useChatState } from "./hooks/useChatState";
import { verifySongsInBatch } from "./utils/verificationOrchestrator";
import { mapChatGPTRecommendationToSong } from "./utils/songMappers";
import { useSessionState } from "./hooks/useSessionState";
import { SessionIndicator } from "./components/SessionIndicator";
import { getOrphanedKeptSongs, keepPendingAsUnverified } from "./utils/libraryHelpers";
import { useUndoClear } from "./hooks/useUndoClear";
import { UndoIndicator } from "./components/UndoIndicator";
import { ClearLibraryWarningModal } from "./components/ClearLibraryWarningModal";

const DEV = import.meta.env.DEV;

export default function App() {
  // --- Onboarding / Guide ---
  const [drawerOpen, setDrawerOpen] = useState(false);
  const { open: onboardingOpen, close: onboardingClose } = useOnboardingFlag();

  // --- Core state ---
  const { songs, setSongs } = useSongsState([]);
  const [filterType, setFilterType] = useState<FilterType>("all");
  const [verificationFilter, setVerificationFilter] = useState<VerificationFilterType>("all");
  const [search, setSearch] = useState("");
  const [scrollToSongId, setScrollToSongId] = useState<string | null>(null);

  // Scroll only after the chat has finished sliding out (300ms) and the keyboard
  // is closing; scrolling earlier gets overridden on iOS
  useEffect(() => {
    if (!scrollToSongId) return;
    const timer = setTimeout(() => {
      (document.activeElement as HTMLElement | null)?.blur();
      document.getElementById(`song-${scrollToSongId}`)?.scrollIntoView({ block: 'start' });
      setScrollToSongId(null);
    }, 350);
    return () => clearTimeout(timer);
  }, [scrollToSongId]);
  const [isFailedTracksModalOpen, setIsFailedTracksModalOpen] = useState(false);
  const [selectedRound, setSelectedRound] = useState<number | "all">("all");
  // 🆕 PHASE 3: Warning modal state
  const [showClearWarning, setShowClearWarning] = useState(false);
  const [clearWarningCallback, setClearWarningCallback] = useState<(() => void) | null>(null);

  // 🆕 PHASE 2: Chat state
  const {
    messages,
    currentRound,
    isOpen: isChatOpen,
    isLoading: isChatLoading,
    addMessage,
    updateChatMessage,
    updateLastMessage,
    incrementRound,
    toggleChat,
    closeChat,
    clearHistory,
    setIsLoading: setChatLoading,
  } = useChatState();

  // 🆕 PHASE 1: Session tracking
  const { startNewSession } = useSessionState();

  // 🆕 PHASE 2: Undo system
  const {
    canUndo,
    songsCount: undoSongsCount,
    secondsRemaining,
    storeClearedSongs,
    restoreSongs,
  } = useUndoClear();

  // Playlist state
  const {
    playlists,
    createPlaylist,
    deletePlaylist,
    addSongsToPlaylist,
    removeSongsFromPlaylist,
    replacePlaylist,
    updatePlaylistSongsStatus,
    markAsSynced, // ✅ For Spotify integration
  } = usePlaylistsState();

  // Playlist modal states
  const [isCreatePlaylistModalOpen, setIsCreatePlaylistModalOpen] = useState(false);
  const [isPlaylistsDrawerOpen, setIsPlaylistsDrawerOpen] = useState(false);
  // YouTube import modal state (Chunk 7)
  const [isImportYouTubeModalOpen, setIsImportYouTubeModalOpen] = useState(false);

  // 🆕 PHASE 2.2: Pre-filled message for feedback
  const [preFilledMessage, setPreFilledMessage] = useState<string | undefined>(undefined);
  useEffect(() => {
    if (isChatOpen && preFilledMessage) {
      const timer = setTimeout(() => setPreFilledMessage(undefined), 100);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [isChatOpen, preFilledMessage]);

  // 🆕 PHASE 3: Check for orphaned songs and show modal if needed
  const checkAndClear = useCallback((onConfirm: () => void) => {
    const orphanedSongs = getOrphanedKeptSongs(songs, playlists);
    
    if (orphanedSongs.length > 0) {
      // Show modal
      setClearWarningCallback(() => onConfirm);
      setShowClearWarning(true);
    } else {
      // No orphaned songs - clear immediately
      onConfirm();
    }
  }, [songs, playlists]);

  // 🆕 PHASE 3: Quick save orphaned songs to new playlist
  const handleQuickSaveOrphaned = useCallback((playlistName: string) => {
    const orphanedSongs = getOrphanedKeptSongs(songs, playlists);
    
    if (orphanedSongs.length > 0) {
      createPlaylist({
        name: playlistName,
        description: `Auto-saved from library clear on ${new Date().toLocaleDateString()}`,
        songs: orphanedSongs,
        isPublic: false,
      });
      
      toast.success(`✓ Saved ${orphanedSongs.length} songs to "${playlistName}"`, {
        duration: 3000,
      });
    }
    
    // Continue with clear
    if (clearWarningCallback) {
      clearWarningCallback();
    }
  }, [songs, playlists, createPlaylist, clearWarningCallback]);

  // ✅ ANALYTICS: Initialize Clarity (only if user already consented)
  useEffect(() => {
    if (hasAnalyticsConsent() && ANALYTICS_CONFIG.clarity.enabled) {
      clarity.init(ANALYTICS_CONFIG.clarity.projectId);
      clarity.event('app_opened');
      
      // Optional: Set user segment for analytics
      clarity.setTag('user_type', songs.length > 0 ? 'returning' : 'new');
    }
  }, [songs.length]); // Re-run when songs change to update user type

  // OAuth callback handler
  const callbackHandledRef = useRef(false);

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const code = urlParams.get("code");
    const state = urlParams.get("state");
    const error = urlParams.get("error");
    const errorDescription = urlParams.get("error_description");

    // Skip if no OAuth params present
    if (!code && !state && !error) {
      return;
    }

    // Skip if already handled
    if (callbackHandledRef.current) {
      if (DEV) console.log("[App] ⏭️ Skipping duplicate callback (already handled)");
      return;
    }

    // Mark as handled immediately
    callbackHandledRef.current = true;

    // Handle OAuth errors
    if (error) {
      if (DEV) {
        console.error("[App] OAuth error:", error, errorDescription);
      }
      alert(`❌ Login error: ${error}\n${errorDescription || ''}`);
      window.history.replaceState({}, "", window.location.pathname);
      return;
    }

    // Check if this is an OAuth callback
    if (code && state) {
      // 🎯 CRITICAL: Determine which platform based on URL path
      const path = window.location.pathname;
      const isYouTubeCallback = path.includes('/callback/youtube');
      const isSpotifyCallback = path.includes('/callback') && !isYouTubeCallback;

      if (DEV) {
        console.log("[App] 🔑 OAuth callback detected");
        console.log("  Platform:", isYouTubeCallback ? 'YouTube' : isSpotifyCallback ? 'Spotify' : 'Unknown');
        console.log("  Path:", path);
        console.log("  code:", code?.substring(0, 20) + "...");
        console.log("  state:", state?.substring(0, 20) + "...");
      }

      (async () => {
        try {
          if (isYouTubeCallback) {
            // Handle YouTube callback
            if (DEV) console.log("[App] Calling youtubeAuth.handleCallback...");
            const { youtubeAuth } = await import('./services/youtubeAuth');
            const success = await youtubeAuth.handleCallback(code, state);
            if (DEV) console.log("[App] YouTube OAuth", success ? "✅ successful" : "❌ failed");
          } else if (isSpotifyCallback) {
            // Handle Spotify callback
            if (DEV) console.log("[App] Calling spotifyAuth.handleCallback...");
            const success = await spotifyAuth.handleCallback(code, state);
            if (DEV) console.log("[App] Spotify OAuth", success ? "✅ successful" : "❌ failed");
          } else {
            console.warn("[App] ⚠️ Unknown OAuth callback path:", path);
          }
        } catch (err) {
          console.error("[App] ❌ OAuth failed:", err);
          const platform = isYouTubeCallback ? 'YouTube' : 'Spotify';
          alert(`❌ Failed to authenticate with ${platform}. Please try again.`);
        } finally {
          // Clean up URL (remove query params and reset path to home)
          window.history.replaceState({}, "", window.location.pathname.replace(/\/callback.*$/, '/'));
        }
      })();
    }
  }, []);

  // --- Song logic ---
  const updateSong = useCallback(
    (id: string, updates: Partial<Song>) => {
      setSongs((prev) =>
        prev.map((s) => (s.id === id ? { ...s, ...updates } : s))
      );
    },
    [setSongs]
  );

  // Run verification again for songs that came out unverified or failed
  const reverifySongs = useCallback(
    async (targets: Song[]) => {
      if (targets.length === 0) return;
      const ids = new Set(targets.map((s) => s.id));
      setSongs((prev) =>
        prev.map((s) => (ids.has(s.id) ? { ...s, verificationStatus: "checking" } : s))
      );
      const { verifiedSongs } = await verifySongsInBatch(targets);
      setSongs((prev) => prev.map((s) => verifiedSongs.find((v) => v.id === s.id) ?? s));
    },
    [setSongs]
  );
  const unverifiedSongs = useMemo(
    () => songs.filter((s) => s.verificationStatus === "unverified"),
    [songs]
  );

  const deleteSong = useCallback(
    (id: string) => {
      const song = songs.find((s) => s.id === id);
      if (!song) return;

      if (window.confirm(`🗑️ Delete "${song.title}"?`)) {
        setSongs((prev) => prev.filter((s) => s.id !== id));
      }
    },
    [setSongs, songs]
  );

  // 🆕 PHASE 2: Handle undo clear
  const handleUndoClear = useCallback(() => {
    const restoredSongs = restoreSongs();
    
    if (restoredSongs) {
      setSongs(restoredSongs);
      toast.success(`✓ Restored ${restoredSongs.length} song${restoredSongs.length !== 1 ? 's' : ''}`, {
        duration: 2000,
      });
    }
  }, [restoreSongs, setSongs]);

  const onClear = useCallback(() => {
    if (songs.length === 0) return;
    
    checkAndClear(() => {
      // 🆕 PHASE 2: Store for undo
      storeClearedSongs(songs);
      
      // Clear
      setSongs([]);
      
      // 🆕 PHASE 2: Show simple success message
      toast.success(`✓ Library cleared • ${songs.length} song${songs.length !== 1 ? 's' : ''} backed up`, {
        duration: 3000,
      });
    });
  }, [songs, checkAndClear, storeClearedSongs, setSongs]);

  // 🆕 PHASE 2.5: Auto-import and verify songs from chat (WITH CANCELLATION SUPPORT)
  const handleChatImportSongs = useCallback(
    async (newSongs: Song[]) => {
      try {
        // 🆕 Create AbortController for cancellation support
        const abortController = new AbortController();
        
        // 1. Add songs to state immediately (with "checking" status)
        setSongs((prev) => [...prev, ...newSongs]);

        // On phones the chat covers the whole screen: close it and show the new songs
        if (window.matchMedia('(max-width: 767px)').matches) {
          closeChat();
          // Clear filters so the new songs cannot be hidden
          setFilterType("all");
          setVerificationFilter("all");
          setSelectedRound("all");
          setSearch("");
          setScrollToSongId(newSongs[0]?.id ?? null);
        }
        
        // 2. Initialize verification state in last message
        updateLastMessage({
          verificationStatus: 'in_progress', // 🆕 Set to in_progress
          verificationAbortController: abortController, // 🆕 Store controller
          verificationStartTime: Date.now(), // 🆕 Track start time
          verificationProgress: {
            total: newSongs.length,
            verified: 0,
            failed: 0,
          }
        });

        // 3. Run verification in background (WITH ABORT SIGNAL)
        const { verifiedSongs, summary } = await verifySongsInBatch(
          newSongs,
          (progress) => {
            // Update last chat message with progress
            updateLastMessage({
              verificationProgress: {
                total: progress.total,
                verified: progress.verified,
                failed: progress.failed,
              },
            });
          },
          abortController.signal // 🆕 Pass abort signal for cancellation
        );
        
        // 4. Update songs with verification results (partial if it was stopped)
        setSongs((prev) => {
          const updatedSongs = prev.map((song) => {
            const verified = verifiedSongs.find((v) => v.id === song.id);
            return verified || song;
          });
          return updatedSongs;
        });

        // 5. Cancelled by the user: keep partial results, skip the rest
        if (abortController.signal.aborted) {
          console.log('[Verification] Cancelled by user');
          return;
        }

        // 🆕 TIER S: AUTO-REPLACEMENT START
        // If there are failed songs (after ALL 4 verification tiers), automatically get replacements
        if (summary.failed > 0) {
          console.log(`[Auto-Replacement] ${summary.failed} songs failed all verification tiers`);
          const failedSongs = verifiedSongs.filter(s => s.verificationStatus === 'failed');
          const maxRetries = 3;
          let attempt = 0;
          let remainingFailed = [...failedSongs];

          while (attempt < maxRetries && remainingFailed.length > 0) {
            // 🆕 Check if aborted during auto-replacement
            if (abortController.signal.aborted) {
              console.log('[Auto-Replacement] Aborted during replacement');
              return;
            }

            attempt++;
            console.log(`[Auto-Replacement] Attempt ${attempt}/${maxRetries} for ${remainingFailed.length} songs`);
            
            try {
              // Update chat with replacement progress
              updateLastMessage({
                verificationProgress: {
                  total: summary.total,
                  verified: summary.verified,
                  failed: remainingFailed.length,
                },
                replacementStatus: 'requesting',
                replacementAttempt: attempt,
              });

              // Get replacements from OpenAI
              const { getReplacementsForInvalidSongs } = await import('@/services/openai/openaiService');
              const response = await getReplacementsForInvalidSongs({
                type: 'replacements',
                round: newSongs[0]?.round || currentRound,
                invalidSongs: remainingFailed.map(s => ({
                  title: s.title,
                  artist: s.artist,
                  reason: s.verificationError || 'Failed verification',
                })),
                requestedCount: remainingFailed.length,
              });

              if (!response.songsJson) {
                throw new Error('No replacement songs returned from OpenAI');
              }

              // 🆕 Check if aborted after OpenAI call
              if (abortController.signal.aborted) {
                console.log('[Auto-Replacement] Aborted after OpenAI call');
                return;
              }

              // Map replacement songs
              const replacementSongs = response.songsJson.recommendations.map((rec, index) =>
                mapChatGPTRecommendationToSong(
                  {
                    title: rec.title,
                    artist: rec.artist,
                    album: rec.album,
                    year: rec.year,
                    reason: rec.reason,
                    duration: rec.duration,
                  },
                  newSongs[0]?.round || currentRound,
                  summary.verified + index, // Continue indexing after verified songs
                  true // autoVerify
                )
              );

              // 🆕 Check if aborted before verifying replacements
              if (abortController.signal.aborted) {
                console.log('[Auto-Replacement] Aborted before verification');
                return;
              }

              // Update chat: verifying replacements
              updateLastMessage({
                replacementStatus: 'verifying',
                replacementAttempt: attempt,
              });

              // Verify replacement songs
              const { verifiedSongs: verifiedReplacements } = await verifySongsInBatch(
                replacementSongs,
                (progress) => {
                  updateLastMessage({
                    verificationProgress: {
                      total: summary.total + progress.total,
                      verified: summary.verified + progress.verified,
                      failed: progress.failed,
                    },
                    replacementStatus: 'verifying',
                    replacementAttempt: attempt,
                  });
                },
                abortController.signal // 🆕 Pass abort signal
              );

              // 🆕 Check if aborted after verification
              if (abortController.signal.aborted) {
                console.log('[Auto-Replacement] Aborted after verification');
                return;
              }

              // Check which replacements succeeded
              const successfulReplacements = verifiedReplacements.filter(
                s => s.verificationStatus === 'verified'
              );
              const failedReplacements = verifiedReplacements.filter(
                s => s.verificationStatus === 'failed'
              );

              console.log(`[Auto-Replacement] Attempt ${attempt} results: ${successfulReplacements.length} verified, ${failedReplacements.length} failed`);
              
              // Log which tier verified each successful replacement
              successfulReplacements.forEach(s => {
                console.log(`  ✓ "${s.title}" by ${s.artist} - verified via ${s.verificationSource}`);
              });

              if (successfulReplacements.length > 0) {
                // Delete ALL old failed songs that we tried to replace
                const failedIds = remainingFailed.map(s => s.id);
                
                setSongs((prev) => {
                  // Remove all failed songs we tried to replace
                  const withoutFailed = prev.filter(s => !failedIds.includes(s.id));
                  // Add ALL successful replacements
                  return [...withoutFailed, ...successfulReplacements];
                });

                // Update summary
                summary.verified += successfulReplacements.length;
                summary.failed = summary.failed - remainingFailed.length + failedReplacements.length;
              }

              // Update remaining failed songs for next retry
              remainingFailed = failedReplacements;

              if (remainingFailed.length === 0) {
                // All replacements successful!
                updateLastMessage({
                  replacementStatus: 'complete',
                  replacementAttempt: attempt,
                });
                break;
              }

            } catch (error) {
              console.error(`[App] Auto-replacement attempt ${attempt} failed:`, error);
              
              if (attempt >= maxRetries) {
                // Exhausted retries
                updateLastMessage({
                  replacementStatus: 'failed',
                  replacementAttempt: attempt,
                });
              }
            }
          }
        }
        // 🆕 TIER S: AUTO-REPLACEMENT END

        // 6. Mark verification as complete
        updateLastMessage({
          verificationStatus: "complete",
        verificationProgress: {
          total: summary.total,
          verified: summary.verified,
          failed: summary.failed,
        },
      });

        // ✅ ANALYTICS: Track chat import success
        if (clarity.isInitialized()) {
          clarity.event('chat_import_completed', {
            total: summary.total,
            verified: summary.verified,
            failed: summary.failed,
          });
        }
      } catch (err) {
        // 🆕 Handle abort errors gracefully
        if ((err as any)?.name === 'AbortError') {
          console.log('[Verification] Aborted');
          return;
        }
        
        console.error("[App] Failed to verify chat songs:", err);
        updateLastMessage({
          verificationStatus: "failed",
        });
      }
    },
    [setSongs, updateLastMessage, currentRound, closeChat]
  );

  // 🆕 Cancel verification handler
  const handleCancelVerification = useCallback(
    (messageId: string) => {
      console.log(`[Verification] User cancelled verification for message ${messageId}`);
      
      // Find the message in chat
      const message = messages.find(m => m.id === messageId);
      if (!message) {
        console.warn('[Verification] Message not found for cancellation');
        return;
      }
      
      // Abort ongoing verification
      if (message.verificationAbortController) {
        message.verificationAbortController.abort();
        console.log('[Verification] Abort signal sent');
      }
      
      // Update message status to cancelled AND clear ALL verification/replacement state
      updateChatMessage(messageId, {
        verificationStatus: 'cancelled',
        replacementStatus: undefined, // Clear replacement animation
        replacementAttempt: undefined, // Clear attempt counter
      });
      
      // ALSO: Clear from the last message in case it's actively updating
      updateLastMessage({
        verificationStatus: 'cancelled',
        replacementStatus: undefined,
        replacementAttempt: undefined,
      });
      
      setSongs((prev) => keepPendingAsUnverified(prev, messageId, message.songs?.[0]?.round));
    },
    [messages, setSongs, updateChatMessage]
  );

  // --- Filtering ---
const filtered = useMemo(() => {
    let result = songs;

    // 🆕 ALWAYS exclude failed songs unless specifically filtering for them
    if (verificationFilter !== "failed") {
      result = result.filter((s) => s.verificationStatus !== "failed");
    }

    if (filterType !== "all") {
      result = result.filter((s) => s.feedback === filterType);
    }

    if (verificationFilter !== "all") {
      if (verificationFilter === "verified") {
        result = result.filter((s) => s.verificationStatus === "verified");
      } else if (verificationFilter === "unverified") {
        result = result.filter((s) => 
          s.verificationStatus !== "verified" && s.verificationStatus !== "failed"
        );
      } else if (verificationFilter === "failed") {
        result = result.filter((s) => s.verificationStatus === "failed");
      }
    }

    if (selectedRound !== "all") {
      result = result.filter((s) => s.round === selectedRound);
    }

    if (search) {
      const q = search.toLowerCase();
      result = result.filter(
        (s) =>
          s.title.toLowerCase().includes(q) ||
          s.artist.toLowerCase().includes(q) ||
          s.album?.toLowerCase().includes(q)
      );
    }

    return result;
  }, [songs, filterType, verificationFilter, selectedRound, search]);

  const hasContent = useMemo(() => songs.length > 0, [songs.length]);

  // --- Export logic ---
const handleExportFeedback = useCallback(() => {
    // Filter only verified songs with decisions
    const verifiedSongs = songs.filter(
      (s) => s.verificationStatus === "verified" && (s.feedback === "keep" || s.feedback === "skip")
    );
    
    if (verifiedSongs.length === 0) {
      alert("⚠️ No verified songs with decisions to export.");
      return;
    }
    
    const lines: string[] = [];
    lines.push("Based on my library feedback:\n");
    
    const keep = verifiedSongs.filter((s) => s.feedback === "keep");
    const skip = verifiedSongs.filter((s) => s.feedback === "skip");
    
    // KEEP songs
    if (keep.length > 0) {
      lines.push(`✓ Kept: ${keep.map(s => {
        const feedback = s.userFeedback ? ` (${s.userFeedback})` : '';
        return `"${s.title}" by ${s.artist}${feedback}`;
      }).join(', ')}`);
    }
    
    // SKIP songs
    if (skip.length > 0) {
      lines.push(`\n✗ Skipped: ${skip.map(s => {
        const feedback = s.userFeedback ? ` (${s.userFeedback})` : '';
        return `"${s.title}" by ${s.artist}${feedback}`;
      }).join(', ')}`);
    }
    
    lines.push("\n\nGive me 5 new refined recommendations based on what I kept.");
    
    const feedbackMessage = lines.join("\n");
    
    // 🆕 PHASE 2.2: Open chat with pre-filled message
    setPreFilledMessage(feedbackMessage);
    if (!isChatOpen) {
      toggleChat();
    }
    
    // ✅ ANALYTICS: Track feedback refinement
    if (clarity.isInitialized()) {
      clarity.event('feedback_refinement_requested', {
        kept: keep.length,
        skipped: skip.length,
      });
    }
  }, [songs, isChatOpen, toggleChat]);

const handleGetReplacements = useCallback(() => {
    const failedSongs = songs.filter((s) => s.verificationStatus === "failed");
    
    if (failedSongs.length === 0) {
      alert("⚠️ No failed tracks to get replacements for.");
      return;
    }
    
    const lines: string[] = [];
    lines.push("These tracks failed verification:");
    lines.push("");
    failedSongs.forEach((s) => {
      lines.push(`- "${s.title}" by ${s.artist}`);
      if (s.verificationError) lines.push(`  (Error: ${s.verificationError})`);
    });
    lines.push("");
    lines.push("Can you suggest alternative tracks that are similar but more mainstream/verified?");
    
    const text = lines.join("\n");
    navigator.clipboard.writeText(text);
    alert(`📋 Replacement prompt for ${failedSongs.length} failed track(s) copied! Paste it into ChatGPT.`);
  }, [songs]);

const handleCopyReplacementPrompt = useCallback(() => {
    // Filter failed songs from the current songs list
    const failedSongs = songs.filter((s) => s.verificationStatus === "failed");
    
    if (failedSongs.length === 0) {
      alert("⚠️ No failed tracks to copy.");
      return;
    }

    const lines: string[] = [];
    lines.push("These tracks failed verification:");
    failedSongs.forEach((s) => lines.push(`- "${s.title}" by ${s.artist}`));
    lines.push("");
    lines.push("Can you suggest alternative tracks that would be similar and are more mainstream/verified?");

    const text = lines.join("\n");
    navigator.clipboard.writeText(text);
    alert("📋 Replacement prompt copied! Paste it into ChatGPT.");
  }, [songs]);


  // --- Playlist logic ---
  const handleAddToPlaylist = useCallback(
    (playlistId: string, songId: string) => {
      const song = songs.find((s) => s.id === songId);
      if (!song) return;
      addSongsToPlaylist(playlistId, [song]);
    },
    [songs, addSongsToPlaylist]
  );

  const handleRemoveFromPlaylist = useCallback(
    (playlistId: string, songId: string) => {
      removeSongsFromPlaylist(playlistId, [songId]);
    },
    [removeSongsFromPlaylist]
  );

  const handleRemoveSongFromPlaylist = useCallback(
    (playlistId: string, songId: string) => {
      if (window.confirm("🗑️ Remove this song from the playlist?")) {
        removeSongsFromPlaylist(playlistId, [songId]);
      }
    },
    [removeSongsFromPlaylist]
  );

  const handlePlaylistUpdate = useCallback((updatedPlaylist: Playlist) => {
    replacePlaylist(updatedPlaylist);
  }, [replacePlaylist]);

  /**
   * Handle playlist imported from YouTube (Chunk 7)
   */
  const handlePlaylistImported = useCallback((playlist: Playlist) => {
    // The playlist is already created with all songs,
    // we just need to add it to our playlists state
    createPlaylist({
      name: playlist.name,
      description: playlist.description,
      songs: playlist.songs,
      isPublic: playlist.isPublic,
    });
    
    // Note: The playlist already has platformPlaylists.youtube set from import
    // But since we're creating a new local playlist, we'd need to copy that over
    // For now, the imported songs are in the playlist, which is what matters
  }, [createPlaylist]);

  const handleOpenCreatePlaylist = useCallback(() => {
    setIsPlaylistsDrawerOpen(false);
    setIsCreatePlaylistModalOpen(true);
  }, []);

  // 🆕 PHASE 1: Handle new session
  const handleNewSession = useCallback(() => {
    checkAndClear(() => {
      // 🆕 PHASE 2: Store songs for undo BEFORE clearing
      if (songs.length > 0) {
        storeClearedSongs(songs);
      }
      
      // Clear everything
      clearHistory();
      setSongs([]);
      startNewSession();
      
      // 🆕 PHASE 2: Show simple success message
      toast.success(
        songs.length > 0 
          ? `🔄 New session started • ${songs.length} song${songs.length !== 1 ? 's' : ''} backed up`
          : "🔄 New session started",
        {
          duration: 3000,
        }
      );
    });
  }, [songs, checkAndClear, storeClearedSongs, clearHistory, setSongs, startNewSession]);

  return (
    // 🆕 WRAP EVERYTHING WITH AudioProvider - THIS IS THE ONLY CHANGE IN THE RETURN STATEMENT
    <AudioProvider>
      <div className="min-h-screen bg-gray-800 flex flex-col">
        {/* ✅ GDPR-COMPLIANT PRIVACY SYSTEM */}
        <CookieConsentBanner />
        <PrivacyRouteHandler />

        <Header onOpenGuide={() => setDrawerOpen(true)} />

        {/* 🆕 PHASE 1: Session Indicator */}
        {hasContent && (
          <SessionIndicator 
            songCount={songs.length}
            onNewSession={handleNewSession}
          />
        )}

        {hasContent ? (
          <>
            <Toolbar
              songs={songs}
              playlists={playlists}
              onClear={onClear}
              onExportFeedback={handleExportFeedback}
              onGetReplacements={handleGetReplacements}
              onOpenPlaylistsDrawer={() => setIsPlaylistsDrawerOpen(true)}
              onOpenCreatePlaylist={() => setIsCreatePlaylistModalOpen(true)}
              onOpenImportYouTube={() => setIsImportYouTubeModalOpen(true)} // 🆕 CHUNK 7
            />

            <FilterBar
              value={filterType}
              onChange={setFilterType}
              verificationFilter={verificationFilter}
              onVerificationFilterChange={setVerificationFilter}
              search={search}
              onSearch={setSearch}
              songs={songs}
              selectedRound={selectedRound}
              onRoundChange={setSelectedRound}
            />

            {/* Bottom padding keeps the floating button from covering the last song */}
            <div className="flex-1 pb-24">
              {unverifiedSongs.length > 0 && (
                <div className="container mx-auto px-4 pt-4">
                  <button
                    onClick={() => reverifySongs(unverifiedSongs)}
                    className="px-3 py-2 rounded-xl border text-sm bg-orange-600 text-white border-orange-600 hover:bg-orange-700"
                  >
                    ↻ Re-verify {unverifiedSongs.length} unverified
                  </button>
                </div>
              )}
              {filtered.map((s) => (
                <ChatGPTSongRow
                  key={s.id}
                  song={s}
                  onUpdate={(next) => updateSong(s.id, next)}
                  onDelete={() => deleteSong(s.id)}
                  onOpenCreatePlaylist={() => setIsCreatePlaylistModalOpen(true)}
                  playlists={playlists}
                  onAddToPlaylist={handleAddToPlaylist}
                  onRemoveFromPlaylist={handleRemoveFromPlaylist}
                  onReverify={() => reverifySongs([s])}
                />
              ))}

              {filtered.length === 0 && (
                <div className="container mx-auto px-4 py-12 text-center text-gray-400">
                  {verificationFilter === "failed" ? (
                    <>
                      Failed tracks are hidden from the main list.
                      <br />
                      <button
                        onClick={() => setIsFailedTracksModalOpen(true)}
                        className="mt-3 px-4 py-2 rounded-xl bg-orange-600 text-white text-sm font-medium hover:bg-orange-700 transition-colors inline-flex items-center gap-2"
                      >
                        🔄 View Failed Tracks
                      </button>
                    </>
                  ) : selectedRound !== "all" ? (
                    <>
                      No songs in Round {selectedRound}.
                      <button
                        onClick={() => setSelectedRound("all")}
                        className="ml-2 text-emerald-400 hover:text-emerald-300 underline"
                      >
                        View all rounds
                      </button>
                    </>
                  ) : filterType === "keep" ? (
                    "No songs marked as Keep yet. Click the ✓ Keep button on songs you like!"
                  ) : filterType === "skip" ? (
                    "No songs marked as Skip yet. Click the ✗ Skip button on songs you want to skip!"
                  ) : filterType === "pending" ? (
                    "No pending songs. All songs have been reviewed!"
                  ) : (
                    <>
                      No songs yet. Click{" "}
                      <button
                        onClick={() => { if (!isChatOpen) toggleChat(); }}
                        className="text-emerald-400 hover:text-emerald-300 underline"
                      >
                        💬 Open the chat
                      </button>{" "}
                      to get started.
                    </>
                  )}
                </div>
              )}
            </div>
          </>
        ) : (
          <EmptyState onOpenChat={toggleChat} onOpenGuide={() => setDrawerOpen(true)} />
        )}

        {/* Modals */}
        <FailedTracksModal
          open={isFailedTracksModalOpen}
          onOpenChange={setIsFailedTracksModalOpen}
          songs={songs}
          onGetReplacements={handleCopyReplacementPrompt}
        />

        <CreatePlaylistModal
          open={isCreatePlaylistModalOpen}
          onOpenChange={setIsCreatePlaylistModalOpen}
          songs={songs}
          onCreatePlaylist={createPlaylist}
          existingPlaylists={playlists}
        />

        <PlaylistsDrawer
          open={isPlaylistsDrawerOpen}
          onOpenChange={setIsPlaylistsDrawerOpen}
          playlists={playlists}
          onDeletePlaylist={deletePlaylist}
          onOpenCreatePlaylist={handleOpenCreatePlaylist}
          onRemoveSongFromPlaylist={handleRemoveSongFromPlaylist}
          onPlaylistUpdate={handlePlaylistUpdate}
          onMarkAsSynced={markAsSynced}
          onUpdatePlaylistSongs={updatePlaylistSongsStatus}
        />

        {/* 🆕 CHUNK 7: Import from YouTube Modal */}
        <ImportYouTubePlaylistModal
          isOpen={isImportYouTubeModalOpen}
          onClose={() => setIsImportYouTubeModalOpen(false)}
          onPlaylistImported={handlePlaylistImported}
        />

        <GuideDrawer
          open={drawerOpen || onboardingOpen}
          onClose={() => {
            setDrawerOpen(false);
            onboardingClose();
          }}
        />
        
        {/* 🆕 PHASE 2: Persistent Undo Indicator */}
        <UndoIndicator
          canUndo={canUndo}
          songsCount={undoSongsCount}
          secondsRemaining={secondsRemaining}
          onUndo={handleUndoClear}
        />

        {/* Floating button to open the chat from anywhere in the list */}
        {!isChatOpen && (
          <button
            onClick={toggleChat}
            className="fixed bottom-6 right-6 z-30 min-h-[44px] px-5 py-3 rounded-full bg-purple-600 text-white font-semibold text-sm shadow-lg hover:bg-purple-700 focus:outline-none focus:ring-4 focus:ring-purple-500/50"
          >
            💬 Chat
          </button>
        )}

        {/* 🆕 PHASE 2: Chat Panel */}
        <ChatPanel
          isOpen={isChatOpen}
          messages={messages}
          isLoading={isChatLoading}
          currentRound={currentRound}
          songs={songs}
          playlists={playlists}
          onClose={toggleChat}
          onClearHistory={handleNewSession}
          onClearLibrary={handleNewSession}
          onAddMessage={addMessage}
          onUpdateLastMessage={updateLastMessage}
          onSetLoading={setChatLoading}
          onIncrementRound={incrementRound}
          onImportSongs={handleChatImportSongs}
          onCancelVerification={handleCancelVerification}
          preFilledMessage={preFilledMessage}
        />
  </div>

      {/* 🆕 PHASE 3: Clear Library Warning Modal */}
      <ClearLibraryWarningModal
        open={showClearWarning}
        onOpenChange={setShowClearWarning}
        orphanedSongs={getOrphanedKeptSongs(songs, playlists)}
        onContinue={() => {
          if (clearWarningCallback) {
            clearWarningCallback();
          }
        }}
        onQuickSave={handleQuickSaveOrphaned}
      />
      {/* 🆕 ADD TOASTER FOR NOTIFICATIONS */}
      <Toaster 
        position="top-center" // bottom would cover the floating chat button
        toastOptions={{
          style: {
            background: '#1f2937',
            color: '#fff',
            border: '1px solid #374151',
          },
        }}
      />
    </AudioProvider>
  );
}
