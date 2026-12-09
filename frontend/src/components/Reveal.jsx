import { useReveal } from "../lib/useReveal";

export default function Reveal({ children, delay = 0, className = "" }) {
  const [ref, shown] = useReveal();
  return <div ref={ref} style={{ "--d": `${delay}ms` }} className={`reveal ${shown ? "is-in" : ""} ${className}`}>{children}</div>;
}
