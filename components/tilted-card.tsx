"use client";

import type { PointerEvent, ReactNode } from "react";
import { motion, useReducedMotion, useSpring } from "motion/react";

// React Bits TiltedCard interaction adapted for an interactive catalog article.
// https://github.com/DavidHDev/react-bits/tree/main/src/ts-default/Components/TiltedCard
const spring = { stiffness: 270, damping: 30, mass: 0.75 };
const axis = (value: number) => Math.max(-1, Math.min(1, value * 2 - 1));

export function TiltedCard({ row, className, children }: {
  row: boolean; className: string; children: ReactNode;
}) {
  const reduced = useReducedMotion();
  const rotateX = useSpring(0, spring);
  const rotateY = useSpring(0, spring);
  const y = useSpring(0, spring);
  function reset() {
    rotateX.set(0);
    rotateY.set(0);
    y.set(0);
  }
  function follow(e: PointerEvent<HTMLElement>) {
    if (row || reduced || e.pointerType !== "mouse" || e.buttons ||
        !window.matchMedia("(hover: hover) and (pointer: fine)").matches ||
        (e.target as Element).closest("button,input,select")) return reset();
    const rect = e.currentTarget.getBoundingClientRect();
    rotateX.set(-axis((e.clientY - rect.top) / rect.height) * 3);
    rotateY.set(axis((e.clientX - rect.left) / rect.width) * 4);
    y.set(-3);
  }
  if (row || reduced) return <article className={className}>{children}</article>;
  return (
    <motion.article className={className} style={{ transformPerspective: 1100, rotateX, rotateY, y }}
      onPointerMove={follow} onPointerLeave={reset} onPointerCancel={reset}
      onPointerDown={reset} onFocusCapture={reset}>
      {children}
    </motion.article>
  );
}
