// src/components/FilterBar.tsx
import { useMemo, useState } from "react";
import { Search, SlidersHorizontal } from "lucide-react";
import type { FilterType, VerificationFilterType, Song } from "../types/song";

type Props = {
  value: FilterType;
  onChange: (next: FilterType) => void;
  verificationFilter: VerificationFilterType;
  onVerificationFilterChange: (next: VerificationFilterType) => void;
  search: string;
  onSearch: (q: string) => void;
  songs: Song[];
  selectedRound: number | "all";
  onRoundChange: (round: number | "all") => void;
};

export default function FilterBar({
  value,
  onChange,
  verificationFilter,
  onVerificationFilterChange,
  search,
  onSearch,
  songs,
  selectedRound,
  onRoundChange,
}: Props) {
  const availableRounds = useMemo(() => {
    const rounds = songs
      .map((s) => s.round)
      .filter((r): r is number => typeof r === "number");

    if (rounds.length === 0) return [];

    const unique = Array.from(new Set(rounds)).sort((a, b) => b - a);
    return unique;
  }, [songs]);

  // Phones start with the filters folded away (roadmap 1.4b)
  const [open, setOpen] = useState(false);
  const activeCount =
    (value !== "all" ? 1 : 0) + (verificationFilter !== "all" ? 1 : 0) + (selectedRound !== "all" ? 1 : 0);

  const latestRound = availableRounds.length > 0 ? availableRounds[0] : null;

  // Progress statistics (per round)
  const progressStats = useMemo(() => {
    let songsToCount = songs;
    if (selectedRound !== "all") {
      songsToCount = songs.filter((s) => s.round === selectedRound);
    }

    const total = songsToCount.length;
    const kept = songsToCount.filter((s) => s.feedback === "keep").length;
    const skipped = songsToCount.filter((s) => s.feedback === "skip").length;
    const reviewed = kept + skipped;
    const pending = total - reviewed;
    const percentage = total > 0 ? Math.round((reviewed / total) * 100) : 0;

    return { total, kept, skipped, reviewed, pending, percentage };
  }, [songs, selectedRound]);

  // Verification statistics (per round)
  const verificationStats = useMemo(() => {
    let songsToCount = songs;
    if (selectedRound !== "all") {
      songsToCount = songs.filter((s) => s.round === selectedRound);
    }

    const total = songsToCount.length;
    const verified = songsToCount.filter(
      (s) => s.verificationStatus === "verified",
    ).length;
    const failed = songsToCount.filter(
      (s) => s.verificationStatus === "failed",
    ).length;
    const unverified = songsToCount.filter(
      (s) => s.verificationStatus === "unverified" || !s.verificationStatus,
    ).length;

    return { total, verified, failed, unverified };
  }, [songs, selectedRound]);

  const chip = (on: boolean) =>
    `min-h-[36px] px-3 rounded-full text-sm font-semibold border transition-colors ${
      on
        ? "bg-fonea-ink text-white border-fonea-ink"
        : "bg-fonea-stock text-fonea-ink border-fonea-rule hover:border-fonea-ink"
    }`;

  return (
    <div className="bg-fonea-paper">
      <div className="container mx-auto px-4 pt-3">
        {/* Search + Filters toggle (the toggle only shows on phones) */}
        <div className="flex items-center gap-2">
          <label className="flex-1 flex items-center gap-2 h-11 px-3 rounded-xl border-[1.5px] border-fonea-rule bg-fonea-stock focus-within:border-[#2f5bff]">
            <Search className="h-[18px] w-[18px] text-fonea-ink-2 shrink-0" aria-hidden="true" />
            <input
              value={search}
              onChange={(e) => onSearch(e.target.value)}
              placeholder="Search songs"
              aria-label="Search title, artist, album, producer, comments or featuring"
              className="w-full bg-transparent text-base text-fonea-ink placeholder:text-[#6b7192] focus:outline-none"
            />
          </label>
          <button
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            className="sm:hidden h-11 px-3 rounded-xl border-[1.5px] border-fonea-rule bg-fonea-stock text-fonea-ink font-semibold text-[15px] inline-flex items-center gap-1.5"
          >
            <SlidersHorizontal className="h-[18px] w-[18px]" aria-hidden="true" />
            Filters
            {activeCount > 0 && (
              <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-fonea-ink text-white text-xs grid place-items-center tabular-nums">
                {activeCount}
              </span>
            )}
          </button>
          {progressStats.total > 0 && (
            <span className="hidden sm:inline text-sm text-fonea-ink-2 tabular-nums whitespace-nowrap">
              <b className="text-fonea-ink">{progressStats.reviewed}</b> of {progressStats.total} reviewed
              {progressStats.percentage > 0 && <> ({progressStats.percentage}%)</>}
            </span>
          )}
        </div>

        {/* Filter panel: folded on phones until "Filters" is tapped, always visible on larger screens */}
        <div className={`${open ? "block" : "hidden"} sm:block mt-3 p-3 sm:p-0 rounded-xl bg-fonea-stock sm:bg-transparent border sm:border-0 border-fonea-rule`}>
          {progressStats.total > 0 && (
            <div className="sm:hidden mb-3">
              <p className="text-sm text-fonea-ink-2 tabular-nums">
                {progressStats.reviewed} of {progressStats.total} reviewed ({progressStats.percentage}%)
              </p>
              <div className="mt-1.5 h-2 rounded bg-fonea-paper overflow-hidden">
                <div className="h-full bg-fonea-teal" style={{ width: `${progressStats.percentage}%` }} />
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-2 text-sm font-semibold text-fonea-ink-2">
              Decision
              <select
                value={value}
                onChange={(e) => onChange(e.target.value as FilterType)}
                className="min-h-[36px] px-3 rounded-full text-sm font-semibold border border-fonea-rule bg-fonea-stock text-fonea-ink focus:outline-none focus:border-[#2f5bff]"
              >
                <option value="all">All</option>
                <option value="keep">Keep</option>
                <option value="skip">Skip</option>
                <option value="pending">Not decided</option>
              </select>
            </label>

            {verificationStats.total > 0 && (
              <>
                <span className="ml-2 text-sm font-semibold text-fonea-ink-2">Verification</span>
                <button onClick={() => onVerificationFilterChange("all")} className={chip(verificationFilter === "all")}>
                  All <span className="tabular-nums opacity-75">({verificationStats.total})</span>
                </button>
                <button onClick={() => onVerificationFilterChange("verified")} className={chip(verificationFilter === "verified")}>
                  Verified <span className="tabular-nums opacity-75">({verificationStats.verified})</span>
                </button>
                <button onClick={() => onVerificationFilterChange("failed")} className={chip(verificationFilter === "failed")}>
                  Failed <span className="tabular-nums opacity-75">({verificationStats.failed})</span>
                </button>
              </>
            )}
          </div>

          {availableRounds.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 mt-2">
              <span className="text-sm font-semibold text-fonea-ink-2">Round</span>
              <button onClick={() => onRoundChange("all")} className={chip(selectedRound === "all")}>
                All rounds
              </button>
              {latestRound !== null && (
                <button onClick={() => onRoundChange(latestRound)} className={chip(selectedRound === latestRound)}>
                  Latest (Round {latestRound})
                </button>
              )}
              {availableRounds.map((round) => (
                <button key={round} onClick={() => onRoundChange(round)} className={chip(selectedRound === round)}>
                  Round {round}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
