# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Today only the owner uses Fonea, but it must be ready for the general public: any music lover, with no onboarding from the owner, discovering music and building playlists. Mostly on a phone; desktop is also supported (owner, 2026-11-29).

## Product Purpose

Fonea helps a person curate music with an AI chat. The chat ("Fonea GPT") recommends songs in rounds, each with a reason. The app verifies that every song really exists, the person decides Keep or Skip (optionally with a note), and that feedback refines the next round. Kept songs become playlists exported to Spotify or YouTube.

Success: getting from a vibe to a playlist the person actually wants, with less noise each round.

## Positioning

Confirmed by the owner: recommendations come in rounds with a stated reason per song, every song is verified before it counts, and the person's Keep/Skip decisions and notes steer the next round. A plain "make me a playlist" from a streaming service has none of this loop.

## Operating Context

- Chat panel inside the app sends a vibe brief and returns songs; verification runs per song (statuses: verified, unverified, failed), with automatic replacements and Re-verify.
- Library list of songs with Keep / Skip / Pending decisions, filters, search, preview audio, editable metadata, user feedback note (`userFeedback`).
- "Refine with Feedback" sends verified songs back to the chat for the next round.
- Export to Spotify and YouTube; playlists drawer.
- Rounds are kept small during testing (5 songs today; 20 later).

## Capabilities and Constraints

- Stack: React + Vite + Tailwind, deployed on Vercel.
- Planned: mobile swipe deck for Keep/Skip (roadmap 1.5), preceded by a visual redesign of mobile and desktop (roadmap 1.4b).
- No real user data, testimonials or metrics exist; never invent them.

## Brand Commitments

Only the name "Fonea" is fixed. Logo, icon, tagline and lowercase styling may all change (owner, 2026-11-29).

## Evidence on Hand

- Product guide: `docs/Fonea Guide – Companion GPT & Sound Curator App.md`
- Roadmap: `docs/TASK_LIST_v12.md`
- No real screenshots, testimonials or usage numbers.

## Product Principles

1. The decision is the product: Keep/Skip must be fast and hard to get wrong.
2. Every song shown is trustworthy: verification status is always visible and honest.
3. The reason matters: why a song was recommended stays next to the song.
4. Never lose the person's work: decisions and notes survive closing, cancelling and re-verifying.
