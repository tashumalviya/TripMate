import MarkdownView from "./MarkdownView";
import Reveal from "./Reveal";

export default function ItineraryDay({ markdown, index = 0 }) {
  const [first, ...rest] = markdown.trim().split("\n");
  const raw = first.replace(/^#+\s*/, "").replace(/\*\*/g, "");
  const m = raw.match(/^(Day\s*\d+)\s*[:\-–—.]?\s*(.*)$/i);
  const badge = m ? m[1] : null;
  const title = m ? m[2] || m[1] : raw;
  return (
    <Reveal delay={Math.min(index, 4) * 70}>
      <article className="glass lift group relative overflow-hidden rounded-[26px] p-5 pl-6">
        <span className="absolute inset-y-0 left-0 w-1.5 origin-top scale-y-50 bg-olive transition-transform duration-500 group-hover:scale-y-100 group-hover:bg-lime" />
        {badge && <span className="mb-2 inline-block rounded-full bg-lime px-3 py-1 text-xs font-bold text-forest transition-transform duration-300 group-hover:-rotate-3 group-hover:scale-105">{badge}</span>}
        <h3 className="font-display text-xl font-semibold text-forest">{title}</h3>
        <MarkdownView>{rest.join("\n")}</MarkdownView>
      </article>
    </Reveal>
  );
}
