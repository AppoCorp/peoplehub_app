'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight, ChevronRight, Loader2 } from 'lucide-react';

interface SlideToClockInProps {
  label: string;
  busy?: boolean;
  busyLabel?: string;
  disabled?: boolean;
  disabledLabel?: string;
  onComplete: () => void;
}

const KNOB = 56; // white circle, px
const INSET = 4; // gap between the circle and the track edge, px
const COMPLETE_AT = 0.8; // share of the way across that counts as "done"

// A slide-to-confirm control: pull the white circle across the blue track to clock in.
// While it waits, a band of light keeps flowing from the circle to the right, the chevrons ripple through
// blues, white and grey, and the circle leans forward now and then, asking to be pulled.
// Moving the circle touches the DOM directly (no re-render per pixel) so it stays smooth.
export default function SlideToClockIn({ label, busy = false, busyLabel = 'Please wait…', disabled = false, disabledLabel = '', onComplete }: SlideToClockInProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const knobRef = useRef<HTMLDivElement>(null);
  const fillRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ startX: number; startOffset: number; max: number } | null>(null);
  const offset = useRef(0);

  const [dragging, setDragging] = useState(false);
  const [done, setDone] = useState(false);

  const interactive = !disabled && !busy && !done;
  const maxTravel = useCallback(() => Math.max((trackRef.current?.clientWidth ?? 0) - KNOB - INSET * 2, 1), []);

  const paint = useCallback((x: number, animate: boolean) => {
    offset.current = x;
    const progress = x / maxTravel();
    const move = animate ? 'transform 420ms cubic-bezier(0.22, 1, 0.36, 1)' : 'none';
    const grow = animate ? 'width 420ms cubic-bezier(0.22, 1, 0.36, 1)' : 'none';

    if (knobRef.current) {
      knobRef.current.style.transition = move;
      knobRef.current.style.transform = `translateX(${x}px)`;
    }
    if (fillRef.current) {
      fillRef.current.style.transition = grow;
      fillRef.current.style.width = `${x + KNOB + INSET * 2}px`;
    }
    if (labelRef.current) {
      labelRef.current.style.transition = animate ? 'opacity 300ms ease, transform 300ms ease' : 'none';
      labelRef.current.style.opacity = String(Math.max(0, 1 - progress * 1.7));
      labelRef.current.style.transform = `translateX(${progress * 16}px)`;
    }
  }, [maxTravel]);

  const complete = () => {
    if (!interactive) return;
    paint(maxTravel(), true);
    setDone(true);
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') navigator.vibrate(18);
    onComplete();
  };

  // Once the clock-in request is over (or never started, e.g. the location sheet opened), the circle slides home
  useEffect(() => {
    if (!done || busy) return;
    const timer = setTimeout(() => {
      setDone(false);
      paint(0, true);
    }, 650);
    return () => clearTimeout(timer);
  }, [done, busy, paint]);

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!interactive) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { startX: e.clientX, startOffset: offset.current, max: maxTravel() };
    setDragging(true);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) return;
    paint(Math.min(Math.max(d.startOffset + e.clientX - d.startX, 0), d.max), false);
  };

  const onPointerEnd = () => {
    const d = drag.current;
    if (!d) return;
    drag.current = null;
    setDragging(false);

    if (offset.current >= d.max * COMPLETE_AT) {
      complete();
    } else {
      paint(0, true);
    }
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowRight') {
      e.preventDefault();
      complete();
    }
  };

  return (
    <div
      ref={trackRef}
      className={`relative h-16 rounded-full overflow-hidden select-none ${
        disabled ? 'bg-slate-200' : 'slide-track shadow-[0_14px_30px_-10px_rgba(11,43,255,0.55)]'
      }`}
    >
      {!disabled && <div className="slide-sheen" aria-hidden="true" />}

      {/* Light trail behind the circle while it is pulled */}
      <div ref={fillRef} className="absolute left-0 top-0 bottom-0 rounded-full bg-white/15" style={{ width: KNOB + INSET * 2 }} aria-hidden="true" />

      {/* Words and chevrons */}
      <div
        ref={labelRef}
        className={`absolute inset-0 flex items-center justify-center gap-2.5 pl-[60px] pr-4 pointer-events-none ${busy || done ? 'invisible' : ''}`}
      >
        <span className={`text-[17px] font-semibold tracking-[-0.01em] ${disabled ? 'text-slate-500' : 'text-white'}`}>
          {disabled ? disabledLabel : label}
        </span>
        {!disabled && (
          <span className="flex items-center -space-x-2.5" aria-hidden="true">
            <ChevronRight className="slide-chevron w-[18px] h-[18px]" strokeWidth={2.8} />
            <ChevronRight className="slide-chevron w-[18px] h-[18px]" strokeWidth={2.8} />
            <ChevronRight className="slide-chevron w-[18px] h-[18px]" strokeWidth={2.8} />
          </span>
        )}
      </div>

      {busy && (
        <div className="absolute inset-0 flex items-center justify-center pl-[60px] pr-4 text-[16px] font-semibold text-white pointer-events-none">
          {busyLabel}
        </div>
      )}

      {/* The white circle */}
      <div
        ref={knobRef}
        role="button"
        tabIndex={interactive ? 0 : -1}
        aria-label={disabled ? disabledLabel : label}
        aria-disabled={!interactive}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        onKeyDown={onKeyDown}
        className={`absolute touch-none outline-none ${interactive ? 'cursor-grab active:cursor-grabbing' : ''}`}
        style={{ left: INSET, top: INSET, width: KNOB, height: KNOB }}
      >
        <div
          className={`w-full h-full rounded-full bg-white flex items-center justify-center shadow-[0_6px_16px_rgba(5,20,120,0.35)] ${
            interactive && !dragging ? 'slide-knob-hint' : ''
          }`}
        >
          {busy ? (
            <Loader2 className="w-6 h-6 text-brand animate-spin" strokeWidth={2.4} />
          ) : (
            <ArrowRight className={`w-6 h-6 ${disabled ? 'text-slate-400' : 'text-brand slide-knob-arrow'}`} strokeWidth={2.4} />
          )}
        </div>
      </div>
    </div>
  );
}
