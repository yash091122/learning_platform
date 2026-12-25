// He lives here, above the whole page: one canvas behind everything, and one Jellico that every section shares.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { BackdropCanvas } from './Backdrop';
import { LOOKS } from '../content/story';
import { useVariant } from '../content/variant';
import { Reel } from './reel';
import { useCompany } from './useCompany';
import { JellicoContext } from './useJellico';
import { useReady } from './useReady';
import { useRoles } from './useRoles';
import { useScroll } from './useScroll';
import { useStage, type Hands } from './useStage';
import { useTheme } from './useTheme';

export function JellicoProvider({ children }: { children: ReactNode }) {
  const canvas = useRef<HTMLCanvasElement>(null), hands = useRef<Hands>(null), [reel] = useState(() => new Reel()), { face, backdrop, called } = useVariant();
  const { redrawn, ...onStage } = useStage(canvas, hands, reel), { stage, open, scene, step } = onStage;
  const { hands: touch, ...roles } = useRoles(stage, reel, open, scene);
  hands.current = touch;

  const here = LOOKS[scene], chosen = roles.pieces.find((p) => p.id === roles.picked)?.role ?? roles.role;
  useTheme(stage, open, here ?? { flavour: roles.role.flavour, word: called(chosen), mold: roles.role.mold }, scene, redrawn);
  const company = useCompany(stage, reel, !open ? null : scene === 'who' ? 'row' : scene === 'courses' ? 'courses' : scene === 'team' && step === 1 ? 'team' : face && scene === 'be' ? 'mind' : null);
  useScroll(stage, open); useReady(stage, open);

  // he looks up at what he has been asked
  useEffect(() => {
    if (!open || scene !== 'team' || step !== 0) return;
    const s = stage.current; s?.lookAt([0.05, 0.85]);
    return () => s?.lookAt(null);
  }, [stage, open, scene, step]);

  return (
    <JellicoContext value={{ ...onStage, ...roles, ...company, reel, tap: touch.tap }}>
      {backdrop && <BackdropCanvas name={backdrop} moving={roles.auto} />}
      <canvas ref={canvas} className="set" aria-hidden="true" />
      {children}
    </JellicoContext>
  );
}
