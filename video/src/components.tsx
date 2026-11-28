import React from 'react';
import { AbsoluteFill, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig, Easing } from 'remotion';
import { C, FONT, SCREEN_H, SCREEN_W, s } from './theme';

/** Spring helper with the house feel: quick, soft landing, no wobble. */
export const useSpring = (delay = 0, config: { damping?: number; stiffness?: number; mass?: number } = {}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return spring({ frame: frame - delay, fps, config: { damping: 16, stiffness: 120, mass: 0.9, ...config } });
};

/** Soft animated background: paper ground with slowly drifting colour light. */
export const Backdrop: React.FC<{ dark?: boolean; tint?: string }> = ({ dark, tint }) => {
  const frame = useCurrentFrame();
  const t = frame / 30;
  const a = 50 + Math.sin(t * 0.35) * 12;
  const b = 50 + Math.cos(t * 0.27) * 14;
  const base = dark ? C.ink : C.paper;
  const glow1 = dark ? 'rgba(47,181,150,0.22)' : 'rgba(127,211,192,0.45)';
  const glow2 = dark ? 'rgba(194,73,26,0.10)' : tint || 'rgba(251,220,196,0.75)';
  return (
    <AbsoluteFill
      style={{
        background: `radial-gradient(60% 70% at ${a}% ${30 + b * 0.2}%, ${glow1}, transparent 70%),
          radial-gradient(55% 60% at ${100 - b}% ${80 - a * 0.3}%, ${glow2}, transparent 70%), ${base}`,
      }}
    />
  );
};

/** Words that rise in one after another. */
export const Words: React.FC<{
  text: string; delay?: number; stagger?: number; size?: number; color?: string; weight?: number;
  highlight?: string[]; highlightColor?: string; style?: React.CSSProperties; align?: 'left' | 'center';
}> = ({ text, delay = 0, stagger = 4, size = 96, color = C.ink, weight = 700, highlight = [], highlightColor = C.accent, style, align = 'left' }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const words = text.split(' ');
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: `0 ${size * 0.26}px`, justifyContent: align === 'center' ? 'center' : 'flex-start', fontFamily: FONT, fontSize: size, fontWeight: weight, lineHeight: 1.08, letterSpacing: -size * 0.02, color, ...style }}>
      {words.map((w, i) => {
        const p = spring({ frame: frame - delay - i * stagger, fps, config: { damping: 15, stiffness: 140 } });
        const clean = w.replace(/[^\p{L}\p{N}]/gu, '').toLowerCase();
        return (
          <span key={i} style={{ display: 'inline-block', overflow: 'hidden', paddingBottom: size * 0.08 }}>
            <span style={{
              display: 'inline-block', transform: `translateY(${(1 - p) * 110}%)`, opacity: p,
              color: highlight.includes(clean) ? highlightColor : undefined,
            }}>{w}</span>
          </span>
        );
      })}
    </div>
  );
};

/** A caption pill that springs in from below, for viewers watching muted. */
export const Caption: React.FC<{ children: React.ReactNode; delay?: number; out?: number; dark?: boolean; bottom?: number }> = ({ children, delay = 0, out, dark, bottom = 64 }) => {
  const frame = useCurrentFrame();
  const p = useSpring(delay, { damping: 14 });
  const fadeOut = out ? interpolate(frame, [out - 8, out], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }) : 1;
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, bottom, display: 'flex', justifyContent: 'center', opacity: p * fadeOut }}>
      <div style={{
        transform: `translateY(${(1 - p) * 40}px) scale(${0.92 + p * 0.08})`,
        background: dark ? C.paper : C.ink, color: dark ? C.ink : C.paper, fontFamily: FONT, fontWeight: 700,
        fontSize: 44, padding: '20px 44px', borderRadius: 60, boxShadow: '0 20px 50px rgba(0,0,0,.25)', maxWidth: 1600, textAlign: 'center',
      }}>{children}</div>
    </div>
  );
};

/** Shows the screenshot whose start frame was reached most recently, cross-fading quickly. */
export const ScreenStack: React.FC<{ shots: { at: number; src: string }[] }> = ({ shots }) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill>
      {shots.map((sh, i) => {
        const next = shots[i + 1];
        const fadeIn = i === 0 ? 1 : interpolate(frame, [sh.at, sh.at + 5], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
        const hidden = next && frame >= next.at + 5;
        if (hidden || frame < sh.at - 1) return null;
        return <Img key={i} src={staticFile(`screens/${sh.src}`)} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: fadeIn }} />;
      })}
    </AbsoluteFill>
  );
};

/** A tablet with a real app screen inside. Children render on the screen in CSS-px coordinates. */
export const Tablet: React.FC<{ width: number; children: React.ReactNode; dark?: boolean }> = ({ width, children, dark }) => {
  const k = width / SCREEN_W;
  const bezel = Math.round(width * 0.016);
  return (
    <div style={{
      width: width + bezel * 2, height: SCREEN_H * k + bezel * 2, padding: bezel, borderRadius: bezel * 2.6,
      background: dark ? '#0B0C0F' : C.ink, boxShadow: '0 60px 120px rgba(23,24,28,.35), 0 18px 40px rgba(23,24,28,.18), inset 0 0 0 2px #3A3C43',
    }}>
      <div style={{ width, height: SCREEN_H * k, borderRadius: bezel * 1.4, overflow: 'hidden', position: 'relative', background: C.paper }}>
        <div style={{ position: 'absolute', left: 0, top: 0, width: SCREEN_W, height: SCREEN_H, transform: `scale(${k})`, transformOrigin: '0 0' }}>
          {children}
        </div>
      </div>
    </div>
  );
};

/** A phone with a screen image (390×844 CSS px). */
export const Phone: React.FC<{ height: number; src: string }> = ({ height, src }) => {
  const width = height * (390 / 844);
  const bezel = Math.round(height * 0.018);
  return (
    <div style={{ width: width + bezel * 2, height: height + bezel * 2, padding: bezel, borderRadius: bezel * 4.5, background: C.ink, boxShadow: '0 50px 100px rgba(23,24,28,.35), inset 0 0 0 2px #3A3C43' }}>
      <Img src={staticFile(`screens/${src}`)} style={{ width, height, borderRadius: bezel * 3, display: 'block' }} />
    </div>
  );
};

type Stop = { at: number; x: number; y: number; tap?: boolean };

/** A pointer that glides between stops (screen CSS px) and taps with a ripple. */
export const Cursor: React.FC<{ stops: Stop[]; appearAt: number }> = ({ stops, appearAt }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (frame < appearAt) return null;
  let x = stops[0].x;
  let y = stops[0].y;
  for (let i = 1; i < stops.length; i++) {
    const prev = stops[i - 1];
    const cur = stops[i];
    const p = spring({ frame: frame - prev.at, fps, durationInFrames: Math.max(8, cur.at - prev.at - 4), config: { damping: 20, stiffness: 90 } });
    if (frame >= prev.at) {
      x = prev.x + (cur.x - prev.x) * p;
      y = prev.y + (cur.y - prev.y) * p;
    }
  }
  const appear = spring({ frame: frame - appearAt, fps, config: { damping: 14 } });
  const lastTap = [...stops].reverse().find((st) => st.tap && frame >= st.at);
  const since = lastTap ? frame - lastTap.at : 99;
  const press = since < 10 ? interpolate(since, [0, 3, 10], [1, 0.82, 1]) : 1;
  return (
    <>
      {stops.filter((st) => st.tap && frame >= st.at && frame - st.at < 22).map((st, i) => {
        const r = interpolate(frame - st.at, [0, 22], [10, 90], { easing: Easing.out(Easing.cubic) });
        const o = interpolate(frame - st.at, [0, 22], [0.55, 0]);
        return <div key={i} style={{ position: 'absolute', left: st.x - r, top: st.y - r, width: r * 2, height: r * 2, borderRadius: '50%', background: C.accentBright, opacity: o }} />;
      })}
      <svg width={64} height={64} viewBox="0 0 24 24" style={{ position: 'absolute', left: x - 13, top: y - 8, transform: `scale(${appear * press})`, transformOrigin: '13px 8px', filter: 'drop-shadow(0 6px 10px rgba(0,0,0,.35))' }}>
        <path d="M5 3l14 8-6 1.6 3.4 6.4-2.6 1.4-3.4-6.4L6 18z" fill="#fff" stroke={C.ink} strokeWidth={1.4} strokeLinejoin="round" />
      </svg>
    </>
  );
};

/** Expanding rings from a point: the voice going out. */
export const VoiceRings: React.FC<{ x: number; y: number; from: number; to: number; color?: string }> = ({ x, y, from, to, color = C.accentBright }) => {
  const frame = useCurrentFrame();
  if (frame < from || frame > to + 30) return null;
  return (
    <>
      {[0, 1, 2].map((i) => {
        const t = ((frame - from + i * 12) % 36) / 36;
        const fade = interpolate(frame, [to, to + 30], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
        const r = 40 + t * 240;
        return <div key={i} style={{ position: 'absolute', left: x - r, top: y - r, width: r * 2, height: r * 2, borderRadius: '50%', border: `6px solid ${color}`, opacity: (1 - t) * 0.6 * fade }} />;
      })}
    </>
  );
};

/** The Halfway logo, drawn on: a full circle, then the half that "meets" it. */
export const Logo: React.FC<{ size: number; delay?: number; dark?: boolean }> = ({ size, delay = 0, dark }) => {
  const frame = useCurrentFrame();
  const p1 = interpolate(frame - delay, [0, s(0.8)], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic) });
  const p2 = interpolate(frame - delay, [s(0.5), s(1.2)], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) });
  const circ = 2 * Math.PI * 9;
  const half = Math.PI * 9;
  return (
    <svg width={size} height={size} viewBox="0 0 30 30">
      <circle cx="11" cy="15" r="9" fill="none" stroke={dark ? C.paper : C.ink} strokeWidth="2.5" strokeDasharray={circ} strokeDashoffset={circ * (1 - p1)} transform="rotate(-90 11 15)" />
      <path d="M19 6a9 9 0 0 1 0 18" fill="none" stroke={dark ? C.mint : C.accent} strokeWidth="2.5" strokeLinecap="round" strokeDasharray={half} strokeDashoffset={half * (1 - p2)} />
    </svg>
  );
};

/** Counts up to a number. */
export const Counter: React.FC<{ to: number; delay?: number; suffix?: string; prefix?: string; dur?: number }> = ({ to, delay = 0, suffix = '', prefix = '', dur = 30 }) => {
  const frame = useCurrentFrame();
  const v = interpolate(frame - delay, [0, dur], [0, to], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) });
  return <>{prefix}{Math.round(v).toLocaleString('en-US')}{suffix}</>;
};
