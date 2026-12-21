"use client";

import useKeyboardHints from "./useKeyboardHints";

import { useEffect, useState } from "react";

export default function SearchShortcutChip({ focused = false }: { focused?: boolean }) {
  const showHints = useKeyboardHints();
  const [mac, setMac] = useState(false);
  useEffect(() => { setMac(/Mac|iPhone|iPad/.test(navigator.platform)); }, []);
  if (!showHints) return null;
  // Keep the Command symbol out of Flex so it doesn't fetch the full font.
  const shortcut = mac ? <span><span style={{ fontFamily: "system-ui" }}>⌘</span> K</span> : "Ctrl K";
  return (
    <span className="search-shortcut-anchor">
      <kbd
        className="keyboard-shortcut-chip"
        title={focused ? "Exit search focus" : "Focus search"}
        aria-label={focused ? "Escape to exit search focus" : mac ? "Command K to search" : "Control K to search"}
      >
        {focused ? "Esc" : shortcut}
      </kbd>
    </span>
  );
}
