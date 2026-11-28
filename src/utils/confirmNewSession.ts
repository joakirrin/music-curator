// Shared by the desktop session bar and the phone menu (roadmap 1.4b)
export function confirmNewSession(songCount: number, onNewSession: () => void) {
  if (
    songCount === 0 ||
    window.confirm(
      'Start a new session?\n\n' +
        'This will clear your chat and library.\n' +
        'Songs in playlists will be kept.'
    )
  ) {
    onNewSession();
  }
}
