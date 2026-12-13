"use client";
import { useState } from "react";
import { isIntraday } from "@/lib/hive/engine";
import { Field, Modal } from "../ui";

// Daily and longer bars are dated in UTC; intraday bars are in the browser's own time.
export default function GoToDate({ tf, onGo, onClose }: { tf: string; onGo: (utcSeconds: number) => void; onClose: () => void }) {
  const intraday = isIntraday(tf);
  const [value, setValue] = useState("");
  const go = () => {
    const t = new Date(intraday ? value : `${value}T00:00:00Z`).getTime();
    if (Number.isFinite(t)) onGo(t / 1000);
  };
  return (
    <Modal
      title="Go to date"
      onClose={onClose}
      width={360}
      footer={
        <button className="btn bg-hive-accent px-4 text-white hover:bg-hive-accent/90 disabled:opacity-40" disabled={!value} onClick={go}>
          Go
        </button>
      }
    >
      <div className="py-2">
        <Field label={intraday ? "Date and time" : "Date"}>
          <input autoFocus type={intraday ? "datetime-local" : "date"} className="input w-56" value={value} onChange={(e) => setValue(e.target.value)} onKeyDown={(e) => e.key === "Enter" && go()} />
        </Field>
      </div>
    </Modal>
  );
}
