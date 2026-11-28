// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import App from './App';

// BUG-005: phones have no filters, so failed songs must be part of the main list
it('shows failed songs in the main list, with a Re-verify button', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  window.matchMedia = vi.fn(() => ({
    matches: true,
    addEventListener: () => {},
    removeEventListener: () => {},
  })) as unknown as typeof window.matchMedia;
  localStorage.setItem('fonea.onboarding.seen', '1');
  localStorage.setItem(
    'fonea.songs.v1',
    JSON.stringify([{ id: 'bad', title: 'T', artist: 'A', verificationStatus: 'failed', platforms: [] }])
  );

  const root = createRoot(document.body.appendChild(document.createElement('div')));
  await act(async () => root.render(createElement(App)));

  expect(document.getElementById('song-bad')?.textContent).toContain('Re-verify');
  await act(async () => root.unmount());
  vi.unstubAllGlobals();
});
