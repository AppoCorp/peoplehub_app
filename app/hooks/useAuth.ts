'use client';

import { useState, useEffect, useCallback } from 'react';
import ApiService, { SESSION_ENDED_EVENT, UserSession } from '../services/api';

const SESSION_KEY = 'ph_session';

export function useAuth() {
  const [session, setSession] = useState<UserSession | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refreshCompanySettings = useCallback(async (currentSession?: UserSession | null) => {
    const targetSession = currentSession || session;
    if (!targetSession || !targetSession.token || !targetSession.baseUrl) return;

    try {
      const companyData = await ApiService.getCompany(targetSession.baseUrl, targetSession.token);
      if (companyData) {
        const { enabled: isExpenseEnabled, menu: expenseMenu } = ApiService.parseExpenseAccess(companyData);
        const isCompOffEnabled = companyData.mobile_comp_off_status !== undefined
          ? (companyData.mobile_comp_off_status !== false && companyData.mobile_comp_off_status !== 0 && companyData.mobile_comp_off_status !== '0')
          : true;
        const isPoliciesEnabled = companyData.mobile_policies_status !== undefined
          ? (companyData.mobile_policies_status !== false && companyData.mobile_policies_status !== 0 && companyData.mobile_policies_status !== '0')
          : true;
        const isPeopleEnabled = companyData.mobile_people_status !== undefined
          ? (companyData.mobile_people_status !== false && companyData.mobile_people_status !== 0 && companyData.mobile_people_status !== '0')
          : true;

        setSession((prev) => {
          if (!prev) return prev;
          if (
            prev.mobileExpenseEnabled === isExpenseEnabled &&
            JSON.stringify(prev.mobileExpenseMenu) === JSON.stringify(expenseMenu) &&
            prev.mobileCompOffEnabled === isCompOffEnabled &&
            prev.mobilePeopleEnabled === isPeopleEnabled &&
            prev.mobilePoliciesEnabled === isPoliciesEnabled &&
            (!companyData.logo_url || prev.companyLogo === companyData.logo_url)
          ) {
            return prev;
          }
          const updated: UserSession = {
            ...prev,
            mobileExpenseEnabled: isExpenseEnabled,
            mobileExpenseMenu: expenseMenu,
            mobileCompOffEnabled: isCompOffEnabled,
            mobilePeopleEnabled: isPeopleEnabled,
            mobilePoliciesEnabled: isPoliciesEnabled,
            companyName: companyData.company_name || prev.companyName,
            companyLogo: companyData.logo_url || prev.companyLogo,
          };
          localStorage.setItem(SESSION_KEY, JSON.stringify(updated));
          return updated;
        });
      }
    } catch (e) {
      console.warn('Failed to refresh company settings:', e);
    }
  }, [session]);

  useEffect(() => {
    // Check if user session exists in localStorage
    if (typeof window !== 'undefined') {
      try {
        const storedSession = localStorage.getItem(SESSION_KEY);
        if (storedSession) {
          const parsed: UserSession = JSON.parse(storedSession);
          setSession(parsed);
          // Immediately check latest company settings from server
          ApiService.getCompany(parsed.baseUrl, parsed.token)
            .then((companyData) => {
              if (companyData) {
                const { enabled: isExpenseEnabled, menu: expenseMenu } = ApiService.parseExpenseAccess(companyData);
                const isCompOffEnabled = companyData.mobile_comp_off_status !== undefined
                  ? (companyData.mobile_comp_off_status !== false && companyData.mobile_comp_off_status !== 0 && companyData.mobile_comp_off_status !== '0')
                  : true;
                const isPoliciesEnabled = companyData.mobile_policies_status !== undefined
                  ? (companyData.mobile_policies_status !== false && companyData.mobile_policies_status !== 0 && companyData.mobile_policies_status !== '0')
                  : true;
                const isPeopleEnabled = companyData.mobile_people_status !== undefined
                  ? (companyData.mobile_people_status !== false && companyData.mobile_people_status !== 0 && companyData.mobile_people_status !== '0')
                  : true;

                setSession((prev) => {
                  if (!prev) return prev;
                  const updated: UserSession = {
                    ...prev,
                    mobileExpenseEnabled: isExpenseEnabled,
                    mobileExpenseMenu: expenseMenu,
                    mobileCompOffEnabled: isCompOffEnabled,
                    mobilePeopleEnabled: isPeopleEnabled,
                    mobilePoliciesEnabled: isPoliciesEnabled,
                    companyName: companyData.company_name || prev.companyName,
                    companyLogo: companyData.logo_url || prev.companyLogo,
                  };
                  localStorage.setItem(SESSION_KEY, JSON.stringify(updated));
                  return updated;
                });
              }
            })
            .catch((e) => console.warn('Could not refresh company settings on init:', e));
        }
      } catch (err) {
        console.error('Failed to parse stored session:', err);
      } finally {
        setLoading(false);
      }
    }
  }, []);

  // No global loading screen here: it would replace the login form, so a failed login came back empty and the typed email/password and the error were lost. The Sign In button shows its own spinner.
  const login = async (url: string, email: string, password: string) => {
    setError(null);
    try {
      const newSession = await ApiService.login(url, email, password);
      localStorage.setItem(SESSION_KEY, JSON.stringify(newSession));
      setSession(newSession);
      return newSession;
    } catch (err: any) {
      const msg = err.message || 'Login failed';
      setError(msg);
      throw err;
    }
  };

  const logout = () => {
    localStorage.removeItem(SESSION_KEY);
    setSession(null);
  };

  // The server ended this sign-in (expired or revoked): go back to the login screen instead of failing on every screen
  useEffect(() => {
    const onSessionEnded = () => {
      if (localStorage.getItem(SESSION_KEY)) {
        logout();
      }
    };
    window.addEventListener(SESSION_ENDED_EVENT, onSessionEnded);
    return () => window.removeEventListener(SESSION_ENDED_EVENT, onSessionEnded);
  }, []);

  return {
    session,
    isAuthenticated: !!session?.token,
    loading,
    error,
    login,
    logout,
    refreshCompanySettings,
  };
}
