import axios, { type AxiosInstance, type InternalAxiosRequestConfig } from 'axios';

// Constants for localStorage keys
const TOKEN_KEY = 'waas_token';
const TENANT_KEY = 'waas_tenant';

// Base URL from environment variable or default to localhost
const baseURL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080';

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

export interface ServiceItem {
  id: string;
  name: string;
  price: number;
  description?: string;
  consultationType?: string;
  durationMinutes?: number;
  color?: string;
  providerId?: string;
  tenantId?: string;
  isActive?: boolean;
  category?: string;
  bufferMinutes?: number;
  onlineBookable?: boolean;
  bookingPolicyOverride?: 'INSTANT_CONFIRMATION' | 'CLINIC_APPROVAL' | null;
}

export interface DoctorAvailability {
  id: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  slotDurationMinutes: number;
  slotDuration?: number; // Deprecated, use slotDurationMinutes
  providerId?: string;
  doctorName?: string;
  isActive: boolean;
  tenantId?: string;
}

export interface Staff {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: string;
  specialization?: string;
  qualifications?: string;
  licenseNumber?: string;
  tenantId: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateStaffRequest {
  name: string;
  email?: string;
  phone?: string;
  role: string;
  specialization?: string;
  qualifications?: string;
  licenseNumber?: string;
  isActive?: boolean;
}

export interface CreateAvailabilityRequest {
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  slotDurationMinutes: number;
  providerId?: string;
  doctorName?: string;
}

export interface ClinicReadiness {
  clinicProfileComplete: boolean;
  doctorConfigured: boolean;
  serviceConfigured: boolean;
  availabilityConfigured: boolean;
  bookingReady: boolean;
  completedSteps: number;
  totalSteps: number;
  slug?: string;
}

export const getApiErrorMessage = (error: unknown, fallback: string): string => {
  if (axios.isAxiosError<{ message?: unknown }>(error)) {
    const message = error.response?.data?.message;
    return typeof message === 'string' ? message : error.message || fallback;
  }
  return error instanceof Error ? error.message : fallback;
};

export const getClinicReadiness = async (): Promise<ClinicReadiness> => {
  const response = await api.get<ClinicReadiness>('/api/onboarding/readiness');
  return response.data;
};

// ============================================================================
// AXIOS INSTANCE
// ============================================================================

/**
 * Axios instance configured for WAAS API
 */
const api: AxiosInstance = axios.create({
  baseURL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000, // 30 seconds
});

/**
 * Request interceptor - Auto-attach Authorization and X-Tenant-ID headers
 */
api.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    // Let the browser set the multipart boundary for FormData requests.
    if (typeof FormData !== 'undefined' && config.data instanceof FormData) {
      config.headers.delete('Content-Type');
    }

    // Attach Authorization token if available
    const token = getToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    // Attach X-Tenant-ID header if available
    const tenantId = getTenantId();
    if (tenantId) {
      config.headers['X-Tenant-ID'] = tenantId;
    }

    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

/**
 * Response interceptor - Handle 401 unauthorized errors
 */
api.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    // If 401 Unauthorized, clear token and redirect to login
    const invitationAcceptance = error.config?.url?.includes('/api/team/invitations/accept');
    if (error.response && error.response.status === 401 && !invitationAcceptance) {
      console.warn('Unauthorized - clearing token and redirecting to login');
      clearToken();
      
      // Redirect to login page if not already there
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }

    return Promise.reject(error);
  }
);

/**
 * Set authentication token in localStorage
 * @param token - JWT token
 */
export const setToken = (token: string): void => {
  localStorage.setItem(TOKEN_KEY, token);
};

/**
 * Clear authentication token from localStorage
 */
export const clearToken = (): void => {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(TENANT_KEY);
  localStorage.removeItem('waas_clinic_roles');
};

/**
 * Get authentication token from localStorage
 * @returns JWT token or null
 */
export const getToken = (): string | null => {
  return localStorage.getItem(TOKEN_KEY);
};

/**
 * Set tenant ID in localStorage
 * @param tenantId - Tenant UUID
 */
export const setTenantId = (tenantId: string): void => {
  localStorage.setItem(TENANT_KEY, tenantId);
};

/**
 * Get tenant ID from localStorage
 * @returns Tenant ID or null
 */
export const getTenantId = (): string | null => {
  return localStorage.getItem(TENANT_KEY);
};

/**
 * Check if user is authenticated
 * @returns true if token exists
 */
export const isAuthenticated = (): boolean => {
  return !!getToken();
};

// ============================================
// WHATSAPP CONFIGURATION API
// ============================================

export interface WhatsAppConfig {
  connected: boolean;
  whatsappStatus: 'NOT_CONNECTED' | 'CONNECTED' | 'SUSPENDED';
  connectedAt: string | null;
  displayNumber: string | null;
  phoneNumberId: string | null;
  wabaId: string | null;
  businessName: string | null;
  subscriptionStatus: 'ACTIVE' | 'SUSPENDED' | 'CANCELLED';
  canSendMessages: boolean;
}

export interface PricingInfo {
  conversationType: 'MARKETING' | 'UTILITY' | 'AUTHENTICATION' | 'SERVICE';
  pricePerConversation: number;
  description: string;
  freeIncluded: boolean;
}

export interface MigrateToClinicRequest {
  clinicPhoneNumberId: string;
  clinicAccessToken: string;
  clinicDisplayNumber: string;
  clinicWabaId: string;
}

export interface PricingResponse {
  basicPlan: PricingInfo;
  premiumPlan: PricingInfo;
  currentPlan: string;
  currentConfigType: string;
}

/**
 * Get current WhatsApp configuration
 */
export const getWhatsAppConfig = async (): Promise<WhatsAppConfig> => {
  const response = await api.get('/api/whatsapp/config');
  return response.data;
};

/**
 * Migrate to clinic-owned WhatsApp number
 */
export const migrateToClinicNumber = async (
  request: MigrateToClinicRequest
): Promise<WhatsAppConfig> => {
  const response = await api.post('/api/whatsapp/config/migrate-to-clinic', request);
  return response.data;
};

/**
 * Revert to Bookzi-provided WhatsApp number
 */
export const revertToBookziNumber = async (): Promise<WhatsAppConfig> => {
  const response = await api.post('/api/whatsapp/config/revert-to-bookzi');
  return response.data;
};

/**
 * Get WhatsApp pricing information (Meta's per-conversation pricing)
 */
export const getWhatsAppPricing = async (): Promise<PricingInfo[]> => {
  const response = await api.get('/api/whatsapp/config/pricing');
  return response.data;
};

// ============================================
// META EMBEDDED SIGNUP API
// ============================================

export interface EmbeddedSignupStartResponse {
  redirectUrl: string;
  state: string;
  expiresAt: number;
}

export interface EmbeddedSignupCallbackRequest {
  code: string;
  state: string;
}

export interface EmbeddedSignupCallbackResponse {
  success: boolean;
  wabaId?: string;
  phoneNumberId?: string;
  displayNumber?: string;
  businessName?: string;
  connectedAt?: string;
  error?: string;
}

export interface WhatsAppConnectionStatus {
  connected: boolean;
  status: string;
  configType: string;
  displayNumber?: string;
  businessName?: string;
  connectedAt?: string;
  wabaId?: string;
  phoneNumberId?: string;
  canSendMessages: boolean;
  canReceiveMessages: boolean;
  error?: string;
}

/**
 * Start Meta Embedded Signup flow
 * Returns OAuth URL to redirect user to Meta
 */
export const startEmbeddedSignup = async (): Promise<EmbeddedSignupStartResponse> => {
  const response = await api.get('/api/whatsapp/embedded-signup/start');
  return response.data;
};

/**
 * Handle Embedded Signup callback
 * Exchange authorization code for access token and setup WhatsApp
 */
export const handleEmbeddedSignupCallback = async (
  request: EmbeddedSignupCallbackRequest
): Promise<EmbeddedSignupCallbackResponse> => {
  const response = await api.post('/api/whatsapp/embedded-signup/callback', request);
  return response.data;
};

/**
 * Get WhatsApp connection status
 */
export const getWhatsAppConnectionStatus = async (): Promise<WhatsAppConnectionStatus> => {
  const response = await api.get('/api/whatsapp/embedded-signup/status');
  return response.data;
};

// ============================================
// APPOINTMENTS API
// ============================================

export interface PatientInfo {
  phone: string;
  name?: string;
  email?: string;
  updatePatientEmail?: boolean;
}

export interface CreateAppointmentRequest {
  patient: PatientInfo;
  serviceId: string;
  providerName: string;
  providerId?: string;
  startTime: string; // ISO 8601 format
  durationMinutes?: number;
  notes?: string;
  bookingOrigin?: 'STAFF_MANUAL' | 'WALK_IN';
  source?: 'MANUAL' | 'WHATSAPP' | 'ONLINE';
  payment?: {
    status?: 'PENDING' | 'PAID' | 'PARTIAL' | 'REFUNDED';
    mode?: 'CASH' | 'CARD' | 'UPI' | 'ONLINE' | 'INSURANCE';
    amount?: number;
  };
}

export interface AppointmentResponse {
  id: string;
  tenantId: string;
  patientId: string;
  patientName: string;
  patientPhone: string;
  serviceId: string;
  serviceName: string;
  providerId?: string;
  providerName: string;
  startTime: string;
  endTime: string;
  durationMinutes: number;
  status: string;
  appointmentStatus: string;
  source: 'MANUAL' | 'WHATSAPP' | 'ONLINE';
  notes?: string;
  createdBy?: string;
  createdAt: string;
  updatedAt: string;
  chatId?: string;
}

export interface ConflictingAppointment {
  id: string;
  patientName: string;
  startTime: string;
  endTime: string;
  serviceName: string;
}

export interface SuggestedSlot {
  startTime: string;
  endTime: string;
  available: boolean;
}

export interface AvailabilityCheckResponse {
  available: boolean;
  message: string;
  conflicts?: ConflictingAppointment[];
  suggestions?: SuggestedSlot[];
}

export interface AppointmentFilters {
  startDate: string; // YYYY-MM-DD
  endDate: string;   // YYYY-MM-DD
  source?: string;
  status?: string;
  providerName?: string;
  page?: number;
  size?: number;
}

export interface InvoiceLine {
  id: string;
  serviceId?: string | null;
  lineNumber: number;
  description: string;
  quantity: string | number;
  unitPrice: string | number;
  lineTotal: string | number;
}

export interface Invoice {
  id: string;
  appointmentId: string;
  patientId?: string | null;
  invoiceNumber: string;
  invoiceDate: string;
  appointmentDate: string;
  currency: string;
  clinicName: string;
  clinicAddress?: string | null;
  clinicPhone?: string | null;
  clinicLogoUrl?: string | null;
  patientName: string;
  patientPhone?: string | null;
  providerName?: string | null;
  subtotal: string | number;
  discountAmount: string | number;
  taxAmount: string | number;
  totalAmount: string | number;
  paymentStatus: 'UNPAID' | 'PAID';
  paymentMethod?: 'CASH' | 'UPI' | 'CARD' | 'BANK_TRANSFER' | 'OTHER' | null;
  notes?: string | null;
  status: 'ISSUED' | 'CANCELLED';
  createdAt: string;
  items: InvoiceLine[];
}

export interface InvoiceDraft {
  appointmentId: string;
  appointmentDate: string;
  clinicName: string;
  clinicAddress?: string | null;
  clinicPhone?: string | null;
  clinicLogoUrl?: string | null;
  currency: string;
  patientId?: string | null;
  patientName: string;
  patientPhone?: string | null;
  providerId?: string | null;
  providerName?: string | null;
  serviceId?: string | null;
  serviceName: string;
  servicePrice: string | number;
  appointmentCompleted: boolean;
}

export type DocumentAssetType = 'CLINIC_SEAL' | 'BILLING_SIGNATURE';

export interface DocumentAsset {
  id: string;
  assetType: DocumentAssetType;
  originalFilename: string;
  contentType: 'image/png' | 'image/jpeg';
  fileSize: number;
  width: number;
  height: number;
  checksumSha256: string;
  updatedAt: string;
}

export interface DocumentBranding {
  includeSealOnInvoice: boolean;
  includeSignatureOnInvoice: boolean;
  clinicSeal: DocumentAsset | null;
  billingSignature: DocumentAsset | null;
}

export const getDocumentBranding = async (): Promise<DocumentBranding> => {
  const response = await api.get('/api/settings/document-branding');
  return response.data;
};

export const updateDocumentBranding = async (
  includeSealOnInvoice: boolean,
  includeSignatureOnInvoice: boolean
): Promise<DocumentBranding> => {
  const response = await api.put('/api/settings/document-branding', {
    includeSealOnInvoice,
    includeSignatureOnInvoice,
  });
  return response.data;
};

export const uploadDocumentAsset = async (
  assetType: DocumentAssetType,
  file: File
): Promise<DocumentAsset> => {
  const formData = new FormData();
  formData.append('file', file);
  const response = await api.put(`/api/settings/document-branding/assets/${assetType}`, formData);
  return response.data;
};

export const getDocumentAssetPreview = async (assetType: DocumentAssetType): Promise<Blob> => {
  const response = await api.get(`/api/settings/document-branding/assets/${assetType}`, {
    responseType: 'blob',
  });
  return response.data;
};

export const removeDocumentAsset = async (assetType: DocumentAssetType): Promise<void> => {
  await api.delete(`/api/settings/document-branding/assets/${assetType}`);
};

export const getInvoicePdf = async (invoiceId: string): Promise<Blob> => {
  const response = await api.get(`/api/invoices/${invoiceId}/pdf`, { responseType: 'blob' });
  return response.data;
};

export interface InvoiceItemInput {
  serviceId?: string | null;
  description: string;
  quantity: string;
  unitPrice: string;
}

export interface CreateInvoiceRequest {
  items: InvoiceItemInput[];
  discountAmount: string;
  taxAmount: string;
  paymentStatus: 'UNPAID' | 'PAID';
  paymentMethod?: 'CASH' | 'UPI' | 'CARD' | 'BANK_TRANSFER' | 'OTHER';
  notes?: string;
}

export const getInvoiceDraft = async (appointmentId: string): Promise<InvoiceDraft> => {
  const response = await api.get(`/api/invoices/appointments/${appointmentId}/draft`);
  return response.data;
};

export const getInvoiceForAppointment = async (appointmentId: string): Promise<Invoice> => {
  const response = await api.get(`/api/invoices/appointments/${appointmentId}`);
  return response.data;
};

export const createInvoice = async (appointmentId: string, request: CreateInvoiceRequest): Promise<Invoice> => {
  const response = await api.post(`/api/invoices/appointments/${appointmentId}`, request);
  return response.data;
};

export const searchInvoices = async (query = ''): Promise<Invoice[]> => {
  const response = await api.get('/api/invoices', { params: query.trim() ? { q: query.trim() } : {} });
  return response.data;
};

export const getInvoice = async (invoiceId: string): Promise<Invoice> => {
  const response = await api.get(`/api/invoices/${invoiceId}`);
  return response.data;
};

export const updateInvoicePayment = async (
  invoiceId: string,
  paymentStatus: 'UNPAID' | 'PAID',
  paymentMethod?: string
): Promise<Invoice> => {
  const response = await api.patch(`/api/invoices/${invoiceId}/payment`, { paymentStatus, paymentMethod });
  return response.data;
};

export const cancelInvoice = async (invoiceId: string): Promise<Invoice> => {
  const response = await api.post(`/api/invoices/${invoiceId}/cancel`);
  return response.data;
};

export interface PublicFeedbackInfo {
  clinicName: string;
  doctorName?: string | null;
  alreadySubmitted: boolean;
}

export const getPublicFeedbackInfo = async (token: string): Promise<PublicFeedbackInfo> => {
  const response = await api.get(`/api/public/feedback/${encodeURIComponent(token)}`);
  return response.data;
};

export const submitPublicFeedback = async (token: string, rating: number, comment?: string): Promise<void> => {
  await api.post(`/api/public/feedback/${encodeURIComponent(token)}`, { rating, comment });
};

export interface PagedAppointments {
  content: AppointmentResponse[];
  totalElements: number;
  totalPages: number;
  size: number;
  number: number;
}

/**
 * Create a new appointment
 */
export const createAppointment = async (
  request: CreateAppointmentRequest
): Promise<AppointmentResponse> => {
  const response = await api.post('/api/appointments', request);
  return response.data;
};

/**
 * List appointments with filters
 */
export const listAppointments = async (
  filters: AppointmentFilters
): Promise<PagedAppointments> => {
  const response = await api.get('/api/appointments', { params: filters });
  return response.data;
};

/**
 * Get appointment by ID
 */
export const getAppointment = async (id: string): Promise<AppointmentResponse> => {
  const response = await api.get(`/api/appointments/${id}`);
  return response.data;
};

/**
 * Update appointment
 */
export const updateAppointment = async (
  id: string,
  updates: Partial<CreateAppointmentRequest>
): Promise<AppointmentResponse> => {
  const response = await api.put(`/api/appointments/${id}`, updates);
  return response.data;
};

/**
 * Update appointment status
 */
export const updateAppointmentStatus = async (
  id: string,
  status: string,
  appointmentStatus?: string
): Promise<AppointmentResponse> => {
  const response = await api.put(`/api/appointments/${id}/status`, {
    status,
    appointmentStatus,
  });
  return response.data;
};

/**
 * Cancel appointment
 */
export const cancelAppointment = async (id: string): Promise<void> => {
  await api.delete(`/api/appointments/${id}`);
};

/**
 * Check slot availability
 */
export const checkAvailability = async (
  providerName: string,
  startTime: string,
  durationMinutes: number,
  providerId?: string,
  serviceId?: string
): Promise<AvailabilityCheckResponse> => {
  const response = await api.post('/api/appointments/check-availability', {
    providerName,
    startTime,
    durationMinutes,
    providerId,
    serviceId,
  });
  return response.data;
};

/**
 * Get patient appointment history
 */
export const getPatientHistory = async (patientId: string): Promise<{
  appointments: AppointmentResponse[];
  totalAppointments: number;
}> => {
  const response = await api.get(`/api/appointments/patients/${patientId}`);
  return response.data;
};

// ============================================
// STAFF API
// ============================================

/**
 * List all active staff members
 */
export const listStaff = async (role?: string, activeOnly: boolean = true): Promise<Staff[]> => {
  const response = await api.get('/api/staff', {
    params: { role, activeOnly },
  });
  return response.data;
};

/**
 * Get all service providers (doctors, nurses, therapists)
 */
export const getServiceProviders = async (): Promise<Staff[]> => {
  const response = await api.get('/api/staff?activeOnly=true');
  // Filter to only patient-facing roles
  const providers = response.data.filter((staff: Staff) => 
    ['DOCTOR', 'NURSE', 'THERAPIST'].includes(staff.role)
  );
  return providers;
};

/**
 * @deprecated Use getServiceProviders instead
 */
export const getDoctors = async (): Promise<Staff[]> => {
  return getServiceProviders();
};

/**
 * Get staff member by ID
 */
export const getStaff = async (id: string): Promise<Staff> => {
  const response = await api.get(`/api/staff/${id}`);
  return response.data;
};

/**
 * Create new staff member
 */
export const createStaff = async (request: CreateStaffRequest): Promise<Staff> => {
  const response = await api.post('/api/staff', request);
  return response.data;
};

/**
 * Update staff member
 */
export const updateStaff = async (
  id: string,
  updates: Partial<CreateStaffRequest>
): Promise<Staff> => {
  const response = await api.put(`/api/staff/${id}`, updates);
  return response.data;
};

/**
 * Deactivate staff member
 */
export const deactivateStaff = async (id: string): Promise<void> => {
  await api.delete(`/api/staff/${id}`);
};

/**
 * Search staff by name
 */
export const searchStaff = async (query: string): Promise<Staff[]> => {
  const response = await api.get('/api/staff/search', {
    params: { q: query },
  });
  return response.data;
};

// ============================================
// PATIENTS/CUSTOMERS API
// ============================================

export interface PatientSearchResult {
  id: string;
  name: string;
  phone: string;
  email?: string;
  lastAppointment?: string;
  totalAppointments: number;
}

export interface PatientRecord {
  id: string;
  tenantId: string;
  name?: string | null;
  phoneNumber: string;
  email?: string | null;
  createdAt: string;
}

export interface PatientAppointmentHistoryItem {
  id: string;
  patientId?: string;
  patientName: string;
  patientPhone?: string;
  serviceName: string;
  providerName?: string;
  startTime?: string | null;
  status?: string | null;
  appointmentStatus?: string | null;
  source?: 'MANUAL' | 'WHATSAPP' | 'ONLINE';
  invoiceId?: string | null;
  invoiceStatus?: 'ISSUED' | 'CANCELLED' | null;
  invoicePaymentStatus?: 'UNPAID' | 'PAID' | null;
}

export interface PatientInvoiceSummary {
  id: string;
  invoiceNumber: string;
  invoiceDate: string;
  providerName?: string | null;
  totalAmount: string | number;
  currency: string;
  paymentStatus: 'UNPAID' | 'PAID';
  status: 'ISSUED' | 'CANCELLED';
}

export const getPatient = async (patientId: string): Promise<PatientRecord> => {
  const response = await api.get(`/api/patients/${patientId}`);
  return response.data;
};

export const getPatientAppointments = async (
  patientId: string,
  limit = 100
): Promise<PatientAppointmentHistoryItem[]> => {
  const response = await api.get(`/api/appointments/patients/${patientId}`, { params: { limit } });
  return response.data.appointments || [];
};

export const getPatientInvoices = async (patientId: string): Promise<PatientInvoiceSummary[]> => {
  const response = await api.get(`/api/invoices/patients/${patientId}`);
  return response.data;
};

export const updatePatientEmail = async (patientId: string, email: string): Promise<PatientRecord> => {
  const response = await api.patch(`/api/patients/${patientId}/email`, { email: email || null });
  return response.data;
};

export interface OperationalEmailResult {
  status: string;
  providerMessageId?: string;
}

export interface PatientFeedbackDeliveryStatus {
  appointmentId: string;
  status: string;
  scheduledAt: string;
  sentAt?: string | null;
}

export interface ClinicFeedbackItem {
  appointmentId: string;
  patientId: string;
  patientName: string;
  providerId?: string | null;
  providerName?: string | null;
  serviceName?: string | null;
  appointmentAt?: string | null;
  rating: number;
  comment?: string | null;
  submittedAt: string;
}

export interface FeedbackProviderOption {
  providerId: string;
  providerName: string;
}

export interface ClinicFeedbackPage {
  items: ClinicFeedbackItem[];
  totalResponses: number;
  averageRating: number | null;
  page: number;
  size: number;
  totalPages: number;
  providers: FeedbackProviderOption[];
}

export interface AppointmentFeedbackView {
  status: string;
  rating?: number | null;
  comment?: string | null;
  submittedAt?: string | null;
}

export interface ClinicFeedbackFilters {
  providerId?: string;
  rating?: number;
  from?: string;
  to?: string;
  page?: number;
  size?: number;
}

export const getClinicFeedback = async (filters: ClinicFeedbackFilters = {}): Promise<ClinicFeedbackPage> => {
  const response = await api.get('/api/feedback', { params: filters });
  return response.data;
};

export const getAppointmentFeedback = async (appointmentId: string): Promise<AppointmentFeedbackView> => {
  const response = await api.get(`/api/feedback/appointments/${appointmentId}`);
  return response.data;
};

export const getPatientFeedbackSubmissions = async (patientId: string): Promise<ClinicFeedbackItem[]> => {
  const response = await api.get(`/api/feedback/patients/${patientId}`);
  return response.data;
};

export const getPatientFeedbackDeliveryStatus = async (patientId: string): Promise<PatientFeedbackDeliveryStatus[]> => {
  const response = await api.get(`/api/notifications/patients/${patientId}/feedback-status`);
  return response.data;
};

export const sendInvoiceEmail = async (
  invoiceId: string,
  recipient: string,
  updatePatientEmail: boolean
): Promise<OperationalEmailResult> => {
  const response = await api.post(`/api/notifications/invoices/${invoiceId}/email`, { recipient, updatePatientEmail });
  return response.data;
};

export const getInvoiceEmailSuggestion = async (invoiceId: string): Promise<string> => {
  const response = await api.get<{ email: string }>(`/api/notifications/invoices/${invoiceId}/email-recipient`);
  return response.data.email || '';
};

export const sendAppointmentFeedbackEmail = async (
  appointmentId: string,
  recipient: string,
  updatePatientEmail: boolean
): Promise<OperationalEmailResult> => {
  const response = await api.post(`/api/notifications/appointments/${appointmentId}/feedback-email`, { recipient, updatePatientEmail });
  return response.data;
};

/**
 * Search patients by phone number
 */
export const searchPatients = async (phone: string): Promise<PatientSearchResult[]> => {
  const response = await api.get('/api/patients', {
    params: { phone },
  });
  return response.data;
};

// ============================================
// AVAILABILITY API
// ============================================

/**
 * Get availability for a specific provider
 */
export const getProviderAvailability = async (providerId: string): Promise<DoctorAvailability[]> => {
  const response = await api.get(`/api/availability/provider/${providerId}`);
  return response.data;
};

/**
 * Create a new availability slot
 */
export const createAvailability = async (availability: CreateAvailabilityRequest): Promise<DoctorAvailability> => {
  const response = await api.post('/api/availability', availability);
  return response.data;
};

/**
 * Update an availability slot
 */
export const updateAvailability = async (id: string, availability: Partial<DoctorAvailability>): Promise<DoctorAvailability> => {
  const response = await api.put(`/api/availability/${id}`, availability);
  return response.data;
};

/**
 * Delete an availability slot
 */
export const deleteAvailability = async (id: string): Promise<void> => {
  await api.delete(`/api/availability/${id}`);
};

/**
 * Bulk create availability slots
 */
export const bulkCreateAvailability = async (availabilities: CreateAvailabilityRequest[]): Promise<DoctorAvailability[]> => {
  const response = await api.post('/api/availability/bulk', availabilities);
  return response.data;
};

export const replaceProviderAvailability = async (
  providerId: string,
  availabilities: CreateAvailabilityRequest[]
): Promise<DoctorAvailability[]> => {
  const response = await api.put(`/api/availability/provider/${providerId}/replace`, availabilities);
  return response.data;
};

// ============================================
// PROVIDER SERVICES API
// ============================================

/**
 * Get services for a specific provider
 */
export const getProviderServices = async (providerId: string): Promise<ServiceItem[]> => {
  const tenantId = localStorage.getItem('tenantId');
  if (!tenantId) throw new Error('No tenant ID found');
  
  const response = await api.get(`/api/services`, {
    params: { tenantId, providerId },
  });
  return response.data;
};

/**
 * Get clinic-wide services (no provider assigned)
 */
export const getClinicServices = async (): Promise<ServiceItem[]> => {
  const tenantId = localStorage.getItem('tenantId');
  if (!tenantId) throw new Error('No tenant ID found');
  
  const response = await api.get(`/api/services`, {
    params: { tenantId },
  });
  return response.data;
};

/**
 * Assign a service to a provider
 */
export const assignServiceToProvider = async (serviceId: string, providerId: string): Promise<ServiceItem> => {
  const response = await api.put(`/api/services/${serviceId}`, {
    providerId,
  });
  return response.data;
};

/**
 * Unassign a service from a provider (make it clinic-wide)
 */
export const unassignServiceFromProvider = async (serviceId: string): Promise<ServiceItem> => {
  const response = await api.put(`/api/services/${serviceId}`, {
    providerId: null,
  });
  return response.data;
};

// ============================================
// PUBLIC PATIENT BOOKING API (no auth required)
// ============================================

export interface PublicDoctor {
  id: string;
  name: string;
  qualifications?: string;
  specialization?: string;
}

export interface PublicService {
  id: string;
  providerId?: string | null;
  name: string;
  description?: string;
  price?: number;
  durationMinutes?: number;
  bookingPolicyOverride?: 'INSTANT_CONFIRMATION' | 'CLINIC_APPROVAL' | null;
}

export interface PublicClinic {
  slug: string;
  name: string;
  timezone?: string;
  logoUrl?: string;
  address?: string;
  phone?: string;
  specialization?: string;
  defaultBookingPolicy?: 'INSTANT_CONFIRMATION' | 'CLINIC_APPROVAL';
  requestExpiryHours?: number;
  minimumLeadTimeHours?: number;
  doctors: PublicDoctor[];
  services: PublicService[];
}

export interface PublicSlots {
  doctorId: string;
  doctorName: string;
  date: string;
  slots: string[]; // "HH:mm:ss"
  scheduleConfigured?: boolean;
  scheduledForDate?: boolean;
}

export interface PublicBookingRequest {
  doctorId: string;
  serviceId: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  patientName: string;
  patientPhone: string;
  patientEmail?: string;
}

export interface PublicBookingConfirmation {
  bookingId?: string;
  requestId?: string;
  clinicName: string;
  doctorName: string;
  serviceName: string;
  date: string;
  time: string;
  status: string;
  requiresApproval: boolean;
  patientActionToken?: string;
  message?: string;
}

export type BookingPolicyMode = 'INSTANT_CONFIRMATION' | 'CLINIC_APPROVAL';

export interface BookingPolicySettings {
  defaultMode: BookingPolicyMode;
  requestExpiryHours: number;
  minimumLeadTimeHours: number;
}

export type BookingRequestStatus = 'PENDING' | 'APPROVED' | 'DECLINED' | 'EXPIRED' | 'CANCELLED';

export interface BookingRequestStaffResponse {
  id: string;
  providerId: string | null;
  serviceId: string | null;
  patientName: string;
  patientPhone: string;
  contactEmail: string | null;
  providerName: string;
  serviceName: string;
  requestedStartTime: string;
  requestedEndTime: string;
  durationMinutes: number;
  status: BookingRequestStatus;
  patientAttendanceIntent: 'UNANSWERED' | 'WILL_ATTEND' | 'CANNOT_ATTEND';
  expiresAt: string;
  createdAt: string;
  decisionReason: string | null;
  decisionAt: string | null;
  decidedByName: string | null;
}

export interface PatientBookingRequestStatus {
  clinicName: string;
  providerName: string;
  serviceName: string;
  appointmentStartTime: string;
  status: BookingRequestStatus;
  patientAttendanceIntent: 'UNANSWERED' | 'WILL_ATTEND' | 'CANNOT_ATTEND';
  expiresAt: string;
  tokenExpiresAt: string;
  canWithdraw: boolean;
  canRespond: boolean;
}

export interface BookingReliabilityEvent {
  id: string;
  actorType: 'STAFF' | 'PATIENT' | 'SYSTEM';
  action: string;
  fromStatus: string | null;
  toStatus: string | null;
  reason: string | null;
  occurredAt: string;
}

// Request counts describe one cohort (requests created in the period) and always add up:
// totalRequests = pending + approved + declined + expired + withdrawn.
// approvedRequests includes approvals the patient later cancelled (approvedLaterCancelled).
export interface BookingReliabilityMetrics {
  totalRequests: number;
  pendingRequests: number;
  approvedRequests: number;
  approvedLaterCancelled: number;
  declinedRequests: number;
  expiredRequests: number;
  withdrawnRequests: number;
  approvalRatePercent: number | null;
  averageDecisionMinutes: number | null;
  totalAppointments: number;
  confirmedAppointments: number;
  checkedInAppointments: number;
  completedAppointments: number;
  noShowAppointments: number;
  cancelledAppointments: number;
  patientCancelledAppointments: number;
  clinicCancelledAppointments: number;
  attendanceRatePercent: number | null;
}

/**
 * Get a clinic's public profile (name, logo, doctors, services) by its booking-page slug.
 */
export const getPublicClinic = async (slug: string): Promise<PublicClinic> => {
  const response = await api.get(`/api/public/clinics/${slug}`);
  return response.data;
};

/**
 * Get a doctor's available slots for a given date on the public booking page.
 */
export const getPublicSlots = async (
  slug: string,
  doctorId: string,
  date: string,
  serviceId?: string
): Promise<PublicSlots> => {
  const response = await api.get(`/api/public/clinics/${slug}/slots`, {
    params: { doctorId, date, serviceId },
  });
  return response.data;
};

/**
 * Create a patient self-service booking (no login required).
 */
export const createPublicBooking = async (
  slug: string,
  request: PublicBookingRequest,
  attribution?: { source: string | null; signature: string | null }
): Promise<PublicBookingConfirmation> => {
  const response = await api.post(`/api/public/clinics/${slug}/bookings`, request, {
    params: attribution?.source && attribution.signature
      ? { source: attribution.source, attributionSignature: attribution.signature }
      : undefined,
  });
  return response.data;
};

export const getBookingPolicySettings = async (): Promise<BookingPolicySettings> => {
  const response = await api.get<BookingPolicySettings>('/api/settings/booking-reliability');
  return response.data;
};

export const updateBookingPolicySettings = async (
  settings: BookingPolicySettings
): Promise<BookingPolicySettings> => {
  const response = await api.put<BookingPolicySettings>('/api/settings/booking-reliability', settings);
  return response.data;
};

export const getBookingRequests = async (
  status: BookingRequestStatus = 'PENDING'
): Promise<BookingRequestStaffResponse[]> => {
  const response = await api.get<BookingRequestStaffResponse[]>('/api/appointments/requests', {
    params: { status },
  });
  return response.data;
};

export const approveBookingRequest = async (id: string): Promise<BookingRequestStaffResponse> => {
  const response = await api.post<BookingRequestStaffResponse>(`/api/appointments/requests/${id}/approve`);
  return response.data;
};

export const declineBookingRequest = async (
  id: string,
  reason?: string
): Promise<BookingRequestStaffResponse> => {
  const response = await api.post<BookingRequestStaffResponse>(`/api/appointments/requests/${id}/decline`, {
    reason: reason || undefined,
  });
  return response.data;
};

export const getPatientBookingRequestStatus = async (
  token: string
): Promise<PatientBookingRequestStatus> => {
  const response = await api.post<PatientBookingRequestStatus>('/api/public/booking-requests/status', { token });
  return response.data;
};

export const withdrawPatientBookingRequest = async (
  token: string
): Promise<PatientBookingRequestStatus> => {
  const response = await api.post<PatientBookingRequestStatus>('/api/public/booking-requests/withdraw', { token });
  return response.data;
};

export const updatePatientBookingRequestIntent = async (
  token: string,
  intent: 'WILL_ATTEND' | 'CANNOT_ATTEND'
): Promise<PatientBookingRequestStatus> => {
  const response = await api.post<PatientBookingRequestStatus>('/api/public/booking-requests/rsvp', {
    token,
    intent,
  });
  return response.data;
};

export const getAppointmentReliabilityEvents = async (
  appointmentId: string
): Promise<BookingReliabilityEvent[]> => {
  const response = await api.get<BookingReliabilityEvent[]>(
    `/api/appointments/${appointmentId}/reliability-events`
  );
  return response.data;
};

export const updateAppointmentAttendance = async (
  appointmentId: string,
  action: 'CHECK_IN' | 'COMPLETE' | 'NO_SHOW' | 'CORRECT',
  options?: { targetStatus?: string; reason?: string }
): Promise<void> => {
  await api.post(`/api/appointments/${appointmentId}/attendance`, { action, ...options });
};

export const getBookingReliabilityMetrics = async (
  from: string,
  to: string
): Promise<BookingReliabilityMetrics> => {
  const response = await api.get<BookingReliabilityMetrics>('/api/appointments/reliability-metrics', {
    params: { from, to },
  });
  return response.data;
};

export interface BookingAttributionLink {
  slug: string;
  source: string;
  signature: string;
}

export const getBookingAttributionLink = async (source: string): Promise<BookingAttributionLink> => {
  const response = await api.get<BookingAttributionLink>('/api/tenants/me/booking-attribution-link', {
    params: { source },
  });
  return response.data;
};

// Export the configured axios instance as default
export default api;
