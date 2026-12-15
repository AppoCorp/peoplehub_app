'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { 
  CalendarDays, 
  Plus, 
  ArrowLeft, 
  Loader2, 
  AlertCircle, 
  CheckCircle2, 
  Clock, 
  XCircle,
  HelpCircle,
  Umbrella,
  CalendarDays as CalendarIcon,
  Heart,
  FileText,
  Pencil,
  Trash2,
  Paperclip,
  UploadCloud,
  X,
  MoreVertical
} from 'lucide-react';
import { UserSession } from '../services/api';
import ApiService, { LeaveRecord, LeaveType, CompOffRecord, LeaveFormConfig } from '../services/api';

interface LeavesViewProps {
  session: UserSession;
  onBackToDashboard?: () => void;
}

export default function LeavesView({ session, onBackToDashboard }: LeavesViewProps) {
  const [leaves, setLeaves] = useState<LeaveRecord[]>([]);
  const [leaveTypes, setLeaveTypes] = useState<LeaveType[]>([]);
  const [compOffRequests, setCompOffRequests] = useState<CompOffRecord[]>([]);
  const [compOffEnabled, setCompOffEnabled] = useState<boolean>(session.mobileCompOffEnabled ?? true);
  const [activeTab, setActiveTab] = useState<'leaves' | 'comp-off'>('leaves');
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showApplyForm, setShowApplyForm] = useState(false);
  const [leaveRoutingText, setLeaveRoutingText] = useState('');

  // Show the last known note straight away; a fresh one is fetched when the form opens
  useEffect(() => {
    setLeaveRoutingText(ApiService.cachedApprovalRoutingText('leave', session.userId));
  }, []);

  // Who a new leave request goes to, shown under the submit button
  useEffect(() => {
    if (!showApplyForm) return;
    ApiService.getApprovalRoutingText(session.baseUrl, session.token, 'leave', session.userId)
      .then((text) => setLeaveRoutingText(text))
      .catch(() => {});
  }, [showApplyForm]);
  const [showCompOffForm, setShowCompOffForm] = useState(false);
  const [editingLeave, setEditingLeave] = useState<any | null>(null);
  const [deleteModal, setDeleteModal] = useState<{
    type: 'leave' | 'comp-off';
    data: any;
    title: string;
    description: string;
  } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [openActionMenuId, setOpenActionMenuId] = useState<string | number | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Leave Form State
  const [selectedLeaveTypeId, setSelectedLeaveTypeId] = useState<string>('');
  const [durationType, setDurationType] = useState<'Full Day' | 'Multiple' | 'First Half' | 'Second Half'>('Full Day');
  const [singleDate, setSingleDate] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [reason, setReason] = useState('');
  // Add Leave form settings from the website (People > Fields > Leave Fields)
  const [leaveForm, setLeaveForm] = useState<LeaveFormConfig | null>(null);
  const [customAnswers, setCustomAnswers] = useState<Record<string, any>>({});
  const [leaveFiles, setLeaveFiles] = useState<File[]>([]);
  const [existingLeaveFiles, setExistingLeaveFiles] = useState<{ id: number; name: string; url: string }[]>([]);
  const leaveFileInputRef = useRef<HTMLInputElement>(null);
  // Without settings (older server) the form is as it always was: Reason required, no files, no custom fields
  const fieldVisible = (key: string) => leaveForm?.fields?.[key]?.visible ?? (key !== 'file');
  const fieldMandatory = (key: string) => leaveForm?.fields?.[key]?.mandatory ?? (key === 'reason');
  const customFields = leaveForm?.custom_fields ?? [];

  // Comp Off Form State
  const [compOffLeaveTypeId, setCompOffLeaveTypeId] = useState<string>('');
  const [compOffDuration, setCompOffDuration] = useState<'single' | 'multiple' | 'first_half' | 'second_half'>('single');
  const [compOffDateWorked, setCompOffDateWorked] = useState('');
  const [compOffStartDateWorked, setCompOffStartDateWorked] = useState('');
  const [compOffEndDateWorked, setCompOffEndDateWorked] = useState('');
  const [compOffReason, setCompOffReason] = useState('');
  const [compOffFile, setCompOffFile] = useState<File | null>(null);
  const compOffFileInputRef = useRef<HTMLInputElement>(null);

  const todayStr = new Date().toISOString().split('T')[0];
  // Company setting "Do not allow leave for past dates": grey out earlier dates in the apply form
  const [restrictPastLeave, setRestrictPastLeave] = useState<boolean>(false);
  const now = new Date();
  const localTodayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const minLeaveDate = restrictPastLeave ? localTodayStr : undefined;
  const isPastLeaveDate = (value: string) => !!minLeaveDate && !!value && value < minLeaveDate && !editingLeave;
  const leavePastError = durationType === 'Multiple' ? isPastLeaveDate(startDate) : isPastLeaveDate(singleDate);

  const isEarnedCompOffType = (type: LeaveType) => {
    const typeName = (type.type_name || '').toLowerCase();
    const leavetype = (type.leavetype || '').toLowerCase();
    return (
      leavetype === 'earned' ||
      leavetype === 'comp_off' ||
      /\bcom(p|pensatory|pensation)?[\s\-_.]*off\b/.test(typeName) ||
      typeName.includes('earned')
    );
  };

  const loadData = async (silent = false) => {
    if (!silent) setIsLoading(true);
    setErrorMsg(null);
    try {
      const companyPromise = ApiService.getCompany(session.baseUrl, session.token).catch(() => null);

      // Leave Fields settings (Attachment and so on): applied the moment the company details arrive,
      // without waiting for the other requests, and saved so the form has them next time it opens
      companyPromise.then((company) => {
        if (company?.leave_form_fields) {
          setLeaveForm(company.leave_form_fields);
          localStorage.setItem(`ph_cache_leave_form_${session.userId}`, JSON.stringify(company.leave_form_fields));
        }
      });

      const [fetchedLeaves, fetchedTypes, fetchedCompOffs, companyData] = await Promise.all([
        ApiService.getLeaves(session.baseUrl, session.token, session.userId),
        ApiService.getLeaveTypes(session.baseUrl, session.token),
        ApiService.getCompOffRequests(session.baseUrl, session.token, session.userId).catch(() => []),
        companyPromise,
      ]);
      
      setLeaves(fetchedLeaves);
      setLeaveTypes(fetchedTypes);
      setCompOffRequests(fetchedCompOffs || []);

      if (companyData) {
        setRestrictPastLeave(companyData.restrict_past_leave === true || companyData.restrict_past_leave === 1 || companyData.restrict_past_leave === '1');
      }

      if (companyData && companyData.mobile_comp_off_status !== undefined) {
        const isEnabled = companyData.mobile_comp_off_status !== false && companyData.mobile_comp_off_status !== 0 && companyData.mobile_comp_off_status !== '0';
        setCompOffEnabled(isEnabled);
        session.mobileCompOffEnabled = isEnabled;
        if (!isEnabled) {
          setActiveTab('leaves');
          setShowCompOffForm(false);
        }
      }

      if (companyData && companyData.mobile_expense_status !== undefined) {
        const isExpenseEnabled = companyData.mobile_expense_status !== false && companyData.mobile_expense_status !== 0 && companyData.mobile_expense_status !== '0';
        session.mobileExpenseEnabled = isExpenseEnabled;
      }
      
      localStorage.setItem('ph_cache_leaves', JSON.stringify(fetchedLeaves));
      localStorage.setItem('ph_cache_leave_types', JSON.stringify(fetchedTypes));
      localStorage.setItem('ph_cache_comp_offs', JSON.stringify(fetchedCompOffs || []));
      
      if (fetchedTypes.length > 0) {
        setSelectedLeaveTypeId(fetchedTypes[0].id.toString());
        const compOffType = fetchedTypes.find(isEarnedCompOffType);
        // Never fall back to an ordinary leave type: the request would be filed (and approved) under it
        setCompOffLeaveTypeId(compOffType ? compOffType.id.toString() : '');
      }
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || 'Failed to fetch leaves data');
    } finally {
      setIsLoading(false);
    }
  };

  // Sync sub-form and modal state with browser/hardware back button
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handleSubPopState = () => {
      if (deleteModal) {
        setDeleteModal(null);
      } else if (showApplyForm) {
        setShowApplyForm(false);
        setEditingLeave(null);
      } else if (showCompOffForm) {
        setShowCompOffForm(false);
      }
    };

    window.addEventListener('popstate', handleSubPopState);
    return () => window.removeEventListener('popstate', handleSubPopState);
  }, [deleteModal, showApplyForm, showCompOffForm]);

  useEffect(() => {
    const handleClickOutside = () => {
      if (openActionMenuId !== null) {
        setOpenActionMenuId(null);
      }
    };
    window.addEventListener('click', handleClickOutside);
    return () => window.removeEventListener('click', handleClickOutside);
  }, [openActionMenuId]);

  useEffect(() => {
    const cachedLeaves = localStorage.getItem('ph_cache_leaves');
    const cachedTypes = localStorage.getItem('ph_cache_leave_types');
    const cachedCompOffs = localStorage.getItem('ph_cache_comp_offs');
    const cachedLeaveForm = localStorage.getItem(`ph_cache_leave_form_${session.userId}`);
    if (cachedLeaveForm) {
      try {
        setLeaveForm(JSON.parse(cachedLeaveForm));
      } catch (e) {
        console.error('Failed to parse cached leave form settings', e);
      }
    }
    if (cachedLeaves && cachedTypes) {
      try {
        const leavesData = JSON.parse(cachedLeaves);
        const typesData = JSON.parse(cachedTypes);
        setLeaves(leavesData);
        setLeaveTypes(typesData);
        if (cachedCompOffs) {
          setCompOffRequests(JSON.parse(cachedCompOffs));
        }
        if (typesData.length > 0) {
          setSelectedLeaveTypeId(typesData[0].id.toString());
          const compOffType = typesData.find(isEarnedCompOffType);
          if (compOffType) {
            setCompOffLeaveTypeId(compOffType.id.toString());
          }
        }
        setIsLoading(false);
      } catch (e) {
        console.error('Failed to parse cached leaves', e);
      }
    }
    loadData(!!(cachedLeaves && cachedTypes));
  }, [session]);

  // Frontend Grouping Logic for stability
  const getGroupedLeaves = () => {
    const groups: Record<string, any> = {};
    const result: any[] = [];

    for (const leave of leaves) {
      const uniqueId = leave.unique_id?.toString();
      const dateStr = leave.leave_date;
      if (!dateStr) continue;

      // Lookup leave type name locally
      const typeData = leaveTypes.find((t) => t.id.toString() === leave.leave_type_id?.toString());
      const typeNameVisible = typeData ? (typeData.type_name || 'Leave') : 'Leave';
      const durationValue = leave.duration === 'half day' ? 0.5 : 1.0;

      if (!uniqueId) {
        result.push({
          ...leave,
          typeNameVisible,
          start_date: dateStr,
          end_date: dateStr,
          total_days: durationValue,
          subLeaveIds: [leave.id],
        });
      } else {
        if (groups[uniqueId]) {
          const group = groups[uniqueId];
          const currentStart = new Date(group.start_date);
          const currentEnd = new Date(group.end_date);
          const newDate = new Date(dateStr);

          if (newDate < currentStart) group.start_date = dateStr;
          if (newDate > currentEnd) group.end_date = dateStr;

          group.total_days += durationValue;
          group.subLeaveIds.push(leave.id);
        } else {
          const newGroup = {
            ...leave,
            typeNameVisible,
            start_date: dateStr,
            end_date: dateStr,
            total_days: durationValue,
            subLeaveIds: [leave.id],
          };
          groups[uniqueId] = newGroup;
          result.push(newGroup);
        }
      }
    }

    // Sort by start date descending
    result.sort((a, b) => b.start_date.localeCompare(a.start_date));
    return result;
  };

  const getCompOffQuotaForType = (type: any): number => {
    let quota = parseFloat(type.quota_leaves || '0') || 0;
    const approvedCompOffDays = compOffRequests
      .filter((r) => r.status === 'approved' && (!r.leave_type_id || r.leave_type_id.toString() === type.id.toString()))
      .reduce((sum, r) => sum + (parseFloat(r.days?.toString() || '0') || 1), 0);
    return Math.max(quota, approvedCompOffDays);
  };

  // Leaves balance calculations: quota_leaves - used_leaves
  const getLeaveBalances = () => {
    return leaveTypes
      .filter((type) => {
        if (isEarnedCompOffType(type)) {
          const quota = getCompOffQuotaForType(type);
          return quota > 0;
        }
        return true;
      })
      .map((type) => {
        let quota = parseFloat(type.quota_leaves || '0') || 0;
        if (isEarnedCompOffType(type)) {
          quota = getCompOffQuotaForType(type);
        }
        let taken = parseFloat(type.used_leaves || '0') || 0;

        let monthlyLimit = parseFloat(type.monthly_limit || '0');

        if (monthlyLimit > 0) {
          quota = monthlyLimit;
          
          // Calculate taken leaves specifically for the current month
          const currentMonth = new Date().getMonth();
          const currentYear = new Date().getFullYear();
          
          taken = leaves
            .filter(l => 
              l.leave_type_id?.toString() === type.id.toString() && 
              l.status === 'approved' &&
              new Date(l.leave_date).getMonth() === currentMonth &&
              new Date(l.leave_date).getFullYear() === currentYear
            )
            .reduce((sum, l) => sum + (l.duration === 'half day' ? 0.5 : 1), 0);
        }

        let available = quota - taken;
        if (available < 0) available = 0;

        return {
          id: type.id,
          name: type.type_name || 'Leave',
          quota,
          available,
          color: type.color || '#1a237e'
        };
      });
  };

  const formatToYmd = (dateStr?: string | null): string => {
    if (!dateStr) return '';
    const trimmed = dateStr.trim();
    const match = trimmed.match(/^(\d{4}-\d{2}-\d{2})/);
    if (match) return match[1];

    try {
      const d = new Date(trimmed);
      if (!isNaN(d.getTime())) {
        const year = d.getFullYear();
        const month = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
      }
    } catch {}
    return '';
  };

  const earnedCompOffLeaveTypes = leaveTypes.filter(isEarnedCompOffType);
  const availableApplyLeaveTypes = leaveTypes.filter((type) => {
    if (isEarnedCompOffType(type)) {
      const quota = getCompOffQuotaForType(type);
      const taken = parseFloat(type.used_leaves?.toString() || '0') || 0;
      return (quota - taken) > 0;
    }
    return true;
  });

  const handleOpenApply = () => {
    setShowCompOffForm(false);
    setEditingLeave(null);
    setReason('');
    setSingleDate('');
    setStartDate('');
    setEndDate('');
    setDurationType('Full Day');
    setCustomAnswers({});
    setLeaveFiles([]);
    setExistingLeaveFiles([]);
    if (availableApplyLeaveTypes.length > 0) {
      setSelectedLeaveTypeId(availableApplyLeaveTypes[0].id.toString());
    } else if (leaveTypes.length > 0) {
      setSelectedLeaveTypeId(leaveTypes[0].id.toString());
    }
    setShowApplyForm(true);
    if (typeof window !== 'undefined') {
      window.history.pushState({ tab: 'leaves', form: 'apply' }, '', '#apply-leave');
    }
  };

  const handleOpenCompOff = () => {
    if (!compOffEnabled) return;
    setShowApplyForm(false);
    setEditingLeave(null);
    setCompOffReason('');
    setCompOffDateWorked('');
    setCompOffStartDateWorked('');
    setCompOffEndDateWorked('');
    setCompOffDuration('single');
    setCompOffFile(null);
    if (compOffFileInputRef.current) {
      compOffFileInputRef.current.value = '';
    }

    if (earnedCompOffLeaveTypes.length > 0) {
      setCompOffLeaveTypeId(earnedCompOffLeaveTypes[0].id.toString());
    }
    setShowCompOffForm(true);
    if (typeof window !== 'undefined') {
      window.history.pushState({ tab: 'leaves', form: 'comp-off' }, '', '#create-comp-off');
    }
  };

  const handleOpenEdit = (leave: any) => {
    setShowCompOffForm(false);
    setEditingLeave(leave);
    setSelectedLeaveTypeId(leave.leave_type_id ? leave.leave_type_id.toString() : (leaveTypes[0]?.id?.toString() || ''));
    setReason(leave.reason || '');

    const startYmd = formatToYmd(leave.start_date || leave.leave_date);
    const endYmd = formatToYmd(leave.end_date || leave.leave_date || leave.start_date);

    if ((leave.total_days && parseFloat(leave.total_days) > 1 && leave.start_date !== leave.end_date) || leave.duration === 'multiple days') {
      setDurationType('Multiple');
      setStartDate(startYmd);
      setEndDate(endYmd);
      setSingleDate(startYmd);
    } else if (leave.duration === 'half day') {
      const halfType = leave.half_day_type === 'second_half' ? 'Second Half' : 'First Half';
      setDurationType(halfType);
      setSingleDate(startYmd);
      setStartDate(startYmd);
      setEndDate(startYmd);
    } else {
      setDurationType('Full Day');
      setSingleDate(startYmd);
      setStartDate(startYmd);
      setEndDate(startYmd);
    }

    setCustomAnswers({});
    setLeaveFiles([]);
    setExistingLeaveFiles([]);
    if (leaveForm && (customFields.length > 0 || fieldVisible('file'))) {
      ApiService.getLeaveExtras(session.baseUrl, session.token, leave.id)
        .then((extras) => {
          setCustomAnswers(extras.custom_fields || {});
          setExistingLeaveFiles(extras.files || []);
        })
        .catch(() => undefined);
    }

    setShowApplyForm(true);
    if (typeof window !== 'undefined') {
      window.history.pushState({ tab: 'leaves', form: 'edit' }, '', '#edit-leave');
    }
  };

  const handleOpenDeleteLeave = (leave: any) => {
    const dates = formatDateDisplay(leave.start_date, leave.end_date);
    setDeleteModal({
      type: 'leave',
      data: leave,
      title: 'Delete Leave Request',
      description: `Are you sure you want to delete the leave request for ${leave.typeNameVisible || 'Leave'}${dates ? ` (${dates})` : ''}?`,
    });
  };

  const handleOpenDeleteCompOff = (req: CompOffRecord) => {
    const typeName = req.leave_type?.type_name || 'Earned/ Comp Off';
    const dates = formatDateDisplay(req.date_worked, req.end_date_worked);
    setDeleteModal({
      type: 'comp-off',
      data: req,
      title: 'Cancel Comp Off Request',
      description: `Are you sure you want to cancel the comp off request for ${typeName}${dates ? ` (Worked: ${dates})` : ''}?`,
    });
  };

  const handleConfirmDelete = async () => {
    if (!deleteModal) return;
    setIsDeleting(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      if (deleteModal.type === 'leave') {
        const leave = deleteModal.data;
        if (leave.unique_id && Array.isArray(leave.subLeaveIds) && leave.subLeaveIds.length > 0) {
          for (const subId of leave.subLeaveIds) {
            await ApiService.deleteLeave(session.baseUrl, session.token, subId);
          }
        } else {
          await ApiService.deleteLeave(session.baseUrl, session.token, leave.id);
        }
        setSuccessMsg('Leave request deleted successfully');
      } else {
        const compOff = deleteModal.data;
        await ApiService.deleteCompOffRequest(session.baseUrl, session.token, compOff.id);
        setSuccessMsg('Comp Off request cancelled successfully');
      }
      setDeleteModal(null);
      await loadData(true);
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || 'Failed to cancel request');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleApplySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const dateInput = durationType === 'Multiple' ? startDate : singleDate;
    const missingReason = fieldVisible('reason') && fieldMandatory('reason') && !reason.trim();
    const missingCustom = customFields.find((f) => f.required && (customAnswers[f.id] === undefined || customAnswers[f.id] === '' || customAnswers[f.id] === false));
    const missingFile = fieldVisible('file') && fieldMandatory('file') && leaveFiles.length === 0 && existingLeaveFiles.length === 0;

    if (!selectedLeaveTypeId || !dateInput || missingReason) {
      setErrorMsg('Please fill in all required fields');
      return;
    }
    if (missingCustom) {
      setErrorMsg(`Please fill in ${missingCustom.label}`);
      return;
    }
    if (missingFile) {
      setErrorMsg('Please attach a document');
      return;
    }
    if (durationType === 'Multiple' && !endDate) {
      setErrorMsg('Please select an end date');
      return;
    }

    setIsSubmitting(true);

    try {
      let apiDuration = 'full day';
      if (durationType === 'First Half' || durationType === 'Second Half') {
        apiDuration = 'half day';
      } else if (durationType === 'Multiple') {
        apiDuration = 'multiple days';
      }

      const halfDayType = durationType === 'First Half' 
        ? 'first_half' 
        : durationType === 'Second Half' 
          ? 'second_half' 
          : null;

      // Answers to the custom fields (only the ones the website shows)
      const customPayload: Record<string, any> = {};
      customFields.forEach((f) => {
        if (customAnswers[f.id] !== undefined && customAnswers[f.id] !== '') {
          customPayload[f.id] = customAnswers[f.id];
        }
      });

      if (editingLeave) {
        const leaveTypeId = parseInt(selectedLeaveTypeId, 10);
        const subIds = Array.isArray(editingLeave.subLeaveIds) && editingLeave.subLeaveIds.length > 0 
          ? editingLeave.subLeaveIds 
          : [editingLeave.id];

        for (const id of subIds) {
          await ApiService.updateLeave(
            session.baseUrl,
            session.token,
            id,
            leaveTypeId,
            dateInput,
            apiDuration,
            reason.trim(),
            halfDayType,
            customPayload
          );
        }

        if (leaveFiles.length > 0) {
          await ApiService.uploadLeaveFiles(session.baseUrl, session.token, subIds[0], leaveFiles);
        }

        setSuccessMsg('Leave request updated successfully');
      } else {
        const created = await ApiService.createLeave(
          session.baseUrl,
          session.token,
          session.userId,
          parseInt(selectedLeaveTypeId, 10),
          durationType === 'Multiple' ? startDate : singleDate,
          apiDuration,
          reason.trim(),
          durationType === 'Multiple' ? endDate : null,
          halfDayType,
          customPayload
        );

        if (leaveFiles.length > 0 && created?.id) {
          await ApiService.uploadLeaveFiles(session.baseUrl, session.token, created.id, leaveFiles);
        }
        setSuccessMsg('Leave request submitted successfully');
      }

      // Reset form
      setReason('');
      setSingleDate('');
      setStartDate('');
      setEndDate('');
      setDurationType('Full Day');
      setCustomAnswers({});
      setLeaveFiles([]);
      setEditingLeave(null);
      setShowApplyForm(false);
      
      // Reload
      await loadData(true);
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || (editingLeave ? 'Failed to update leave request' : 'Failed to submit leave request'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCompOffSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const dateWorked = compOffDuration === 'multiple' ? compOffStartDateWorked : compOffDateWorked;
    if (!compOffLeaveTypeId || !dateWorked || !compOffReason.trim()) {
      setErrorMsg('Please fill in all required fields');
      return;
    }
    if (compOffDuration === 'multiple' && !compOffEndDateWorked) {
      setErrorMsg('Please select an end date');
      return;
    }

    if (compOffDuration === 'multiple' && compOffStartDateWorked > compOffEndDateWorked) {
      setErrorMsg('Start date cannot be after end date');
      return;
    }

    if (dateWorked > todayStr || (compOffDuration === 'multiple' && compOffEndDateWorked > todayStr)) {
      setErrorMsg('Comp Off can only be requested for past or current dates worked.');
      return;
    }

    setIsSubmitting(true);

    try {
      await ApiService.createCompOffRequest(
        session.baseUrl,
        session.token,
        session.userId,
        parseInt(compOffLeaveTypeId, 10),
        compOffDuration,
        dateWorked,
        compOffReason.trim(),
        compOffDuration === 'multiple' ? compOffEndDateWorked : null,
        compOffFile
      );

      setSuccessMsg('Comp Off request submitted successfully');

      // Reset form
      setCompOffReason('');
      setCompOffDateWorked('');
      setCompOffStartDateWorked('');
      setCompOffEndDateWorked('');
      setCompOffDuration('single');
      setCompOffFile(null);
      setShowCompOffForm(false);
      if (compOffFileInputRef.current) {
        compOffFileInputRef.current.value = '';
      }

      await loadData(true);
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || 'Failed to submit comp off request');
    } finally {
      setIsSubmitting(false);
    }
  };

  const formatDateDisplay = (startStr: string, endStr?: string | null) => {
    try {
      const start = new Date(startStr);
      if (isNaN(start.getTime())) return startStr;

      if (!endStr || startStr === endStr) {
        return start.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
      }

      const end = new Date(endStr);
      if (isNaN(end.getTime())) return startStr;

      if (start.getFullYear() === end.getFullYear()) {
        return `${start.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} - ${end.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`;
      }

      return `${start.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })} - ${end.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`;
    } catch {
      return startStr;
    }
  };

  // Comp off credits: how much of each approved credit was used, oldest credit first (as the balance is spent),
  // and whether what is left has expired. Worked out from the person's approved comp off leave days.
  const [compOffFilter, setCompOffFilter] = useState<'all' | 'available' | 'used' | 'expired'>('all');
  const [openReasonIds, setOpenReasonIds] = useState<Record<string, boolean>>({});
  const compOffUsage = useMemo(() => {
    const ymd = (v?: string | null) => (v ? String(v).slice(0, 10) : '');
    const compTypeIds = new Set(leaveTypes.filter(isEarnedCompOffType).map((t) => String(t.id)));
    const credits = compOffRequests
      .filter((c) => (c.status || '').toLowerCase() === 'approved')
      .map((c) => ({ id: c.id, worked: ymd(c.date_worked), expires: ymd(c.expires_at), total: parseFloat(String(c.days || 1)) || 1, used: 0, usedOn: [] as string[] }))
      .sort((a, b) => a.worked.localeCompare(b.worked));
    const days = leaves
      .filter((l) => (l.status || '').toLowerCase() === 'approved' && compTypeIds.has(String(l.leave_type_id)))
      .map((l) => ({ date: ymd(l.leave_date), value: (l.duration || '').toLowerCase().includes('half') ? 0.5 : 1 }))
      .sort((a, b) => a.date.localeCompare(b.date));

    for (const day of days) {
      let need = day.value;
      for (const c of credits) {
        if (need <= 0) break;
        const left = c.total - c.used;
        if (left <= 0 || (c.worked && c.worked > day.date) || (c.expires && day.date > c.expires)) continue;
        const take = Math.min(left, need);
        c.used += take;
        need -= take;
        if (!c.usedOn.includes(day.date)) c.usedOn.push(day.date);
      }
    }

    const map: Record<string, { total: number; used: number; usedOn: string[]; expires: string }> = {};
    credits.forEach((c) => { map[String(c.id)] = c; });
    return map;
  }, [compOffRequests, leaves, leaveTypes]);

  const compOffState = (req: CompOffRecord) => {
    if ((req.status || '').toLowerCase() !== 'approved') return null;

    // The server's figures when it sends them; otherwise worked out here from the leave days
    if (req.usage) {
      const u = req.usage;
      const kind: 'available' | 'used' | 'expired' = u.state === 'used' ? 'used' : u.state === 'expired' ? 'expired' : 'available';
      return {
        total: Number(u.total) || 0,
        used: Number(u.used) || 0,
        left: Number(u.left) || 0,
        usedOn: u.used_on || [],
        expires: u.expires_at || '',
        expired: kind === 'expired',
        daysLeft: u.days_to_expiry,
        kind,
      };
    }

    const usage = compOffUsage[String(req.id)];
    if (!usage) return null;
    const left = Math.max(0, usage.total - usage.used);
    const expires = usage.expires;
    const expired = left > 0 && (!!req.lapsed || (!!expires && expires < localTodayStr));
    const daysLeft = expires ? Math.ceil((new Date(expires + 'T00:00:00').getTime() - new Date(localTodayStr + 'T00:00:00').getTime()) / 86400000) : null;
    const kind: 'available' | 'used' | 'expired' = left <= 0 ? 'used' : expired ? 'expired' : 'available';
    return { ...usage, left, expired, daysLeft, kind };
  };

  const shortDate = (v: string) => {
    const d = new Date(v + 'T00:00:00');
    return isNaN(d.getTime()) ? v : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  };
  const fmtDays = (n: number) => (n % 1 === 0 ? String(n) : n.toFixed(1)) + (n === 1 ? ' day' : ' days');

  const getStatusColor = (status: string) => {
    const cleanStatus = (status || '').toLowerCase().trim();
    if (cleanStatus === 'approved') return 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/20 dark:text-emerald-400 border-emerald-100 dark:border-emerald-900/40';
    if (cleanStatus === 'rejected') return 'bg-rose-50 text-rose-700 dark:bg-rose-950/20 dark:text-rose-400 border-rose-100 dark:border-rose-900/40';
    return 'bg-amber-50 text-amber-700 dark:bg-amber-950/20 dark:text-amber-400 border-amber-100 dark:border-amber-900/40';
  };

  const getLeaveAvatar = (typeName: string, idx: number) => {
    const name = (typeName || '').toLowerCase();
    if (name.includes('casual') || name.includes('annual') || name.includes('vacation')) {
      return {
        src: '/1.png',
        bg: 'bg-sky-50 dark:bg-sky-950/40 border-sky-100/60 dark:border-sky-900/40',
      };
    }
    if (name.includes('sick') || name.includes('medical')) {
      return {
        src: '/2.png',
        bg: 'bg-purple-50 dark:bg-purple-950/40 border-purple-100/60 dark:border-purple-900/40',
      };
    }
    const isEven = idx % 2 === 0;
    return {
      src: isEven ? '/1.png' : '/2.png',
      bg: isEven
        ? 'bg-sky-50 dark:bg-sky-950/40 border-sky-100/60 dark:border-sky-900/40'
        : 'bg-purple-50 dark:bg-purple-950/40 border-purple-100/60 dark:border-purple-900/40',
    };
  };

  const balances = getLeaveBalances();
  const groupedLeaves = getGroupedLeaves();
  const compOffTypesForDropdown = earnedCompOffLeaveTypes;

  return (
    <div className="w-full max-w-3xl mx-auto flex flex-col gap-6 pt-2 md:pt-4 pb-24 md:pb-6 font-sans">
      
      {/* Dynamic Notifications */}
      {successMsg && (
        <div className="fixed top-[calc(env(safe-area-inset-top,0px)+16px)] left-4 right-4 md:left-auto md:right-6 md:max-w-md z-50 flex items-start justify-between gap-3 p-3.5 rounded-2xl shadow-xl border bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-950/80 dark:border-emerald-800 dark:text-emerald-200 text-xs md:text-sm font-semibold transition-all duration-300 animate-in fade-in slide-in-from-top-4 backdrop-blur-md">
          <div className="flex items-start gap-2.5 flex-1 min-w-0">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400 mt-0.5" />
            <span className="leading-snug break-words">{successMsg}</span>
          </div>
          <button 
            type="button"
            onClick={() => setSuccessMsg(null)} 
            className="p-1 -mr-1 -mt-1 rounded-lg text-emerald-600 hover:text-emerald-800 dark:text-emerald-400 dark:hover:text-emerald-200 hover:bg-emerald-100/50 dark:hover:bg-emerald-900/50 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {errorMsg && (
        <div className="fixed top-[calc(env(safe-area-inset-top,0px)+16px)] left-4 right-4 md:left-auto md:right-6 md:max-w-md z-50 flex items-start justify-between gap-3 p-3.5 rounded-2xl shadow-xl border bg-rose-50 border-rose-200 text-rose-800 dark:bg-rose-950/80 dark:border-rose-800 dark:text-rose-200 text-xs md:text-sm font-semibold transition-all duration-300 animate-in fade-in slide-in-from-top-4 backdrop-blur-md">
          <div className="flex items-start gap-2.5 flex-1 min-w-0">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-600 dark:text-rose-400 mt-0.5" />
            <span className="leading-snug break-words">{errorMsg}</span>
          </div>
          <button 
            type="button"
            onClick={() => setErrorMsg(null)} 
            className="p-1 -mr-1 -mt-1 rounded-lg text-rose-600 hover:text-rose-800 dark:text-rose-400 dark:hover:text-rose-200 hover:bg-rose-100/50 dark:hover:bg-rose-900/50 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Header Bar */}
      <div className="flex items-center gap-3.5 border-b border-slate-100 dark:border-slate-800 pb-4">
        {showApplyForm || showCompOffForm || onBackToDashboard ? (
          <button
            type="button"
            onClick={() => {
              if (showApplyForm || showCompOffForm) {
                if (typeof window !== 'undefined' && window.history.state?.form) {
                  window.history.back();
                } else {
                  setShowApplyForm(false);
                  setShowCompOffForm(false);
                  setEditingLeave(null);
                }
              } else if (onBackToDashboard) {
                onBackToDashboard();
              }
            }}
            className="w-9 h-9 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-350 cursor-pointer active:scale-95 transition-transform shrink-0"
          >
            <ArrowLeft className="w-4.5 h-4.5" />
          </button>
        ) : null}

        <div className="flex flex-col justify-center">
          <h2 className="text-xl md:text-2xl font-bold text-slate-800 dark:text-slate-100 leading-none">
            {showApplyForm 
              ? (editingLeave ? 'Edit Leave Request' : 'Apply Leave') 
              : showCompOffForm 
                ? 'Comp Off Earning Request' 
                : 'Leaves'}
          </h2>
        </div>
      </div>

      {isLoading ? (
        <div className="flex flex-col gap-6 py-8">
          <div className="flex gap-4 overflow-x-auto pb-2">
            {[1, 2].map((i) => (
              <div key={i} className="w-48 h-32 bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800/60 shrink-0 animate-pulse" />
            ))}
          </div>
          <div className="h-4 bg-slate-100 dark:bg-slate-800 rounded w-1/4 animate-pulse mt-4" />
          <div className="h-40 bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800/60 animate-pulse" />
        </div>
      ) : showApplyForm ? (
        
        /* Apply Form Content */
        <form onSubmit={handleApplySubmit} className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-100 dark:border-slate-800/60 shadow-sm flex flex-col gap-5">
          
          {/* Leave Type Select */}
          <div className="flex flex-col gap-2">
            <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Leave Type
            </label>
            <select
              value={selectedLeaveTypeId}
              onChange={(e) => setSelectedLeaveTypeId(e.target.value)}
              className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent dark:text-slate-200"
            >
              {availableApplyLeaveTypes.map((type) => (
                <option key={type.id} value={type.id}>
                  {type.type_name}
                </option>
              ))}
            </select>
          </div>

          {/* Duration Type selector */}
          <div className="flex flex-col gap-2">
            <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Duration Type
            </label>
            <div className="grid grid-cols-4 gap-1 bg-slate-50 dark:bg-slate-950 p-1 rounded-xl border border-slate-100 dark:border-slate-800">
              {(['Full Day', 'Multiple', 'First Half', 'Second Half'] as const).map((opt) => {
                const isSelected = durationType === opt;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setDurationType(opt)}
                    className={`py-2 rounded-lg text-[9px] font-bold text-center transition-all ${
                      isSelected
                        ? 'bg-white dark:bg-slate-800 text-primary shadow-sm border border-slate-100/50 dark:border-slate-800'
                        : 'text-slate-400 hover:text-slate-600 dark:text-slate-500 dark:hover:text-slate-350 cursor-pointer'
                    }`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Date Picker Fields */}
          {durationType === 'Multiple' ? (
            <div className="grid grid-cols-2 gap-4">
              <div className="flex flex-col gap-2">
                <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  Start Date
                </label>
                <input
                  type="date"
                  required
                  min={minLeaveDate}
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent dark:text-slate-200"
                />
              </div>
              <div className="flex flex-col gap-2">
                <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  End Date
                </label>
                <input
                  type="date"
                  required
                  min={minLeaveDate}
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent dark:text-slate-200"
                />
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                Select Date
              </label>
              <input
                type="date"
                required
                min={minLeaveDate}
                value={singleDate}
                onChange={(e) => setSingleDate(e.target.value)}
                className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent dark:text-slate-200"
              />
            </div>
          )}

          {leavePastError && (
            <p className="text-xs font-semibold text-red-500 -mt-2">
              You can&apos;t apply for leave on a date that has already passed. Please choose today or a later date.
            </p>
          )}

          {/* Reason Textarea (can be hidden or optional: Leave Fields) */}
          {fieldVisible('reason') && (
            <div className="flex flex-col gap-2">
              <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                Reason {fieldMandatory('reason') ? <span className="text-red-500">*</span> : <span className="normal-case font-medium text-slate-400">(Optional)</span>}
              </label>
              <textarea
                required={fieldMandatory('reason')}
                rows={4}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Why are you taking leave?"
                className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent dark:text-slate-200 resize-none"
              />
            </div>
          )}

          {/* Custom fields added on the website */}
          {customFields.map((f) => (
            <div key={f.id} className="flex flex-col gap-2">
              <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                {f.label} {f.required ? <span className="text-red-500">*</span> : <span className="normal-case font-medium text-slate-400">(Optional)</span>}
              </label>
              {f.type === 'textarea' ? (
                <textarea
                  rows={3}
                  value={customAnswers[f.id] ?? ''}
                  onChange={(e) => setCustomAnswers({ ...customAnswers, [f.id]: e.target.value })}
                  className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent dark:text-slate-200 resize-none"
                />
              ) : f.type === 'select' ? (
                <select
                  value={customAnswers[f.id] ?? ''}
                  onChange={(e) => setCustomAnswers({ ...customAnswers, [f.id]: e.target.value })}
                  className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent dark:text-slate-200 resize-none"
                >
                  <option value="">--</option>
                  {f.options.map((o) => (
                    <option key={o} value={o}>{o}</option>
                  ))}
                </select>
              ) : f.type === 'radio' ? (
                <div className="flex flex-wrap gap-3">
                  {f.options.map((o) => (
                    <label key={o} className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-200">
                      <input
                        type="radio"
                        name={`custom-${f.id}`}
                        checked={customAnswers[f.id] === o}
                        onChange={() => setCustomAnswers({ ...customAnswers, [f.id]: o })}
                      />
                      {o}
                    </label>
                  ))}
                </div>
              ) : f.type === 'checkbox' ? (
                <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-200">
                  <input
                    type="checkbox"
                    checked={customAnswers[f.id] === true || customAnswers[f.id] === '1' || customAnswers[f.id] === 1}
                    onChange={(e) => setCustomAnswers({ ...customAnswers, [f.id]: e.target.checked })}
                  />
                  Yes
                </label>
              ) : (
                <input
                  type={f.type === 'number' ? 'number' : f.type === 'date' ? 'date' : f.type === 'password' ? 'password' : 'text'}
                  value={customAnswers[f.id] ?? ''}
                  onChange={(e) => setCustomAnswers({ ...customAnswers, [f.id]: e.target.value })}
                  className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent dark:text-slate-200 resize-none"
                />
              )}
            </div>
          ))}

          {/* Documents (Files in Leave Fields) */}
          {fieldVisible('file') && (
            <div className="flex flex-col gap-2">
              <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                Attachment {fieldMandatory('file') ? <span className="text-red-500">*</span> : <span className="normal-case font-medium text-slate-400">(Optional)</span>}
              </label>
              <input
                type="file"
                multiple
                ref={leaveFileInputRef}
                onChange={(e) => {
                  if (e.target.files && e.target.files.length > 0) {
                    setLeaveFiles([...leaveFiles, ...Array.from(e.target.files)]);
                  }
                  e.target.value = '';
                }}
                className="hidden"
              />
              {existingLeaveFiles.map((f) => (
                <div key={f.id} className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl text-xs text-slate-700 dark:text-slate-300">
                  <div className="flex items-center gap-2 truncate">
                    <Paperclip className="w-4 h-4 text-primary shrink-0" />
                    <span className="truncate">{f.name}</span>
                  </div>
                </div>
              ))}
              {leaveFiles.map((f, i) => (
                <div key={`${f.name}-${i}`} className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl text-xs text-slate-700 dark:text-slate-300">
                  <div className="flex items-center gap-2 truncate">
                    <Paperclip className="w-4 h-4 text-primary shrink-0" />
                    <span className="truncate">{f.name}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setLeaveFiles(leaveFiles.filter((_, idx) => idx !== i))}
                    className="text-rose-500 hover:text-rose-700 p-1"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={() => leaveFileInputRef.current?.click()}
                className="flex items-center justify-center gap-2 py-3 px-4 border border-dashed border-slate-300 dark:border-slate-700 hover:border-primary rounded-2xl text-xs font-semibold text-slate-500 dark:text-slate-400 transition-colors"
              >
                <UploadCloud className="w-4 h-4 text-slate-400" />
                <span>Upload supporting document</span>
              </button>
            </div>
          )}

          {/* Submit Button */}
          <button
            type="submit"
            disabled={isSubmitting || leavePastError}
            className="w-full py-4 bg-primary hover:bg-primary-hover text-white font-bold rounded-2xl text-sm tracking-wider active:scale-[0.98] disabled:opacity-50 transition-all flex items-center justify-center gap-2 cursor-pointer shadow-md shadow-primary/10 mt-2"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4.5 h-4.5 animate-spin" />
                {editingLeave ? 'UPDATING...' : 'SUBMITTING...'}
              </>
            ) : (
              editingLeave ? 'Update Request' : 'Submit Request'
            )}
          </button>
          {leaveRoutingText && (
            <p className="text-[11px] text-slate-500 dark:text-slate-400 text-center mt-1">
              {leaveRoutingText}
            </p>
          )}

        </form>

      ) : showCompOffForm ? (

        /* Comp Off Form Content */
        <form onSubmit={handleCompOffSubmit} className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-100 dark:border-slate-800/60 shadow-sm flex flex-col gap-5">
          
          {/* Leave Type Select (Earned / Comp Off only) */}
          <div className="flex flex-col gap-2">
            <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Leave Type
            </label>
            <select
              value={compOffLeaveTypeId}
              onChange={(e) => setCompOffLeaveTypeId(e.target.value)}
              className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent dark:text-slate-200"
            >
              {compOffTypesForDropdown.map((type) => (
                <option key={type.id} value={type.id}>
                  {type.type_name} {type.comp_off_expiry_after ? `(Expires in ${type.comp_off_expiry_after} ${type.comp_off_expiry_type || 'days'})` : ''}
                </option>
              ))}
            </select>
          </div>

          {/* Duration Type selector */}
          <div className="flex flex-col gap-2">
            <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Duration Type
            </label>
            <div className="grid grid-cols-4 gap-1 bg-slate-50 dark:bg-slate-950 p-1 rounded-xl border border-slate-100 dark:border-slate-800">
              {[
                { label: 'Full Day', val: 'single' },
                { label: 'Multiple', val: 'multiple' },
                { label: 'First Half', val: 'first_half' },
                { label: 'Second Half', val: 'second_half' }
              ].map((opt) => {
                const isSelected = compOffDuration === opt.val;
                return (
                  <button
                    key={opt.val}
                    type="button"
                    onClick={() => setCompOffDuration(opt.val as any)}
                    className={`py-2 rounded-lg text-[9px] font-bold text-center transition-all ${
                      isSelected
                        ? 'bg-white dark:bg-slate-800 text-primary shadow-sm border border-slate-100/50 dark:border-slate-800'
                        : 'text-slate-400 hover:text-slate-600 dark:text-slate-500 dark:hover:text-slate-350 cursor-pointer'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Date Picker Fields */}
          {compOffDuration === 'multiple' ? (
            <div className="grid grid-cols-2 gap-4">
              <div className="flex flex-col gap-2">
                <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  Start Date Worked
                </label>
                <input
                  type="date"
                  required
                  max={todayStr}
                  value={compOffStartDateWorked}
                  onChange={(e) => setCompOffStartDateWorked(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent dark:text-slate-200"
                />
              </div>
              <div className="flex flex-col gap-2">
                <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  End Date Worked
                </label>
                <input
                  type="date"
                  required
                  max={todayStr}
                  value={compOffEndDateWorked}
                  onChange={(e) => setCompOffEndDateWorked(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent dark:text-slate-200"
                />
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                Date Worked
              </label>
              <input
                type="date"
                required
                max={todayStr}
                value={compOffDateWorked}
                onChange={(e) => setCompOffDateWorked(e.target.value)}
                className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent dark:text-slate-200"
              />
            </div>
          )}

          {/* Reason Textarea */}
          <div className="flex flex-col gap-2">
            <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Reason / Work Done
            </label>
            <textarea
              required
              rows={4}
              value={compOffReason}
              onChange={(e) => setCompOffReason(e.target.value)}
              placeholder="Describe the work done or reason for comp off..."
              className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent dark:text-slate-200 resize-none"
            />
          </div>

          {/* File Upload */}
          <div className="flex flex-col gap-2">
            <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Attachment (Optional)
            </label>
            <input
              type="file"
              ref={compOffFileInputRef}
              onChange={(e) => {
                if (e.target.files && e.target.files[0]) {
                  setCompOffFile(e.target.files[0]);
                }
              }}
              className="hidden"
            />
            {compOffFile ? (
              <div className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl text-xs text-slate-700 dark:text-slate-300">
                <div className="flex items-center gap-2 truncate">
                  <Paperclip className="w-4 h-4 text-primary shrink-0" />
                  <span className="truncate">{compOffFile.name}</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setCompOffFile(null);
                    if (compOffFileInputRef.current) compOffFileInputRef.current.value = '';
                  }}
                  className="text-rose-500 hover:text-rose-700 p-1"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => compOffFileInputRef.current?.click()}
                className="flex items-center justify-center gap-2 py-3 px-4 border border-dashed border-slate-300 dark:border-slate-700 hover:border-primary rounded-2xl text-xs font-semibold text-slate-500 dark:text-slate-400 transition-colors"
              >
                <UploadCloud className="w-4 h-4 text-slate-400" />
                <span>Upload supporting document / screenshot</span>
              </button>
            )}
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-4 bg-[#132868] hover:bg-[#0e1e4f] text-white font-bold rounded-2xl text-sm tracking-wider active:scale-[0.98] disabled:opacity-50 transition-all flex items-center justify-center gap-2 cursor-pointer shadow-md shadow-[#132868]/20 mt-2"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4.5 h-4.5 animate-spin" />
                <span>SUBMITTING...</span>
              </>
            ) : (
              <span>Submit Comp Off Request</span>
            )}
          </button>

        </form>

      ) : (
        
        /* Main Dashboard view */
        <div className="flex flex-col gap-8">
          
          {/* Balance scroll section */}
          <div className="flex flex-col gap-3">
            <div className="flex justify-between items-baseline px-1">
              <h3 className="text-sm font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                Leave Balances
              </h3>
              <span className="text-[10px] text-slate-400 dark:text-slate-500 font-medium">
                Balances as of {new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
              </span>
            </div>

            {balances.length === 0 ? (
              <div className="py-8 text-center text-slate-400 dark:text-slate-600 text-xs">
                No leave categories configured.
              </div>
            ) : (
              <div className="flex gap-4 overflow-x-auto pb-2 no-scrollbar scroll-smooth">
                {balances.map((bal, idx) => {
                  // Alternating backgrounds matching Flutter cards
                  const cardBg = idx % 2 === 0 
                    ? 'bg-blue-50/50 dark:bg-slate-900 border-blue-100/30' 
                    : 'bg-indigo-50/40 dark:bg-slate-900 border-indigo-100/30';
                  
                  return (
                    <div
                      key={bal.id}
                      className={`w-48 p-4 rounded-3xl border shadow-sm shrink-0 flex flex-col gap-4 ${cardBg}`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full flex items-center justify-center bg-white dark:bg-slate-800 shadow-sm border border-slate-50 dark:border-slate-800 shrink-0 overflow-hidden">
                          <img 
                            src={idx % 2 === 0 ? '/1.png' : '/2.png'} 
                            alt={bal.name} 
                            className="w-7 h-7 object-contain" 
                          />
                        </div>
                        <span className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">
                          {bal.name}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-left pt-2 border-t border-slate-100 dark:border-slate-800/80">
                        <div className="flex flex-col">
                          <span className="text-[9px] text-slate-400 dark:text-slate-500 font-semibold uppercase tracking-wider">Total</span>
                          <span className="text-sm font-extrabold text-slate-800 dark:text-slate-300 mt-0.5">
                            {bal.quota % 1 === 0 ? bal.quota.toString() : bal.quota.toFixed(1)} <span className="text-[9px] font-bold">Days</span>
                          </span>
                        </div>
                        <div className="flex flex-col pl-2 border-l border-slate-200 dark:border-slate-800">
                          <span className="text-[9px] text-slate-400 dark:text-slate-500 font-semibold uppercase tracking-wider">Avail</span>
                          <span className="text-sm font-extrabold mt-0.5" style={{ color: bal.color }}>
                            {bal.available % 1 === 0 ? bal.available.toString() : bal.available.toFixed(1)} <span className="text-[9px] font-bold">Days</span>
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Action Trigger Buttons */}
          <div className={`grid ${compOffEnabled ? 'grid-cols-2' : 'grid-cols-1'} gap-3 my-2`}>
            <button
              onClick={handleOpenApply}
              className="py-3.5 px-4 bg-[#132868] hover:bg-[#0e1e4f] dark:bg-[#132868] dark:hover:bg-[#0e1e4f] text-white font-bold rounded-2xl text-xs md:text-sm tracking-wide active:scale-[0.98] transition-all cursor-pointer flex items-center justify-center gap-1.5 shadow-md shadow-[#132868]/20 whitespace-nowrap overflow-hidden"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span>Leave</span>
            </button>
            {compOffEnabled && (
              <button
                onClick={handleOpenCompOff}
                className="py-3.5 px-2 bg-white dark:bg-slate-900 hover:bg-[#eef4fe]/60 dark:hover:bg-slate-800/60 text-[#132868] dark:text-[#93b0f8] border-2 border-[#132868] dark:border-[#132868] font-bold rounded-2xl text-xs md:text-sm tracking-wide active:scale-[0.98] transition-all cursor-pointer flex items-center justify-center gap-1.5 shadow-sm whitespace-nowrap overflow-hidden"
              >
                <Plus className="w-4 h-4 shrink-0 stroke-[2.5]" />
                <span className="truncate">Comp Off Credit</span>
              </button>
            )}
          </div>

          {/* History Section */}
          <div className="flex flex-col gap-3">
            {compOffEnabled ? (
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800/80 pb-2">
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveTab('leaves')}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                      activeTab === 'leaves'
                        ? 'bg-[#132868] text-white shadow-sm'
                        : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                    }`}
                  >
                    Leaves ({groupedLeaves.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('comp-off')}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                      activeTab === 'comp-off'
                        ? 'bg-[#132868] text-white shadow-sm'
                        : 'bg-[#eef4fe] text-[#132868] dark:bg-blue-950/40 dark:text-[#93b0f8] hover:bg-[#e2edfd]'
                    }`}
                  >
                    Comp-Off Credits ({compOffRequests.length})
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800/80 pb-2">
                <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                  Leave History ({groupedLeaves.length})
                </h4>
              </div>
            )}

            {(!compOffEnabled || activeTab === 'leaves') ? (
              groupedLeaves.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 text-slate-400 bg-white dark:bg-slate-900 rounded-3xl border border-slate-100 dark:border-slate-800/60 shadow-sm">
                  <FileText className="w-10 h-10 stroke-[1.5] text-slate-300 dark:text-slate-700" />
                  <h3 className="text-xs font-bold text-slate-500 mt-2">No leave history</h3>
                </div>
              ) : (
                <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-100 dark:border-slate-800/80 overflow-hidden shadow-sm divide-y divide-slate-100 dark:divide-slate-800/80">
                  {groupedLeaves.map((leave, idx) => {
                    const status = leave.status || 'Pending';
                    const totalDays = parseFloat(leave.total_days || '1');
                    const isPending = status.toLowerCase().trim() === 'pending';
                    const itemId = leave.unique_id || leave.id || `leave-${idx}`;
                    const isMenuOpen = openActionMenuId === itemId;
                    const avatar = getLeaveAvatar(leave.typeNameVisible, idx);

                    return (
                      <div
                        key={itemId}
                        className="p-3.5 sm:p-4 flex items-center gap-3 hover:bg-slate-50/50 dark:hover:bg-slate-800/20 transition-colors relative"
                      >
                        {/* Left Column: Avatar Icon */}
                        <div className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 border overflow-hidden ${avatar.bg}`}>
                          <img 
                            src={avatar.src} 
                            alt={leave.typeNameVisible} 
                            className="w-6 h-6 object-contain" 
                          />
                        </div>

                        {/* Middle & Right Content: 2-Row Stack */}
                        <div className="flex flex-col flex-1 min-w-0 gap-1">
                          {/* Row 1: Leave Type (Left) & Duration / Actions (Right) */}
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-bold text-slate-800 dark:text-slate-100 truncate">
                              {leave.typeNameVisible}
                            </span>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                                {totalDays % 1 === 0 ? totalDays.toString() : totalDays.toFixed(1)} {totalDays === 1 ? 'Day' : 'Days'}
                              </span>

                              {/* Three dots menu for Pending actions */}
                              {isPending && (
                                <div className="relative">
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setOpenActionMenuId(isMenuOpen ? null : itemId);
                                    }}
                                    className="p-1 -mr-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                                    title="Actions"
                                  >
                                    <MoreVertical className="w-4 h-4" />
                                  </button>

                                  {isMenuOpen && (
                                    <div 
                                      onClick={(e) => e.stopPropagation()}
                                      className="absolute right-0 top-full mt-1 z-30 w-28 bg-white dark:bg-slate-800 rounded-xl shadow-lg border border-slate-100 dark:border-slate-700 py-1 flex flex-col animate-in fade-in zoom-in-95 duration-100"
                                    >
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setOpenActionMenuId(null);
                                          handleOpenEdit(leave);
                                        }}
                                        className="w-full px-3 py-2 text-left text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700/60 flex items-center gap-2 cursor-pointer"
                                      >
                                        <Pencil className="w-3.5 h-3.5 text-amber-500" />
                                        <span>Edit</span>
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setOpenActionMenuId(null);
                                          handleOpenDeleteLeave(leave);
                                        }}
                                        className="w-full px-3 py-2 text-left text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 flex items-center gap-2 cursor-pointer"
                                      >
                                        <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                                        <span>Delete</span>
                                      </button>
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>

                          {/* Row 2: Dates & Reason (Left) & Status Badge (Right) */}
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5 text-xs text-slate-400 dark:text-slate-500 font-medium truncate">
                              <span className="shrink-0">{formatDateDisplay(leave.start_date, leave.end_date)}</span>
                              {leave.reason && (
                                <>
                                  <span className="text-slate-300 dark:text-slate-600 shrink-0">•</span>
                                  <div className="flex items-center gap-1 min-w-0 truncate text-slate-500 dark:text-slate-400">
                                    <FileText className="w-3 h-3 shrink-0 text-slate-400" />
                                    <span className="truncate">{leave.reason}</span>
                                  </div>
                                </>
                              )}
                            </div>

                            <div className="shrink-0">
                              <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider border ${getStatusColor(status)}`}>
                                {status}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )
            ) : (
              compOffRequests.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 text-slate-400 bg-white dark:bg-slate-900 rounded-3xl border border-slate-100 dark:border-slate-800/60 shadow-sm">
                  <Clock className="w-10 h-10 stroke-[1.5] text-slate-300 dark:text-slate-700" />
                  <h3 className="text-xs font-bold text-slate-500 mt-2">No comp off requests</h3>
                </div>
              ) : (
                <>
                <div className="flex gap-2 mb-3 overflow-x-auto">
                  {(['all', 'available', 'used', 'expired'] as const).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setCompOffFilter(f)}
                      className={`px-3 py-1.5 rounded-full text-xs font-bold border whitespace-nowrap ${compOffFilter === f ? 'bg-[#132868] text-white border-[#132868]' : 'bg-white dark:bg-slate-900 text-slate-500 border-slate-200 dark:border-slate-700'}`}
                    >
                      {f === 'all' ? 'All' : f === 'available' ? 'Available' : f === 'used' ? 'Used' : 'Expired'}
                    </button>
                  ))}
                </div>
                <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-100 dark:border-slate-800/80 overflow-hidden shadow-sm divide-y divide-slate-100 dark:divide-slate-800/80">
                  {compOffRequests.filter((req) => compOffFilter === 'all' || compOffState(req)?.kind === compOffFilter).length === 0 && (
                    <div className="py-10 text-center text-xs font-bold text-slate-400">Nothing here</div>
                  )}
                  {compOffRequests.filter((req) => compOffFilter === 'all' || compOffState(req)?.kind === compOffFilter).map((req, idx) => {
                    const status = req.status || 'Pending';
                    const days = parseFloat((req.days || 1).toString());
                    const isPending = status.toLowerCase().trim() === 'pending';
                    const typeName = req.leave_type?.type_name || 'Earned/ Comp Off';
                    const itemId = `compoff-${req.id || idx}`;
                    const isMenuOpen = openActionMenuId === itemId;
                    const state = compOffState(req);

                    return (
                      <div
                        key={itemId}
                        className="p-3.5 sm:p-4 flex items-start gap-3 hover:bg-slate-50/50 dark:hover:bg-slate-800/20 transition-colors relative"
                      >
                        {/* Left Column: Avatar Icon */}
                        <div className="w-10 h-10 rounded-2xl bg-[#eef4fe] dark:bg-blue-950/40 text-[#132868] dark:text-[#93b0f8] flex items-center justify-center shrink-0 border border-[#132868]/20 dark:border-blue-800/30">
                          <Clock className="w-5 h-5 stroke-[2.2]" />
                        </div>

                        {/* Middle & Right Content: 2-Row Stack */}
                        <div className="flex flex-col flex-1 min-w-0 gap-1">
                          {/* Row 1: Type (Left) & Days / Actions (Right) */}
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-bold text-slate-800 dark:text-slate-100 truncate">
                              {typeName}
                            </span>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                                +{days % 1 === 0 ? days.toString() : days.toFixed(1)} {days === 1 ? 'Day' : 'Days'}
                              </span>

                              {/* Three dots menu for Pending actions */}
                              {isPending && (
                                <div className="relative">
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setOpenActionMenuId(isMenuOpen ? null : itemId);
                                    }}
                                    className="p-1 -mr-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                                    title="Actions"
                                  >
                                    <MoreVertical className="w-4 h-4" />
                                  </button>

                                  {isMenuOpen && (
                                    <div 
                                      onClick={(e) => e.stopPropagation()}
                                      className="absolute right-0 top-full mt-1 z-30 w-28 bg-white dark:bg-slate-800 rounded-xl shadow-lg border border-slate-100 dark:border-slate-700 py-1 flex flex-col animate-in fade-in zoom-in-95 duration-100"
                                    >
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setOpenActionMenuId(null);
                                          handleOpenDeleteCompOff(req);
                                        }}
                                        className="w-full px-3 py-2 text-left text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 flex items-center gap-2 cursor-pointer"
                                      >
                                        <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                                        <span>Cancel</span>
                                      </button>
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>

                          {/* Row 2: Worked date (left) & status (right) */}
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs text-slate-400 dark:text-slate-500 font-medium truncate">
                              Worked: {formatDateDisplay(req.date_worked, req.end_date_worked)}
                            </span>
                            <div className="flex items-center gap-1 shrink-0">
                              <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider border ${getStatusColor(state?.kind === 'expired' ? 'rejected' : status)}`}>
                                {state?.kind === 'expired' ? 'Expired' : status}
                              </span>
                            </div>
                          </div>

                          {/* Work done: one line, "More" opens the rest */}
                          {req.reason && (
                            <ReasonLine
                              text={req.reason}
                              open={!!openReasonIds[itemId]}
                              onToggle={() => setOpenReasonIds((o) => ({ ...o, [itemId]: !o[itemId] }))}
                            />
                          )}

                          {/* Approved credit: how much is used, left or expired */}
                          {state && (
                            <div className="mt-1 flex flex-col gap-1">
                              <div className="flex items-center gap-2">
                                <div className="flex-1 h-1.5 rounded bg-slate-100 dark:bg-slate-800 overflow-hidden">
                                  <div
                                    className={`h-full rounded ${state.kind === 'used' ? 'bg-blue-600' : 'bg-green-600'}`}
                                    style={{ width: `${Math.min(100, (state.used / state.total) * 100)}%` }}
                                  />
                                </div>
                                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold whitespace-nowrap ${
                                  state.kind === 'used' ? 'bg-blue-50 text-blue-700'
                                    : state.kind === 'expired' ? 'bg-rose-50 text-rose-700'
                                    : state.daysLeft !== null && state.daysLeft <= 10 ? 'bg-orange-50 text-orange-700'
                                    : 'bg-green-50 text-green-700'}`}>
                                  {state.kind === 'used' ? 'Fully used'
                                    : state.kind === 'expired' ? `Expired · ${fmtDays(state.left)} unused`
                                    : state.used > 0 ? `${state.used} of ${state.total} used${state.daysLeft !== null && state.daysLeft <= 10 ? ` · expires in ${fmtDays(Math.max(0, state.daysLeft))}` : ''}`
                                    : `${fmtDays(state.left)} available${state.daysLeft !== null && state.daysLeft <= 10 ? ` · expires in ${fmtDays(Math.max(0, state.daysLeft))}` : ''}`}
                                </span>
                              </div>
                              <span className="text-[11px] text-slate-400 dark:text-slate-500">
                                {state.kind === 'used'
                                  ? `Taken as leave on ${state.usedOn.map(shortDate).join(', ')}`
                                  : state.kind === 'expired'
                                    ? `Lapsed${state.expires ? ` on ${shortDate(state.expires)}` : ''}${state.used > 0 ? ` · used on ${state.usedOn.map(shortDate).join(', ')}` : ''}`
                                    : `${state.used > 0 ? `Used on ${state.usedOn.map(shortDate).join(', ')} · ` : ''}${state.expires ? `Use by ${shortDate(state.expires)}${state.daysLeft !== null ? ` · ${fmtDays(Math.max(0, state.daysLeft))} left` : ''}` : 'No expiry'}`}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
                </>
              )
            )}
          </div>

        </div>
      )}

      {/* Custom Confirmation Modal for Cancelling Leaves / Comp Offs */}
      {deleteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 w-full max-w-sm rounded-3xl p-6 shadow-2xl border border-slate-100 dark:border-slate-800 flex flex-col gap-4 relative animate-in zoom-in-95 duration-200">
            {/* Header / Icon */}
            <div className="flex items-start gap-3.5">
              <div className="w-11 h-11 rounded-2xl bg-rose-50 dark:bg-rose-950/50 flex items-center justify-center text-rose-500 shrink-0 border border-rose-100 dark:border-rose-900/50">
                <Trash2 className="w-5 h-5" />
              </div>
              <div className="flex-1">
                <h3 className="text-base font-extrabold text-slate-850 dark:text-slate-100">
                  {deleteModal.title}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                  {deleteModal.description}
                </p>
              </div>
            </div>

            <div className="p-3 bg-amber-50 dark:bg-amber-950/20 border border-amber-100 dark:border-amber-900/40 rounded-2xl text-[11px] text-amber-800 dark:text-amber-300 font-medium">
              This action cannot be undone and will {deleteModal.type === 'leave' ? 'delete' : 'cancel'} your pending request.
            </div>

            {/* Actions */}
            <div className="flex gap-2.5 mt-1">
              <button
                type="button"
                onClick={() => setDeleteModal(null)}
                disabled={isDeleting}
                className="flex-1 py-3 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold rounded-2xl text-xs transition-colors cursor-pointer disabled:opacity-50"
              >
                No, Keep
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={isDeleting}
                className="flex-1 py-3 bg-rose-500 hover:bg-rose-600 text-white font-bold rounded-2xl text-xs shadow-lg shadow-rose-500/25 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {isDeleting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>{deleteModal.type === 'leave' ? 'Deleting...' : 'Cancelling...'}</span>
                  </>
                ) : (
                  deleteModal.type === 'leave' ? 'Yes, Delete' : 'Yes, Cancel'
                )}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}


/** A comp off reason on one line; "More" at the end when it does not fit, opening the whole text */
function ReasonLine({ text, open, onToggle }: { text: string; open: boolean; onToggle: () => void }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [overflows, setOverflows] = useState(false);

  useEffect(() => {
    const check = () => {
      const el = ref.current;
      if (el && !open) setOverflows(el.scrollWidth > el.clientWidth + 1);
    };
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, [text, open]);

  return (
    <div className="flex items-start gap-1 text-xs text-slate-600 dark:text-slate-300 min-w-0">
      <FileText className="w-3 h-3 shrink-0 text-slate-400 mt-0.5" />
      <span ref={ref} className={open ? 'whitespace-pre-wrap break-words min-w-0' : 'truncate min-w-0 flex-1'}>
        {text}
        {open && (
          <button type="button" onClick={onToggle} className="ml-1 text-[#1d82f5] font-bold cursor-pointer">Less</button>
        )}
      </span>
      {!open && overflows && (
        <button type="button" onClick={onToggle} className="shrink-0 text-[#1d82f5] font-bold cursor-pointer">More</button>
      )}
    </div>
  );
}
