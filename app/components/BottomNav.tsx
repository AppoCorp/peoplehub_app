'use client';

import React, { useState, useEffect } from 'react';
import { Home, CalendarClock, Palmtree, ShieldCheck, Wallet } from 'lucide-react';

interface BottomNavProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  mobilePeopleEnabled?: boolean;
  mobilePoliciesEnabled?: boolean;
}

export default function BottomNav({ activeTab, setActiveTab, mobilePeopleEnabled, mobilePoliciesEnabled }: BottomNavProps) {
  const [isKeyboardVisible, setIsKeyboardVisible] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    let initialViewportHeight = window.visualViewport ? window.visualViewport.height : window.innerHeight;

    const checkKeyboardState = () => {
      if (window.visualViewport) {
        const currentHeight = window.visualViewport.height;
        // If visualViewport height is significantly smaller than baseline window height, virtual keyboard is active
        const isShrunk = currentHeight < Math.min(window.innerHeight, initialViewportHeight) * 0.82;
        setIsKeyboardVisible(isShrunk);
      } else {
        const active = document.activeElement as HTMLElement;
        const isInputFocused = active && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA' || active.tagName === 'SELECT');
        setIsKeyboardVisible(!!isInputFocused);
      }
    };

    const handleFocusIn = (e: FocusEvent) => {
      const target = e.target as HTMLElement;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        setTimeout(checkKeyboardState, 120);
      }
    };

    const handleFocusOut = () => {
      setTimeout(() => {
        checkKeyboardState();
        const active = document.activeElement as HTMLElement;
        if (!active || !(active.tagName === 'INPUT' || active.tagName === 'TEXTAREA' || active.tagName === 'SELECT')) {
          setIsKeyboardVisible(false);
        }
      }, 80);
    };

    window.addEventListener('focusin', handleFocusIn);
    window.addEventListener('focusout', handleFocusOut);
    window.addEventListener('resize', checkKeyboardState);
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', checkKeyboardState);
      window.visualViewport.addEventListener('scroll', checkKeyboardState);
    }

    return () => {
      window.removeEventListener('focusin', handleFocusIn);
      window.removeEventListener('focusout', handleFocusOut);
      window.removeEventListener('resize', checkKeyboardState);
      if (window.visualViewport) {
        window.visualViewport.removeEventListener('resize', checkKeyboardState);
        window.visualViewport.removeEventListener('scroll', checkKeyboardState);
      }
    };
  }, []);

  // Payslips is shown but does nothing yet (inert: true)
  const tabs: { id: string; name: string; icon: typeof Home; inert?: boolean }[] = [
    { id: 'dashboard', name: 'Home', icon: Home },
    ...(mobilePeopleEnabled !== false
      ? [
          { id: 'attendance', name: 'Attendance', icon: CalendarClock },
          { id: 'holidays', name: 'Holidays', icon: Palmtree },
        ]
      : []),
    ...(mobilePoliciesEnabled !== false ? [{ id: 'policies', name: 'Policies', icon: ShieldCheck }] : []),
    { id: 'payslips', name: 'Payslips', icon: Wallet, inert: true },
  ];

  // If activeTab is 'leaves' or 'expenses', highlight the Home tab on BottomNav
  const getActiveTabId = () => {
    if (activeTab === 'leaves' || activeTab === 'expenses') {
      return 'dashboard';
    }
    return activeTab;
  };

  const activeTabId = getActiveTabId();

  return (
    <div
      className={`md:hidden fixed bottom-0 left-0 right-0 bg-white dark:bg-slate-900 rounded-t-[28px] px-3 pt-3 pb-[calc(16px+env(safe-area-inset-bottom,0px))] flex justify-between items-center z-50 shadow-[0_-12px_40px_-12px_rgba(20,40,160,0.22)] transition-all duration-200 ${
        isKeyboardVisible
          ? 'translate-y-full opacity-0 pointer-events-none'
          : 'translate-y-0 opacity-100'
      }`}
    >
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const isActive = !tab.inert && activeTabId === tab.id;
        const look = `flex flex-col items-center gap-1 min-w-[62px] px-2.5 py-2 rounded-2xl transition-colors duration-200 ${
          isActive ? 'bg-brand-soft dark:bg-slate-800 text-brand' : 'text-slate-500 dark:text-slate-400'
        }`;
        const content = (
          <>
            <Icon className="w-[22px] h-[22px]" strokeWidth={isActive ? 2.1 : 1.8} />
            <span className={`text-[11px] tracking-[-0.005em] ${isActive ? 'font-semibold' : 'font-medium'}`}>{tab.name}</span>
          </>
        );

        // Inert tabs are plain boxes: no button, no hover, no press effect
        return tab.inert ? (
          <div key={tab.id} className={`${look} select-none`}>{content}</div>
        ) : (
          <button key={tab.id} type="button" onClick={() => setActiveTab(tab.id)} className={`${look} active:scale-95 cursor-pointer`}>
            {content}
          </button>
        );
      })}
    </div>
  );
}
