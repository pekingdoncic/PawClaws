import { useLiveQuery } from "dexie-react-hooks";
import type { ReactNode } from "react";
import { OverlayBase } from "./OverlayBase";
import { useOverlayStore } from "../../store/overlayStore";
import { db, type IdeaRecord } from "../../db";

interface OpenClawResultOverlayProps {
  isOpen: boolean;
}

function renderInlineMarkdown(text: string): ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).filter(Boolean);
  return parts.map((part, index) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={`inline-${index}`} style={{ fontWeight: 500, color: "rgba(42, 31, 24, 0.92)" }}>
          {part.slice(2, -2)}
        </strong>
      );
    }

    if (part.startsWith("`") && part.endsWith("`")) {
      return (
        <code
          key={`inline-${index}`}
          style={{
            padding: "0.08rem 0.35rem",
            borderRadius: 8,
            background: "rgba(255, 248, 238, 0.9)",
            border: "1px solid rgba(129, 105, 77, 0.1)",
            fontSize: "0.92em",
            color: "rgba(76, 53, 37, 0.92)",
          }}
        >
          {part.slice(1, -1)}
        </code>
      );
    }

    return part;
  });
}

function renderMarkdown(content: string): ReactNode {
  const normalized = content.replace(/\r\n/g, "\n").trim();
  if (!normalized) return null;

  const lines = normalized.split("\n");
  const blocks: ReactNode[] = [];
  let paragraphLines: string[] = [];
  let bulletLines: string[] = [];
  let orderedLines: string[] = [];

  const flushParagraph = () => {
    if (!paragraphLines.length) return;
    blocks.push(
      <p
        key={`p-${blocks.length}`}
        className="text-sm leading-8 font-light"
        style={{ color: "rgba(69, 53, 42, 0.9)" }}
      >
        {renderInlineMarkdown(paragraphLines.join(" "))}
      </p>
    );
    paragraphLines = [];
  };

  const flushBullets = () => {
    if (!bulletLines.length) return;
    blocks.push(
      <ul
        key={`ul-${blocks.length}`}
        className="space-y-2 pl-5"
        style={{ color: "rgba(69, 53, 42, 0.9)" }}
      >
        {bulletLines.map((line, index) => (
          <li key={`li-${index}`} className="text-sm leading-8 font-light">
            {renderInlineMarkdown(line)}
          </li>
        ))}
      </ul>
    );
    bulletLines = [];
  };

  const flushOrdered = () => {
    if (!orderedLines.length) return;
    blocks.push(
      <ol
        key={`ol-${blocks.length}`}
        className="space-y-4 pl-6"
        style={{ color: "rgba(69, 53, 42, 0.92)" }}
      >
        {orderedLines.map((line, index) => (
          <li key={`oli-${index}`} className="text-sm leading-8 font-light pl-1">
            {renderInlineMarkdown(line)}
          </li>
        ))}
      </ol>
    );
    orderedLines = [];
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();

    if (!line) {
      flushParagraph();
      flushBullets();
      flushOrdered();
      continue;
    }

    if (/^#{1,3}\s+/.test(line)) {
      flushParagraph();
      flushBullets();
      flushOrdered();
      const level = line.match(/^#+/)?.[0].length ?? 1;
      const text = line.replace(/^#{1,3}\s+/, "");
      const fontSize = level === 1 ? "1.05rem" : level === 2 ? "0.98rem" : "0.92rem";
      blocks.push(
        <h3
          key={`h-${blocks.length}`}
          className="font-light"
          style={{ fontSize, color: "rgba(42, 31, 24, 0.94)", marginTop: blocks.length ? "0.5rem" : 0 }}
        >
          {renderInlineMarkdown(text)}
        </h3>
      );
      continue;
    }

    if (/^\d+\.\s+/.test(line)) {
      flushParagraph();
      flushBullets();
      orderedLines.push(line.replace(/^\d+\.\s+/, ""));
      continue;
    }

    if (/^[-*]\s+/.test(line)) {
      flushParagraph();
      flushOrdered();
      bulletLines.push(line.replace(/^[-*]\s+/, ""));
      continue;
    }

    if (/^>\s+/.test(line)) {
      flushParagraph();
      flushBullets();
      flushOrdered();
      blocks.push(
        <blockquote
          key={`quote-${blocks.length}`}
          className="border-l-2 pl-4 py-1 text-sm leading-7 font-light"
          style={{
            borderColor: "rgba(227, 166, 182, 0.55)",
            color: "rgba(97, 74, 61, 0.9)",
            background: "rgba(255, 248, 241, 0.46)",
            borderRadius: 12,
          }}
        >
          {renderInlineMarkdown(line.replace(/^>\s+/, ""))}
        </blockquote>
      );
      continue;
    }

    if (bulletLines.length) {
      bulletLines[bulletLines.length - 1] += ` ${line}`;
      continue;
    }

    if (orderedLines.length) {
      orderedLines[orderedLines.length - 1] += ` ${line}`;
      continue;
    }

    paragraphLines.push(line);
  }

  flushParagraph();
  flushBullets();
  flushOrdered();

  return <div className="space-y-5">{blocks}</div>;
}

export function OpenClawResultOverlay({ isOpen }: OpenClawResultOverlayProps) {
  const openClawResultIdeaId = useOverlayStore((s) => s.openClawResultIdeaId);

  const idea = useLiveQuery<IdeaRecord | undefined>(
    async () => {
      if (openClawResultIdeaId == null) {
        return undefined;
      }

      return db.ideas.get(openClawResultIdeaId);
    },
    [openClawResultIdeaId]
  );

  const statusText =
    idea?.openclawResearchStatus === "done"
      ? "OpenClaw 已经把这条灵感看过一轮了。"
      : idea?.openclawResearchStatus === "pending"
        ? "OpenClaw 还在处理中，稍后它会把结果带回来。"
        : "这条灵感还没有真正发给 OpenClaw，或这次调研被跳过了。";

  return (
    <OverlayBase isOpen={isOpen}>
      <div className="flex flex-col h-full p-6 pt-12 overflow-y-auto">
        <h2 className="text-text-primary text-xl font-light mb-2 font-display">调研结果</h2>
        <p className="text-text-secondary text-sm mb-6 font-light">
          {idea?.content ?? ""}
        </p>
        <div className="mb-3 rounded-xl px-4 py-3 bg-white/5 border border-white/8">
          <p className="text-text-secondary text-xs font-light leading-relaxed">
            {statusText}
          </p>
        </div>
        <div className="bg-white/5 rounded-xl p-5 border border-white/8">
          {idea?.openclawResearchStatus === "pending" ? (
            <p className="text-text-primary text-sm leading-relaxed font-light">
              正在等待 OpenClaw 回传...
            </p>
          ) : idea?.openclawResult ? (
            renderMarkdown(idea.openclawResult)
          ) : (
            <p className="text-text-primary text-sm leading-relaxed font-light">
              暂无调研结果
            </p>
          )}
        </div>
        <p className="text-text-secondary text-xs mt-4 text-center font-light">
          由 OpenClaw 调研生成
        </p>
      </div>
    </OverlayBase>
  );
}
