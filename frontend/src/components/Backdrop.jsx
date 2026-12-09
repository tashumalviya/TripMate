import { useEffect } from "react";

// Fixed animated scene: drifting colour blobs, slow contour lines, and a glow that follows the cursor.
export default function Backdrop() {
  useEffect(() => {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const move = (e) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        document.documentElement.style.setProperty("--mx", `${e.clientX}px`);
        document.documentElement.style.setProperty("--my", `${e.clientY}px`);
      });
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => { window.removeEventListener("pointermove", move); cancelAnimationFrame(raf); };
  }, []);

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      <div className="blob blob-a" /><div className="blob blob-b" /><div className="blob blob-c" />
      <svg className="contour absolute inset-0 h-full w-full" viewBox="0 0 1200 800" preserveAspectRatio="xMidYMid slice">
        <path d="M-40 640 C 180 520, 300 720, 520 600 S 900 480, 1240 580" />
        <path d="M-40 580 C 190 450, 320 650, 540 540 S 910 410, 1240 510" />
        <path d="M-40 520 C 200 390, 340 580, 560 480 S 920 340, 1240 440" />
        <path d="M-40 150 C 160 60, 360 200, 560 120 S 920 40, 1240 130" />
        <path d="M-40 210 C 170 120, 370 260, 570 180 S 930 100, 1240 190" />
      </svg>
      <div className="spot" />
    </div>
  );
}
