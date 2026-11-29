// Class strings shared by the playlist sheets (roadmap 1.4b part 2a)

/** Button looks shared by every playlist sheet (all at least 44 px tall). */
export const sheetBtn = {
  base: 'w-full min-h-[50px] rounded-xl px-4 font-extrabold text-base inline-flex items-center justify-center gap-2 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed',
  ink: 'bg-fonea-ink text-white',
  line: 'bg-white text-fonea-ink border-[1.5px] border-fonea-rule',
  danger: 'bg-fonea-magenta text-white',
  sun: 'bg-fonea-sun text-fonea-ink shadow-[0_2px_0_#c99600]',
  spotify: 'bg-[#1db954] text-[#0b2a17]',
};

export const sheetInput =
  'w-full min-h-[44px] rounded-[10px] border-[1.5px] border-fonea-rule bg-white px-3 text-base text-fonea-ink placeholder:text-[#6b7192] focus:border-[#2f5bff] focus:outline-none';

export const sheetLabel = 'block text-sm font-semibold mb-1.5';
