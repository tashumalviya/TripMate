const Icon = ({ d, className = "" }) => <svg className={className} width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>;

export default function BottomNav({ screen, onNav }) {
  const item = (id, label, d) => {
    const on = screen === id;
    return (
      <button type="button" aria-label={label} onClick={() => onNav(id)} aria-current={on ? "page" : undefined}
        className={`group flex h-12 items-center gap-2 rounded-full px-4 text-sm font-bold transition-all duration-500 ease-out ${on ? "bg-lime text-forest" : "text-white/70 hover:bg-white/10 hover:text-white"}`}>
        <Icon d={d} className="transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:scale-110" />
        <span className={`overflow-hidden whitespace-nowrap transition-all duration-500 ${on ? "max-w-[5rem] opacity-100" : "max-w-0 opacity-0"}`}>{label}</span>
      </button>
    );
  };
  return (
    <nav aria-label="Main" className="fixed bottom-4 left-1/2 z-[1000] flex w-[calc(100%-2rem)] max-w-[400px] -translate-x-1/2 items-center justify-between rounded-full bg-forest/95 px-3 py-2 shadow-nav backdrop-blur-md">
      {item("home", "Home", "M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10")}
      <button type="button" onClick={() => onNav("new")} aria-label="New trip"
        className="plus-pulse group relative -mt-9 grid h-16 w-16 shrink-0 place-items-center rounded-full border-4 border-mist bg-lime text-forest shadow-nav transition duration-300 hover:scale-110 active:scale-95">
        <svg className="transition-transform duration-500 group-hover:rotate-90" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round"><path d="M12 5v14M5 12h14" /></svg>
      </button>
      {item("saved", "Trips", "M4 7h16v13H4zM9 7V4h6v3")}
    </nav>
  );
}
