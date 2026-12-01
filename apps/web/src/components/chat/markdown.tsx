import type { ComponentProps } from "react";
import { defaultRehypePlugins, Streamdown } from "streamdown";
import {
  CodeBlock,
  CodeBlockActions,
  CodeBlockContent,
  CodeBlockCopyButton,
  CodeBlockHeader,
  CodeBlockLine,
  CodeBlockTitle,
} from "@/components/ui/code-block";
import { useHighlightedCode } from "@/hooks/use-highlighted-code";

function MarkdownCodeBlock({
  code,
  language,
}: {
  code: string;
  language: string;
}) {
  const lines = useHighlightedCode(code, language);

  return (
    <CodeBlock className="bg-background">
      <CodeBlockHeader>
        <CodeBlockTitle>{language || "text"}</CodeBlockTitle>
        <CodeBlockActions>
          <CodeBlockCopyButton value={code} />
        </CodeBlockActions>
      </CodeBlockHeader>
      <CodeBlockContent>
        {lines.map((line, index) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: lines have no identity but their position
          <CodeBlockLine key={index}>{line}</CodeBlockLine>
        ))}
      </CodeBlockContent>
    </CodeBlock>
  );
}

function InlineCode({ children }: ComponentProps<"code">) {
  return (
    <code className="rounded-sm bg-current/10 px-1 py-0.5 font-mono text-[0.9em]">
      {children}
    </code>
  );
}

function FencedCode({ className, children }: ComponentProps<"code">) {
  const code = children as string;
  if (!className) return <MarkdownCodeBlock code={code} language="" />;
  return (
    <MarkdownCodeBlock
      code={code}
      language={className.replace("language-", "")}
    />
  );
}

const components = { inlineCode: InlineCode, code: FencedCode };
const rehypePlugins = [
  // biome-ignore lint/style/noNonNullAssertion: Streamdown types its named plugins as a record
  defaultRehypePlugins.sanitize!,
  // biome-ignore lint/style/noNonNullAssertion: Streamdown types its named plugins as a record
  defaultRehypePlugins.harden!,
];

export function Markdown({ children }: { children: string }) {
  return (
    <Streamdown
      mode="static"
      rehypePlugins={rehypePlugins}
      controls={false}
      components={components}
    >
      {children}
    </Streamdown>
  );
}
