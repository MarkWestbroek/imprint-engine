import ReactMarkdown, { defaultUrlTransform, type Components } from "react-markdown";
import remarkBreaks from "remark-breaks";
import remarkGfm from "remark-gfm";

/**
 * The text of an annotation or reply, as Markdown. It is member input, so it
 * stays small: raw HTML is never rendered (react-markdown escapes it without
 * rehype-raw), only inline marks, lists, quotes and code pass, and anything
 * else (headings, images, tables) is unwrapped to its text. Links open in a
 * new tab and carry rel="ugc nofollow", and unsafe schemes (javascript:) are
 * dropped by the default URL transform. A single Enter stays a line break,
 * as it was when the text was shown as typed.
 */
const allowed = ["p", "br", "strong", "em", "del", "code", "pre", "ul", "ol", "li", "blockquote", "a"];

const components: Components = {
  a: ({ href, children }) => (
    <a href={href} target="_blank" rel="ugc nofollow noopener noreferrer" className="underline underline-offset-2">
      {children}
    </a>
  ),
  ul: ({ children }) => <ul className="my-1 list-disc pl-5">{children}</ul>,
  ol: ({ children }) => <ol className="my-1 list-decimal pl-5">{children}</ol>,
  blockquote: ({ children }) => <blockquote className="my-1 border-l-2 border-line pl-3 text-muted">{children}</blockquote>,
  code: ({ children }) => <code className="rounded bg-surface px-1 font-mono text-[0.9em]">{children}</code>,
  pre: ({ children }) => <pre className="my-1 overflow-x-auto whitespace-pre-wrap rounded bg-surface p-2">{children}</pre>,
  p: ({ children }) => <p className="my-1 first:mt-0 last:mb-0">{children}</p>,
};

export function AnnotationText({ text, className }: { text: string; className?: string }) {
  return (
    <div className={className}>
      <ReactMarkdown
        remarkPlugins={[[remarkGfm, { singleTilde: false }], remarkBreaks]}
        allowedElements={allowed}
        unwrapDisallowed
        skipHtml
        components={components}
        urlTransform={defaultUrlTransform}
      >
        {text}
      </ReactMarkdown>
    </div>
  );
}
