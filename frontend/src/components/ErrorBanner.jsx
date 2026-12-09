export default function ErrorBanner({ message, onRetry, onDismiss }) {
  if (!message) return null;
  return (
    <div role="alert" className="slide-in glass mb-4 flex flex-wrap items-center gap-3 rounded-[22px] border-l-4 border-coral p-4">
      <p className="min-w-0 flex-1 text-sm text-forest">{message}</p>
      <button onClick={onRetry} className="btn-primary px-4 py-2 text-sm">Retry</button>
      <button onClick={onDismiss} aria-label="Dismiss error" className="btn-ghost px-4 py-2 text-sm">Dismiss</button>
    </div>
  );
}
