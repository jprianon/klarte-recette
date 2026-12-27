"use client";

import { useEffect, useRef } from "react";

const DELAY = 500;
const SLACK = 10; // px : au-delà, le doigt fait défiler la liste

/** Appui long sur un élément d'une liste, sans déclencher l'appui simple au relâchement. */
export function useLongPress(onLong: (id: string) => void) {
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const from = useRef({ x: 0, y: 0 });
  const fired = useRef(false);
  const cancel = () => clearTimeout(timer.current);

  useEffect(() => cancel, []);

  return (id: string, onTap: () => void) => ({
    onPointerDown: (e: React.PointerEvent) => {
      fired.current = false;
      cancel();
      if (e.button !== 0) return;
      from.current = { x: e.clientX, y: e.clientY };
      timer.current = setTimeout(() => {
        fired.current = true;
        navigator.vibrate?.(15);
        onLong(id);
      }, DELAY);
    },
    onPointerMove: (e: React.PointerEvent) => {
      if (Math.hypot(e.clientX - from.current.x, e.clientY - from.current.y) > SLACK) cancel();
    },
    onPointerUp: cancel,
    onPointerCancel: cancel,
    onPointerLeave: cancel,
    // Menu du navigateur sur Android et clic droit sur ordinateur.
    onContextMenu: (e: React.MouseEvent) => {
      e.preventDefault();
      cancel();
      if (!fired.current) {
        fired.current = true;
        onLong(id);
      }
    },
    onClick: (e: React.MouseEvent) => {
      // detail 0 = clavier ou lecteur d'écran : toujours un appui simple.
      if (fired.current && e.detail !== 0) {
        fired.current = false;
        return;
      }
      onTap();
    },
  });
}
