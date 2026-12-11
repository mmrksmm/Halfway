import React from 'react';
import { AbsoluteFill, Audio, interpolate, staticFile } from 'remotion';
import { TransitionSeries, springTiming } from '@remotion/transitions';
import { fade } from '@remotion/transitions/fade';
import { slide } from '@remotion/transitions/slide';
import { wipe } from '@remotion/transitions/wipe';
import { iris } from '@remotion/transitions/iris';
import { pushCut } from '@remotion/transitions/push-cut';
import { ColdOpen, Close, DemoMain, Doctor, HowItWorks, LogoReveal, Personal, Problem, Son, Trust, Urgent } from './scenes';
import { H, s, W } from './theme';

const SCENES: { C: React.FC; dur: number }[] = [
  { C: ColdOpen, dur: s(7.2) },
  { C: Problem, dur: s(13.2) },
  { C: LogoReveal, dur: s(4.8) },
  { C: DemoMain, dur: s(16.8) },
  { C: Doctor, dur: s(9.0) },
  { C: Son, dur: s(8.4) },
  { C: Urgent, dur: s(6.6) },
  { C: Personal, dur: s(11.0) },
  { C: HowItWorks, dur: s(14.2) },
  { C: Trust, dur: s(6.4) },
  { C: Close, dur: s(8.6) },
];

const t = (frames: number) => springTiming({ config: { damping: 200 }, durationInFrames: frames });

const TRANSITIONS = [
  { p: wipe({ direction: 'from-bottom' }), d: 20 },
  { p: fade(), d: 16 },
  { p: pushCut(), d: 20 },
  { p: slide({ direction: 'from-right' }), d: 20 },
  { p: slide({ direction: 'from-left' }), d: 20 },
  { p: iris({ width: W, height: H }), d: 22 },
  { p: slide({ direction: 'from-bottom' }), d: 20 },
  { p: fade(), d: 18 },
  { p: wipe({ direction: 'from-top-left' }), d: 20 },
  { p: iris({ width: W, height: H }), d: 24 },
];

export const TOTAL = SCENES.reduce((a, sc) => a + sc.dur, 0) - TRANSITIONS.reduce((a, tr) => a + tr.d, 0);

export const HalfwayDemo: React.FC = () => (
  <AbsoluteFill style={{ background: '#000' }}>
    <TransitionSeries>
      {SCENES.flatMap(({ C, dur }, i) => {
        const items = [<TransitionSeries.Sequence key={`s${i}`} durationInFrames={dur}><C /></TransitionSeries.Sequence>];
        const tr = TRANSITIONS[i];
        if (tr) items.push(<TransitionSeries.Transition key={`t${i}`} presentation={tr.p as never} timing={t(tr.d)} />);
        return items;
      })}
    </TransitionSeries>
    {/* Soft music bed: quiet under the voices, swells a little at the end. */}
    <Audio
      src={staticFile('sfx/bed.mp3')}
      volume={(f) => interpolate(f, [0, s(2), TOTAL - s(9), TOTAL - s(3), TOTAL], [0, 0.11, 0.11, 0.2, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })}
    />
  </AbsoluteFill>
);
