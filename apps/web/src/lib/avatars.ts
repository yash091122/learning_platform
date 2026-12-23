/* Illustrated avatars in /public/avatars (rendered from /public/avatar, compressed to WebP).
   A seed picks one: BOY(n) and GIRL(n) keep names and faces matched. */
const BOYS = 5;
const GIRLS = 6;

export const AVATARS = [
  ...Array.from({ length: BOYS }, (_, i) => `/avatars/boy-${i + 1}.webp`),
  ...Array.from({ length: GIRLS }, (_, i) => `/avatars/girl-${i + 1}.webp`),
];

export const BOY = (n: number) => n % BOYS;
export const GIRL = (n: number) => BOYS + (n % GIRLS);
export const avatarSrc = (seed: number) => AVATARS[((seed % AVATARS.length) + AVATARS.length) % AVATARS.length];
