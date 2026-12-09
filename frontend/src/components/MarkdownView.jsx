import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

const components = {
  table: ({ node, ...p }) => <div className="my-3 overflow-x-auto rounded-xl ring-1 ring-sand"><table {...p} /></div>,
  a: ({ node, ...p }) => <a {...p} target="_blank" rel="noreferrer" />,
};

export default function MarkdownView({ children }) {
  return <div className="md"><ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>{children || ""}</ReactMarkdown></div>;
}
