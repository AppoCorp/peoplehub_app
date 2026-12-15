// Client-side API Service that queries the server proxy route at /api/proxy to bypass CORS

// Sent when the server says the stored sign-in is no longer valid (HTTP 401: it expired after 60 days without use,
// or was ended by a password change or by an admin). useAuth listens and signs out, which shows the login screen.
// Sign-in failures use 403, so a wrong password never triggers this.
export const SESSION_ENDED_EVENT = 'ph:session-ended';

export interface ExpenseMenu {
  trips: boolean;
  expenses: boolean;
  claims: boolean;
  advances: boolean;
}

export interface UserSession {
  token: string;
  baseUrl: string;
  userId: string;
  userName: string;
  userEmail: string;
  userMobile: string;
  userImage: string;
  companyName: string;
  companyTagline: string;
  companyLogo: string;
  mobileCompOffEnabled?: boolean;
  mobileExpenseEnabled?: boolean;
  mobileExpenseMenu?: ExpenseMenu;
  mobilePeopleEnabled?: boolean;
  mobilePoliciesEnabled?: boolean;
}

export interface ApprovalPerson {
  id: number | null;
  name: string;
  image: string | null;
  department: string | null;
}

export interface ApprovalItem {
  type: string;
  group: string;
  type_label: string;
  id: number;
  requester: ApprovalPerson;
  level: number;
  total_levels: number;
  submitted_at: string | null;
  can_act: boolean;
  title: string;
  subtitle: string;
  details: { label: string; value: string }[];
  reason: string | null;
  amount: string | null;
  color?: string | null;
  trail?: { label: string; state: 'done' | 'current' | 'upcoming' }[];
}

export interface ApprovalSummary {
  can_approve: boolean;
  total: number;
  groups: { key: string; label: string; count: number; types: { key: string; label: string; count: number }[] }[];
}

export interface PolicyRecord {
  id: number;
  title: string;
  publish_date: string | null;
  signature_required: boolean;
  acknowledged: boolean;
  acknowledged_on: string | null;
  file_url: string | null;
  is_link: boolean;
  has_file?: boolean;
  file_type?: string | null;
}

export interface AttendanceRecord {
  id: number;
  clock_in_time: string;
  clock_out_time: string | null;
  auto_clock_out?: number | boolean | string | null;
  work_from_type: string;
  working_from?: string;
  clock_out_time_working_from?: string;
  latitude?: string;
  longitude?: string;
  clock_out_latitude?: string;
  clock_out_longitude?: string;
}

export interface AttendanceRegularisationRecord {
  id: number;
  date: string; // YYYY-MM-DD
  clock_in_time: string | null; // HH:mm
  clock_out_time: string | null; // HH:mm
  working_from: 'office' | 'home' | 'other' | string;
  other_location?: string | null;
  reason: string;
  description?: string | null;
  status: 'pending' | 'accept' | 'reject' | string;
  current_approval_level: number;
}

export interface AttendanceRegularisationPayload {
  clock_in_time: string;
  clock_out_time?: string;
  work_from_type: 'office' | 'home' | 'other';
  other_location?: string;
  reason: string;
  description?: string;
}

export interface HolidayRecord {
  id: number;
  occassion: string;
  date: string;
  /** 'holiday' (mandatory) or 'optional' */
  type?: string;
}

/** Add Leave form settings from the website (People > Fields > Leave Fields) */
export interface LeaveFormConfig {
  fields: Record<string, { visible: boolean; mandatory: boolean }>;
  custom_fields: { id: number; label: string; type: string; required: boolean; options: string[] }[];
}

export interface LeaveRecord {
  id: number;
  unique_id?: string;
  leave_date: string;
  duration: string;
  half_day_type?: string;
  reason: string;
  status: string;
  leave_type_id: string;
}

export interface LeaveType {
  id: number;
  type_name: string;
  leavetype?: string;
  quota_leaves: string;
  used_leaves: string;
  color?: string;
  monthly_limit?: string;
  comp_off_expiry_after?: number | null;
  comp_off_expiry_type?: string | null;
}

export interface CompOffRecord {
  id: number;
  user_id: number;
  leave_type_id: number;
  date_worked: string;
  end_date_worked?: string | null;
  days: number | string;
  reason: string;
  file?: string | null;
  file_url?: string | null;
  status: string;
  approved_by?: number | null;
  approved_at?: string | null;
  expires_at?: string | null;
  lapsed?: number;
  leave_type?: LeaveType;
}

export interface ExpenseRecord {
  id: number;
  item_name: string;
  purchase_date: string;
  price: string;
  status: string;
  currency?: {
    id: number;
    currency_code: string;
    currency_symbol: string;
    exchange_rate: string;
  };
  custom_fields?: any[];
  custom_fields_data?: Record<string, any>;
}

export interface ExpenseClaimRecord {
  id: number;
  report_number?: string;
  title: string;
  description?: string;
  status: string;
  total_amount?: number;
  reimbursable_amount?: number;
  non_reimbursable_amount?: number;
  advance_id?: number | null;
  advance_ids?: number[];
  advance_amount_applied?: number;
  net_payable_amount?: number;
  currency_id?: number;
  currency?: {
    id: number;
    currency_code: string;
    currency_symbol?: string;
    exchange_rate?: string | number;
  };
  submitted_at?: string;
  created_at?: string;
  expenses?: ExpenseRecord[];
}

export interface TripRecord {
  id: number;
  trip_id?: string;
  trip_name: string;
  travel_type?: 'domestic' | 'international' | string;
  destination_country?: any;
  destinationCountry?: any;
  destination_country_name?: string;
  is_visa_required?: boolean;
  business_purpose?: string | null;
  budget_amount?: number | string | null;
  project_id?: number | null;
  user_id?: number;
  status: string; // draft, pending, approved, rejected
  duration?: string | null;
  created_at?: string;
  flights?: any[];
  hotels?: any[];
  carRentals?: any[];
  car_rentals?: any[];
  buses?: any[];
  trains?: any[];
  project?: {
    id: number;
    project_name: string;
  };
}

export interface AdvanceRecord {
  id: number;
  advance_number?: string;
  advance_name?: string;
  user_id?: number;
  amount: number | string;
  formatted_amount?: string;
  currency_id?: number;
  currency?: {
    id: number;
    currency_code: string;
    currency_symbol?: string;
  };
  trip_id?: number | null;
  trip?: {
    id: number;
    trip_name: string;
    budget_amount?: number | string | null;
    status?: string;
  };
  notes?: string | null;
  status: string; // pending, approved, rejected, paid
  request_date?: string;
  approved_at?: string;
  paid_at?: string;
  rejection_reason?: string | null;
  created_at?: string;
}

export interface ExpenseCategory {
  id: number;
  category_name: string;
  is_bill_mandatory?: boolean;
  is_project_mandatory?: boolean;
  /** This category's subcategories (shown when Expense Subcategory is switched on in the website's Expense Fields) */
  subcategory_list?: { id: number; name: string }[];
}

export interface ExpenseProject {
  id: number;
  project_name: string;
}

export interface CurrencyMetadata {
  id: number;
  rate: number;
  symbol: string;
}

class ApiService {
  private static currencyMetadata: Record<string, CurrencyMetadata> = {
    USD: { id: 37, rate: 1.0, symbol: '$' },
    INR: { id: 40, rate: 1.0, symbol: '₹' },
  };

  private static getHeaders(baseUrl: string, token?: string, isMultipart = false) {
    const headers: Record<string, string> = {
      'x-base-url': baseUrl,
    };
    if (token) {
      headers['authorization'] = `Bearer ${token}`;
    }
    return headers;
  }

  private static async handleResponse(response: Response, raw = false) {
    const text = await response.text();
    let body: any;
    try {
      body = JSON.parse(text);
    } catch {
      if (!response.ok) {
        if (text.includes('Request Entity Too Large') || response.status === 413) {
          throw new Error('The attached file/image is too large for the server. Please choose a smaller image (under 3MB).');
        }
        throw new Error(`Server Error (${response.status}): ${text.substring(0, 120) || 'Invalid server response'}`);
      }
      body = text;
    }
    
    if (!response.ok) {
      if (response.status === 401 && typeof window !== 'undefined') {
        window.dispatchEvent(new Event(SESSION_ENDED_EVENT));
      }

      let errorMessage = typeof body === 'string' 
        ? body 
        : (body?.message || body?.error || 'Request failed');
      
      if (typeof body === 'string' && body.includes('Request Entity Too Large')) {
        errorMessage = 'The attached file/image is too large for the server. Please choose a smaller image (under 3MB).';
      }

      // Decode validation details if available from php backend
      if (body && typeof body === 'object' && body.error && body.error.details) {
        const details = body.error.details;
        const validationErrors: string[] = [];
        Object.entries(details).forEach(([key, value]) => {
          if (Array.isArray(value)) {
            validationErrors.push(`${key}: ${value.join(', ')}`);
          } else {
            validationErrors.push(`${key}: ${value}`);
          }
        });
        if (validationErrors.length > 0) {
          errorMessage += ` (${validationErrors.join(', ')})`;
        }
      }
      throw new Error(errorMessage);
    }

    if (body && typeof body === 'object' && (body.status === 'fail' || body.status === 'error')) {
      throw new Error(body.message || 'Action failed');
    }

    if (raw) return body;
    return body && typeof body === 'object' && body.hasOwnProperty('data') ? body.data : body;
  }

  public static getCurrencySymbolById(id: any): string {
    if (id === null || id === undefined) return '';
    const idInt = parseInt(id.toString(), 10);
    for (const meta of Object.values(this.currencyMetadata)) {
      if (meta.id === idInt) {
        return meta.symbol;
      }
    }
    return '';
  }

  public static getCurrencyIdByCode(code: string): number {
    const meta = this.currencyMetadata[code.toUpperCase()];
    if (meta && meta.id) return meta.id;
    if (code.toUpperCase() === 'USD') return 37;
    return 40;
  }

  public static async login(url: string, email: string, password: string): Promise<UserSession> {
    const cleanUrl = url.trim();
    const headers = this.getHeaders(cleanUrl);
    headers['x-target-path'] = '/api/v1/auth/login';

    const response = await fetch('/api/proxy', {
      method: 'POST',
      headers,
      body: JSON.stringify({ url: cleanUrl, email, password }),
    });

    const payload = await this.handleResponse(response);
    const token = payload.token;
    const user = payload.user || {};
    const userId = (user.id || '').toString();
    const userName = user.name || 'User';
    const userEmail = user.email || '';
    const userMobile = user.mobile_with_phonecode || user.mobile || user.phone || '';
    const userImage = user.image_url || user.image || '/default-avatar-round.png';

    // Fetch company info
    let companyName = 'HRMS';
    let companyTagline = 'Workplace Workspace';
    let companyLogo = '';
    let mobileCompOffEnabled = true;
    let mobileExpenseEnabled = true;
    let mobileExpenseMenu: ExpenseMenu = { trips: true, expenses: true, claims: true, advances: true };
    let mobilePeopleEnabled = true;
    let mobilePoliciesEnabled = true;

    try {
      const companyHeaders = this.getHeaders(cleanUrl, token);
      companyHeaders['x-target-path'] = '/api/v1/company';
      
      const companyRes = await fetch('/api/proxy', {
        method: 'GET',
        headers: companyHeaders,
      });
      
      if (companyRes.ok) {
        const companyData = await this.handleResponse(companyRes);
        this.storeApprovalRouting(companyData);
        companyName = companyData.company_name || companyName;
        companyTagline = companyData.app_name || companyTagline;
        companyLogo = companyData.logo_url || companyLogo;
        if (companyData.mobile_comp_off_status !== undefined) {
          mobileCompOffEnabled = companyData.mobile_comp_off_status !== false && companyData.mobile_comp_off_status !== 0 && companyData.mobile_comp_off_status !== '0';
        }
        ({ enabled: mobileExpenseEnabled, menu: mobileExpenseMenu } = this.parseExpenseAccess(companyData));
        if (companyData.mobile_people_status !== undefined) {
          mobilePeopleEnabled = companyData.mobile_people_status !== false && companyData.mobile_people_status !== 0 && companyData.mobile_people_status !== '0';
        }
        if (companyData.mobile_policies_status !== undefined) {
          mobilePoliciesEnabled = companyData.mobile_policies_status !== false && companyData.mobile_policies_status !== 0 && companyData.mobile_policies_status !== '0';
        }
      }
    } catch (e) {
      console.warn('Failed to fetch company details during login:', e);
    }

    return {
      token,
      baseUrl: cleanUrl,
      userId,
      userName,
      userEmail,
      userMobile,
      userImage,
      companyName,
      companyTagline,
      companyLogo,
      mobileCompOffEnabled,
      mobileExpenseEnabled,
      mobileExpenseMenu,
      mobilePeopleEnabled,
      mobilePoliciesEnabled,
    };
  }

  /**
   * Expense access from /company data: the master mobile switch plus the per-section menu
   * (Menu settings > Mobile App tab). Missing flags mean enabled; with every section off the
   * whole Expenses area is treated as disabled.
   */
  public static parseExpenseAccess(companyData: any): { enabled: boolean; menu: ExpenseMenu } {
    const isOn = (v: any) => v === undefined || (v !== false && v !== 0 && v !== '0');
    const m = companyData?.mobile_expense_menu || {};
    const menu: ExpenseMenu = {
      trips: isOn(m.trips),
      expenses: isOn(m.expenses),
      claims: isOn(m.claims),
      advances: isOn(m.advances),
    };
    const enabled = isOn(companyData?.mobile_expense_status) && Object.values(menu).some(Boolean);
    return { enabled, menu };
  }

  public static async getCompany(baseUrl: string, token: string): Promise<any> {
    const headers = this.getHeaders(baseUrl, token);
    headers['x-target-path'] = '/api/v1/company';

    const response = await fetch('/api/proxy', {
      method: 'GET',
      headers,
    });

    const companyData = await this.handleResponse(response);
    this.storeApprovalRouting(companyData);

    return companyData;
  }

  public static async getMe(baseUrl: string, token: string): Promise<any> {
    const headers = this.getHeaders(baseUrl, token);
    headers['x-target-path'] = '/api/v1/auth/me';

    const response = await fetch('/api/proxy', {
      method: 'GET',
      headers,
    });

    return this.handleResponse(response);
  }

  public static async changePassword(
    baseUrl: string,
    token: string,
    currentPassword: string,
    newPassword: string
  ): Promise<any> {
    const headers = this.getHeaders(baseUrl, token);
    headers['x-target-path'] = '/api/v1/auth/change-password';

    const response = await fetch('/api/proxy', {
      method: 'POST',
      headers,
      body: JSON.stringify({ current_password: currentPassword, password: newPassword }),
    });

    return this.handleResponse(response);
  }

  // Returns the new image_url
  public static async updateProfileImage(baseUrl: string, token: string, file: File): Promise<string> {
    const headers = this.getHeaders(baseUrl, token);
    headers['x-target-path'] = '/api/v1/auth/avatar';

    const formData = new FormData();
    formData.append('image', file, file.name);

    const response = await fetch('/api/proxy', { method: 'POST', headers, body: formData });
    const data = await this.handleResponse(response);
    return data.image_url;
  }

  // Returns the default avatar image_url
  public static async removeProfileImage(baseUrl: string, token: string): Promise<string> {
    const headers = this.getHeaders(baseUrl, token);
    headers['x-target-path'] = '/api/v1/auth/avatar';

    const response = await fetch('/api/proxy', { method: 'DELETE', headers });
    const data = await this.handleResponse(response);
    return data.image_url;
  }

  public static async getTodayAttendance(baseUrl: string, token: string): Promise<any> {
    const headers = this.getHeaders(baseUrl, token);
    headers['x-target-path'] = '/api/v1/attendance/today';

    const response = await fetch('/api/proxy', {
      method: 'GET',
      headers,
    });

    return this.handleResponse(response);
  }

  // My Team: requests waiting for this person to approve (the server decides who may act)
  public static async getApprovalSummary(baseUrl: string, token: string): Promise<ApprovalSummary> {
    const headers = this.getHeaders(baseUrl, token);
    headers['x-target-path'] = '/api/v1/approvals/summary';

    const response = await fetch('/api/proxy', { method: 'GET', headers });
    return this.handleResponse(response);
  }

  public static async getApprovalItems(baseUrl: string, token: string, type: string): Promise<ApprovalItem[]> {
    const headers = this.getHeaders(baseUrl, token);
    headers['x-target-path'] = `/api/v1/approvals/${encodeURIComponent(type)}`;

    const response = await fetch('/api/proxy', { method: 'GET', headers });
    const data = await this.handleResponse(response);
    return Array.isArray(data?.items) ? data.items : [];
  }

  public static async getApprovalDetail(baseUrl: string, token: string, type: string, id: number): Promise<ApprovalItem> {
    const headers = this.getHeaders(baseUrl, token);
    headers['x-target-path'] = `/api/v1/approvals/${encodeURIComponent(type)}/${id}`;

    const response = await fetch('/api/proxy', { method: 'GET', headers });
    return this.handleResponse(response);
  }

  public static async decideApproval(
    baseUrl: string,
    token: string,
    type: string,
    id: number,
    decision: 'approve' | 'reject',
    reason?: string
  ): Promise<string> {
    const headers = this.getHeaders(baseUrl, token);
    headers['x-target-path'] = `/api/v1/approvals/${encodeURIComponent(type)}/${id}/${decision}`;

    const response = await fetch('/api/proxy', {
      method: 'POST',
      headers,
      body: JSON.stringify({ reason: reason || null }),
    });

    const body = await this.handleResponse(response, true);
    return body?.message || (decision === 'approve' ? 'Approved' : 'Rejected');
  }

  public static async checkIn(
    baseUrl: string,
    token: string,
    latitude?: string,
    longitude?: string,
    workingFrom?: string,
    workFromType?: string
  ): Promise<any> {
    const headers = this.getHeaders(baseUrl, token);
    headers['x-target-path'] = '/api/v1/attendance/clock-in';

    const response = await fetch('/api/proxy', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        currentLatitude: latitude || null,
        currentLongitude: longitude || null,
        working_from: workingFrom || undefined,
        work_from_type: workFromType || undefined,
      }),
    });

    return this.handleResponse(response);
  }

  public static async checkOut(
    baseUrl: string,
    token: string,
    attendanceId?: string,
    latitude?: string,
    longitude?: string
  ): Promise<any> {
    const headers = this.getHeaders(baseUrl, token);
    const targetPath = attendanceId 
      ? `/api/v1/attendance/clock-out/${attendanceId}` 
      : '/api/v1/attendance/clock-out';
    headers['x-target-path'] = targetPath;

    const response = await fetch('/api/proxy', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        currentLatitude: latitude || null,
        currentLongitude: longitude || null,
      }),
    });

    return this.handleResponse(response);
  }

  public static async getAttendance(
    baseUrl: string,
    token: string,
    userId: string,
    sinceDays?: number
  ): Promise<AttendanceRecord[]> {
    const headers = this.getHeaders(baseUrl, token);
    // With sinceDays only the recent window is requested, which is much quicker than the full history
    const since = sinceDays
      ? ` and clock_in_time ge "${new Date(Date.now() - sinceDays * 86400000).toISOString().slice(0, 10)} 00:00:00"`
      : '';
    headers['x-target-path'] = `/api/v1/attendance?limit=500&filters=user_id eq ${userId}${since}`;

    const response = await fetch('/api/proxy', {
      method: 'GET',
      headers,
    });

    return this.handleResponse(response);
  }

  public static async getPolicies(baseUrl: string, token: string): Promise<PolicyRecord[]> {
    const headers = this.getHeaders(baseUrl, token);
    headers['x-target-path'] = '/api/v1/policies';

    const response = await fetch('/api/proxy', { method: 'GET', headers });
    const list = await this.handleResponse(response);

    return Array.isArray(list) ? list : [];
  }

  /** The policy's PDF as bytes, read inside the app only (the server never hands out a public link for it). */
  public static async getPolicyFile(baseUrl: string, token: string, id: number): Promise<ArrayBuffer> {
    const headers = this.getHeaders(baseUrl, token);
    headers['x-target-path'] = `/api/v1/policies/${id}/file`;

    const response = await fetch('/api/proxy', { method: 'GET', headers, cache: 'no-store' });

    if (!response.ok) {
      let message = 'This document could not be opened.';
      try { message = (await response.json()).message || message; } catch { /* keep the default */ }
      throw new Error(message);
    }

    return response.arrayBuffer();
  }

  public static async acknowledgePolicy(baseUrl: string, token: string, id: number, signature?: string): Promise<void> {
    const headers = this.getHeaders(baseUrl, token);
    headers['x-target-path'] = `/api/v1/policies/${id}/acknowledge`;

    const response = await fetch('/api/proxy', {
      method: 'POST',
      headers,
      body: JSON.stringify(signature ? { signature } : {}),
    });

    await this.handleResponse(response);
  }

  public static async getAttendanceRegularisations(
    baseUrl: string,
    token: string
  ): Promise<{ enabled: boolean; approval_level: string; data: AttendanceRegularisationRecord[] }> {
    const headers = this.getHeaders(baseUrl, token);
    headers['x-target-path'] = '/api/v1/attendance-regularisation';

    const response = await fetch('/api/proxy', { method: 'GET', headers });

    // Keep the full body: `enabled` and `approval_level` sit beside `data` and would be dropped by the unwrap
    return this.handleResponse(response, true);
  }

  public static async createAttendanceRegularisation(
    baseUrl: string,
    token: string,
    dates: string[],
    payload: AttendanceRegularisationPayload
  ): Promise<any> {
    const headers = this.getHeaders(baseUrl, token);
    headers['x-target-path'] = '/api/v1/attendance-regularisation';

    const response = await fetch('/api/proxy', {
      method: 'POST',
      headers,
      body: JSON.stringify({ ...payload, dates }),
    });

    return this.handleResponse(response);
  }

  public static async updateAttendanceRegularisation(
    baseUrl: string,
    token: string,
    id: number | string,
    date: string,
    payload: AttendanceRegularisationPayload
  ): Promise<any> {
    const headers = this.getHeaders(baseUrl, token);
    headers['x-target-path'] = `/api/v1/attendance-regularisation/${id}`;

    const response = await fetch('/api/proxy', {
      method: 'PUT',
      headers,
      body: JSON.stringify({ ...payload, date }),
    });

    return this.handleResponse(response);
  }

  public static async getHolidays(baseUrl: string, token: string): Promise<HolidayRecord[]> {
    const headers = this.getHeaders(baseUrl, token);
    // with_optional: optional holidays too, each with its type
    headers['x-target-path'] = '/api/v1/holiday?limit=200&with_optional=1';

    const response = await fetch('/api/proxy', {
      method: 'GET',
      headers,
    });

    return this.handleResponse(response);
  }

  public static async getLeaves(baseUrl: string, token: string, userId?: string): Promise<LeaveRecord[]> {
    const headers = this.getHeaders(baseUrl, token);
    const filter = userId ? `&filters=user_id eq ${userId}` : '';
    headers['x-target-path'] = `/api/v1/leave?limit=200${filter}`;

    const response = await fetch('/api/proxy', {
      method: 'GET',
      headers,
    });

    return this.handleResponse(response);
  }

  public static async getLeaveTypes(baseUrl: string, token: string): Promise<LeaveType[]> {
    const headers = this.getHeaders(baseUrl, token);
    headers['x-target-path'] = '/api/v1/leave-type?limit=200';

    const response = await fetch('/api/proxy', {
      method: 'GET',
      headers,
    });

    return this.handleResponse(response);
  }

  /** What the sandwich leave rule would add for these dates, so the person is told before they apply */
  public static async getLeaveSandwichPreview(
    baseUrl: string,
    token: string,
    leaveTypeId: number,
    leaveDate: string,
    duration: string,
    endDate?: string | null
  ): Promise<{ count: number; days: string[]; message: string }> {
    const headers = this.getHeaders(baseUrl, token);
    const query = `leave_type_id=${leaveTypeId}&leave_date=${encodeURIComponent(leaveDate)}&duration=${encodeURIComponent(duration)}${endDate ? `&end_date=${encodeURIComponent(endDate)}` : ''}`;
    headers['x-target-path'] = `/api/v1/leave-sandwich-preview?${query}`;

    const response = await fetch('/api/proxy', { method: 'GET', headers });
    const body = await response.json();
    return body?.data || { count: 0, days: [], message: '' };
  }

  public static async createLeave(
    baseUrl: string,
    token: string,
    userId: string,
    leaveTypeId: number,
    leaveDate: string,
    duration: string,
    reason: string,
    endDate?: string | null,
    halfDayType?: string | null,
    customFields?: Record<string, any>
  ): Promise<any> {
    const headers = this.getHeaders(baseUrl, token);
    headers['x-target-path'] = '/api/v1/leave';

    const body: Record<string, any> = {
      user: {
        id: parseInt(userId, 10) || 0,
      },
      type: {
        id: leaveTypeId,
      },
      leave_date: leaveDate,
      duration,
      reason,
      status: 'pending',
    };

    if (endDate) {
      body.end_date = endDate;
    }
    if (halfDayType) {
      body.half_day_type = halfDayType;
    }
    if (customFields && Object.keys(customFields).length > 0) {
      body.custom_fields = customFields;
    }

    const response = await fetch('/api/proxy', {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
    });

    return this.handleResponse(response);
  }

  public static async updateLeave(
    baseUrl: string,
    token: string,
    leaveId: number | string,
    leaveTypeId: number,
    leaveDate: string,
    duration: string,
    reason: string,
    halfDayType?: string | null,
    customFields?: Record<string, any>
  ): Promise<any> {
    const headers = this.getHeaders(baseUrl, token);
    headers['x-target-path'] = `/api/v1/leave/${leaveId}`;

    const body: Record<string, any> = {
      type: {
        id: leaveTypeId,
      },
      leave_type_id: leaveTypeId,
      leave_date: leaveDate,
      duration,
      reason,
      status: 'pending',
    };

    if (halfDayType) {
      body.half_day_type = halfDayType;
    }
    if (customFields && Object.keys(customFields).length > 0) {
      body.custom_fields = customFields;
    }

    const response = await fetch('/api/proxy', {
      method: 'PUT',
      headers,
      body: JSON.stringify(body),
    });

    return this.handleResponse(response);
  }

  /** Documents attached to a leave (for example a medical certificate) */
  public static async uploadLeaveFiles(baseUrl: string, token: string, leaveId: number | string, files: File[]): Promise<any> {
    const headers = this.getHeaders(baseUrl, token);
    headers['x-target-path'] = `/api/v1/leave/${leaveId}/file`;

    const formData = new FormData();
    files.forEach((file) => formData.append('file[]', file, file.name));

    const response = await fetch('/api/proxy', { method: 'POST', headers, body: formData });

    return this.handleResponse(response);
  }

  /** Custom field answers and attached files of one leave */
  public static async getLeaveExtras(baseUrl: string, token: string, leaveId: number | string): Promise<{ custom_fields: Record<string, any>; files: { id: number; name: string; url: string }[] }> {
    const headers = this.getHeaders(baseUrl, token);
    headers['x-target-path'] = `/api/v1/leave/${leaveId}/extras`;

    const response = await fetch('/api/proxy', { method: 'GET', headers });
    const body = await this.handleResponse(response, true);

    return { custom_fields: body?.custom_fields || {}, files: body?.files || [] };
  }

  public static async deleteLeave(
    baseUrl: string,
    token: string,
    leaveId: number | string
  ): Promise<any> {
    const headers = this.getHeaders(baseUrl, token);
    headers['x-target-path'] = `/api/v1/leave/${leaveId}`;

    const response = await fetch('/api/proxy', {
      method: 'DELETE',
      headers,
    });

    return this.handleResponse(response);
  }

  public static async getCompOffRequests(baseUrl: string, token: string, userId?: string): Promise<CompOffRecord[]> {
    const headers = this.getHeaders(baseUrl, token);
    const filter = userId ? `?user_id=${userId}` : '';
    headers['x-target-path'] = `/api/v1/comp-off-request${filter}`;

    const response = await fetch('/api/proxy', {
      method: 'GET',
      headers,
    });

    return this.handleResponse(response);
  }

  public static async createCompOffRequest(
    baseUrl: string,
    token: string,
    userId: string,
    leaveTypeId: number,
    duration: 'single' | 'multiple' | 'first_half' | 'second_half',
    dateWorked: string,
    reason: string,
    endDateWorked?: string | null,
    file?: File | null
  ): Promise<any> {
    const headers = this.getHeaders(baseUrl, token);
    headers['x-target-path'] = '/api/v1/comp-off-request';

    if (file) {
      const formData = new FormData();
      formData.append('user_id', userId);
      formData.append('leave_type_id', leaveTypeId.toString());
      formData.append('duration', duration);
      formData.append('reason', reason);

      if (duration === 'multiple') {
        formData.append('multi_start_date', dateWorked);
        formData.append('start_date', dateWorked);
        if (endDateWorked) {
          formData.append('multi_end_date', endDateWorked);
          formData.append('end_date', endDateWorked);
        }
      } else {
        formData.append('date_worked', dateWorked);
      }

      formData.append('file', file, file.name);

      const response = await fetch('/api/proxy', {
        method: 'POST',
        headers,
        body: formData,
      });

      return this.handleResponse(response);
    }

    const body: Record<string, any> = {
      user_id: parseInt(userId, 10) || userId,
      leave_type_id: leaveTypeId,
      duration,
      reason,
    };

    if (duration === 'multiple') {
      body.multi_start_date = dateWorked;
      body.start_date = dateWorked;
      if (endDateWorked) {
        body.multi_end_date = endDateWorked;
        body.end_date = endDateWorked;
      }
    } else {
      body.date_worked = dateWorked;
    }

    const response = await fetch('/api/proxy', {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
    });

    return this.handleResponse(response);
  }

  public static async deleteCompOffRequest(
    baseUrl: string,
    token: string,
    id: number | string
  ): Promise<any> {
    const headers = this.getHeaders(baseUrl, token);
    headers['x-target-path'] = `/api/v1/comp-off-request/${id}`;

    const response = await fetch('/api/proxy', {
      method: 'DELETE',
      headers,
    });

    return this.handleResponse(response);
  }

  public static async getExpenses(baseUrl: string, token: string, userId?: string, viewType?: 'my' | 'team'): Promise<ExpenseRecord[]> {
    const headers = this.getHeaders(baseUrl, token);
    let filter = '';
    if (viewType === 'team' && userId) {
      filter = `&filters=user_id ne ${userId}`;
    } else if (userId) {
      filter = `&filters=user_id eq ${userId}`;
    }
    headers['x-target-path'] = `/api/v1/expense?limit=100&fields=id,item_name,purchase_date,price,status,currency,custom_fields,custom_fields_data,user_id${filter}`;

    const response = await fetch('/api/proxy', {
      method: 'GET',
      headers,
    });

    return this.handleResponse(response);
  }

  public static async getExpenseCategories(baseUrl: string, token: string): Promise<ExpenseCategory[]> {
    const headers = this.getHeaders(baseUrl, token);
    headers['x-target-path'] = '/api/v1/expense-category?limit=200';

    const response = await fetch('/api/proxy', {
      method: 'GET',
      headers, 
    });

    return this.handleResponse(response);
  }

  public static updateCurrencyMetadata(code: string, id: number, rate: number, symbol?: string) {
    const currencyCode = code.toUpperCase();
    this.currencyMetadata[currencyCode] = {
      id,
      rate,
      symbol: symbol || this.currencyMetadata[currencyCode]?.symbol || code,
    };
  }

  public static async fetchCurrencies(baseUrl: string, token: string): Promise<void> {
    try {
      const headers = this.getHeaders(baseUrl, token);
      // limit: the API returns only 5 records unless asked; without it a company's own INR/USD ids were missed
      headers['x-target-path'] = '/api/v1/currency?limit=200&fields=id,currency_code,exchange_rate,currency_symbol';

      const response = await fetch('/api/proxy', {
        method: 'GET',
        headers,
      });

      if (response.ok) {
        const data = await this.handleResponse(response);
        if (Array.isArray(data)) {
          for (const item of data) {
            const code = item.currency_code?.toString().toUpperCase();
            const id = item.id;
            const rate = parseFloat(item.exchange_rate?.toString() || '1.0') || 1.0;
            const symbol = item.currency_symbol?.toString();
            if (code && id) {
              this.updateCurrencyMetadata(code, id, rate, symbol);
            }
          }
        }
      }
    } catch (e) {
      console.error('Failed to fetch currencies from API:', e);
    }
  }

  public static async createExpense(
    baseUrl: string,
    token: string,
    userId: string,
    itemName: string,
    price: number,
    purchaseDate: string,
    purchasedFrom: string,
    category: string | null,
    currencyCode: string,
    file: File | null,
    customFieldsData?: Record<string, any>,
    projectId?: string | number | null,
    description?: string,
    subcategoryId?: string | number | null
  ): Promise<any> {
    const headers = this.getHeaders(baseUrl, token);
    headers['x-target-path'] = '/api/v1/expense';
    
    // Format purchase date cleanly (YYYY-MM-DD)
    let formattedDate = purchaseDate;
    if (purchaseDate) {
      const parsedDate = new Date(purchaseDate);
      if (!isNaN(parsedDate.getTime())) {
        const yyyy = parsedDate.getFullYear();
        const mm = String(parsedDate.getMonth() + 1).padStart(2, '0');
        const dd = String(parsedDate.getDate()).padStart(2, '0');
        formattedDate = `${yyyy}-${mm}-${dd}`;
      }
    }

    const formData = new FormData();
    formData.append('item_name', itemName);
    formData.append('price', price.toString());
    formData.append('purchase_date', formattedDate);
    
    if (purchasedFrom) {
      formData.append('purchase_from', purchasedFrom);
      formData.append('purchased_from', purchasedFrom);
    } else {
      formData.append('purchase_from', '');
    }

    const currencyMeta = this.currencyMetadata[currencyCode.toUpperCase()] || {};
    const finalCurrencyId = currencyMeta.id || (currencyCode.toUpperCase() === 'USD' ? 37 : 40);
    const finalExchangeRate = currencyMeta.rate || 1.0;

    formData.append('exchange_rate', finalExchangeRate.toString());
    formData.append('currency_code', currencyCode);
    formData.append('status', 'pending');
    formData.append('description', description || 'Expense submitted via mobile web app');
    formData.append('user_id', userId);
    formData.append('user[id]', userId);
    formData.append('currency_id', finalCurrencyId.toString());
    formData.append('currency[id]', finalCurrencyId.toString());

    if (category) {
      formData.append('category_id', category);
    }

    if (subcategoryId) {
      formData.append('subcategory_id', subcategoryId.toString());
    }

    if (projectId) {
      formData.append('project_id', projectId.toString());
      formData.append('project[id]', projectId.toString());
    }

    if (file) {
      formData.append('bill', file, file.name);
    }

    if (customFieldsData) {
      Object.entries(customFieldsData).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          const rawId = key.replace(/^field_/, '');
          if (value instanceof File) {
            // For File objects, append only once to avoid duplicating large file uploads
            formData.append(`custom_fields_data[${rawId}]`, value, value.name);
          } else {
            formData.append(`custom_fields_data[${rawId}]`, value as any);
            if (rawId !== key) {
              formData.append(`custom_fields_data[${key}]`, value as any);
            }
          }
        }
      });
    }

    const response = await fetch('/api/proxy', {
      method: 'POST',
      headers,
      body: formData,
    });

    return this.handleResponse(response);
  }

  public static async getExpenseProjects(baseUrl: string, token: string): Promise<ExpenseProject[]> {
    try {
      const headers = this.getHeaders(baseUrl, token);
      headers['x-target-path'] = '/api/v1/expense/projects';

      const response = await fetch('/api/proxy', {
        method: 'GET',
        headers,
      });

      if (response.ok) {
        const body = await response.json();
        if (body.status === 'success' && Array.isArray(body.data)) {
          return body.data;
        }
        if (Array.isArray(body)) {
          return body;
        }
      }
    } catch (e) {
      console.warn('Failed to fetch expense projects from /expense/projects:', e);
    }

    // Fallback to /api/v1/project
    try {
      const projHeaders = this.getHeaders(baseUrl, token);
      projHeaders['x-target-path'] = '/api/v1/project?fields=id,project_name&limit=500';
      const fallbackRes = await fetch('/api/proxy', {
        method: 'GET',
        headers: projHeaders,
      });
      if (fallbackRes.ok) {
        const fallbackData = await this.handleResponse(fallbackRes);
        if (Array.isArray(fallbackData)) {
          return fallbackData;
        }
      }
    } catch (e) {
      console.warn('Fallback project fetch failed:', e);
    }

    return [];
  }

  /** Everything the Expense > Fields settings say about one form: which optional fields show, which are mandatory, and the custom fields */
  public static async getFormConfig(
    baseUrl: string,
    token: string,
    module: 'expense' | 'claim' | 'trip' | 'advance',
    recordId?: number
  ): Promise<{ fields: FormFieldConfig[]; values?: FormFieldValue[] }> {
    const headers = this.getHeaders(baseUrl, token);
    headers['x-target-path'] = `/api/v1/expense-form-config?module=${module}${recordId ? `&record_id=${recordId}` : ''}`;

    const response = await fetch('/api/proxy', { method: 'GET', headers });
    const body = await response.json();
    if (!response.ok) {
      throw new Error(body.message || 'Failed to fetch form settings');
    }
    return body.data || { fields: [] };
  }

  /** JSON when there is no file, otherwise multipart with the payload flattened into form[key][0][sub] fields */
  private static buildBody(payload: Record<string, any>, customFieldsData?: Record<string, any>, headers?: Record<string, string>): BodyInit {
    const data: Record<string, any> = { ...payload };
    const custom = customFieldsData || {};
    const hasFile = Object.values(custom).some((v) => v instanceof File);

    if (!hasFile) {
      if (Object.keys(custom).length) {
        data.custom_fields_data = custom;
      }
      if (headers) headers['content-type'] = 'application/json';
      return JSON.stringify(data);
    }

    const fd = new FormData();
    const add = (key: string, value: any) => {
      if (value === undefined || value === null) return;
      if (value instanceof File) {
        fd.append(key, value, value.name);
      } else if (Array.isArray(value)) {
        value.forEach((v, i) => add(`${key}[${i}]`, v));
      } else if (typeof value === 'object') {
        Object.entries(value).forEach(([k, v]) => add(`${key}[${k}]`, v));
      } else if (typeof value === 'boolean') {
        fd.append(key, value ? '1' : '0');
      } else {
        fd.append(key, String(value));
      }
    };
    Object.entries(data).forEach(([k, v]) => add(k, v));
    Object.entries(custom).forEach(([k, v]) => add(`custom_fields_data[${k}]`, v));
    // the browser sets the multipart boundary itself
    if (headers) delete headers['content-type'];
    return fd;
  }

  public static async getExpenseCustomFields(baseUrl: string, token: string): Promise<any[]> {
    const headers = this.getHeaders(baseUrl, token);
    headers['x-target-path'] = '/api/v1/expense/custom-fields';

    const response = await fetch('/api/proxy', {
      method: 'GET',
      headers,
    });

    const body = await response.json();
    if (!response.ok) {
      throw new Error(body.message || 'Failed to fetch expense custom fields');
    }
    return body.status === 'success' && body.data ? body.data : [];
  }

  public static async getExpenseClaims(baseUrl: string, token: string): Promise<ExpenseClaimRecord[]> {
    const headers = this.getHeaders(baseUrl, token);
    headers['x-target-path'] = '/api/v1/expense-claims';

    const response = await fetch('/api/proxy', {
      method: 'GET',
      headers,
    });

    const res = await this.handleResponse(response);
    return Array.isArray(res) ? res : (res?.data || []);
  }

  public static async getDraftExpensesForClaim(baseUrl: string, token: string): Promise<ExpenseRecord[]> {
    const headers = this.getHeaders(baseUrl, token);
    headers['x-target-path'] = '/api/v1/expense-claims/draft-expenses';

    const response = await fetch('/api/proxy', {
      method: 'GET',
      headers,
    });

    const res = await this.handleResponse(response);
    return Array.isArray(res) ? res : (res?.data || []);
  }

  public static async createExpenseClaim(
    baseUrl: string,
    token: string,
    payload: {
      title: string;
      currency_id?: number;
      description?: string;
      trip_id?: number | null;
      advance_id?: number | null;
      advance_ids?: number[];
      advance_amount_applied?: number;
      advance_notes?: string;
      expense_ids?: number[];
      claim_action?: 'draft' | 'submit';
    },
    customFieldsData?: Record<string, any>
  ): Promise<any> {
    const headers = this.getHeaders(baseUrl, token);
    headers['x-target-path'] = '/api/v1/expense-claims';
    const body = this.buildBody(payload, customFieldsData, headers);

    const response = await fetch('/api/proxy', {
      method: 'POST',
      headers,
      body,
    });

    return this.handleResponse(response);
  }

  public static async getTrips(baseUrl: string, token: string): Promise<TripRecord[]> {
    const headers = this.getHeaders(baseUrl, token);
    headers['x-target-path'] = '/api/v1/trips';

    const response = await fetch('/api/proxy', {
      method: 'GET',
      headers,
    });

    const res = await this.handleResponse(response);
    return Array.isArray(res) ? res : (res?.data || []);
  }

  public static async getTrip(baseUrl: string, token: string, id: number): Promise<TripRecord> {
    const headers = this.getHeaders(baseUrl, token);
    headers['x-target-path'] = `/api/v1/trips/${id}`;

    const response = await fetch('/api/proxy', {
      method: 'GET',
      headers,
    });

    const res = await this.handleResponse(response);
    return res?.data || res;
  }

  public static async createTrip(
    baseUrl: string,
    token: string,
    payload: {
      trip_name: string;
      travel_type: 'domestic' | 'international';
      destination_country?: string | null;
      is_visa_required?: boolean;
      business_purpose?: string | null;
      budget_amount?: number | null;
      project_id?: number | null;
      seat_preference?: string | null;
      meal_preference?: string | null;
      trip_action?: 'draft' | 'submit';
      flights?: any[];
      hotels?: any[];
      car_rentals?: any[];
      buses?: any[];
      trains?: any[];
      depart_from?: string;
      arrive_at?: string;
      departure_date?: string;
      flight_trip_type?: string;
      flight_class?: string;
      time_preference?: string;
      flight_description?: string;
      hotel_city?: string;
      hotel_name?: string;
      check_in_date?: string;
      check_out_date?: string;
      room_type?: string;
      hotel_description?: string;
    },
    customFieldsData?: Record<string, any>
  ): Promise<any> {
    const headers = this.getHeaders(baseUrl, token);
    headers['x-target-path'] = '/api/v1/trips';
    const body = this.buildBody(payload, customFieldsData, headers);

    const response = await fetch('/api/proxy', {
      method: 'POST',
      headers,
      body,
    });

    return this.handleResponse(response);
  }

  public static async getAdvances(baseUrl: string, token: string, status?: string): Promise<AdvanceRecord[]> {
    const headers = this.getHeaders(baseUrl, token);
    const query = status && status !== 'all' ? `?status=${status}` : '';
    headers['x-target-path'] = `/api/v1/advances${query}`;

    const response = await fetch('/api/proxy', {
      method: 'GET',
      headers,
    });

    const res = await this.handleResponse(response);
    return Array.isArray(res) ? res : (res?.data || []);
  }

  public static async getAdvance(baseUrl: string, token: string, id: number): Promise<AdvanceRecord> {
    const headers = this.getHeaders(baseUrl, token);
    headers['x-target-path'] = `/api/v1/advances/${id}`;

    const response = await fetch('/api/proxy', {
      method: 'GET',
      headers,
    });

    const res = await this.handleResponse(response);
    return res?.data || res;
  }

  public static async createAdvance(
    baseUrl: string,
    token: string,
    payload: {
      advance_name: string;
      amount: number;
      currency_id?: number | null;
      trip_id?: number | null;
      notes?: string | null;
      request_date?: string;
    },
    customFieldsData?: Record<string, any>
  ): Promise<any> {
    const headers = this.getHeaders(baseUrl, token);
    headers['x-target-path'] = '/api/v1/advances';
    const body = this.buildBody(payload, customFieldsData, headers);

    const response = await fetch('/api/proxy', {
      method: 'POST',
      headers,
      body,
    });

    return this.handleResponse(response);
  }

  /**
   * The company information carries the "this request will be sent to …" notes for every form. Saving them here
   * means a form already has its note when it opens, with no extra request to wait for.
   */
  public static storeApprovalRouting(companyData: any): void {
    const notes = companyData?.approval_routing;

    if (!notes || notes.user_id === undefined) {
      return;
    }

    try {
      (['expense', 'claim', 'advance', 'trip', 'leave', 'regularisation'] as const).forEach((module) => {
        if (typeof notes[module] === 'string' && notes[module]) {
          localStorage.setItem(`ph_routing_${module}_${notes.user_id}`, notes[module]);
        }
      });
    } catch {
      // storage unavailable: forms ask for the note themselves
    }
  }

  /** The last "who it goes to" note we got for this user, so a form can show it at once while a fresh one loads. */
  public static cachedApprovalRoutingText(module: string, userId?: string | number): string {
    try {
      return localStorage.getItem(`ph_routing_${module}_${userId ?? ''}`) || '';
    } catch {
      return '';
    }
  }

  public static async getApprovalRoutingText(
    baseUrl: string,
    token: string,
    module: 'expense' | 'claim' | 'advance' | 'trip' | 'leave' | 'regularisation',
    userId?: string | number
  ): Promise<string> {
    try {
      const headers = this.getHeaders(baseUrl, token);
      const query = userId ? `&user_id=${userId}` : '';
      headers['x-target-path'] = `/api/v1/expense/routing-text?module=${module}${query}`;

      const response = await fetch('/api/proxy', {
        method: 'GET',
        headers,
      });

      const res = await this.handleResponse(response);
      const text = res?.text || '';
      if (text) localStorage.setItem(`ph_routing_${module}_${userId ?? ''}`, text);
      return text;
    } catch (e) {
      console.warn('Failed to fetch approval routing text:', e);
      return '';
    }
  }
}

export interface FormFieldConfig {
  key: string;
  label: string;
  type: string;
  mandatory: boolean;
  custom: boolean;
  options?: string[];
}

export interface FormFieldValue {
  label: string;
  type: string;
  value: any;
  url?: string | null;
}

export default ApiService;
