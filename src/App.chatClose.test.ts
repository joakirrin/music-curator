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

async function askForSongs(isPhone: boolean) {
  window.matchMedia = vi.fn((query: string) => ({
    matches: isPhone && query === '(max-width: 767px)',
    addEventListener: () => {},
    removeEventListener: () => {},
  })) as unknown as typeof window.matchMedia;

  const container = document.body.appendChild(document.createElement('div'));
  root = createRoot(container);
  await act(async () => root.render(createElement(App)));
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
  await act(async () => new Promise((r) => setTimeout(r, 20)));
}

describe('chat after recommendations arrive', () => {
  beforeEach(() => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    Element.prototype.scrollIntoView = vi.fn();
    localStorage.clear();
    localStorage.setItem('fonea.onboarding.seen', '1');
  });
  afterEach(async () => {
    await act(async () => root.unmount());
    document.body.innerHTML = '';
    vi.unstubAllGlobals();
  });

  it('closes on a phone and scrolls to the new song', async () => {
    await askForSongs(true);
    expect(document.querySelector('[id^="song-"]')).not.toBeNull();
    expect(chatIsOpen()).toBe(false);
    expect(Element.prototype.scrollIntoView).toHaveBeenCalled();
  });

  it('stays open on desktop', async () => {
    await askForSongs(false);
    expect(chatIsOpen()).toBe(true);
  });

  it('gives Keep and Skip a 44px touch target', async () => {
    await askForSongs(true);
    for (const label of ['✓ Keep', '✗ Skip']) {
      expect(byText(label).className).toContain('min-h-[44px]');
    }
  });
});
