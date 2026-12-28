/* Everything the agent shows is light and movement over one fixed form, worked out per grain here.
   From the Particle Agent component, with what this page has no use for (arms, frames, halo) taken out. */

import { BUST_LIFT, EYE } from "./bust";

export const VERT = `
attribute vec3 aPos;
attribute vec3 aNor;
attribute vec3 aSeed;
attribute float aKind;  // 0: the surface. 1: an eye. 2 and up: gives its own light, as much as is over 2 (glasses, flower).
attribute vec3 aHome;   // its place on the bust; aPos is where it is now

uniform vec2 uCenter;
uniform vec2 uScale;
uniform float uSize;
uniform float uTime;

uniform vec2 uBody;     // yaw, pitch of the whole figure
uniform vec2 uHead;     // extra yaw, pitch of the head, bending at the neck
uniform float uRoll;    // sideways tilt of the head, bending at the neck
uniform vec3 uPointer;  // xy: where it is, in shape units; z: presence 0..1
uniform vec2 uRipple;   // seconds since it started, strength

uniform float uListen;
uniform float uThink;
uniform float uGrid;
uniform float uRows;
uniform float uBars;
uniform float uVoice;
uniform float uEyes;
uniform float uSpeak;
uniform float uGlitch;
uniform float uSleep;
uniform float uShed;
uniform float uLevel;   // how loud the microphone is right now, 0..1
uniform float uDensity; // 1 when the figure is large; less when small, where more of its grains are lit
uniform float uFlare;   // how brightly grains shine on their way

varying float vAlpha;

const float CAMERA = 5.0;
const float CHIN = ${BUST_LIFT.toFixed(3)};
const vec2 EYE = vec2(${EYE.x.toFixed(3)}, ${EYE.y.toFixed(3)});
const vec2 EYE_HALF = vec2(${EYE.halfWidth.toFixed(3)}, ${EYE.halfHeight.toFixed(3)});

float hash(float n) {
  return fract(sin(n * 12.9898) * 43758.5453);
}

// Yaw about y, then pitch about x.
vec3 turn(vec3 v, vec2 by) {
  float cy = cos(by.x);
  float sy = sin(by.x);
  float cp = cos(by.y);
  float sp = sin(by.y);
  vec3 a = vec3(cy * v.x + sy * v.z, v.y, -sy * v.x + cy * v.z);
  return vec3(a.x, cp * a.y - sp * a.z, sp * a.y + cp * a.z);
}

void main() {
  vec3 n0 = normalize(aNor + 0.0001);

  // What this particle is.
  float surface = 1.0 - step(0.5, aKind);
  float isEye = step(0.5, aKind) * (1.0 - step(1.5, aKind));
  float isLit = step(1.5, aKind);
  float solid = 1.0 - isEye;

  // Where on the figure this particle is.
  float hy = aPos.y - CHIN;                    // height above the chin
  float head = smoothstep(0.08, 0.26, hy);     // 1 on the head, 0 on the body
  float front = smoothstep(0.0, 0.6, n0.z);    // 1 on the side that faces out
  float around = atan(aPos.x, aPos.z);         // angle about the spine

  // Each state adds light here, and may raise particles off the surface.
  float glow = 0.0;
  float lift = 0.0;

  // LISTENING — the face warms a little.
  glow += uListen * head * front * 0.16;

  // RIPPLE — a ring spreading from the middle of the face. One per
  // keystroke, and a stronger one when work finishes.
  float reach = distance(aPos, vec3(0.0, CHIN + 0.5, 0.35));
  float ring = exp(-pow((reach - uRipple.x * 1.7) * 8.0, 2.0)) * exp(-uRipple.x * 2.2) * uRipple.y;
  glow += ring * 0.8;
  lift += ring * 0.05;

  // THINKING — the head is cut into bands that each carry streaks of light
  // around it, at their own speeds and in both directions; below the chin,
  // waves climb the body toward the head.
  float band = floor(hy * 10.0);
  float speed = (hash(band) - 0.5) * 5.0;
  float streak = pow(0.5 + 0.5 * sin(around * 2.0 + uTime * speed + hash(band + 7.0) * 6.283), 5.0);
  float climb = pow(0.5 + 0.5 * sin(aPos.y * 7.0 - uTime * 4.5), 10.0);
  glow += uThink * mix(climb * 0.55, streak * 1.1, head);
  lift += uThink * head * streak * 0.035 * (0.5 + aSeed.z);

  // RESEARCH — latitude and longitude, turning slowly.
  float lat = smoothstep(0.9, 1.0, abs(sin(hy * 22.0)));
  float lon = smoothstep(0.9, 1.0, abs(sin(around * 4.0 + uTime * 0.5)));
  glow += uGrid * max(lat, lon) * mix(0.35, 1.0, head) * 0.9;

  // REVIEW — a beam travels down the front; behind it, lines of text.
  // 14 lines per head height, each inked for the top 30% of its row: thin
  // lines with clear space between them. Raise 14 for more lines, raise
  // 0.3 for thicker ones.
  float row = floor(aPos.y * 14.0);
  float inked = step(fract(aPos.y * 14.0), 0.3) * step(0.12, hash(row + 3.0));
  // The page is as wide as the figure is at this height, so the lines run
  // edge to edge on the shoulders as well as on the head. pageHalf follows
  // the bust's outline in bust.ts (head 0.4, neck, then the shoulder slope
  // out to 0.8); if the proportions there change, change it here too.
  float belowChin = CHIN - aPos.y;
  float pageHalf = max(
    0.4 * smoothstep(0.1, -0.05, belowChin),
    clamp(0.16 + (belowChin - 0.04) * 1.9, 0.2, 0.8)
  );
  // 0 at the left margin, 1 at the right; each line stops at its own length.
  // On the body the page is flat. On the head it WRAPS: measured by angle
  // round the skull, a little past each ear, so when the head turns the
  // side that comes into view is already written on.
  float across = mix(aPos.x / (pageHalf * 1.8), around / 3.7, head) + 0.5;
  float text = inked * step(0.0, across) * step(across, 0.7 + 0.3 * hash(row));
  // Likewise the head's lines are not limited to the surface facing out.
  float page = mix(front, smoothstep(-0.45, 0.0, n0.z), head);
  // One pass takes about 3.5s: the beam runs from the crown to below the
  // base in the first 60%, then the whole written page holds for the rest
  // before it clears and the beam starts again.
  float pass = min(fract(uTime * 0.28) / 0.6, 1.0);
  float beamY = 1.15 - pass * 2.4;
  float beam = exp(-pow((aPos.y - beamY) * 14.0, 2.0));
  // The body faces the viewer flatter than the head and sits in the dim
  // hem, so its lines are written brighter to read as strongly as the head's.
  // Kept low on purpose: the lines are a texture on the figure, not a sign.
  float ink = mix(0.62, 0.34, head);
  glow += uRows * page * (text * smoothstep(beamY, beamY + 0.05, aPos.y) * ink + beam * 0.5);

  // ANALYSE — columns rising and falling, each with a bright cap.
  float cell = aPos.x * 8.0 + 0.5;
  float level = -1.0 + (0.45 + 0.55 * (0.5 + 0.5 * sin(uTime * 1.6 + hash(floor(cell)) * 6.283))) * 2.0;
  float inColumn = step(0.18, fract(cell));
  float cap = exp(-pow((aPos.y - level) * 18.0, 2.0));
  glow += uBars * front * inColumn * (step(aPos.y, level) * 0.4 + cap * 0.9);

  // VOICE — sound enters at both sides of the head: a bright point where
  // each ear would be, and rings that spread from them, meet across the
  // face, and run down into the shoulders. They are always faintly there;
  // loudness brightens them and raises them off the surface.
  float heard = distance(vec3(abs(aPos.x), aPos.yz), vec3(0.34, CHIN + 0.5, 0.0));
  float spread = pow(0.5 + 0.5 * sin(heard * 26.0 - uTime * 6.0), 4.0) * exp(-heard * 0.9);
  float entry = exp(-heard * heard * 40.0);
  glow += uVoice * (spread * (1.1 + uLevel * 1.5) + entry * (0.4 + uLevel * 0.9));
  lift += uVoice * spread * uLevel * 0.08;

  // READING — the eyes. They open from a closed line, blink now and then,
  // and jump along a line of text the way reading eyes do: a few quick stops
  // left to right, then back.
  //
  // THEY ARE MADE OF THE HEAD, NOT LAID ON IT. Three things do that: the
  // surface's own grains near each eye are drawn in to it, leaving the socket
  // around it thinner and set back; the eye's own grains are the same size
  // and no brighter than a lit patch of surface; and the light spills onto
  // the face around it.
  float blinkAt = fract(uTime * 0.23);
  float shut = smoothstep(0.0, 0.03, blinkAt) * (1.0 - smoothstep(0.03, 0.09, blinkAt));
  float open = uEyes * (1.0 - 0.93 * shut);
  float stop = floor(fract(uTime * 0.42) * 5.0) / 4.0;
  float gaze = (stop - 0.5) * 0.05 * uEyes;
  vec3 home = aPos;
  if (isEye > 0.5) {
    home.y = EYE.y + (home.y - EYE.y) * open;
    home.x += gaze;
  }
  float eyeSide = sign(aPos.x - gaze + 0.0001);
  vec2 fromEye = vec2(abs(aPos.x - gaze) - EYE.x, aPos.y - EYE.y);
  // Both falloffs are measured in eye sizes, so they follow EYE when the
  // eyes are resized in bust.ts.
  vec2 eyeSq = EYE_HALF * EYE_HALF;
  float halo = exp(-(fromEye.x * fromEye.x / (3.2 * eyeSq.x) + fromEye.y * fromEye.y / (10.0 * eyeSq.y)));
  float drawn = open * exp(-(fromEye.x * fromEye.x / (2.0 * eyeSq.x) + fromEye.y * fromEye.y / (4.4 * eyeSq.y))) * front * head * surface;
  // Toward the nearest point of the eye's centre line.
  float lineX = clamp(fromEye.x, -EYE_HALF.x * 0.8, EYE_HALF.x * 0.8);
  // THE BRIDGE STAYS WHOLE. Grains are drawn in from above, below and the
  // outer side of each eye, never from the space between the two: taking
  // them from there left a bare strip down the middle of the face. That
  // space is lit a little instead, so the eyes read as set in one brow.
  float outer = smoothstep(EYE.x - 1.7 * EYE_HALF.x, EYE.x - 0.9 * EYE_HALF.x, abs(aPos.x - gaze));
  float bridge = exp(-(aPos.x * aPos.x / (0.5 * EYE.x * EYE.x) + fromEye.y * fromEye.y / (14.0 * eyeSq.y)));
  home.x += eyeSide * (lineX - fromEye.x) * drawn * 0.55 * outer;
  home.y -= fromEye.y * drawn * 0.55 * outer;
  glow += drawn * 0.7 + open * (halo * 0.45 + bridge * 0.22) * front * head * surface;
  lift -= open * halo * outer * front * head * 0.03;
  // An eye is brightest along its middle and thins out to its lids and
  // corners.
  vec2 inEye = vec2(abs(aPos.x) - EYE.x, aPos.y - EYE.y) / EYE_HALF;
  float core = exp(-(inEye.x * inEye.x * 1.1 + inEye.y * inEye.y * 2.6));

  // SPEAKING — a voice line where a mouth would be: thin at rest, opening
  // into a waveform with each syllable of a made-up voice.
  float babble = abs(sin(uTime * 7.0) * sin(uTime * 2.3 + 1.0)) * (0.6 + 0.4 * sin(uTime * 13.0));
  float mouthHalf = 0.21;
  float mouthX = aPos.x / mouthHalf;
  float lips = max(0.0, 1.0 - abs(mouthX));
  float wave = (0.01 + 0.075 * babble * abs(sin(aPos.x * 46.0 + uTime * 9.0))) * lips;
  float mouthY = abs(aPos.y - (CHIN + 0.3));
  glow += uSpeak * step(mouthY, wave) * front * surface * 1.3;

  // ERROR — the figure is cut into slices, and a few at a time slip
  // sideways and flare, several times a second.
  float slice = floor(aPos.y * 16.0);
  float beat = floor(uTime * 7.0);
  float slip = (hash(slice + beat * 1.7) - 0.5) * step(0.72, hash(slice * 3.1 + beat));
  home.x += uGlitch * slip * 0.22 * solid;
  glow += uGlitch * abs(slip) * 0.9;

  // ASLEEP — a slow swell, in and out. (The dimming is in the lighting.)
  home *= 1.0 + uSleep * 0.012 * sin(uTime * 1.2);

  // STREAMING — about a third of the grains on the sides of the head keep
  // leaving it: out sideways, lifting and fading as they go, then starting
  // again from the surface.
  float leaving = uShed * step(aSeed.x, 0.32) * head * surface * smoothstep(0.1, 0.3, abs(aPos.x));
  float trip = fract(uTime * 0.25 + aSeed.y);
  home += leaving * 0.9 * vec3(
    sign(aPos.x) * trip * (0.5 + aSeed.z),
    trip * trip * 0.35 + (aSeed.z - 0.5) * trip * 0.3,
    (aSeed.x - 0.16) * trip
  );
  glow += leaving * (1.0 - trip) * 0.6;
  float fade = 1.0 - leaving * trip;

  // Idle drift: each particle wanders a hair around its place, so the figure
  // is never perfectly still.
  vec3 drift = vec3(
    sin(uTime * (0.5 + aSeed.x) + aSeed.y * 6.283),
    cos(uTime * (0.4 + aSeed.y) + aSeed.z * 6.283),
    sin(uTime * (0.45 + aSeed.z) + aSeed.x * 6.283)
  );
  vec3 p = home + (drift * 0.007 + n0 * lift) * vec3(solid, solid, surface);

  // POSE. The head turns about the base of the neck, and the turn fades out
  // down the neck so it bends instead of shearing. Then the whole figure
  // turns, a little, with it.
  float bend = smoothstep(-0.05, 0.3, hy);
  vec3 pivot = vec3(0.0, CHIN + 0.02, 0.0);
  p = turn(p - pivot, uHead * bend);
  vec3 n = turn(n0, uHead * bend);
  // The tilt is the gesture that reads on a head with no face: a turn of a
  // featureless egg is nearly invisible, a tilt is not.
  float cr = cos(uRoll * bend);
  float sr = sin(uRoll * bend);
  p = vec3(cr * p.x - sr * p.y, sr * p.x + cr * p.y, p.z) + pivot;
  n = vec3(cr * n.x - sr * n.y, sr * n.x + cr * n.y, n.z);
  p = turn(p, uBody);
  n = turn(n, uBody);

  // ON ITS WAY. A grain away from its place belongs to no body: it lies
  // flat on the page, exactly where the springs have it, so it can spell a
  // sentence. It turns into surface as it lands.
  float loose = smoothstep(0.05, 0.5, distance(aPos, aHome));
  p = mix(p, aPos + drift * 0.05 * (1.0 - uFlare), loose);

  float persp = CAMERA / (CAMERA - p.z);
  vec2 screen = p.xy * persp;

  // POINTER. The cursor is a light: grains near it shine, and part by a hair.
  vec2 away = screen - uPointer.xy;
  float near = exp(-dot(away, away) * 14.0) * uPointer.z;
  screen += normalize(away + 0.0001) * near * 0.018;

  gl_Position = vec4(uCenter + screen * uScale, 0.0, 1.0);

  // LIGHTING. A black, glossy solid: nearly dark where the surface faces the
  // viewer, bright along the rim where it turns away, with one soft key light
  // from above-left. Surfaces facing away from the camera are almost culled,
  // which is what makes a cloud of points read as a solid.
  vec3 toCamera = normalize(vec3(-p.xy, CAMERA - p.z));
  float facing = dot(n, toCamera);
  float rim = pow(1.0 - clamp(abs(facing), 0.0, 1.0), 2.4);
  float key = max(dot(n, normalize(vec3(-0.5, 0.8, 0.55))), 0.0);
  // A faint bounce from below and in front. It lights only surfaces that
  // face downward — the underside of the jaw — which is what separates the
  // chin from the neck behind it.
  float bounce = max(dot(n, normalize(vec3(0.0, -0.85, 0.5))), 0.0);
  // SPARKLE. No two grains shine alike: most are unlit, many are faint, a few
  // are bright. That is what makes it dust in the dark and not a drawn line.
  float spark = step(aSeed.y, mix(0.95, 0.42, uDensity)) * (0.45 + 2.6 * pow(aSeed.z, 6.0));
  float light = (0.2 + 0.25 * key * key + 0.55 * rim + 0.3 * pow(bounce, 3.0)) * spark;
  // While a pattern is showing, the rest of the surface steps back for it.
  light *= 1.0 - 0.3 * max(max(uGrid, uRows), max(uBars, max(uThink, max(uVoice, uEyes))));
  light += glow * (0.35 + 0.65 * spark) + near * 0.8 * spark;
  // A feature gives its own light and takes none from the scene: dark until
  // its state is on, then full.
  light = mix(light, 0.8 * open * core, isEye);
  light = mix(light, aKind - 2.0 + (glow + near) * 0.4, isLit);
  // Asleep: most of the light goes out, and what is left breathes.
  light *= mix(1.0, 0.3 + 0.14 * sin(uTime * 1.2), uSleep);
  light *= fade;
  light *= mix(0.1, 1.0, smoothstep(-0.2, 0.15, facing));
  // THE HEM. The body does not end at an edge: from the chest down it fades
  // steadily into the dark, and is gone before the surface stops.
  float hem = smoothstep(-1.0, -0.3, aPos.y);
  // REVIEW writes on the whole body, so there the hem starts much lower:
  // the chest and stomach stay lit and only the last strip fades out.
  hem = mix(hem, smoothstep(-0.92, -0.62, aPos.y), uRows);
  light *= hem;
  light *= 0.85 + 0.15 * sin(uTime * 1.3 + aSeed.x * 40.0);
  // Loose, half of them carry the light and the other half stay unseen until
  // they land. Before the first question only a few float about as dust.
  float dust = step(aSeed.x, 0.02) * (0.25 + 0.35 * sin(uTime * (0.4 + aSeed.y) + aSeed.z * 6.283));
  light = mix(light, mix(dust, 0.75 * step(0.5, aSeed.x), uFlare), loose);

  // Grains barely change size with brightness; light is carried by how
  // opaque each one is and by how many overlap.
  gl_PointSize = max(1.0, uSize * (0.8 + 0.7 * light) * persp * (0.75 + 0.5 * aSeed.y));
  vAlpha = clamp(light, 0.0, 1.0);
}
`;

export const FRAG = `
precision mediump float;
varying float vAlpha;

void main() {
  float a = smoothstep(0.5, 0.25, length(gl_PointCoord - 0.5)) * vAlpha;
  gl_FragColor = vec4(a);
}
`;
