import Reveal from "./Reveal";

const DAYS = [["mon", "Mon"], ["tue", "Tue"], ["wed", "Wed"], ["thu", "Thu"], ["fri", "Fri"], ["sat", "Sat"], ["sun", "Sun"]];

function TrainCard({ t, index }) {
  const runs = new Set(t.run_days || []);
  const daily = runs.size === 7;
  return (
    <Reveal delay={Math.min(index, 4) * 70}>
      <article className="glass lift relative overflow-hidden rounded-[26px] p-5 pl-6">
        <span className="absolute inset-y-0 left-0 w-1.5 bg-olive" />
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-lime px-3 py-1 text-xs font-bold text-forest">{t.number}</span>
          {t.type && <span className="rounded-full bg-white/80 px-3 py-1 text-xs font-semibold text-forest/70 ring-1 ring-sand">{t.type}</span>}
          {daily && <span className="rounded-full bg-forest px-3 py-1 text-xs font-semibold text-white">Daily</span>}
        </div>
        <h3 className="mt-2 font-display text-xl font-semibold text-forest">{t.name}</h3>

        <div className="mt-4 flex items-center gap-3">
          <div className="min-w-0">
            <p className="font-display text-2xl font-semibold text-forest">{t.departure}</p>
            <p className="truncate text-xs text-forest/60" title={t.from_name}>{t.from_code}</p>
          </div>
          <div className="flex min-w-0 flex-1 flex-col items-center">
            <span className="text-xs font-semibold text-forest/70">{t.duration}</span>
            <span aria-hidden="true" className="my-1.5 flex w-full items-center">
              <span className="h-2 w-2 rounded-full bg-olive" />
              <span className="h-px flex-1 bg-sage" />
              <span className="h-2 w-2 rounded-full bg-lime ring-1 ring-olive" />
            </span>
          </div>
          <div className="min-w-0 text-right">
            <p className="font-display text-2xl font-semibold text-forest">
              {t.arrival}
              {t.next_day > 0 && <span className="ml-1 align-top text-xs font-bold text-olive">+{t.next_day}</span>}
            </p>
            <p className="truncate text-xs text-forest/60" title={t.to_name}>{t.to_code}</p>
          </div>
        </div>

        {!daily && (
          <ul aria-label="Runs on" className="mt-4 flex flex-wrap gap-1.5">
            {DAYS.map(([k, label]) => {
              const on = runs.has(k);
              return (
                <li key={k} aria-label={`${label}: ${on ? "runs" : "does not run"}`}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${on ? "bg-forest text-white" : "bg-white/60 text-forest/35"}`}>{label}</li>
              );
            })}
          </ul>
        )}
      </article>
    </Reveal>
  );
}

export default function TrainCards({ data }) {
  const { from, to, trains = [], count } = data;
  return (
    <div className="space-y-4">
      <div className="glass rounded-[26px] p-5">
        <p className="text-xs font-semibold text-forest/55">Trains between</p>
        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 font-display text-xl font-semibold text-forest">
          <span>{from.name}</span><span aria-hidden="true" className="text-olive">→</span><span>{to.name}</span>
        </div>
        <p className="mt-1 text-sm text-forest/60">{count} train{count === 1 ? "" : "s"} found, showing {trains.length}.</p>
      </div>
      {trains.map((t, i) => <TrainCard key={`${t.number}-${i}`} t={t} index={i} />)}
      <p className="px-2 text-xs text-forest/55">Timetable only. Fares and seat availability are not included, so check IRCTC before booking.</p>
    </div>
  );
}
