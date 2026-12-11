import React from 'react';
import { AbsoluteFill, Audio, Easing, interpolate, OffthreadVideo, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { Backdrop, Caption, Counter, Cursor, Logo, Phone, ScreenStack, Tablet, useSpring, VoiceRings, Words } from './components';
import { C, FONT, P, s, SCREEN_H, SCREEN_W } from './theme';

const Voice: React.FC<{ id: string; at: number; volume?: number }> = ({ id, at, volume = 1 }) => (
  <Sequence from={at} layout="none"><Audio src={staticFile(`voice/${id}.wav`)} volume={volume} /></Sequence>
);
const Sfx: React.FC<{ id: string; at: number; volume?: number }> = ({ id, at, volume = 0.5 }) => (
  <Sequence from={at} layout="none"><Audio src={staticFile(`sfx/${id}.wav`)} volume={volume} /></Sequence>
);
const Speaker: React.FC = () => (
  <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ verticalAlign: '-8px', marginRight: 16 }}>
    <path d="M11 5 6 9H3v6h3l5 4z" /><path d="M15.5 8.5a5 5 0 0 1 0 7" /><path d="M18.5 5.5a9 9 0 0 1 0 13" />
  </svg>
);
const Hi: React.FC<{ children: React.ReactNode; dark?: boolean }> = ({ children, dark }) => (
  <span style={{ color: dark ? C.accent : C.mint }}>{children}</span>
);

/** Fades and lifts content out near the end of a beat. */
const useExit = (start: number, len = 10) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [start, start + len], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.in(Easing.cubic) });
  return { opacity: 1 - p, transform: `translateY(${-p * 60}px)` };
};

/* 1 ─ Cold open ─────────────────────────────────────────────── */
export const ColdOpen: React.FC = () => {
  const frame = useCurrentFrame();
  const zoom = interpolate(frame, [0, s(7.0)], [1, 1.06]);
  return (
    <AbsoluteFill>
      <Backdrop dark />
      <AbsoluteFill style={{ justifyContent: 'center', padding: '0 180px', transform: `scale(${zoom})` }}>
        <Words text="After a stroke, Daniel understands every word his wife says." delay={s(0.5)} stagger={8} size={96} color={C.paper} />
        <div style={{ height: 36 }} />
        <Words text="He just can’t answer." delay={s(4.9)} stagger={6} size={96} color={C.mint} />
      </AbsoluteFill>
      <Voice id="n01" at={s(0.5)} />
      <Voice id="n02" at={s(4.9)} />
    </AbsoluteFill>
  );
};

/* 2 ─ The problem ───────────────────────────────────────────── */
const Bar: React.FC<{ label: string; value: string; pct: number; color: string; delay: number }> = ({ label, value, pct, color, delay }) => {
  const p = useSpring(delay, { damping: 22, stiffness: 60 });
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: FONT, fontSize: 40, color: C.ink }}>
        <span style={{ fontWeight: 700 }}>{label}</span><span style={{ color: C.muted }}>{value}</span>
      </div>
      <div style={{ height: 56, borderRadius: 28, background: C.paper2, overflow: 'hidden' }}>
        <div style={{ width: `${pct * p}%`, height: '100%', borderRadius: 28, background: color }} />
      </div>
    </div>
  );
};

const BigStat: React.FC<{ children: React.ReactNode; label: string; color?: string }> = ({ children, label, color = C.accent }) => {
  const p = useSpring(0, { damping: 12, stiffness: 110 });
  return (
    <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center', flexDirection: 'column', gap: 24 }}>
      <div style={{ fontFamily: FONT, fontWeight: 700, fontSize: 300, lineHeight: 1, letterSpacing: -10, fontVariantNumeric: 'tabular-nums', color, transform: `scale(${0.6 + p * 0.4})`, opacity: p }}>{children}</div>
      <Words text={label} delay={6} stagger={3} size={56} weight={400} color={C.ink} align="center" />
    </AbsoluteFill>
  );
};

export const Problem: React.FC = () => {
  const kick = useExit(s(0.9), 8);
  return (
    <AbsoluteFill>
      <Backdrop />
      <Sequence durationInFrames={s(1.2)}>
        <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center', ...kick }}>
          <Words text="Why it matters" size={120} stagger={4} align="center" highlight={['matters']} />
        </AbsoluteFill>
      </Sequence>
      <Sequence from={s(1.1)}><ProblemStats /></Sequence>
      <Voice id="n03" at={s(0.2)} />
    </AbsoluteFill>
  );
};

const ProblemStats: React.FC = () => {
  const exitA = useExit(s(3.1));
  const exitB = useExit(s(6.6));
  return (
    <AbsoluteFill>
      <Sequence from={0} durationInFrames={s(3.5)}>
        <AbsoluteFill style={exitA}><BigStat label="strokes leave a person without words">1 in 3</BigStat></AbsoluteFill>
      </Sequence>
      <Sequence from={s(3.4)} durationInFrames={s(3.6)}>
        <AbsoluteFill style={exitB}><BigStat label="people in the US live with aphasia"><Counter to={2000000} dur={s(1.4)} suffix="+" /></BigStat></AbsoluteFill>
      </Sequence>
      <Sequence from={s(6.8)}>
        <AbsoluteFill style={{ justifyContent: 'center', padding: '0 220px', gap: 48 }}>
          <Words text="Words per minute" size={64} />
          <Bar label="Speaking" value="140–150" pct={100} color={C.accent} delay={s(0.3)} />
          <Bar label="Picture-board AAC" value="10–16" pct={11} color={C.urgent} delay={s(1.6)} />
          <Words text="Conversations move on without them." delay={s(3.6)} stagger={4} size={52} weight={400} color={C.muted} />
        </AbsoluteFill>
      </Sequence>
      <div style={{ position: 'absolute', left: 80, bottom: 40, fontFamily: FONT, fontSize: 24, color: C.muted }}>
        Sources: National Aphasia Association; Yusufali et al., 2023.
      </div>
      <Sfx id="pop" at={s(0.2)} volume={0.35} />
      <Sfx id="pop" at={s(3.6)} volume={0.35} />
    </AbsoluteFill>
  );
};

/* 3 ─ Logo ──────────────────────────────────────────────────── */
export const LogoReveal: React.FC = () => {
  const p = useSpring(s(1.2), { damping: 18 });
  return (
    <AbsoluteFill>
      <Backdrop />
      <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center', flexDirection: 'column', gap: 18 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 44 }}>
          <Logo size={210} delay={s(0.1)} />
          <Words text="Halfway" delay={s(0.55)} size={210} stagger={0} style={{ letterSpacing: -6 }} />
        </div>
        <div style={{ opacity: p, transform: `translateY(${(1 - p) * 20}px)`, fontFamily: FONT, fontSize: 52, color: C.muted }}>
          A few taps. A whole sentence. <span style={{ color: C.accent, fontWeight: 700 }}>Your own voice.</span>
        </div>
        <div style={{ opacity: p, transform: `translateY(${(1 - p) * 20}px)`, marginTop: 6, fontFamily: FONT, fontSize: 34, letterSpacing: 1, color: C.muted }}>
          A free AAC app for people with aphasia
        </div>
      </AbsoluteFill>
      <Sfx id="chime" at={s(0.15)} volume={0.45} />
      <Voice id="n04" at={s(0.7)} />
    </AbsoluteFill>
  );
};

/* Shared: a tablet placed in the frame, entering in 3D, with a camera that can zoom to a screen point. */
type Zoom = { from: number; to: number; at: [number, number]; scale: number; release?: number };
const TABLET_W = 1240;

const TabletShot: React.FC<{
  children: React.ReactNode; enterFrom?: 'left' | 'right' | 'bottom'; zooms?: Zoom[]; tilt?: number; dark?: boolean; width?: number; offsetX?: number;
}> = ({ children, enterFrom = 'bottom', zooms = [], tilt = 0, dark, width = TABLET_W, offsetX = 0 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame, fps, config: { damping: 18, stiffness: 70, mass: 1.1 } });
  const k = width / SCREEN_W;
  const bezel = Math.round(width * 0.016);
  const tabletH = SCREEN_H * k + bezel * 2;
  const left = 960 - (width + bezel * 2) / 2 + offsetX;
  const top = 540 - tabletH / 2 - 10;
  const rotY = (enterFrom === 'left' ? 32 : enterFrom === 'right' ? -32 : 0) * (1 - enter) + tilt;
  const rotX = (enterFrom === 'bottom' ? 24 : 6) * (1 - enter);
  const tx = (enterFrom === 'left' ? -700 : enterFrom === 'right' ? 700 : 0) * (1 - enter);
  const ty = (enterFrom === 'bottom' ? 420 : 60) * (1 - enter);

  // Camera: combine zoom moves (each eases in, holds, and releases).
  let z = 1;
  let fx = 960;
  let fy = 540;
  let pull = 0;
  for (const zm of zooms) {
    const inP = interpolate(frame, [zm.from, zm.from + 18], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic) });
    const outP = zm.release != null ? interpolate(frame, [zm.release, zm.release + 16], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic) }) : 0;
    const p = inP * (1 - outP);
    if (p > 0) {
      const slow = interpolate(frame, [zm.from, zm.to], [0, 0.04], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
      z = 1 + (zm.scale - 1 + slow) * p;
      fx = left + bezel + zm.at[0] * k;
      fy = top + bezel + zm.at[1] * k;
      pull = p;
    }
  }
  return (
    <AbsoluteFill style={{ perspective: 2600 }}>
      <AbsoluteFill style={{ transformOrigin: `${fx}px ${fy}px`, transform: `translate(${(960 - fx) * pull}px, ${(540 - fy) * pull}px) scale(${z})` }}>
        <div style={{
          position: 'absolute', left, top, opacity: Math.min(1, enter * 1.6),
          transform: `translate(${tx}px, ${ty}px) rotateY(${rotY}deg) rotateX(${rotX}deg) scale(${0.86 + enter * 0.14})`,
        }}>
          <Tablet width={width} dark={dark}>{children}</Tablet>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/* 4 ─ The main demo: bad + leg, as a real screen recording ──── */
const LiveBadge: React.FC = () => {
  const frame = useCurrentFrame();
  const p = useSpring(s(0.4), { damping: 14 });
  const blink = 0.55 + 0.45 * Math.cos((frame / 30) * Math.PI);
  return (
    <div style={{ position: 'absolute', left: 80, top: 18, display: 'flex', alignItems: 'center', gap: 16, padding: '14px 30px 14px 24px', borderRadius: 60, background: C.surface, boxShadow: '0 16px 40px rgba(0,0,0,.15)', transform: `translateX(${(1 - p) * -60}px)`, opacity: p, fontFamily: FONT }}>
      <div style={{ width: 18, height: 18, borderRadius: 9, background: '#D8402A', opacity: blink, boxShadow: '0 0 0 6px rgba(216,64,42,.15)' }} />
      <span style={{ fontSize: 30, fontWeight: 700, color: C.ink }}>Live app</span>
      <span style={{ fontSize: 30, color: C.muted }}>· real screen recording, no edits</span>
    </div>
  );
};
export const DemoMain: React.FC = () => {
  const frame = useCurrentFrame();
  const glow = interpolate(frame, [s(0.9), s(1.2), s(2.6), s(3.0)], [0, 1, 1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  return (
    <AbsoluteFill>
      <Backdrop />
      <TabletShot zooms={[
        { from: s(6.7), to: s(9.8), at: P.replies as unknown as [number, number], scale: 1.42, release: s(9.9) },
        { from: s(11.4), to: s(16.8), at: [720, 840], scale: 1.3 },
      ]}>
        <OffthreadVideo src={staticFile('screens/real-run.mp4')} muted style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }} />
        <div style={{ position: 'absolute', left: 48, top: 96, width: 1344, height: 86, borderRadius: 22, boxShadow: `0 0 0 6px ${C.accentBright}`, opacity: glow }} />
        <VoiceRings x={720} y={902} from={s(11.6)} to={s(14.4)} />
        <Cursor appearAt={s(2.4)} stops={[
          { at: s(2.4), x: 900, y: 860 },
          { at: s(3.4), x: P.bad[0], y: P.bad[1], tap: true },
          { at: s(5.4), x: P.bodyTab[0], y: P.bodyTab[1], tap: true },
          { at: s(6.3), x: P.leg[0], y: P.leg[1], tap: true },
          { at: s(8.4), x: 760, y: 760 },
          { at: s(10.8), x: P.card1[0], y: P.card1[1], tap: true },
          { at: s(12.6), x: 520, y: 560 },
        ]} />
      </TabletShot>
      <Caption delay={s(1.0)} out={s(3.3)}>Anna asks: “How did you sleep last night?”</Caption>
      <Caption delay={s(3.5)} out={s(6.2)}>Daniel taps <Hi>bad</Hi>…</Caption>
      <Caption delay={s(6.4)} out={s(10.4)}>…and <Hi>leg</Hi>. Three whole sentences appear.</Caption>
      <Caption delay={s(11.0)} out={s(16.6)}><Speaker />“Badly. My leg hurt all night.”</Caption>
      <LiveBadge />
      <Sfx id="whoosh" at={0} volume={0.35} />
      <Sfx id="tap" at={s(3.4)} /><Sfx id="tap" at={s(5.4)} /><Sfx id="tap" at={s(6.3)} /><Sfx id="tap" at={s(10.8)} />
      <Sfx id="pop" at={s(6.5)} volume={0.4} />
      <Voice id="n06" at={s(0.8)} />
      <Voice id="n07" at={s(3.0)} />
      <Voice id="n08" at={s(6.1)} />
      <Voice id="d01" at={s(11.0)} />
    </AbsoluteFill>
  );
};

/* 5–6 ─ Other partners ─────────────────────────────────────── */
const PartnerTag: React.FC<{ initial: string; name: string; role: string; bg: string }> = ({ initial, name, role, bg }) => {
  const p = useSpring(s(0.5), { damping: 14 });
  return (
    <div style={{ position: 'absolute', left: 80, top: 60, display: 'flex', alignItems: 'center', gap: 18, padding: '14px 30px 14px 14px', borderRadius: 60, background: C.surface, boxShadow: '0 16px 40px rgba(0,0,0,.15)', transform: `translateX(${(1 - p) * -60}px)`, opacity: p, fontFamily: FONT }}>
      <div style={{ width: 64, height: 64, borderRadius: 32, background: bg, display: 'grid', placeItems: 'center', fontWeight: 700, fontSize: 26, color: C.ink }}>{initial}</div>
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        <span style={{ fontSize: 22, color: C.muted }}>Talking with</span>
        <span style={{ fontSize: 34, fontWeight: 700, color: C.ink }}>{name} <span style={{ fontWeight: 400, color: C.muted }}>· {role}</span></span>
      </div>
    </div>
  );
};

export const Doctor: React.FC = () => (
  <AbsoluteFill>
    <Backdrop tint="rgba(213,230,248,0.8)" />
    <TabletShot enterFrom="right" tilt={-4} zooms={[{ from: s(3.6), to: s(9), at: [P.card2[0], P.card2[1] + 40], scale: 1.38 }]}>
      <ScreenStack shots={[{ at: 0, src: 'f-doctor.png' }]} />
      <VoiceRings x={P.card2[0]} y={P.card2[1]} from={s(4.0)} to={s(8.4)} />
    </TabletShot>
    <PartnerTag initial="Dr" name="Dr. Lee" role="neurologist" bg="#D6EFD0" />
    <Caption delay={s(0.6)} out={s(3.8)}>With his doctor: <Hi>head</Hi> + <Hi>medicine</Hi></Caption>
    <Caption delay={s(4.0)} out={s(8.8)}><Speaker />“My head is aching a bit. Could I have some medicine, please?”</Caption>
    <Voice id="n10" at={s(0.4)} />
    <Voice id="d02" at={s(4.0)} />
    <Sfx id="whoosh" at={0} volume={0.3} />
  </AbsoluteFill>
);

/** An either-or question turns Yes / No into the two options: one tap answers. */
export const Son: React.FC = () => {
  const frame = useCurrentFrame();
  const glow = interpolate(frame, [s(2.9), s(3.2), s(5.0), s(5.4)], [0, 1, 1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  return (
    <AbsoluteFill>
      <Backdrop tint="rgba(251,239,194,0.9)" />
      <TabletShot enterFrom="left" tilt={4} zooms={[{ from: s(2.6), to: s(8.4), at: [P.coffee[0] - 260, P.coffee[1] + 80], scale: 1.36 }]}>
        <ScreenStack shots={[{ at: 0, src: 'g-choice.png' }]} />
        <div style={{ position: 'absolute', left: 1176, top: 438, width: 222, height: 428, borderRadius: 28, boxShadow: `0 0 0 6px ${C.accentBright}`, opacity: glow }} />
        <VoiceRings x={P.coffee[0]} y={P.coffee[1]} from={s(5.8)} to={s(7.6)} />
        <Cursor appearAt={s(3.6)} stops={[
          { at: s(3.6), x: 900, y: 760 },
          { at: s(5.5), x: P.coffee[0], y: P.coffee[1], tap: true },
          { at: s(7.4), x: 1100, y: 700 },
        ]} />
      </TabletShot>
      <PartnerTag initial="M" name="Max" role="son" bg="#D5E6F8" />
      <Caption delay={s(0.6)} out={s(2.8)}>Max asks: “Coffee or tea, Dad?”</Caption>
      <Caption delay={s(3.0)} out={s(5.4)}>Yes and No become <Hi>Coffee</Hi> and <Hi>Tea</Hi></Caption>
      <Caption delay={s(5.8)} out={s(8.2)}><Speaker />“Coffee.” One tap.</Caption>
      <Voice id="n11" at={s(0.4)} />
      <Voice id="d03" at={s(5.8)} />
      <Sfx id="whoosh" at={0} volume={0.3} />
      <Sfx id="pop" at={s(3.0)} volume={0.35} />
      <Sfx id="tap" at={s(5.5)} />
    </AbsoluteFill>
  );
};

/* 7 ─ Urgent ────────────────────────────────────────────────── */
export const Urgent: React.FC = () => {
  const frame = useCurrentFrame();
  const flash = interpolate(frame, [s(3.0), s(3.1), s(3.8)], [0, 0.35, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  return (
    <AbsoluteFill>
      <Backdrop dark />
      <AbsoluteFill style={{ background: 'radial-gradient(50% 50% at 50% 45%, rgba(194,73,26,0.35), transparent 70%)' }} />
      <TabletShot zooms={[{ from: s(2.2), to: s(6.6), at: [720, 400], scale: 1.25 }]} dark>
        <ScreenStack shots={[{ at: 0, src: 'h-urgent.png' }]} />
        <VoiceRings x={720} y={357} from={s(3.2)} to={s(6.0)} color="#FF8A5C" />
        <Cursor appearAt={s(1.6)} stops={[{ at: s(1.6), x: 1000, y: 700 }, { at: s(3.0), x: 720, y: 357, tap: true }, { at: s(5.0), x: 900, y: 600 }]} />
      </TabletShot>
      <AbsoluteFill style={{ background: '#FF8A5C', opacity: flash, mixBlendMode: 'screen' }} />
      <Caption delay={s(0.5)} out={s(3.0)} dark>Help is always one tap away.</Caption>
      <Caption delay={s(3.2)} out={s(6.4)} dark><Speaker />“I’m in pain. Please help me.”</Caption>
      <Voice id="n12" at={s(0.4)} />
      <Voice id="d04" at={s(3.2)} volume={1} />
      <Sfx id="tap" at={s(3.0)} />
    </AbsoluteFill>
  );
};

/* 8 ─ Personal + devices ───────────────────────────────────── */
export const Personal: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const partB = s(6.9);
  const lines = [['His style.', 0.6], ['His sayings.', 2.0], ['His people.', 3.3], ['His voice.', 4.8]] as const;
  const outA = interpolate(frame, [partB - 10, partB], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const phone = spring({ frame: frame - partB, fps, config: { damping: 16, stiffness: 70 } });
  const darkTab = spring({ frame: frame - partB - 8, fps, config: { damping: 18, stiffness: 60 } });
  const settingsIn = spring({ frame, fps, config: { damping: 18, stiffness: 70 } });
  return (
    <AbsoluteFill>
      <Backdrop />
      <AbsoluteFill style={{ opacity: outA }}>
        <div style={{ position: 'absolute', left: 90, top: 150, perspective: 2400 }}>
          <div style={{ transform: `rotateY(${18 - settingsIn * 6}deg) translateX(${(1 - settingsIn) * -400}px)`, opacity: settingsIn }}>
            <Tablet width={1040}><ScreenStack shots={[{ at: 0, src: 'i-settings.png' }]} /></Tablet>
          </div>
        </div>
        <div style={{ position: 'absolute', left: 1240, top: 300, display: 'flex', flexDirection: 'column', gap: 18 }}>
          {lines.map(([t, at]) => <Words key={t} text={t} delay={s(at)} size={92} stagger={3} highlight={['voice']} />)}
        </div>
      </AbsoluteFill>
      {frame >= partB - 2 && (
        <AbsoluteFill>
          <div style={{ position: 'absolute', left: 230, top: 120, transform: `translateY(${(1 - phone) * 900}px) rotate(${(1 - phone) * -10}deg)` }}>
            <Phone height={800} src="j-phone.png" />
          </div>
          <div style={{ position: 'absolute', left: 760, top: 210, perspective: 2400, opacity: darkTab }}>
            <div style={{ transform: `translateX(${(1 - darkTab) * 700}px) rotateY(${-14 * (1 - darkTab) - 6}deg)` }}>
              <Tablet width={1000} dark><ScreenStack shots={[{ at: 0, src: 'k-dark.png' }]} /></Tablet>
            </div>
          </div>
          <Caption delay={partB + s(0.5)}>Tablet or phone. Light or dark.</Caption>
        </AbsoluteFill>
      )}
      <Voice id="n13" at={s(0.4)} />
      <Voice id="n14" at={s(7.1)} />
      <Sfx id="whoosh" at={partB - 4} volume={0.35} />
    </AbsoluteFill>
  );
};

/* 9 ─ How it works ─────────────────────────────────────────── */
const Node: React.FC<{ x: number; y: number; title: string; sub: string; at: number; keyNode?: boolean }> = ({ x, y, title, sub, at, keyNode }) => {
  const p = useSpring(at, { damping: 13, stiffness: 130 });
  return (
    <div style={{
      position: 'absolute', left: x, top: y, width: 330, padding: '30px 32px', borderRadius: 30, fontFamily: FONT,
      background: keyNode ? C.mintSoft : C.surface, border: `${keyNode ? 5 : 3}px solid ${keyNode ? C.accent : '#D6D3CA'}`,
      boxShadow: '0 24px 60px rgba(23,24,28,.12)', transform: `translateY(${(1 - p) * 40}px) scale(${0.85 + p * 0.15})`, opacity: p,
    }}>
      <div style={{ fontSize: 40, fontWeight: 700, color: C.ink, lineHeight: 1.1 }}>{title}</div>
      <div style={{ fontSize: 26, color: C.muted, marginTop: 10 }}>{sub}</div>
    </div>
  );
};

const Link: React.FC<{ x1: number; x2: number; y: number; at: number }> = ({ x1, x2, y, at }) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [at, at + 12], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const dot = ((frame - at) % 30) / 30;
  return (
    <>
      <div style={{ position: 'absolute', left: x1, top: y - 3, width: (x2 - x1) * p, height: 6, borderRadius: 3, background: C.accent }} />
      {p >= 1 && <div style={{ position: 'absolute', left: x1 + (x2 - x1) * dot - 9, top: y - 9, width: 18, height: 18, borderRadius: 9, background: C.accentBright, boxShadow: `0 0 18px ${C.accentBright}` }} />}
    </>
  );
};

const Badge: React.FC<{ text: string; at: number }> = ({ text, at }) => {
  const p = useSpring(at, { damping: 11, stiffness: 160 });
  return (
    <div style={{ fontFamily: FONT, fontSize: 40, fontWeight: 700, padding: '18px 36px', borderRadius: 50, background: C.ink, color: C.paper, transform: `scale(${p})`, opacity: p }}>{text}</div>
  );
};

export const HowItWorks: React.FC = () => {
  const y = 470;
  return (
    <AbsoluteFill>
      <Backdrop />
      <div style={{ position: 'absolute', left: 120, top: 110 }}>
        <Words text="Everything runs on the device." size={84} stagger={3} delay={s(0.2)} highlight={['device']} />
      </div>
      <Node x={110} y={y - 90} title="Instant engine" sub="Every device, 0 ms" at={s(2.6)} />
      <Link x1={440} x2={560} y={y} at={s(4.2)} />
      <Node x={560} y={y - 90} title="On-device AI" sub="Qwen 2.5 · WebGPU" at={s(4.4)} />
      <Link x1={890} x2={1010} y={y} at={s(6.0)} />
      <Node x={1010} y={y - 90} title="Quality filter" sub="Checks every sentence" at={s(6.2)} keyNode />
      <Link x1={1340} x2={1460} y={y} at={s(8.2)} />
      <Node x={1460} y={y - 90} title="Natural voice" sub="Kokoro · WebAssembly" at={s(8.4)} />
      <div style={{ position: 'absolute', left: 0, right: 0, top: 760, display: 'flex', justifyContent: 'center', gap: 28 }}>
        <Badge text="No server" at={s(10.0)} />
        <Badge text="No account" at={s(10.9)} />
        <Badge text="Works offline" at={s(11.9)} />
      </div>
      <Voice id="n15" at={s(0.4)} />
      {[2.6, 4.4, 6.2, 8.4, 10.0, 10.9, 11.9].map((t) => <Sfx key={t} id="pop" at={s(t)} volume={0.28} />)}
    </AbsoluteFill>
  );
};

/* 10 ─ Trust ────────────────────────────────────────────────── */
const Stat: React.FC<{ big: string; label: string; at: number }> = ({ big, label, at }) => {
  const p = useSpring(at, { damping: 14 });
  return (
    <div style={{ fontFamily: FONT, opacity: p, transform: `translateY(${(1 - p) * 30}px)` }}>
      <div style={{ fontSize: 110, fontWeight: 700, color: C.mint, letterSpacing: -3, lineHeight: 1 }}>{big}</div>
      <div style={{ fontSize: 34, color: '#B8BAC2', marginTop: 10 }}>{label}</div>
    </div>
  );
};

export const Trust: React.FC = () => (
  <AbsoluteFill>
    <Backdrop dark />
    <AbsoluteFill style={{ padding: '170px 160px', gap: 20 }}>
      <Words text="Fast enough for a real conversation." size={88} color={C.paper} delay={s(0.3)} stagger={4} />
      <Words text="Careful enough to trust." size={88} color={C.mint} delay={s(2.6)} stagger={4} />
      <div style={{ display: 'flex', gap: 120, marginTop: 90 }}>
        <Stat big="~2 s" label="to an AI sentence" at={s(1.2)} />
        <Stat big="0.01 s" label="from tap to voice" at={s(2.0)} />
        <Stat big="92" label="automated tests" at={s(3.0)} />
      </div>
    </AbsoluteFill>
    <Voice id="n16" at={s(0.3)} />
  </AbsoluteFill>
);

/* 11 ─ Close ────────────────────────────────────────────────── */
export const Close: React.FC = () => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const logoP = useSpring(s(3.2), { damping: 16 });
  const nextP = useSpring(s(4.4), { damping: 18 });
  const fadeOut = interpolate(frame, [durationInFrames - s(0.8), durationInFrames], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  return (
    <AbsoluteFill style={{ opacity: fadeOut, background: '#000' }}>
      <AbsoluteFill style={{ background: `radial-gradient(70% 70% at 30% 30%, #138A75, ${C.accent} 60%, #0A4E42)` }} />
      <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center', flexDirection: 'column', gap: 60, paddingBottom: 120 }}>
        <Words text="Daniel just answered." size={130} color={C.paper} delay={s(0.5)} stagger={6} align="center" />
        <div style={{ display: 'flex', alignItems: 'center', gap: 28, opacity: logoP, transform: `translateY(${(1 - logoP) * 30}px)` }}>
          <Logo size={100} delay={s(3.2)} dark />
          <span style={{ fontFamily: FONT, fontSize: 92, fontWeight: 700, color: C.paper, letterSpacing: -2 }}>Halfway</span>
        </div>
        <div style={{ opacity: logoP, fontFamily: FONT, fontSize: 44, color: '#CFEDE6' }}>A few taps. A whole sentence. Your own voice.</div>
      </AbsoluteFill>
      <div style={{ position: 'absolute', bottom: 56, left: 0, right: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 22, fontFamily: FONT, opacity: nextP, transform: `translateY(${(1 - nextP) * 24}px)` }}>
        <div style={{ padding: '14px 34px', borderRadius: 50, background: 'rgba(255,255,255,.14)', boxShadow: 'inset 0 0 0 2px rgba(255,255,255,.28)', fontSize: 36, color: C.paper }}>
          Try it now: <span style={{ fontWeight: 700 }}>mmrksmm.github.io/Halfway</span>
        </div>
        <div style={{ fontSize: 26, color: '#CFEDE6' }}>
          Next: testing with speech therapists · more languages · picture symbols
        </div>
      </div>
      <Voice id="n17" at={s(0.5)} />
      <Sfx id="chime" at={s(3.2)} volume={0.4} />
    </AbsoluteFill>
  );
};
