import React from 'react';
import { Composition } from 'remotion';
import { HalfwayDemo, TOTAL } from './Video';
import { FPS, H, W } from './theme';

export const RemotionRoot: React.FC = () => (
  <Composition id="HalfwayDemo" component={HalfwayDemo} durationInFrames={TOTAL} fps={FPS} width={W} height={H} />
);
