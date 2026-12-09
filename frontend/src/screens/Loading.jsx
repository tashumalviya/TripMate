import { useEffect, useState } from "react";
import LoadingSteps, { STEPS } from "../components/LoadingSteps";

export default function Loading() {
  const [step, setStep] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setStep((s) => Math.min(s + 1, STEPS.length - 1)), 6000); // cosmetic only
    return () => clearInterval(id);
  }, []);
  return (
    <div className="grid min-h-[80vh] place-items-center">
      <div className="glass w-full max-w-sm rounded-[32px] p-8 text-center">
        <div role="status" aria-label="Loading" className="relative mx-auto mb-4 h-[120px] w-[300px] max-w-full">
          <svg className="absolute inset-0" width="300" height="120" viewBox="0 0 300 120"><path className="route" d="M14 104 C 70 6, 150 128, 286 22" /><circle cx="14" cy="104" r="6" fill="#55663F" /><circle cx="286" cy="22" r="6" fill="#D3F25B" stroke="#55663F" strokeWidth="2.5" /></svg>
          <svg className="plane" width="26" height="22" viewBox="0 0 26 22" style={{ offsetAnchor: "50% 50%" }}><path d="M0 0L26 11L0 22L6 11z" fill="#1C3326" /></svg>
        </div>
        <h1 className="mb-6 font-display text-2xl font-semibold text-forest">Planning your trip</h1>
        <div className="mx-auto w-fit text-left"><LoadingSteps step={step} /></div>
        <div className="mx-auto mt-6 h-1.5 w-full overflow-hidden rounded-full bg-sand">
          <div className="h-full rounded-full bg-olive transition-[width] duration-[1200ms] ease-out" style={{ width: `${((step + 1) / STEPS.length) * 100}%` }} />
        </div>
        <p className="mt-3 text-xs text-forest/55">This can take up to 40 seconds.</p>
      </div>
    </div>
  );
}
