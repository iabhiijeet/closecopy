"use client";
import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useReducedMotionPreference as useReducedMotion } from "./useReducedMotionPreference";

type Mode = "poster" | "video" | "image";

export default function AnimatedLogo() {
  const reduce = useReducedMotion();
  const [mode, setMode] = useState<Mode>("poster");
  const videoRef = useRef<HTMLVideoElement>(null);

  // Changing the autoplay attribute after mount does not start playback, so
  // explicitly play once the probe confirms the browser supports VP9 alpha.
  useEffect(() => {
    if (mode !== "video") return;
    videoRef.current?.play().catch(() => {});
  }, [mode]);

  useEffect(() => {
    if (reduce) return;

    let cancelled = false;

    // Safari (and all iOS browsers, which use WebKit) plays VP9 WebM but ignores
    // its alpha channel. Probe the transparent corner of the first frame: if the
    // alpha survives, use the video; otherwise use the animated WebP instead.
    const probe = document.createElement("video");
    probe.muted = true;
    probe.playsInline = true;
    probe.preload = "auto";
    probe.src = "/closecopy-animated.webm";

    const settle = (next: Mode) => {
      if (cancelled) return;
      cancelled = true;
      window.clearTimeout(timeout);
      probe.removeAttribute("src");
      probe.load();
      setMode(next);
    };

    const timeout = window.setTimeout(() => settle("image"), 1200);

    probe.addEventListener(
      "loadeddata",
      () => {
        if (cancelled) return;
        const canvas = document.createElement("canvas");
        canvas.width = canvas.height = 8;
        const context = canvas.getContext("2d");
        if (!context) {
          settle("image");
          return;
        }
        context.drawImage(probe, 0, 0, 8, 8, 0, 0, 8, 8);
        const alpha = context.getImageData(0, 0, 1, 1).data[3];
        settle(alpha < 128 ? "video" : "image");
      },
      { once: true },
    );
    probe.addEventListener("error", () => settle("image"), { once: true });

    return () => {
      cancelled = true;
      window.clearTimeout(timeout);
      probe.removeAttribute("src");
      probe.load();
    };
  }, [reduce]);

  if (reduce) {
    return (
      <Image
        src="/closecopy-logo-mark.png"
        alt=""
        width={512}
        height={512}
        className="size-16 object-contain sm:size-20"
      />
    );
  }

  if (mode === "image") {
    return (
      <Image
        src="/closecopy-animated.webp"
        alt=""
        width={256}
        height={256}
        unoptimized
        className="size-16 object-contain sm:size-20"
      />
    );
  }

  return (
    <video
      ref={videoRef}
      poster="/closecopy-animated-poster.png"
      autoPlay={mode === "video"}
      loop
      muted
      playsInline
      preload="metadata"
      aria-hidden="true"
      tabIndex={-1}
      className="size-16 object-contain drop-shadow-[0_6px_16px_rgba(15,92,77,0.18)] sm:size-20"
    >
      <source src="/closecopy-animated.webm" type="video/webm" />
    </video>
  );
}
