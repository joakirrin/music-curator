// 2x2 playlist cover built from the first four album arts (roadmap 1.4b part 2a)
import type { Song } from '@/types/song';
import { getMosaicCovers } from '@/utils/playlistView';

const TILE_FALLBACKS = ['bg-fonea-ink-3', 'bg-fonea-teal', 'bg-fonea-magenta', 'bg-fonea-sun'];

export function PlaylistMosaic({ songs, className = 'w-14 h-14' }: { songs: Song[]; className?: string }) {
  const covers = getMosaicCovers(songs);
  return (
    <div className={`${className} rounded-md overflow-hidden grid grid-cols-2 flex-none`} aria-hidden="true">
      {covers.map((url, i) =>
        url ? (
          <img key={i} src={url} alt="" className="w-full h-full object-cover" />
        ) : (
          <i key={i} className={`block ${TILE_FALLBACKS[i]} opacity-80`} />
        )
      )}
    </div>
  );
}
