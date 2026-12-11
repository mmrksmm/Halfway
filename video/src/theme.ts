import { loadFont } from '@remotion/google-fonts/AtkinsonHyperlegible';

const { fontFamily } = loadFont('normal', { weights: ['400', '700'], subsets: ['latin'] });

export const FONT = `${fontFamily}, Verdana, sans-serif`;
export const FPS = 30;
export const W = 1920;
export const H = 1080;

export const C = {
  paper: '#F2F1EC',
  paper2: '#E7E5DE',
  surface: '#FBFBF8',
  ink: '#17181C',
  ink2: '#22242A',
  muted: '#5B5E66',
  accent: '#0E6A5A',
  accentBright: '#2FB596',
  mint: '#7FD3C0',
  mintSoft: '#DCEFEA',
  urgent: '#C2491A',
  peach: '#FBDCC4',
  lilac: '#E9DDF6',
};

/** Seconds to frames. */
export const s = (seconds: number) => Math.round(seconds * FPS);

/** The app screenshots are 1440×960 CSS px pages (captured at 1.5×). */
export const SCREEN_W = 1440;
export const SCREEN_H = 960;

/** Button centres on the app screen, in CSS px (measured in the browser). */
export const P = {
  bad: [267, 657],
  bodyTab: [236, 539],
  leg: [267, 657],
  card1: [267, 335],
  card2: [720, 335],
  card3: [1173, 335],
  heard: [560, 125],
  replies: [720, 327],
  coffee: [1287, 545],
} as const;
