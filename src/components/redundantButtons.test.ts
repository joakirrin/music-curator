import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import Toolbar from "./Toolbar";
import type { Song } from "../types/song";

describe("Toolbar (roadmap 0.5)", () => {
  it("has no Companion GPT or Get Replacements button, even with failed songs", () => {
    const noop = () => {};
    const html = renderToStaticMarkup(
      createElement(Toolbar, {
        songs: [{ id: "1", title: "T", artist: "A", verificationStatus: "failed" } as Song],
        playlists: [],
        onClear: noop,
        onExportFeedback: noop,
        onOpenPlaylistsDrawer: noop,
        onOpenCreatePlaylist: noop,
        onOpenImportYouTube: noop,
      }),
    );
    expect(html).not.toMatch(/Companion GPT|Get Replacements|chatgpt\.com/);
    expect(html).toContain("Refine with Feedback");
  });
});
