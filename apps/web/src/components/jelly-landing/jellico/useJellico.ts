// What every part of the page can know about him and ask of him.
import { createContext, use } from 'react';
import type { Reel } from './reel';
import type { Company } from './useCompany';
import type { Roles } from './useRoles';
import type { OnStage } from './useStage';

export interface Jellico extends Omit<OnStage, 'redrawn'>, Omit<Roles, 'hands'> {
  /** The row of everybody he can be. */
  reel: Reel;
  /** Who is out there with him, and whether his team is home again. */
  out: Company; whole: boolean;
  /** Press him, or one of his pieces. */
  tap(id: string): void;
}

export const JellicoContext = createContext<Jellico | null>(null);

export function useJellico() {
  const him = use(JellicoContext);
  if (!him) throw new Error('useJellico only works inside <JellicoProvider>');
  return him;
}
