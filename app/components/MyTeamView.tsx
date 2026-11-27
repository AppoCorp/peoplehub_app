'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { AlertCircle, ArrowLeft, CalendarCheck, CalendarClock, CheckCircle, ChevronRight, ListChecks, Loader2, Receipt, UserPlus, X } from 'lucide-react';
import ApiService, { ApprovalItem, ApprovalSummary, UserSession } from '../services/api';
import { ApprovalCard, Avatar, DecisionButtons, LevelPill } from './ApprovalParts';

type Screen =
  | { kind: 'home' }
  | { kind: 'group'; group: string; type: string }
  | { kind: 'detail'; group: string; type: string; id: number };

interface MyTeamViewProps {
  session: UserSession;
  summary: ApprovalSummary | null;
  onChanged: () => void; // an approval was decided, so the counts changed
}

const GROUP_ICON: Record<string, React.ComponentType<{ className?: string; strokeWidth?: number }>> = {
  leaves: CalendarCheck,
  expenses: Receipt,
  attendance: CalendarClock,
};

const GROUP_HINT: Record<string, string> = {
  leaves: 'Leave and comp-off requests',
  expenses: 'Expenses, claims, trips, advances',
  attendance: 'Regularisation requests',
};

const ROW =
  'flex items-center gap-4 p-4 rounded-[24px] bg-white dark:bg-slate-900 border border-white dark:border-slate-800 shadow-[0_14px_34px_-18px_rgba(20,40,160,0.35)]';
const BACK =
  'w-11 h-11 rounded-2xl bg-white dark:bg-slate-900 shadow-[0_8px_22px_-10px_rgba(20,40,160,0.35)] flex items-center justify-center text-slate-900 dark:text-slate-100 cursor-pointer active:scale-95 transition-transform shrink-0';

// My Team: what is waiting for the signed-in person to approve. Who sees it, and what, is decided on the server.
export default function MyTeamView({ session, summary, onChanged }: MyTeamViewProps) {
  const [screen, setScreen] = useState<Screen>({ kind: 'home' });
  const [toast, setToast] = useState<{ text: string; ok: boolean } | null>(null);

  // Moving between screens adds a history entry so the phone's Back button steps back inside My Team
  const go = useCallback((next: Screen) => {
    window.history.pushState({ tab: 'dashboard', team: next }, '', '#dashboard');
    setScreen(next);
  }, []);

  const back = useCallback(() => {
    if (window.history.state?.team) {
      window.history.back();
    } else {
      setScreen({ kind: 'home' });
    }
  }, []);

  useEffect(() => {
    const onPop = (e: PopStateEvent) => setScreen(e.state?.team ?? { kind: 'home' });
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  const notify = (text: string, ok: boolean) => setToast({ text, ok });

  return (
    <div className="flex flex-col gap-4">
      {toast && (
        <div
          className={`fixed top-[calc(env(safe-area-inset-top,0px)+16px)] right-4 left-4 md:left-auto md:w-96 z-[100] flex items-start gap-2.5 p-3.5 rounded-2xl shadow-xl border backdrop-blur-md ${
            toast.ok
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-950/80 dark:border-emerald-800 dark:text-emerald-200'
              : 'bg-rose-50 border-rose-200 text-rose-800 dark:bg-rose-950/80 dark:border-rose-800 dark:text-rose-200'
          }`}
          role="status"
        >
          {toast.ok ? <CheckCircle className="w-4 h-4 mt-0.5 shrink-0" /> : <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />}
          <span className="flex-1 text-sm font-semibold leading-relaxed break-words">{toast.text}</span>
          <button type="button" onClick={() => setToast(null)} aria-label="Dismiss" className="p-0.5 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {screen.kind === 'home' && <TeamHome summary={summary} onOpen={(group, type) => go({ kind: 'group', group, type })} />}

      {screen.kind === 'group' && (
        <GroupScreen
          key={screen.group}
          session={session}
          summary={summary}
          group={screen.group}
          activeType={screen.type}
          onBack={back}
          onPickType={(type) => setScreen({ kind: 'group', group: screen.group, type })}
          onOpen={(item) => go({ kind: 'detail', group: screen.group, type: item.type, id: item.id })}
          onDecided={(message) => {
            notify(message, true);
            onChanged();
          }}
          onError={(message) => notify(message, false)}
        />
      )}

      {screen.kind === 'detail' && (
        <DetailScreen
          session={session}
          type={screen.type}
          id={screen.id}
          onBack={back}
          onDecided={(message) => {
            notify(message, true);
            onChanged();
            back();
          }}
          onError={(message) => notify(message, false)}
        />
      )}
    </div>
  );
}

// ---------------------------------------------------------------- home: one row per group

function TeamHome({ summary, onOpen }: { summary: ApprovalSummary | null; onOpen: (group: string, type: string) => void }) {
  return (
    <>
      <h3 className="text-[19px] font-semibold tracking-[-0.02em] text-slate-950 dark:text-white">Approvals</h3>

      {!summary && (
        <div className="flex justify-center py-10 text-brand">
          <Loader2 className="w-7 h-7 animate-spin" />
        </div>
      )}

      {summary?.groups.map((group) => {
        const Icon = GROUP_ICON[group.key] ?? CalendarCheck;
        // Open the first kind that has something waiting, so the person lands on a request
        const first = group.types.find((t) => t.count > 0) ?? group.types[0];

        return (
          <button key={group.key} type="button" onClick={() => onOpen(group.key, first.key)} className={`${ROW} text-left cursor-pointer active:scale-[0.985] transition-transform`}>
            <span className="w-12 h-12 rounded-2xl bg-brand-soft dark:bg-slate-800 text-brand flex items-center justify-center shrink-0">
              <Icon className="w-6 h-6" strokeWidth={1.9} />
            </span>
            <span className="flex-1 min-w-0">
              <span className="block text-[17px] font-semibold tracking-[-0.015em] text-slate-950 dark:text-white">{group.label}</span>
              <span className="block text-[13px] leading-snug text-slate-500 dark:text-slate-400">{GROUP_HINT[group.key]}</span>
            </span>
            {group.count > 0 && (
              <span className="min-w-7 h-7 px-2 rounded-full bg-brand text-white text-[13px] font-semibold flex items-center justify-center">{group.count}</span>
            )}
            <ChevronRight className="w-5 h-5 text-slate-300 shrink-0" />
          </button>
        );
      })}

      {summary && (
        <>
          <p className="text-[13px] font-medium text-slate-500 dark:text-slate-400 mt-3">Coming later</p>
          {[
            ['Tasks', ListChecks],
            ['Leads', UserPlus],
          ].map(([label, Icon]) => {
            const I = Icon as React.ComponentType<{ className?: string; strokeWidth?: number }>;
            return (
              <div key={label as string} className={`${ROW} opacity-55 select-none`}>
                <span className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-500 flex items-center justify-center shrink-0">
                  <I className="w-6 h-6" strokeWidth={1.9} />
                </span>
                <span className="flex-1 text-[17px] font-semibold tracking-[-0.015em] text-slate-700 dark:text-slate-300">{label as string}</span>
              </div>
            );
          })}
        </>
      )}
    </>
  );
}

// ---------------------------------------------------------------- a group: chips and request cards

function GroupScreen({
  session,
  summary,
  group,
  activeType,
  onBack,
  onPickType,
  onOpen,
  onDecided,
  onError,
}: {
  session: UserSession;
  summary: ApprovalSummary | null;
  group: string;
  activeType: string;
  onBack: () => void;
  onPickType: (type: string) => void;
  onOpen: (item: ApprovalItem) => void;
  onDecided: (message: string) => void;
  onError: (message: string) => void;
}) {
  const groupInfo = summary?.groups.find((g) => g.key === group);
  const types = groupInfo?.types ?? [];

  const [items, setItems] = useState<ApprovalItem[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState<{ key: string; action: 'approve' | 'reject' } | null>(null);
  const [rejecting, setRejecting] = useState<ApprovalItem | null>(null);

  const load = useCallback(async () => {
    setFailed(false);
    try {
      setItems(await ApiService.getApprovalItems(session.baseUrl, session.token, activeType));
    } catch (err) {
      console.warn('Could not load approvals:', err);
      setFailed(true);
    }
  }, [session.baseUrl, session.token, activeType]);

  useEffect(() => {
    let cancelled = false;

    void (async () => {
      await Promise.resolve();
      if (cancelled) return;
      setItems(null);
      await load();
    })();

    return () => {
      cancelled = true;
    };
  }, [load]);

  const decide = async (item: ApprovalItem, action: 'approve' | 'reject', reason?: string) => {
    setBusy({ key: `${item.type}-${item.id}`, action });
    try {
      const message = await ApiService.decideApproval(session.baseUrl, session.token, item.type, item.id, action, reason);
      setItems((current) => (current ? current.filter((i) => !(i.type === item.type && i.id === item.id)) : current));
      setRejecting(null);
      onDecided(message);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Something went wrong. Try again.');
      void load();
    } finally {
      setBusy(null);
    }
  };

  return (
    <>
      <div className="flex items-center gap-3">
        <button type="button" onClick={onBack} aria-label="Back" className={BACK}>
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h3 className="text-[22px] font-semibold tracking-[-0.025em] text-slate-950 dark:text-white">{groupInfo?.label ?? 'Approvals'}</h3>
      </div>

      {types.length > 1 && (
        <div className="flex gap-2 overflow-x-auto no-scrollbar -mx-4 px-4">
          {types.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => onPickType(t.key)}
              className={`shrink-0 h-10 px-4 rounded-full text-[14px] font-semibold tracking-[-0.01em] transition-colors cursor-pointer ${
                t.key === activeType
                  ? 'bg-brand text-white shadow-[0_10px_20px_-10px_rgba(11,43,255,0.6)]'
                  : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-white dark:border-slate-800'
              }`}
            >
              {t.label}
              {t.count > 0 ? ` ${t.count}` : ''}
            </button>
          ))}
        </div>
      )}

      {items === null && !failed && (
        <div className="flex justify-center py-10 text-brand">
          <Loader2 className="w-7 h-7 animate-spin" />
        </div>
      )}

      {failed && (
        <div className="flex flex-col items-center gap-3 py-10 text-center">
          <p className="text-[15px] text-slate-500">Couldn’t load requests. Check your connection and try again.</p>
          <button type="button" onClick={() => void load()} className="h-11 px-6 rounded-full border-2 border-brand text-brand text-[15px] font-semibold cursor-pointer">
            Try again
          </button>
        </div>
      )}

      {items?.length === 0 && (
        <div className="flex flex-col items-center gap-3 py-12 text-center">
          <span className="w-16 h-16 rounded-full bg-brand-soft text-brand flex items-center justify-center">
            <CheckCircle className="w-8 h-8" strokeWidth={1.8} />
          </span>
          <p className="text-[17px] font-semibold tracking-[-0.015em] text-slate-950 dark:text-white">You’re all caught up</p>
          <p className="text-[14px] text-slate-500 dark:text-slate-400">Nothing is waiting for your approval here.</p>
        </div>
      )}

      {items?.map((item) => (
        <ApprovalCard
          key={`${item.type}-${item.id}`}
          item={item}
          busy={busy?.key === `${item.type}-${item.id}` ? busy.action : null}
          onOpen={() => onOpen(item)}
          onApprove={() => void decide(item, 'approve')}
          onReject={() => setRejecting(item)}
        />
      ))}

      {rejecting && (
        <RejectSheet
          item={rejecting}
          working={busy?.action === 'reject'}
          onCancel={() => setRejecting(null)}
          onConfirm={(reason) => void decide(rejecting, 'reject', reason)}
        />
      )}
    </>
  );
}

// ---------------------------------------------------------------- one request in full

function DetailScreen({
  session,
  type,
  id,
  onBack,
  onDecided,
  onError,
}: {
  session: UserSession;
  type: string;
  id: number;
  onBack: () => void;
  onDecided: (message: string) => void;
  onError: (message: string) => void;
}) {
  const [item, setItem] = useState<ApprovalItem | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<'approve' | 'reject' | null>(null);
  const [rejecting, setRejecting] = useState(false);

  useEffect(() => {
    let cancelled = false;

    void (async () => {
      try {
        const data = await ApiService.getApprovalDetail(session.baseUrl, session.token, type, id);
        if (!cancelled) setItem(data);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Couldn’t load this request.');
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [session.baseUrl, session.token, type, id]);

  const decide = async (action: 'approve' | 'reject', reason?: string) => {
    setBusy(action);
    try {
      onDecided(await ApiService.decideApproval(session.baseUrl, session.token, type, id, action, reason));
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Something went wrong. Try again.');
      setBusy(null);
      setRejecting(false);
    }
  };

  return (
    <>
      <div className="flex items-center gap-3">
        <button type="button" onClick={onBack} aria-label="Back" className={BACK}>
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h3 className="text-[22px] font-semibold tracking-[-0.025em] text-slate-950 dark:text-white">{item ? `${item.type_label} request` : 'Request'}</h3>
      </div>

      {!item && !error && (
        <div className="flex justify-center py-10 text-brand">
          <Loader2 className="w-7 h-7 animate-spin" />
        </div>
      )}

      {error && (
        <div className="flex flex-col items-center gap-3 py-10 text-center">
          <p className="text-[15px] text-slate-500">{error}</p>
          <button type="button" onClick={onBack} className="h-11 px-6 rounded-full border-2 border-brand text-brand text-[15px] font-semibold cursor-pointer">
            Back to requests
          </button>
        </div>
      )}

      {item && (
        <>
          <div className="rounded-[24px] bg-white dark:bg-slate-900 border border-white dark:border-slate-800 shadow-[0_14px_34px_-18px_rgba(20,40,160,0.35)] p-4 flex flex-col gap-4">
            <div className="flex items-center gap-3">
              <Avatar person={item.requester} size={48} />
              <div className="flex-1 min-w-0">
                <div className="text-[17px] font-semibold tracking-[-0.015em] text-slate-950 dark:text-white truncate">{item.requester.name}</div>
                <div className="text-[13px] text-slate-500 dark:text-slate-400 truncate">{item.requester.department || item.type_label}</div>
              </div>
              <LevelPill item={item} />
            </div>

            <div className="border-t border-slate-100 dark:border-slate-800" />

            <dl className="flex flex-col gap-2.5">
              {item.details.map((row) => (
                <div key={row.label} className="flex items-start justify-between gap-4 text-[15px]">
                  <dt className="text-slate-500 dark:text-slate-400">{row.label}</dt>
                  <dd className="font-semibold text-slate-950 dark:text-white text-right">{row.value}</dd>
                </div>
              ))}
            </dl>

            {item.reason && (
              <>
                <div className="border-t border-slate-100 dark:border-slate-800" />
                <div>
                  <div className="text-[13px] text-slate-500 dark:text-slate-400 mb-1">Reason</div>
                  <div className="text-[15px] text-slate-900 dark:text-slate-100 whitespace-pre-line">{item.reason}</div>
                </div>
              </>
            )}
          </div>

          {item.trail && item.trail.length > 0 && (
            <div className="rounded-[24px] bg-white dark:bg-slate-900 border border-white dark:border-slate-800 shadow-[0_14px_34px_-18px_rgba(20,40,160,0.35)] p-4">
              <div className="text-[15px] font-semibold tracking-[-0.01em] text-slate-950 dark:text-white mb-3">Approval trail</div>
              <ol className="flex flex-col gap-3">
                {item.trail.map((step, index) => (
                  <li key={index} className="flex items-center gap-3 text-[15px]">
                    <span
                      className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                        step.state === 'done' ? 'bg-emerald-500' : step.state === 'current' ? 'bg-brand' : 'bg-slate-300 dark:bg-slate-700'
                      }`}
                    />
                    <span className={step.state === 'upcoming' ? 'text-slate-500 dark:text-slate-400' : 'text-slate-950 dark:text-white font-medium'}>{step.label}</span>
                  </li>
                ))}
              </ol>
            </div>
          )}

          {item.can_act && (
            <div className="mt-1">
              <DecisionButtons busy={busy} onApprove={() => void decide('approve')} onReject={() => setRejecting(true)} />
            </div>
          )}
        </>
      )}

      {rejecting && item && (
        <RejectSheet item={item} working={busy === 'reject'} onCancel={() => setRejecting(false)} onConfirm={(reason) => void decide('reject', reason)} />
      )}
    </>
  );
}

// ---------------------------------------------------------------- reject needs a reason

function RejectSheet({ item, working, onCancel, onConfirm }: { item: ApprovalItem; working: boolean; onCancel: () => void; onConfirm: (reason: string) => void }) {
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');

  const submit = () => {
    if (!reason.trim()) {
      setError('Enter a reason first');
      return;
    }
    onConfirm(reason.trim());
  };

  return (
    <div className="fixed inset-0 z-[120] flex items-end justify-center bg-slate-900/55 backdrop-blur-sm animate-in fade-in duration-200" onClick={working ? undefined : onCancel}>
      <div
        className="w-full max-w-md bg-white dark:bg-slate-900 rounded-t-[28px] px-5 pt-3 pb-[calc(20px+env(safe-area-inset-bottom,0px))] animate-in slide-in-from-bottom duration-300"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label="Reject request"
      >
        <div className="w-10 h-1 rounded-full bg-slate-200 dark:bg-slate-700 mx-auto mb-4" />
        <h4 className="text-[19px] font-semibold tracking-[-0.02em] text-slate-950 dark:text-white">Reject this request?</h4>
        <p className="text-[14px] text-slate-500 dark:text-slate-400 mt-1">{item.requester.name} will see your reason.</p>

        <textarea
          value={reason}
          onChange={(e) => {
            setReason(e.target.value);
            setError('');
          }}
          rows={4}
          autoFocus
          placeholder="Why is this being rejected?"
          className="mt-4 w-full rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-4 py-3 text-[16px] text-slate-900 dark:text-slate-100 outline-none focus:border-brand focus:ring-2 focus:ring-brand/20 resize-none"
        />
        {error && <p className="text-[13px] text-rose-600 mt-1.5">{error}</p>}

        <div className="flex gap-3 mt-4">
          <button
            type="button"
            onClick={onCancel}
            disabled={working}
            className="flex-1 h-12 rounded-full border-2 border-brand text-brand text-[15px] font-semibold cursor-pointer disabled:opacity-60"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={submit}
            disabled={working}
            className="flex-1 h-12 rounded-full bg-rose-600 text-white text-[15px] font-semibold flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98] transition-transform disabled:opacity-70"
          >
            {working ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Reject'}
          </button>
        </div>
      </div>
    </div>
  );
}
