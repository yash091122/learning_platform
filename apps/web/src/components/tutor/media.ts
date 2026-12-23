"use client";

/* Camera, mic and screen helpers for Go Live and the control room.
   In production the browser stream is sent to the video provider (WHIP ingest); here it is only previewed. */

import { useCallback, useEffect, useRef, useState } from "react";

export type MediaError = "denied" | "missing" | "unsupported" | null;

export function useCamera() {
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [error, setError] = useState<MediaError>(null);
  const [devices, setDevices] = useState<{ cams: MediaDeviceInfo[]; mics: MediaDeviceInfo[] }>({ cams: [], mics: [] });
  const ref = useRef<MediaStream | null>(null);

  const stop = useCallback(() => {
    ref.current?.getTracks().forEach((t) => t.stop());
    ref.current = null;
    setStream(null);
  }, []);

  const start = useCallback(
    async (camId?: string, micId?: string) => {
      if (!navigator.mediaDevices?.getUserMedia) return setError("unsupported");
      try {
        stop();
        const s = await navigator.mediaDevices.getUserMedia({
          video: camId ? { deviceId: { exact: camId } } : { width: 1280, height: 720 },
          audio: micId ? { deviceId: { exact: micId } } : true,
        });
        ref.current = s;
        setStream(s);
        setError(null);
        const list = await navigator.mediaDevices.enumerateDevices();
        setDevices({ cams: list.filter((d) => d.kind === "videoinput"), mics: list.filter((d) => d.kind === "audioinput") });
      } catch (e) {
        setError((e as DOMException).name === "NotAllowedError" ? "denied" : "missing");
      }
    },
    [stop],
  );

  useEffect(() => stop, [stop]);
  return { stream, error, devices, start, stop };
}

/* 0..1 loudness of the mic, for the level meter */
export function useMicLevel(stream: MediaStream | null) {
  const [level, setLevel] = useState(0);
  useEffect(() => {
    const track = stream?.getAudioTracks()[0];
    if (!stream || !track) return;
    const ctx = new AudioContext();
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 256;
    ctx.createMediaStreamSource(stream).connect(analyser);
    const data = new Uint8Array(analyser.frequencyBinCount);
    let raf = 0;
    const loop = () => {
      analyser.getByteFrequencyData(data);
      setLevel(Math.min(1, data.reduce((a, b) => a + b, 0) / data.length / 80));
      raf = requestAnimationFrame(loop);
    };
    loop();
    return () => {
      cancelAnimationFrame(raf);
      void ctx.close();
    };
  }, [stream]);
  return level;
}

export async function shareScreen(): Promise<MediaStream | null> {
  try {
    return (await navigator.mediaDevices?.getDisplayMedia?.({ video: true })) ?? null;
  } catch {
    return null;
  }
}

/* Connection check: round-trip time to our own server, plus the browser's bandwidth estimate where it offers one */
export async function speedTest(): Promise<{ ms: number; mbps?: number }> {
  const t0 = performance.now();
  await fetch(`/favicon.ico?ping=${Math.round(t0)}`, { cache: "no-store" });
  const ms = Math.round(performance.now() - t0);
  const conn = (navigator as Navigator & { connection?: { downlink?: number } }).connection;
  return { ms, mbps: conn?.downlink };
}

type Battery = { level: number; charging: boolean };
export async function battery(): Promise<Battery | null> {
  const nav = navigator as Navigator & { getBattery?: () => Promise<Battery> };
  try {
    return nav.getBattery ? await nav.getBattery() : null;
  } catch {
    return null;
  }
}
