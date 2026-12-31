"use client";

import useKeyboardHints from "./useKeyboardHints";

import { useEffect, useState } from "react";

export default function SearchShortcutChip({ focused = false, canComplete = false }: { focused?: boolean; canComplete?: boolean }) {
  const showHints = useKeyboardHints();
  const [mac, setMac] = useState(false);
  useEffect(() => { setMac(/Mac|iPhone|iPad/.test(navigator.platform)); }, []);
  if (!showHints) return null;
  const complete = focused && canComplete;
  // Keep the Command symbol out of Flex so it doesn't fetch the full font.
  const shortcut = mac ? <span><span style={{ fontFamily: "system-ui" }}>⌘</span> K</span> : "Ctrl K";
  return (
    <span className="search-shortcut-anchor">
      {/* A separate smoothed border misses position-only changes as hints cycle. */}
      <kbd
        className="keyboard-shortcut-chip"
        data-no-smooth-corners={complete || undefined}
        title={complete ? "Use suggestion" : focused ? "Exit search focus" : "Focus search"}
        aria-label={complete ? "Tab to use suggestion" : focused ? "Escape to exit search focus" : mac ? "Command K to search" : "Control K to search"}
      >
        {complete ? "Tab" : focused ? "Esc" : shortcut}
      </kbd>
    </span>
  );
}
