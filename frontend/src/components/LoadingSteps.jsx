export const STEPS = ["Searching flights", "Finding hotels", "Building your itinerary", "Writing your plan"];

export default function LoadingSteps({ step }) {
  return (
    <ol className="space-y-3" aria-live="polite">
      {STEPS.map((s, i) => (
        <li key={s} className={`flex items-center gap-3 text-base transition-colors duration-500 ${i <= step ? "text-forest" : "text-forest/35"}`}>
          <span key={`${i}-${i < step}`} className={`grid h-7 w-7 place-items-center rounded-full text-xs font-bold transition-colors duration-500 ${i < step ? "pop-in bg-olive text-white" : i === step ? "bg-lime text-forest ring-4 ring-lime/40" : "bg-sand text-forest/50"}`}>
            {i < step ? "✓" : i + 1}
          </span>
          {s}
        </li>
      ))}
    </ol>
  );
}
