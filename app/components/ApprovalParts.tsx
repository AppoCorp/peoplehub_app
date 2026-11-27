'use client';

import React, { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { ApprovalItem, ApprovalPerson } from '../services/api';

// The person's photo, or their initials on a soft blue disc
export function Avatar({ person, size = 40 }: { person: ApprovalPerson; size?: number }) {
  const [broken, setBroken] = useState(false);
  const hasPhoto = !!person.image && !person.image.includes('img/gravatar.png') && !person.image.includes('default-avatar') && !broken;
  const initials = person.name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');

  return (
    <div
      className="shrink-0 rounded-full overflow-hidden bg-brand-soft text-brand font-semibold flex items-center justify-center"
      style={{ width: size, height: size, fontSize: size * 0.36 }}
      aria-hidden="true"
    >
      {hasPhoto ? (
        <img src={person.image as string} alt="" className="w-full h-full object-cover" onError={() => setBroken(true)} />
      ) : (
        initials || '?'
      )}
    </div>
  );
}

// "Level 1" tag, only for requests that go through two levels
export function LevelPill({ item }: { item: ApprovalItem }) {
  if (item.total_levels < 2) return null;

  return (
    <span className="shrink-0 h-6 px-2.5 rounded-full bg-brand-soft text-brand text-[12px] font-semibold flex items-center whitespace-nowrap">
      Level {item.level}
    </span>
  );
}

// Reject (outlined) and Approve (solid), the same pair on the card and on the detail screen
export function DecisionButtons({
  busy,
  onApprove,
  onReject,
}: {
  busy: 'approve' | 'reject' | null;
  onApprove: () => void;
  onReject: () => void;
}) {
  return (
    <div className="flex gap-3">
      <button
        type="button"
        disabled={busy !== null}
        onClick={onReject}
        className="flex-1 h-12 rounded-full border-2 border-brand bg-white dark:bg-slate-900 text-brand text-[15px] font-semibold tracking-[-0.01em] active:scale-[0.98] transition-transform cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
      >
        Reject
      </button>
      <button
        type="button"
        disabled={busy !== null}
        onClick={onApprove}
        className="flex-1 h-12 rounded-full bg-brand text-white text-[15px] font-semibold tracking-[-0.01em] flex items-center justify-center gap-2 shadow-[0_12px_24px_-10px_rgba(11,43,255,0.65)] active:scale-[0.98] transition-transform cursor-pointer disabled:opacity-70 disabled:cursor-not-allowed"
      >
        {busy === 'approve' ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Approve'}
      </button>
    </div>
  );
}

// One request in a list: who asked, what for, and the two buttons
export function ApprovalCard({
  item,
  busy,
  onOpen,
  onApprove,
  onReject,
}: {
  item: ApprovalItem;
  busy: 'approve' | 'reject' | null;
  onOpen: () => void;
  onApprove: () => void;
  onReject: () => void;
}) {
  return (
    <div className="rounded-[24px] bg-white dark:bg-slate-900 border border-white dark:border-slate-800 shadow-[0_14px_34px_-18px_rgba(20,40,160,0.35)] p-4 flex flex-col gap-3">
      <button type="button" onClick={onOpen} className="flex flex-col gap-3 text-left cursor-pointer">
        <div className="flex items-center gap-3">
          <Avatar person={item.requester} />
          <div className="flex-1 min-w-0">
            <div className="text-[15px] font-semibold tracking-[-0.01em] text-slate-950 dark:text-white truncate">{item.requester.name}</div>
            <div className="text-[13px] text-slate-500 dark:text-slate-400 truncate">{item.requester.department || item.type_label}</div>
          </div>
          <LevelPill item={item} />
        </div>

        <div>
          <div className="text-[16px] font-semibold tracking-[-0.015em] text-slate-950 dark:text-white">{item.title}</div>
          <div className="text-[14px] text-slate-600 dark:text-slate-300 mt-0.5">{item.subtitle}</div>
          {item.reason && <div className="text-[13px] text-slate-500 dark:text-slate-400 mt-1.5 line-clamp-2">{item.reason}</div>}
        </div>
      </button>

      {item.can_act && <DecisionButtons busy={busy} onApprove={onApprove} onReject={onReject} />}
    </div>
  );
}
