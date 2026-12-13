"use client";
// Ctrl+K: find any tool, indicator, chart type or action by name.
import { useEffect, useMemo, useRef, useState } from "react";
import { Modal } from "../ui";

export type Command = { group: string; label: string; hint?: string; run: () => void };

export default function CommandPalette({ commands, onClose }: { commands: Command[]; onClose: () => void }) {
  const [q, setQ] = useState("");
  const [at, setAt] = useState(0);
  const list = useRef<HTMLDivElement>(null);
  // Every word typed has to appear somewhere in the group or name; names starting with the query come first.
  const found = useMemo(() => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    if (!words.length) return commands.filter((c) => c.group === "Action");
    const hits = commands.filter((c) => words.every((w) => `${c.group} ${c.label}`.toLowerCase().includes(w)));
    const starts = (c: Command) => (c.label.toLowerCase().startsWith(words.join(" ")) ? 0 : 1);
    return hits.sort((a, b) => starts(a) - starts(b)).slice(0, 60);
  }, [q, commands]);

  useEffect(() => {
    list.current?.children[at]?.scrollIntoView({ block: "nearest" });
  }, [at]);

  const run = (c?: Command) => {
    if (!c) return;
    onClose();
    c.run();
  };

  return (
    <Modal title="Quick search" onClose={onClose} width={520}>
      <div className="p-3">
        <input
          autoFocus
          className="input h-9 w-full"
          placeholder="Search actions, tools and indicators"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setAt(0);
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown" || e.key === "ArrowUp") {
              e.preventDefault();
              if (found.length) setAt((i) => (i + (e.key === "ArrowDown" ? 1 : found.length - 1)) % found.length);
            } else if (e.key === "Enter") {
              e.preventDefault();
              run(found[at]);
            }
          }}
        />
      </div>
      <div ref={list} className="max-h-[50vh] overflow-auto pb-2">
        {found.map((c, i) => (
          <button key={`${c.group}:${c.label}`} className={`menu-item justify-between ${i === at ? "bg-hive-hover" : ""}`} onMouseMove={() => setAt(i)} onClick={() => run(c)}>
            <span>{c.label}</span>
            <span className="text-2xs text-hive-muted">{c.hint || c.group}</span>
          </button>
        ))}
        {!found.length && <div className="px-4 py-3 text-hive-muted">Nothing matches “{q}”.</div>}
      </div>
    </Modal>
  );
}
