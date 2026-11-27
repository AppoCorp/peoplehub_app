'use client';

import React, { useEffect, useState } from 'react';
import { Bell, Building2 } from 'lucide-react';
import { UserSession } from '../services/api';

interface MobileTopBarProps {
  session: UserSession;
  profileActive: boolean;
  onOpenProfile: () => void;
}

// Logo on the left; bell and the person's own avatar (opens Profile) on the right. Phones only.
export default function MobileTopBar({ session, profileActive, onOpenProfile }: MobileTopBarProps) {
  const [, refresh] = useState(0);

  // ProfileView updates session.userImage in place, so redraw when the photo changes
  useEffect(() => {
    const onChange = () => refresh((n) => n + 1);
    window.addEventListener('ph-avatar-changed', onChange);
    return () => window.removeEventListener('ph-avatar-changed', onChange);
  }, []);

  // The stock avatar is drawn with a wide white margin; enlarge it so the artwork fills the circle (real photos are left as they are)
  const hasCustomPhoto = !!session.userImage && !session.userImage.includes('img/gravatar.png') && !session.userImage.includes('default-avatar');

  const initial = (session.userName || '?').trim().charAt(0).toUpperCase();

  return (
    <header className="md:hidden flex items-center justify-between mb-5">
      <div className="h-11 flex items-center justify-start shrink-0 overflow-hidden">
        {session.companyLogo ? (
          <img src={session.companyLogo} alt={session.companyName || 'Company logo'} className="max-w-[170px] max-h-full object-contain object-left" />
        ) : (
          <div className="w-10 h-10 rounded-xl bg-brand-soft dark:bg-slate-900 flex items-center justify-center">
            <Building2 className="w-5 h-5 text-brand" />
          </div>
        )}
      </div>

      <div className="flex items-center gap-3">
        <button
          type="button"
          aria-label="Notifications"
          className="relative w-12 h-12 rounded-2xl bg-white dark:bg-slate-900 border border-white dark:border-slate-800 shadow-[0_8px_22px_-10px_rgba(20,40,160,0.35)] flex items-center justify-center text-slate-900 dark:text-slate-100 cursor-pointer active:scale-95 transition-transform"
        >
          <Bell className="w-[22px] h-[22px]" strokeWidth={1.9} />
          <span className="absolute top-3 right-3.5 w-2.5 h-2.5 rounded-full bg-brand ring-2 ring-white dark:ring-slate-900" />
        </button>
        <button
          type="button"
          aria-label="Open profile"
          onClick={onOpenProfile}
          className={`w-12 h-12 rounded-full overflow-hidden bg-white dark:bg-slate-900 cursor-pointer active:scale-95 transition-transform border-2 flex items-center justify-center ${
            profileActive ? 'border-brand' : 'border-brand/80'
          }`}
        >
          {hasCustomPhoto ? (
            <img
              src={session.userImage}
              alt="Profile"
              className="w-full h-full object-cover"
              onError={(e) => {
                (e.target as HTMLImageElement).style.display = 'none';
              }}
            />
          ) : (
            <span className="text-[18px] font-semibold text-brand">{initial}</span>
          )}
        </button>
      </div>
    </header>
  );
}
