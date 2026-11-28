// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';

vi.mock('@/services/openai/openaiService', async (importOriginal) => {
  const real = await importOriginal<typeof import('@/services/openai/openaiService')>();
  return {
    ...real,
    getRecommendationsFromVibe: vi.fn(async () =>
      real.parseLLMResponse(
        '=== SONG RECOMMENDATIONS START ===\nSONG 1\nTitle: Teardrop\nArtist: Massive Attack\nComment: warm\n=== SONG RECOMMENDATIONS END ===',
        'auto'
      )
    ),
  };
});
// Verification never finishes: the chat must close without waiting for it
vi.mock('./utils/verificationOrchestrator', () => ({
  verifySongsInBatch: vi.fn(() => new Promise(() => {})),
}));

let root: Root;

const byText = (text: string) =>
  [...document.querySelectorAll('button')].find((b) => b.textContent?.includes(text))!;
const chatIsOpen = () => document.querySelector('.translate-x-0') !== null;

// Ids of the elements scrolled to while the chat was closed
let scrolledWhileClosed: string[] = [];

async function askForSongs(isPhone: boolean, beforeAsking?: () => Promise<void>) {
  window.matchMedia = vi.fn((query: string) => ({
    matches: isPhone && query === '(max-width: 767px)',
    addEventListener: () => {},
    removeEventListener: () => {},
  })) as unknown as typeof window.matchMedia;

  const container = document.body.appendChild(document.createElement('div'));
  root = createRoot(container);
  await act(async () => root.render(createElement(App)));
  await beforeAsking?.();
  await act(async () => byText('Chat').click());
  expect(chatIsOpen()).toBe(true);

  const input = [...document.querySelectorAll('textarea')].at(-1)!;
  const setValue = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!;
  await act(async () => {
    setValue.call(input, 'late night songs');
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await act(async () => {
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
  });
  // Longer than the delay that waits for the chat to slide out
  await act(async () => new Promise((r) => setTimeout(r, 400)));
}

describe('chat after recommendations arrive', () => {
  beforeEach(() => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    scrolledWhileClosed = [];
    Element.prototype.scrollIntoView = vi.fn(function (this: Element) {
      if (!chatIsOpen()) scrolledWhileClosed.push(this.id);
    });
    localStorage.clear();
    localStorage.setItem('fonea.onboarding.seen', '1');
  });
  afterEach(async () => {
    await act(async () => root.unmount());
    document.body.innerHTML = '';
    vi.unstubAllGlobals();
  });

  it('on a phone: closes, clears filters and scrolls only to the first new song', async () => {
    localStorage.setItem(
      'fonea.songs.v1',
      JSON.stringify([{ id: 'old', title: 'Old', artist: 'A', round: 1, feedback: 'keep', platforms: [] }])
    );
    await askForSongs(true, async () => {
      // A "Skip" filter would hide every new (pending) song
      const status = document.querySelector('select')!;
      await act(async () => {
        status.value = 'skip';
        status.dispatchEvent(new Event('change', { bubbles: true }));
      });
      expect(document.getElementById('song-old')).toBeNull();
    });

    expect(chatIsOpen()).toBe(false);
    const ids = [...document.querySelectorAll('[id^="song-"]')].map((el) => el.id);
    expect(ids).toHaveLength(2);
    // The chat's own auto-scroll must not move the page once it is closed
    expect(scrolledWhileClosed).toEqual([ids[1]]);
  });

  it('floating chat button replaces the feedback button', async () => {
    await askForSongs(true);
    expect(document.body.textContent).not.toContain('Feedback & Tools');
    await act(async () => byText('💬 Chat').click());
    expect(chatIsOpen()).toBe(true);
  });

  it('stays open on desktop', async () => {
    await askForSongs(false);
    expect(chatIsOpen()).toBe(true);
  });

  it('gives Keep, Skip and Pending a 44px touch target', async () => {
    await askForSongs(true);
    // Keep and Skip sit on the row; Pending is in the song's details
    for (const label of ['Keep', 'Skip']) {
      expect(byText(label).className).toContain('h-11');
    }
    const details = document.querySelector<HTMLButtonElement>('button[aria-label^="Show details"]')!;
    await act(async () => details.click());
    expect(byText('Pending').className).toContain('h-11');
  });
});
