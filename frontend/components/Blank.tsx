"use client";

import { useEffect, useRef, useState } from "react";

interface BlankProps {
  /** Resolved value; an empty/whitespace string renders as an open blank. */
  value: string;
  /** Prompt shown inside the brackets while the blank is unfilled. */
  prompt: string;
}

/**
 * A Cover Page variable inside the rendered document. Unfilled, it shows its
 * `[prompt]` on a tinted highlight; the moment it gets a value it snaps to
 * plain ink with a brief flash. Brackets come from CSS on `.ph.is-empty`.
 */
export function Blank({ value, prompt }: BlankProps) {
  const filled = value.trim() !== "";
  const wasFilled = useRef(filled);
  const [flash, setFlash] = useState(false);

  useEffect(() => {
    const justFilled = filled && !wasFilled.current;
    wasFilled.current = filled;
    if (!justFilled) return;
    setFlash(true);
    const timer = window.setTimeout(() => setFlash(false), 220);
    return () => window.clearTimeout(timer);
  }, [filled]);

  return (
    <span
      className={[
        "ph",
        filled ? "is-filled" : "is-empty",
        flash ? "flash" : "",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {filled ? value : prompt}
    </span>
  );
}
