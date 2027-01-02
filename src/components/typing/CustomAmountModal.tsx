"use client";

import { useEffect, useMemo, useRef } from "react";
import { createPortal } from "react-dom";
import { Check } from "lucide-react";
import { CustomNumberInput } from "@/components/ui/CustomNumberInput";
import { useAnimatedPresence } from "@/lib/useAnimatedPresence";

interface CustomAmountModalProps {
  open: boolean;
  mode: "time" | "lines";
  value: string;
  onChange: (value: string) => void;
  onClose: () => void;
  onApply: (clampedValue: number) => void;
}

const MAX_TIME_SECONDS = 86400;

export function parseDurationInput(raw: string): number | null {
  const s = raw.trim().toLowerCase();
  if (!s) return null;

  if (/^\d+$/.test(s)) {
    const num = Number(s);
    if (!Number.isFinite(num) || num < 0) return null;
    return Math.min(MAX_TIME_SECONDS, Math.floor(num));
  }

  const tokenRegex = /(\d+)\s*([hms])/g;
  let total = 0;
  let matchedChars = 0;
  let match: RegExpExecArray | null;

  while ((match = tokenRegex.exec(s)) !== null) {
    matchedChars += match[0].length;
    const amount = Number(match[1]);
    const unit = match[2];
    if (!Number.isFinite(amount) || amount < 0) return null;
    if (unit === "h") total += amount * 3600;
    else if (unit === "m") total += amount * 60;
    else if (unit === "s") total += amount;
  }

  const stripped = s.replace(/\s+/g, "");
  const matchedStripped = s.replace(/\s+/g, "").length;
  if (matchedChars === 0 || stripped.replace(/(\d+[hms])/g, "") !== "") {
    return null;
  }
  void matchedStripped;

  return Math.min(MAX_TIME_SECONDS, Math.floor(total));
}

export function formatDurationLabel(sec: number): string {
  if (sec === 0) return "infinite";
  const hours = Math.floor(sec / 3600);
  const minutes = Math.floor((sec % 3600) / 60);
  const seconds = sec % 60;

  const parts: string[] = [];
  if (hours > 0) parts.push(`${hours} ${hours === 1 ? "hour" : "hours"}`);
  if (minutes > 0) parts.push(`${minutes} ${minutes === 1 ? "minute" : "minutes"}`);
  if (seconds > 0) parts.push(`${seconds} ${seconds === 1 ? "second" : "seconds"}`);

  return parts.length > 0 ? parts.join(" ") : "0 seconds";
}

export function CustomAmountModal({
  open,
  mode,
  value,
  onChange,
  onClose,
  onApply,
}: CustomAmountModalProps) {
  const { mounted, closing } = useAnimatedPresence(open, 150);
  const inputRef = useRef<HTMLInputElement>(null);
  const isTime = mode === "time";

  const parsedSeconds = useMemo(() => {
    if (!isTime) return null;
    return parseDurationInput(value);
  }, [isTime, value]);

  useEffect(() => {
    if (!open || !isTime) return;
    const id = window.setTimeout(() => {
      inputRef.current?.focus();
      inputRef.current?.select();
    }, 10);
    return () => window.clearTimeout(id);
  }, [open, isTime]);

  if (!mounted || typeof document === "undefined") return null;

  return createPortal(
    <div
      data-state={closing ? "closed" : "open"}
      className="tc-modal-backdrop fixed inset-0 z-50 flex items-center justify-center px-4 bg-black/55"
      onMouseDown={onClose}
    >
      {isTime ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (parsedSeconds === null) return;
            onApply(parsedSeconds);
            onClose();
          }}
          role="dialog"
          aria-modal="true"
          aria-label="Test Duration"
          data-state={closing ? "closed" : "open"}
          className="tc-modal-panel w-full max-w-[440px] max-h-[90dvh] overflow-y-auto rounded-xl bg-[var(--bg-alt)] p-6 flex flex-col gap-4"
          onMouseDown={(e) => e.stopPropagation()}
        >
          <h2 className="text-[1.4rem] font-normal text-[var(--sub)] leading-tight">
            Test Duration
          </h2>

          <div
            className={`text-sm leading-tight ${
              parsedSeconds === null ? "text-[var(--error)]" : "text-[var(--text)]"
            }`}
          >
            {parsedSeconds === null
              ? "invalid duration"
              : formatDurationLabel(parsedSeconds)}
          </div>

          <div className="relative flex items-center rounded-lg bg-[var(--bg)] border border-[var(--text)]/45 focus-within:border-[var(--main)] transition-colors px-3.5 py-2.5">
            <input
              ref={inputRef}
              type="text"
              value={value}
              onChange={(e) => onChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Escape") {
                  e.preventDefault();
                  onClose();
                }
              }}
              aria-label="Test Duration"
              placeholder="e.g. 30, 1h30m, or 0"
              className="w-full bg-transparent text-base text-[var(--text)] placeholder:text-[var(--sub)] focus:outline-none no-focus-ring pr-7"
            />
            {parsedSeconds !== null && (
              <Check
                size={18}
                strokeWidth={2.5}
                className="text-[var(--main)] shrink-0 pointer-events-none"
              />
            )}
          </div>

          <p className="text-xs text-[var(--sub)] leading-relaxed">
            You can use &ldquo;h&rdquo; for hours and &ldquo;m&rdquo; for minutes, for example &ldquo;1h30m&rdquo;.
          </p>

          <p className="text-xs text-[var(--sub)] leading-relaxed">
            You can start an infinite test by inputting 0. Then, to stop the test, use the Bail Out feature:
            <br />
            (
            <kbd className="px-1.5 py-0.5 rounded bg-[var(--bg)] text-[var(--text)] text-[0.7rem]">
              esc
            </kbd>{" "}
            or{" "}
            <kbd className="px-1.5 py-0.5 rounded bg-[var(--bg)] text-[var(--text)] text-[0.7rem]">
              ctrl/cmd
            </kbd>{" "}
            +{" "}
            <kbd className="px-1.5 py-0.5 rounded bg-[var(--bg)] text-[var(--text)] text-[0.7rem]">
              shift
            </kbd>{" "}
            +{" "}
            <kbd className="px-1.5 py-0.5 rounded bg-[var(--bg)] text-[var(--text)] text-[0.7rem]">
              p
            </kbd>{" "}
            &gt; Bail Out)
          </p>

          <button
            type="submit"
            disabled={parsedSeconds === null}
            className="w-full rounded-lg bg-[var(--bg)] hover:bg-[var(--main)] text-[var(--text)] hover:text-[var(--bg)] disabled:opacity-45 disabled:pointer-events-none text-sm py-2.5 transition-colors cursor-pointer"
          >
            apply
          </button>
        </form>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const val = Math.floor(Number(value));
            const clamped = Math.max(4, Math.min(60, Number.isFinite(val) ? val : 12));
            onApply(clamped);
            onClose();
          }}
          role="dialog"
          aria-modal="true"
          aria-label="Custom line count"
          data-state={closing ? "closed" : "open"}
          className="tc-modal-panel w-full max-w-xs max-h-[90dvh] overflow-y-auto rounded-xl bg-[var(--bg)] p-4 sm:p-5 flex flex-col gap-4"
          onMouseDown={(e) => e.stopPropagation()}
        >
          <div className="text-sm font-medium text-[var(--text)]">
            custom line count
          </div>
          <CustomNumberInput
            value={Number(value) || 12}
            min={4}
            max={60}
            step={1}
            suffix="lines"
            ariaLabel="Custom line count"
            onChange={(n) => onChange(String(n))}
            autoFocus
          />
          <div className="flex items-center justify-end gap-2">
            <button type="button" onClick={onClose} className="tc-btn-subtle text-xs py-2">
              cancel
            </button>
            <button type="submit" className="tc-btn-primary text-xs py-2">
              apply
            </button>
          </div>
        </form>
      )}
    </div>,
    document.body
  );
}
