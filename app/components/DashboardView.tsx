'use client';

import React, { useState, useEffect } from 'react';
import {
  Building2,
  MapPin,
  LogOut,
  Rocket,
  Loader2,
  CheckCircle,
  HelpCircle,
  AlertCircle,
  X,
  Info,
  Home,
  CalendarCheck,
  Receipt,
  ListChecks,
  UserPlus
} from 'lucide-react';
import SlideToClockIn from './SlideToClockIn';
import { UserSession } from '../services/api';
import ApiService, { AttendanceRecord } from '../services/api';

interface DashboardViewProps {
  session: UserSession;
  onNavigateToTab: (tab: string) => void;
  onRefreshCompanySettings?: () => void;
}

// Quick actions: a round blue button with a white icon, the name under it
const QUICK_CIRCLE = 'w-[68px] h-[68px] rounded-full bg-gradient-to-b from-[#2d4dff] to-[#0b2bff] text-white flex items-center justify-center shadow-[0_14px_26px_-10px_rgba(11,43,255,0.65)]';
const QUICK_LABEL = 'text-[15px] font-medium tracking-[-0.01em] text-slate-900 dark:text-slate-100';

export default function DashboardView({ session, onNavigateToTab, onRefreshCompanySettings }: DashboardViewProps) {
  const [space, setSpace] = useState<'my' | 'org'>('my');
  const [clock, setClock] = useState<{ hm: string; ss: string; ampm: string; date: string } | null>(null);
  const [isClockedIn, setIsClockedIn] = useState(false);
  const [remainingClockIn, setRemainingClockIn] = useState<number>(1);
  const [clockStats, setClockStats] = useState<{ count: number; max: number } | null>(null);
  const [showWorkingFrom, setShowWorkingFrom] = useState(false);
  const [workingFromLocations, setWorkingFromLocations] = useState<string[]>([]);
  const [selectedWorkingFrom, setSelectedWorkingFrom] = useState<string>('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLocationLoading, setIsLocationLoading] = useState(false);
  const [activeAttendanceRecord, setActiveAttendanceRecord] = useState<AttendanceRecord | null>(null);
  const [latitude, setLatitude] = useState<string | null>(null);
  const [longitude, setLongitude] = useState<string | null>(null);
  const [notification, setNotification] = useState<{ text: string; type: 'success' | 'error' | 'warning' } | null>(null);
  const [showInfoModal, setShowInfoModal] = useState(false);
  const [showLocationModal, setShowLocationModal] = useState(false);

  // Time ticker: 10:52 big, :30 small, plus the date line (FRI · 27 NOV 2026)
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      const hours24 = now.getHours();
      const hours = hours24 % 12 || 12;
      const two = (n: number) => (n < 10 ? '0' + n : String(n));

      const weekday = now.toLocaleDateString('en-GB', { weekday: 'short' }).toUpperCase();
      const month = now.toLocaleDateString('en-GB', { month: 'short' }).toUpperCase();

      setClock({
        hm: `${hours}:${two(now.getMinutes())}`,
        ss: two(now.getSeconds()),
        ampm: hours24 >= 12 ? 'PM' : 'AM',
        date: `${weekday} · ${now.getDate()} ${month} ${now.getFullYear()}`,
      });
    };

    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  // Fetch today's attendance status
  const fetchAttendanceStatus = async () => {
    try {
      const response = await ApiService.getTodayAttendance(session.baseUrl, session.token);
      const record = response && response.attendance ? response.attendance : null;
      const remaining = response && typeof response.remaining_clock_in !== 'undefined' ? response.remaining_clock_in : 1;
      const showWF = Boolean(
        response && (
          response.show_working_from === true ||
          response.show_working_from === 1 ||
          response.show_working_from === '1' ||
          response.show_working_from === 'yes'
        )
      );
      const rawLocations = (response && Array.isArray(response.working_from_locations)) ? response.working_from_locations : [];
      const locations = (rawLocations.length > 0) ? rawLocations : (showWF ? ['Home', 'Office', 'Other'] : []);
      
      setActiveAttendanceRecord(record);
      setRemainingClockIn(remaining);
      setClockStats(response && typeof response.max_clock_in !== 'undefined' ? { count: Number(response.clock_in_count) || 0, max: Number(response.max_clock_in) || 0 } : null);
      setShowWorkingFrom(showWF);
      setWorkingFromLocations(locations);
      
      const clockedIn = record !== null && 
        (!record.clock_out_time || 
         record.clock_out_time.toString().trim() === '' || 
         record.clock_out_time.toString().toLowerCase() === 'null');
      
      setIsClockedIn(clockedIn);
      localStorage.setItem('ph_cache_today_attendance', JSON.stringify(response));
    } catch (err) {
      console.error('Failed to load active attendance status:', err);
    }
  };

  useEffect(() => {
    const cached = localStorage.getItem('ph_cache_today_attendance');
    if (cached) {
      try {
        const response = JSON.parse(cached);
        const record = response && response.attendance ? response.attendance : null;
        const remaining = response && typeof response.remaining_clock_in !== 'undefined' ? response.remaining_clock_in : 1;
        const showWF = Boolean(
          response && (
            response.show_working_from === true ||
            response.show_working_from === 1 ||
            response.show_working_from === '1' ||
            response.show_working_from === 'yes'
          )
        );
        const rawLocations = (response && Array.isArray(response.working_from_locations)) ? response.working_from_locations : [];
        const locations = (rawLocations.length > 0) ? rawLocations : (showWF ? ['Home', 'Office', 'Other'] : []);
        
        setActiveAttendanceRecord(record);
        setRemainingClockIn(remaining);
        setClockStats(response && typeof response.max_clock_in !== 'undefined' ? { count: Number(response.clock_in_count) || 0, max: Number(response.max_clock_in) || 0 } : null);
        setShowWorkingFrom(showWF);
        setWorkingFromLocations(locations);
        
        const clockedIn = record !== null && 
          (!record.clock_out_time || 
           record.clock_out_time.toString().trim() === '' || 
           record.clock_out_time.toString().toLowerCase() === 'null');
        setIsClockedIn(clockedIn);
      } catch (e) {
        console.error('Failed to parse cached today attendance status:', e);
      }
    }
    if (onRefreshCompanySettings) {
      onRefreshCompanySettings();
    }
    fetchAttendanceStatus();
  }, [session, onRefreshCompanySettings]);

  const showNotification = (text: string, type: 'success' | 'error' | 'warning') => {
    setNotification({ text, type });
    if (type === 'success') {
      setTimeout(() => {
        setNotification(null);
      }, 4000);
    }
  };

  const closeNotification = () => {
    setNotification(null);
  };

  // Geolocation wrapper
  const describeGeolocationError = (err: GeolocationPositionError): string => {
    return "We couldn't access your location.";
  };

  const getCoordinates = (): Promise<GeolocationPosition> => {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error('Geolocation is not supported by your browser'));
        return;
      }
      navigator.geolocation.getCurrentPosition(
        resolve,
        (err) => {
          console.error('Geolocation error:', { code: err.code, message: err.message });
          reject(new Error(describeGeolocationError(err)));
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 0
        }
      );
    });
  };

  // Function to verify if valid coordinates are coming, print them, or reject
  const verifyCoordinates = async (): Promise<{ latStr: string; lngStr: string }> => {
    const position = await getCoordinates();
    const lat = position?.coords?.latitude;
    const lng = position?.coords?.longitude;

    if (lat === undefined || lat === null || lng === undefined || lng === null || isNaN(lat) || isNaN(lng)) {
      throw new Error('Coordinates are not available. Clock-in/out rejected.');
    }

    const latStr = lat.toFixed(6);
    const lngStr = lng.toFixed(6);

    console.log('Location Coordinates:', {
      latitude: lat,
      longitude: lng,
      latitudeFormatted: latStr,
      longitudeFormatted: lngStr
    });

    return { latStr, lngStr };
  };

  const handleClockInClick = () => {
    if (showWorkingFrom && workingFromLocations.length > 0) {
      setSelectedWorkingFrom('');
      setShowLocationModal(true);
    } else {
      executeClockIn();
    }
  };

  const executeClockIn = async (locationToUse?: string) => {
    const chosenLoc = locationToUse || selectedWorkingFrom;
    if (showWorkingFrom && workingFromLocations.length > 0 && !chosenLoc) {
      showNotification('Please select a location to clock in', 'warning');
      return;
    }

    setIsSubmitting(true);
    setIsLocationLoading(true);
    let latStr = '';
    let lngStr = '';

    try {
      const coords = await verifyCoordinates();
      latStr = coords.latStr;
      lngStr = coords.lngStr;
      setLatitude(latStr);
      setLongitude(lngStr);
    } catch (err: any) {
      console.error('Clock-in rejected:', err);
      showNotification(err.message || 'Location coordinates are required for clock-in', 'error');
      setIsLocationLoading(false);
      setIsSubmitting(false);
      return;
    } finally {
      setIsLocationLoading(false);
    }

    try {
      const targetLocation = showWorkingFrom ? chosenLoc : undefined;
      const workFromType = showWorkingFrom ? (workingFromLocations.length > 0 ? 'other' : targetLocation) : undefined;
      await ApiService.checkIn(
        session.baseUrl,
        session.token,
        latStr || undefined,
        lngStr || undefined,
        targetLocation,
        workFromType
      );
      await fetchAttendanceStatus();
      setShowLocationModal(false);
      setSelectedWorkingFrom('');
      showNotification('Clocked in successfully', 'success');
    } catch (err: any) {
      showNotification(err.message || 'Clock-in failed', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClockOut = async () => {
    setIsSubmitting(true);
    setIsLocationLoading(true);
    let latStr = '';
    let lngStr = '';

    try {
      const coords = await verifyCoordinates();
      latStr = coords.latStr;
      lngStr = coords.lngStr;
      setLatitude(latStr);
      setLongitude(lngStr);
    } catch (err: any) {
      console.error('Clock-out rejected:', err);
      showNotification(err.message || 'Location coordinates are required for clock-out', 'error');
      setIsLocationLoading(false);
      setIsSubmitting(false);
      return;
    } finally {
      setIsLocationLoading(false);
    }

    try {
      await ApiService.checkOut(
        session.baseUrl,
        session.token,
        activeAttendanceRecord?.id?.toString(),
        latStr || undefined,
        lngStr || undefined
      );
      await fetchAttendanceStatus();
      showNotification('Clocked out successfully', 'success');
    } catch (err: any) {
      showNotification(err.message || 'Clock-out failed', 'error');
      // e.g. the record was already clocked out by an auto clock-out: show the real state
      fetchAttendanceStatus();
    } finally {
      setIsSubmitting(false);
    }
  };

  // Format active record times for display if present
  const formatTime = (timeStr: string | null) => {
    if (!timeStr) return '--:--';
    try {
      const date = new Date(timeStr);
      if (isNaN(date.getTime())) return timeStr;
      return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
    } catch {
      return timeStr;
    }
  };

  const clockedOutToday = activeAttendanceRecord !== null && !isClockedIn;

  // The line under the time changes with what has happened today
  const locationLine = isClockedIn
    ? `You clocked in at ${formatTime(activeAttendanceRecord?.clock_in_time ?? null)}${activeAttendanceRecord?.working_from ? ` from ${activeAttendanceRecord.working_from}` : ''}`
    : remainingClockIn <= 0
      ? 'You have used all of today’s clock-ins'
      : clockedOutToday && activeAttendanceRecord?.clock_out_time
        ? `You clocked out at ${formatTime(activeAttendanceRecord.clock_out_time)}`
        : 'Your location is captured when you clock in';

  return (
    <div className="w-full max-w-3xl mx-auto flex flex-col gap-5 pb-24 md:pb-6 relative">
      
      {/* Dynamic Notifications Banner */}
      {notification && (
        <div className={`fixed top-[calc(env(safe-area-inset-top,0px)+16px)] right-4 left-4 md:left-auto md:w-96 z-[100] flex flex-col gap-2 p-3.5 rounded-2xl shadow-xl border transition-all duration-300 animate-in fade-in slide-in-from-top-4 backdrop-blur-md ${
          notification.type === 'success' 
            ? 'bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-950/80 dark:border-emerald-800 dark:text-emerald-200'
            : 'bg-rose-50 border-rose-200 text-rose-800 dark:bg-rose-950/80 dark:border-rose-800 dark:text-rose-200'
        }`}>
          <div className="flex items-start justify-between gap-2.5">
            <div className="flex items-start gap-2.5 flex-1 min-w-0">
              {notification.type === 'success' ? (
                <CheckCircle className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400 mt-0.5" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600 dark:text-rose-400 mt-0.5" />
              )}
              <div className="text-xs md:text-sm font-semibold leading-relaxed break-words">
                {notification.text}
              </div>
            </div>
            
            <div className="flex items-center gap-1 -mt-1 -mr-1 shrink-0">
              {notification.type === 'error' && (
                <button
                  type="button"
                  onClick={() => setShowInfoModal(true)}
                  title="Location Help"
                  className="p-1 rounded-lg text-rose-600 hover:text-rose-800 dark:text-rose-400 dark:hover:text-rose-200 hover:bg-rose-100/50 dark:hover:bg-rose-900/50 transition-colors cursor-pointer"
                >
                  <HelpCircle className="w-4 h-4" />
                </button>
              )}
              <button 
                type="button"
                onClick={closeNotification}
                title="Dismiss"
                className={`p-1 rounded-lg transition-colors cursor-pointer ${
                  notification.type === 'success'
                    ? 'text-emerald-600 hover:text-emerald-800 dark:text-emerald-400 dark:hover:text-emerald-200 hover:bg-emerald-100/50 dark:hover:bg-emerald-900/50'
                    : 'text-rose-600 hover:text-rose-800 dark:text-rose-400 dark:hover:text-rose-200 hover:bg-rose-100/50 dark:hover:bg-rose-900/50'
                }`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Geolocation Guide Modal */}
      {showInfoModal && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 max-w-md w-full shadow-xl border border-slate-100 dark:border-slate-800 animate-in zoom-in-95 duration-200">
            <div className="flex justify-between items-center pb-4 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-base font-extrabold text-slate-850 dark:text-slate-100 flex items-center gap-2 uppercase tracking-wide">
                <Info className="w-5 h-5 text-indigo-500" />
                Location Guide
              </h3>
              <button 
                onClick={() => setShowInfoModal(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 dark:text-slate-500 hover:text-slate-650 dark:hover:text-slate-350 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-4 flex flex-col gap-4 text-xs text-slate-600 dark:text-slate-300">
              <div>
                <h4 className="font-extrabold text-slate-800 dark:text-slate-200 mb-1">
                  Switch On Device Location
                </h4>
                <p className="leading-relaxed">
                  Swipe down from the top of your screen to open the Quick Settings panel, and verify that Location/GPS is turned on.
                </p>
              </div>

              <div>
                <h4 className="font-extrabold text-slate-800 dark:text-slate-200 mb-1">
                  Enable App Location Permission
                </h4>
                <p className="leading-relaxed">
                  Go to your phone’s <strong>Settings &gt; Apps &gt; PeopleHub &gt; Permissions</strong>, select <strong>Location</strong>, and choose <strong>Allow only while using the app</strong>.
                </p>
              </div>

              <div className="p-3 bg-amber-50 dark:bg-amber-950/20 border border-amber-100 dark:border-amber-900/40 rounded-xl text-amber-800 dark:text-amber-300 leading-relaxed">
                <strong>Still facing issues?</strong> Consider closing the app completely and opening it again for the changes to take effect.
              </div>
            </div>

            <div className="mt-6 flex justify-end">
              <button
                onClick={() => setShowInfoModal(false)}
                className="px-5 py-2.5 bg-slate-850 hover:bg-slate-900 dark:bg-slate-800 dark:hover:bg-slate-700 text-white font-extrabold rounded-xl text-xs transition-colors cursor-pointer"
              >
                GOT IT
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Location Selection Modal (triggered upon clicking CLOCK IN) */}
      {showLocationModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 w-full max-w-sm rounded-3xl p-5 shadow-2xl border border-slate-100 dark:border-slate-800 flex flex-col gap-3.5 relative animate-in zoom-in-95 duration-200">
            {/* Header */}
            <div className="flex items-start gap-3 pb-2.5 border-b border-slate-100 dark:border-slate-800">
              <div className="w-8 h-8 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 flex items-center justify-center text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5">
                <MapPin className="w-4 h-4" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-extrabold text-slate-850 dark:text-slate-100 leading-none">
                    Choose Location
                  </h3>
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => setShowLocationModal(false)}
                    className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1 -mr-1 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-50 flex items-center justify-center"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <p className="text-[11px] text-slate-400 font-medium mt-1">
                  Where are you working from today?
                </p>
              </div>
            </div>

            {/* Location Options */}
            <div className="flex flex-col gap-2 max-h-72 overflow-y-auto py-0.5 no-scrollbar">
              {workingFromLocations.map((loc) => {
                const isSelected = selectedWorkingFrom === loc;
                const isHome = loc.toLowerCase().includes('home');
                return (
                  <button
                    key={loc}
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => setSelectedWorkingFrom(loc)}
                    className={`flex items-center justify-between py-2.5 px-3 rounded-xl border transition-all cursor-pointer text-left ${
                      isSelected
                        ? 'border-indigo-600 bg-indigo-50/70 dark:bg-indigo-950/30 dark:border-indigo-500 shadow-sm ring-1 ring-indigo-500/30'
                        : 'border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/30 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <div className={`w-7 h-7 rounded-lg flex items-center justify-center ${
                        isSelected 
                          ? 'bg-indigo-600 text-white shadow-sm' 
                          : 'bg-white dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-200/60 dark:border-slate-700'
                      }`}>
                        {isHome ? <Home className="w-3.5 h-3.5" /> : <Building2 className="w-3.5 h-3.5" />}
                      </div>
                      <span className={`text-xs font-bold ${
                        isSelected 
                          ? 'text-indigo-950 dark:text-indigo-200' 
                          : 'text-slate-700 dark:text-slate-300'
                      }`}>
                        {loc.charAt(0).toUpperCase() + loc.slice(1)}
                      </span>
                    </div>
                    {isSelected && (
                      <CheckCircle className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Modal Actions */}
            <div className="pt-1">
              <button
                type="button"
                disabled={isSubmitting || !selectedWorkingFrom}
                onClick={() => executeClockIn(selectedWorkingFrom)}
                className={`w-full py-3.5 px-4 font-bold rounded-xl text-xs tracking-wider uppercase transition-all flex items-center justify-center gap-2 cursor-pointer ${
                  selectedWorkingFrom && !isSubmitting
                    ? 'bg-emerald-500 hover:bg-emerald-600 text-white shadow-md shadow-emerald-500/20 active:scale-[0.99]'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 cursor-not-allowed shadow-none border border-slate-200/60 dark:border-slate-800'
                }`}
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-white" />
                    <span>{isLocationLoading ? 'VERIFYING LOCATION...' : 'CLOCKING IN...'}</span>
                  </>
                ) : (
                  <span>CONFIRM & CLOCK IN</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* My Space / My Team */}
      <div className="flex p-1.5 rounded-full bg-[#e6eafb]/80 dark:bg-slate-900" role="tablist">
        {([['my', 'My Space'], ['org', 'My Team']] as const).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={space === id}
            onClick={() => setSpace(id)}
            className={`flex-1 h-12 rounded-full text-[16px] font-semibold tracking-[-0.01em] transition-all duration-300 cursor-pointer active:scale-[0.98] ${
              space === id
                ? 'bg-white dark:bg-slate-800 text-brand shadow-[0_4px_14px_rgba(20,40,160,0.12)]'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {space === 'org' && (
        <div className="flex-1 flex flex-col items-center justify-center gap-5 py-16">
          <div className="w-28 h-28 rounded-[2rem] bg-brand-soft dark:bg-slate-900 flex items-center justify-center border border-brand/10">
            <Rocket className="w-12 h-12 text-brand" strokeWidth={1.6} />
          </div>
          <h3 className="text-2xl font-semibold text-slate-700 dark:text-slate-200 tracking-tight">Coming Soon</h3>
        </div>
      )}

      {space === 'my' && (
      <>
      {/* Clock card: status and date, the time, where you are, then the slider (or Clock out) */}
      <section className="relative rounded-[28px] bg-white dark:bg-slate-900 border border-white dark:border-slate-800 shadow-[0_22px_50px_-22px_rgba(20,40,160,0.35)] p-5 overflow-hidden">
        <div
          className="absolute inset-0 pointer-events-none opacity-70"
          style={{
            backgroundImage: 'radial-gradient(rgba(11,43,255,0.18) 1px, transparent 1.3px)',
            backgroundSize: '14px 14px',
            maskImage: 'linear-gradient(180deg, #000 0%, transparent 72%)',
            WebkitMaskImage: 'linear-gradient(180deg, #000 0%, transparent 72%)',
          }}
          aria-hidden="true"
        />

        <div className="relative flex items-center justify-between gap-3">
          <span className="inline-flex items-center gap-2 h-9 px-3 min-[380px]:px-3.5 rounded-full bg-[#eaeeff] dark:bg-slate-800 text-brand text-[13px] min-[380px]:text-[14px] font-semibold tracking-[-0.01em] whitespace-nowrap shrink-0">
            {isClockedIn ? (
              <span className="relative flex w-2.5 h-2.5">
                <span className="absolute inset-0 rounded-full bg-emerald-500/60 animate-ping" />
                <span className="relative w-2.5 h-2.5 rounded-full bg-emerald-500" />
              </span>
            ) : (
              <span className="w-2.5 h-2.5 rounded-full border-[2.5px] border-brand/70" />
            )}
            {isClockedIn ? 'Clocked in' : clockedOutToday ? 'Clocked out' : 'Not clocked in'}
          </span>
          <span className="text-[11px] min-[380px]:text-[12px] font-medium tracking-[0.1em] min-[380px]:tracking-[0.16em] text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
            {clock?.date ?? ''}
          </span>
        </div>

        <div className="relative mt-7 flex items-end justify-between gap-3">
          <div className="min-w-0">
            <div className="text-[15px] font-medium text-slate-500 dark:text-slate-400">Local time</div>
            <div className="mt-1 flex items-baseline whitespace-nowrap text-slate-950 dark:text-white">
              <span className="text-[64px] leading-[0.95] font-semibold tracking-[-0.05em] tabular-nums">{clock?.hm ?? '--:--'}</span>
              <span className="ml-1 text-[26px] font-medium tracking-[-0.02em] tabular-nums text-brand">:{clock?.ss ?? '--'}</span>
              <span className="ml-1.5 text-[13px] font-semibold tracking-wide text-slate-400">{clock?.ampm ?? ''}</span>
            </div>
          </div>

          {/* For show only: it does nothing when tapped */}
          <div className="relative w-[84px] h-[84px] shrink-0 mb-1 flex items-center justify-center pointer-events-none select-none" aria-hidden="true">
            <div className="pin-ring absolute inset-0 rounded-full border border-dashed border-brand/30" />
            <div className="w-14 h-14 rounded-full bg-[#eaeeff] dark:bg-slate-800 flex items-center justify-center">
              <MapPin className="w-6 h-6 text-brand" strokeWidth={2} />
            </div>
          </div>
        </div>

        <p className="relative mt-4 text-[14px] min-[380px]:text-[15px] leading-snug text-pretty text-slate-500 dark:text-slate-400">{locationLine}</p>

        <div className="relative mt-5">
          {isClockedIn ? (
            <button
              type="button"
              onClick={handleClockOut}
              disabled={isSubmitting}
              className="w-full h-16 rounded-full border-2 border-brand bg-white dark:bg-slate-900 text-brand text-[17px] font-semibold tracking-[-0.01em] flex items-center justify-center gap-2.5 active:scale-[0.985] transition-transform cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  {isLocationLoading ? 'Verifying location…' : 'Clocking out…'}
                </>
              ) : (
                <>
                  <LogOut className="w-5 h-5" strokeWidth={2.2} />
                  Clock out
                </>
              )}
            </button>
          ) : (
            <SlideToClockIn
              label="Slide to clock in"
              busy={isSubmitting}
              busyLabel={isLocationLoading ? 'Verifying location…' : 'Clocking in…'}
              disabled={remainingClockIn <= 0}
              disabledLabel="Clock-in limit reached"
              onComplete={handleClockInClick}
            />
          )}
        </div>
      </section>

      {/* Quick actions: Leaves and Expenses open; Tasks and Leads are for show only */}
      <section className="flex flex-col gap-4 mt-1">
        <div className="flex items-center justify-between">
          <h3 className="text-[19px] font-semibold tracking-[-0.02em] text-slate-950 dark:text-white">Quick actions</h3>
          <span className="text-[15px] font-semibold text-brand select-none">See all</span>
        </div>

        <div className="flex items-start justify-between px-1">
          {session.mobilePeopleEnabled !== false && (
            <button type="button" onClick={() => onNavigateToTab('leaves')} className="flex flex-col items-center gap-2.5 cursor-pointer active:scale-95 transition-transform">
              <span className={QUICK_CIRCLE}><CalendarCheck className="w-7 h-7" strokeWidth={1.8} /></span>
              <span className={QUICK_LABEL}>Leaves</span>
            </button>
          )}

          {session.mobileExpenseEnabled !== false && (
            <button type="button" onClick={() => onNavigateToTab('expenses')} className="flex flex-col items-center gap-2.5 cursor-pointer active:scale-95 transition-transform">
              <span className={QUICK_CIRCLE}><Receipt className="w-7 h-7" strokeWidth={1.8} /></span>
              <span className={QUICK_LABEL}>Expenses</span>
            </button>
          )}

          <div className="flex flex-col items-center gap-2.5 select-none">
            <span className={QUICK_CIRCLE}><ListChecks className="w-7 h-7" strokeWidth={1.8} /></span>
            <span className={QUICK_LABEL}>Tasks</span>
          </div>

          <div className="flex flex-col items-center gap-2.5 select-none">
            <span className={QUICK_CIRCLE}><UserPlus className="w-7 h-7" strokeWidth={1.8} /></span>
            <span className={QUICK_LABEL}>Leads</span>
          </div>
        </div>
      </section>
      </>
      )}
    </div>
  );
}
