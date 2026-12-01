import { useState, useEffect, useCallback } from 'react';
import { Settings, Building2, Clock, DollarSign, Bell, CreditCard, FileText, Globe, Users, QrCode, User } from 'lucide-react';
import { QRCodeCanvas } from 'qrcode.react';
import { Link, useSearchParams } from 'react-router-dom';
import api, {
  getApiErrorMessage,
  getBookingAttributionLink,
  getBookingPolicySettings,
  getClinicReadiness,
  updateBookingPolicySettings,
  type BookingPolicySettings,
  type ClinicReadiness,
} from '../lib/api';
import WhatsAppSettingsTab from '../components/WhatsAppSettingsTab';
import StaffManagementTab from '../components/StaffManagementTab';
import BookingPosterTools from '../components/BookingPosterTools';
import DocumentBrandingSettings from '../components/DocumentBrandingSettings';
import TeamAccessTab from '../components/TeamAccessTab';
import { getClinicRoles } from '../lib/auth';

interface TenantConfig {
  business_name?: string;
  preferred_language?: string;
  system_prompt?: string;
  whatsapp_phone_number_id?: string;
  whatsapp_access_token?: string;
  razorpay_key_id?: string;
  razorpay_key_secret?: string;
}

interface Tenant {
  id: string;
  name: string;
  domain?: string;
  phone?: string;
  address?: string;
  specialization?: string;
  logoUrl?: string;
  slug?: string;
  timezone?: string;
  currency?: string;
  active: boolean;
  config: TenantConfig;
}

interface ReminderSettings {
  reminderEnabled24hr: boolean;
  reminderEnabled2hr: boolean;
  emailConfirmationEnabled: boolean;
  emailReminderEnabled24hr: boolean;
  emailReminderEnabled2hr: boolean;
  timing24hr: number;
  timing2hr: number;
  messageTemplate24hr: string;
  messageTemplate2hr: string;
}

interface AccountInfo {
  email: string;
  role: string;
}

const LANGUAGES = [
  { code: 'en', name: 'English' },
  { code: 'hi', name: 'Hindi (हिन्दी)' },
  { code: 'mr', name: 'Marathi (मराठी)' },
  { code: 'gu', name: 'Gujarati (ગુજરાતી)' },
  { code: 'bn', name: 'Bengali (বাংলা)' },
  { code: 'ta', name: 'Tamil (தமிழ்)' },
  { code: 'te', name: 'Telugu (తెలుగు)' },
  { code: 'kn', name: 'Kannada (ಕನ್ನಡ)' },
];

const SPECIALIZATIONS = [
  'General Practice',
  'Dermatology',
  'Dental',
  'Pediatrics',
  'Orthopedics',
  'Cardiology',
  'Gynecology',
  'ENT',
  'Ophthalmology',
  'Psychiatry',
  'Other'
];

const TIMEZONES = [
  { value: 'Asia/Kolkata', label: 'IST (Asia/Kolkata)' },
  { value: 'Asia/Dubai', label: 'GST (Asia/Dubai)' },
  { value: 'America/New_York', label: 'EST (America/New_York)' },
  { value: 'America/Los_Angeles', label: 'PST (America/Los_Angeles)' },
  { value: 'Europe/London', label: 'GMT (Europe/London)' },
];

const CURRENCIES = [
  { code: 'INR', name: 'Indian Rupee (₹)' },
  { code: 'USD', name: 'US Dollar ($)' },
  { code: 'EUR', name: 'Euro (€)' },
  { code: 'GBP', name: 'British Pound (£)' },
  { code: 'AED', name: 'UAE Dirham (د.إ)' },
];

const SettingsPage = () => {
  const [searchParams] = useSearchParams();
  const [loading, setLoading] = useState(true);
  const [tenant, setTenant] = useState<Tenant | null>(null);
  const [activeSection, setActiveSection] = useState<string>('profile');
  const [readiness, setReadiness] = useState<ClinicReadiness | null>(null);
  const [readinessLoading, setReadinessLoading] = useState(true);
  const [readinessError, setReadinessError] = useState('');
  const [copyError, setCopyError] = useState('');
  const [qrBookingPageUrl, setQrBookingPageUrl] = useState('');
  const [qrAttributionLoading, setQrAttributionLoading] = useState(false);
  const [qrAttributionError, setQrAttributionError] = useState('');
  const [qrRetryVersion, setQrRetryVersion] = useState(0);
  const [accountInfo, setAccountInfo] = useState<AccountInfo | null>(null);
  const [accountLoading, setAccountLoading] = useState(false);
  const [accountError, setAccountError] = useState('');
  const [passwordResetLoading, setPasswordResetLoading] = useState(false);
  const [passwordResetMessage, setPasswordResetMessage] = useState('');
  const [passwordResetError, setPasswordResetError] = useState('');
  const [bookingPolicy, setBookingPolicy] = useState<BookingPolicySettings>({
    defaultMode: 'INSTANT_CONFIRMATION',
    requestExpiryHours: 24,
    minimumLeadTimeHours: 2,
  });
  const [bookingPolicyLoading, setBookingPolicyLoading] = useState(false);
  const [bookingPolicySaving, setBookingPolicySaving] = useState(false);
  const [bookingPolicyError, setBookingPolicyError] = useState('');
  
  // Form states
  const [profileData, setProfileData] = useState({
    name: '',
    phone: '',
    address: '',
    specialization: '',
    logoUrl: '',
    timezone: 'Asia/Kolkata',
    currency: 'INR'
  });
  
  const [languageData, setLanguageData] = useState({
    preferredLanguage: 'en',
    systemPrompt: ''
  });
  
  const [paymentData, setPaymentData] = useState({
    razorpayKeyId: '',
    razorpayKeySecret: ''
  });
  
  const [reminderSettings, setReminderSettings] = useState<ReminderSettings>({
    reminderEnabled24hr: true,
    reminderEnabled2hr: true,
    emailConfirmationEnabled: true,
    emailReminderEnabled24hr: true,
    emailReminderEnabled2hr: true,
    timing24hr: 24,
    timing2hr: 2,
    messageTemplate24hr: '',
    messageTemplate2hr: ''
  });
  
  const [saving, setSaving] = useState<Record<string, boolean>>({});
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [copied, setCopied] = useState(false);

  const bookingSlug = readiness?.slug || tenant?.slug;
  const bookingPageUrl = bookingSlug ? `${window.location.origin}/c/${bookingSlug}` : '';

  useEffect(() => {
    if (!readiness?.bookingReady || !bookingSlug) {
      setQrBookingPageUrl('');
      setQrAttributionError('');
      return;
    }

    let active = true;
    setQrAttributionLoading(true);
    setQrAttributionError('');
    getBookingAttributionLink('CLINIC_QR')
      .then(({ slug, source, signature }) => {
        if (!active) return;
        const query = new URLSearchParams({ source, attributionSignature: signature });
        setQrBookingPageUrl(`${window.location.origin}/c/${slug}?${query.toString()}`);
      })
      .catch((error: unknown) => {
        if (active) setQrAttributionError(getApiErrorMessage(error, 'Could not prepare an attributed QR link.'));
      })
      .finally(() => {
        if (active) setQrAttributionLoading(false);
      });

    return () => {
      active = false;
    };
  }, [readiness?.bookingReady, bookingSlug, qrRetryVersion]);

  const copyBookingUrl = async () => {
    if (!bookingPageUrl) return;
    setCopyError('');
    try {
      await navigator.clipboard.writeText(bookingPageUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopyError('Could not copy the booking link. Please copy it from the field.');
    }
  };

  const downloadQrCode = () => {
    if (!readiness?.bookingReady || !qrBookingPageUrl) return;
    const canvas = document.getElementById('booking-qr-canvas') as HTMLCanvasElement | null;
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `bookzi-qr-${bookingSlug || 'clinic'}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  useEffect(() => {
    fetchTenantData();
    fetchReminderSettings();
  }, []);

  useEffect(() => {
    const section = searchParams.get('section');
    const supportedSections = ['profile', 'account', 'booking-page', 'booking-reliability', 'language', 'staff', 'team', 'whatsapp', 'reminders', 'payment', 'documents'];
    if (section && supportedSections.includes(section)) {
      setActiveSection(section);
    }
  }, [searchParams]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
  };

  const fetchTenantData = async () => {
    try {
      setLoading(true);
      const response = await api.get<Tenant>('/api/tenants/me');
      const tenant = response.data;
      setTenant(tenant);

      setProfileData({
        name: tenant.name || '',
        phone: tenant.phone || '',
        address: tenant.address || '',
        specialization: tenant.specialization || '',
        logoUrl: tenant.logoUrl || '',
        timezone: tenant.timezone || 'Asia/Kolkata',
        currency: tenant.currency || 'INR'
      });

      setLanguageData({
        preferredLanguage: tenant.config?.preferred_language || 'en',
        systemPrompt: tenant.config?.system_prompt || ''
      });

      setPaymentData({
        razorpayKeyId: tenant.config?.razorpay_key_id || '',
        razorpayKeySecret: tenant.config?.razorpay_key_secret || ''
      });
    } catch (error) {
      console.error('Failed to fetch tenant data:', error);
      showToast('Failed to load settings', 'error');
    } finally {
      setLoading(false);
    }
  };

  const fetchAccountInfo = useCallback(async () => {
    setAccountLoading(true);
    setAccountError('');
    try {
      const response = await api.get<AccountInfo>('/api/auth/me');
      setAccountInfo(response.data);
    } catch (error: unknown) {
      setAccountInfo(null);
      setAccountError(getApiErrorMessage(error, 'Could not load account information.'));
    } finally {
      setAccountLoading(false);
    }
  }, []);

  useEffect(() => {
    if (activeSection === 'account') {
      void fetchAccountInfo();
    }
  }, [activeSection, fetchAccountInfo]);

  const sendPasswordResetLink = async () => {
    if (!accountInfo?.email) {
      setPasswordResetError('The account email is not available. Reload the account details and try again.');
      return;
    }

    setPasswordResetLoading(true);
    setPasswordResetMessage('');
    setPasswordResetError('');
    try {
      const response = await api.post<{ message?: string }>('/api/auth/forgot-password', {
        email: accountInfo.email
      });
      setPasswordResetMessage(response.data.message || 'If an account exists with this email, you will receive a password reset link shortly.');
    } catch (error: unknown) {
      setPasswordResetError(getApiErrorMessage(error, 'Could not request a password reset link.'));
    } finally {
      setPasswordResetLoading(false);
    }
  };

  const fetchReminderSettings = async () => {
    try {
      const response = await api.get<ReminderSettings>('/api/settings/reminders');
      setReminderSettings(response.data);
    } catch (error) {
      console.error('Failed to fetch reminder settings:', error);
    }
  };

  const fetchReadiness = useCallback(async () => {
    setReadinessLoading(true);
    setReadinessError('');
    try {
      setReadiness(await getClinicReadiness());
    } catch (error: unknown) {
      setReadiness(null);
      setReadinessError(getApiErrorMessage(error, 'Could not verify whether online booking is ready.'));
    } finally {
      setReadinessLoading(false);
    }
  }, []);

  useEffect(() => {
    if (activeSection === 'booking-page') {
      void fetchReadiness();
    }
  }, [activeSection, fetchReadiness]);

  useEffect(() => {
    if (activeSection !== 'booking-reliability') return;
    let active = true;
    setBookingPolicyLoading(true);
    setBookingPolicyError('');
    getBookingPolicySettings()
      .then((settings) => {
        if (active) setBookingPolicy(settings);
      })
      .catch((error: unknown) => {
        if (active) setBookingPolicyError(getApiErrorMessage(error, 'Could not load booking policy settings.'));
      })
      .finally(() => {
        if (active) setBookingPolicyLoading(false);
      });
    return () => {
      active = false;
    };
  }, [activeSection]);

  const saveBookingPolicy = async (event: React.FormEvent) => {
    event.preventDefault();
    setBookingPolicySaving(true);
    setBookingPolicyError('');
    try {
      setBookingPolicy(await updateBookingPolicySettings(bookingPolicy));
      showToast('Booking policy saved', 'success');
    } catch (error: unknown) {
      setBookingPolicyError(getApiErrorMessage(error, 'Could not save booking policy settings.'));
    } finally {
      setBookingPolicySaving(false);
    }
  };

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profileData.name.trim()) {
      showToast('Clinic name is required', 'error');
      return;
    }

    try {
      setSaving({ ...saving, profile: true });
      const updatedTenant: Tenant = {
        ...tenant!,
        name: profileData.name,
        phone: profileData.phone,
        address: profileData.address,
        specialization: profileData.specialization,
        logoUrl: profileData.logoUrl,
        timezone: profileData.timezone,
        currency: profileData.currency
      };
      await api.put('/api/tenants/me', updatedTenant);
      showToast('Clinic profile saved successfully', 'success');
      await fetchTenantData();
      await fetchReadiness();
    } catch (error: any) {
      showToast(error.response?.data?.message || 'Failed to save profile', 'error');
    } finally {
      setSaving({ ...saving, profile: false });
    }
  };

  const saveLanguage = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving({ ...saving, language: true });
      const updatedTenant: Tenant = {
        ...tenant!,
        config: {
          ...tenant!.config,
          preferred_language: languageData.preferredLanguage,
          system_prompt: languageData.systemPrompt
        }
      };
      await api.put('/api/tenants/me', updatedTenant);
      showToast('Language settings saved successfully', 'success');
      await fetchTenantData();
    } catch (error: any) {
      showToast(error.response?.data?.message || 'Failed to save language settings', 'error');
    } finally {
      setSaving({ ...saving, language: false });
    }
  };

  const savePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving({ ...saving, payment: true });
      const updatedTenant: Tenant = {
        ...tenant!,
        config: {
          ...tenant!.config,
          razorpay_key_id: paymentData.razorpayKeyId,
          razorpay_key_secret: paymentData.razorpayKeySecret
        }
      };
      await api.put('/api/tenants/me', updatedTenant);
      showToast('Payment settings saved successfully', 'success');
      await fetchTenantData();
    } catch (error: any) {
      showToast(error.response?.data?.message || 'Failed to save payment settings', 'error');
    } finally {
      setSaving({ ...saving, payment: false });
    }
  };

  const saveReminders = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving({ ...saving, reminders: true });
      await api.put('/api/settings/reminders', reminderSettings);
      showToast('Reminder settings saved successfully', 'success');
      await fetchReminderSettings();
    } catch (error: any) {
      showToast(error.response?.data?.message || 'Failed to save reminder settings', 'error');
    } finally {
      setSaving({ ...saving, reminders: false });
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">Loading settings...</div>
      </div>
    );
  }

  return (
    <div className="h-full w-full flex flex-col bg-gray-50 pb-20 lg:pb-0">
      {/* Toast */}
      {toast && (
        <div className="fixed top-4 right-4 z-50 animate-fade-in">
          <div
            className={`px-6 py-3 rounded-lg shadow-lg ${
              toast.type === 'success' ? 'bg-green-500 text-white' : 'bg-red-500 text-white'
            }`}
          >
            {toast.message}
          </div>
        </div>
      )}

      {/* Header */}
      <div className="shrink-0 px-4 pt-4 pb-3 sm:px-8 sm:pt-6 sm:pb-4">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Settings</h1>
        <p className="text-gray-600">Manage your clinic and account settings</p>
      </div>

      <div className="min-h-0 flex-1 overflow-auto px-4 pb-24 sm:px-8 sm:pb-8 lg:pb-8">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Sidebar */}
        <div className="lg:col-span-1">
          <div className="bg-white rounded-lg shadow p-4 sticky top-6">
            <nav className="space-y-1">
              <button
                onClick={() => setActiveSection('profile')}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-left transition-colors ${
                  activeSection === 'profile'
                    ? 'bg-blue-50 text-blue-700 font-medium'
                    : 'text-gray-700 hover:bg-gray-50'
                }`}
              >
                <Building2 className="w-5 h-5" />
                <span>Clinic profile</span>
              </button>

              <button
                onClick={() => setActiveSection('account')}
                aria-current={activeSection === 'account' ? 'page' : undefined}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-left transition-colors ${
                  activeSection === 'account'
                    ? 'bg-blue-50 text-blue-700 font-medium'
                    : 'text-gray-700 hover:bg-gray-50'
                }`}
              >
                <User className="w-5 h-5" />
                <span>Account &amp; Security</span>
              </button>

              <button
                onClick={() => setActiveSection('booking-page')}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-left transition-colors ${
                  activeSection === 'booking-page'
                    ? 'bg-blue-50 text-blue-700 font-medium'
                    : 'text-gray-700 hover:bg-gray-50'
                }`}
              >
                <QrCode className="w-5 h-5" />
                <span>Booking page &amp; QR code</span>
              </button>

              <button
                onClick={() => setActiveSection('booking-reliability')}
                aria-current={activeSection === 'booking-reliability' ? 'page' : undefined}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-left transition-colors ${
                  activeSection === 'booking-reliability'
                    ? 'bg-blue-50 text-blue-700 font-medium'
                    : 'text-gray-700 hover:bg-gray-50'
                }`}
              >
                <Clock className="w-5 h-5" />
                <span>Booking policy</span>
              </button>
              
              <button
                onClick={() => setActiveSection('language')}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-left transition-colors ${
                  activeSection === 'language'
                    ? 'bg-blue-50 text-blue-700 font-medium'
                    : 'text-gray-700 hover:bg-gray-50'
                }`}
              >
                <Globe className="w-5 h-5" />
                <span>Language &amp; AI <span className="ml-1 text-xs font-normal text-gray-500">(not yet live)</span></span>
              </button>
              
              <button
                onClick={() => setActiveSection('team')}
                aria-current={activeSection === 'team' ? 'page' : undefined}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-left transition-colors ${
                  activeSection === 'team'
                    ? 'bg-blue-50 text-blue-700 font-medium'
                    : 'text-gray-700 hover:bg-gray-50'
                }`}
              >
                <Users className="w-5 h-5" />
                <span>Team &amp; Access</span>
              </button>

              <button
                onClick={() => setActiveSection('staff')}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-left transition-colors ${
                  activeSection === 'staff'
                    ? 'bg-blue-50 text-blue-700 font-medium'
                    : 'text-gray-700 hover:bg-gray-50'
                }`}
              >
                <Users className="w-5 h-5" />
                <span>Providers &amp; Availability</span>
              </button>
              
              <button
                onClick={() => setActiveSection('whatsapp')}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-left transition-colors ${
                  activeSection === 'whatsapp'
                    ? 'bg-blue-50 text-blue-700 font-medium'
                    : 'text-gray-700 hover:bg-gray-50'
                }`}
              >
                <Settings className="w-5 h-5" />
                <span>WhatsApp <span className="ml-1 text-xs font-normal text-gray-500">(not yet live)</span></span>
              </button>
              
              <button
                onClick={() => setActiveSection('reminders')}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-left transition-colors ${
                  activeSection === 'reminders'
                    ? 'bg-blue-50 text-blue-700 font-medium'
                    : 'text-gray-700 hover:bg-gray-50'
                }`}
              >
                <Bell className="w-5 h-5" />
                <span>Reminders</span>
              </button>
              
              <button
                onClick={() => setActiveSection('payment')}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-left transition-colors ${
                  activeSection === 'payment'
                    ? 'bg-blue-50 text-blue-700 font-medium'
                    : 'text-gray-700 hover:bg-gray-50'
                }`}
              >
                <CreditCard className="w-5 h-5" />
                <span>Payment <span className="ml-1 text-xs font-normal text-gray-500">(not yet live)</span></span>
              </button>

              <button
                onClick={() => setActiveSection('documents')}
                aria-current={activeSection === 'documents' ? 'page' : undefined}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-left transition-colors ${
                  activeSection === 'documents'
                    ? 'bg-blue-50 text-blue-700 font-medium'
                    : 'text-gray-700 hover:bg-gray-50'
                }`}
              >
                <FileText className="w-5 h-5" />
                <span>Document branding</span>
              </button>
            </nav>
          </div>
        </div>

        {/* Content */}
        <div className="lg:col-span-3">
          {/* Clinic Profile Section */}
          {activeSection === 'profile' && (
            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center gap-3 mb-6">
                <Building2 className="w-6 h-6 text-blue-600" />
                <h2 className="text-2xl font-bold text-gray-900">Clinic profile</h2>
              </div>
              
              <form onSubmit={saveProfile} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Clinic Name *
                    </label>
                    <input
                      type="text"
                      value={profileData.name}
                      onChange={(e) => setProfileData({ ...profileData, name: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="e.g., Dr. Smith's Clinic"
                      required
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Phone Number
                    </label>
                    <input
                      type="tel"
                      value={profileData.phone}
                      onChange={(e) => setProfileData({ ...profileData, phone: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="+91 98765 43210"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Address
                  </label>
                  <textarea
                    value={profileData.address}
                    onChange={(e) => setProfileData({ ...profileData, address: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    rows={3}
                    placeholder="123 Main Street, City, State - 400001"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Specialization
                    </label>
                    <select
                      value={profileData.specialization}
                      onChange={(e) => setProfileData({ ...profileData, specialization: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="">Select specialization</option>
                      {SPECIALIZATIONS.map((spec) => (
                        <option key={spec} value={spec}>
                          {spec}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Logo URL
                    </label>
                    <input
                      type="url"
                      value={profileData.logoUrl}
                      onChange={(e) => setProfileData({ ...profileData, logoUrl: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="https://example.com/logo.png"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      <Clock className="w-4 h-4 inline mr-1" />
                      Timezone
                    </label>
                    <select
                      value={profileData.timezone}
                      onChange={(e) => setProfileData({ ...profileData, timezone: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      {TIMEZONES.map((tz) => (
                        <option key={tz.value} value={tz.value}>
                          {tz.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      <DollarSign className="w-4 h-4 inline mr-1" />
                      Currency
                    </label>
                    <select
                      value={profileData.currency}
                      onChange={(e) => setProfileData({ ...profileData, currency: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      {CURRENCIES.map((curr) => (
                        <option key={curr.code} value={curr.code}>
                          {curr.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={saving.profile}
                    className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:bg-blue-400"
                  >
                    {saving.profile ? 'Saving...' : 'Save Profile'}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Account & Security Section */}
          {activeSection === 'account' && (
            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center gap-3 mb-2">
                <User className="w-6 h-6 text-blue-600" />
                <h2 className="text-2xl font-bold text-gray-900">Account &amp; Security</h2>
              </div>
              <p className="mb-6 text-gray-600">
                Manage the details you use to sign in. These are separate from your clinic’s public contact details.
              </p>

              {accountLoading ? (
                <p role="status" className="text-gray-600">Loading account details...</p>
              ) : accountError ? (
                <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-red-800">
                  <p>{accountError}</p>
                  <button type="button" onClick={() => void fetchAccountInfo()} className="mt-3 font-semibold underline">
                    Try again
                  </button>
                </div>
              ) : accountInfo ? (
                <div className="space-y-6">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="rounded-lg border border-gray-200 p-4">
                      <p className="text-sm font-medium text-gray-500">Login email</p>
                      <p className="mt-2 break-all font-semibold text-gray-900">{accountInfo.email}</p>
                      <p className="mt-1 text-sm text-gray-600">Used to sign in to this account.</p>
                    </div>
                    <div className="rounded-lg border border-gray-200 p-4">
                      <p className="text-sm font-medium text-gray-500">Account role</p>
                      <p className="mt-2 font-semibold text-gray-900">
                        {getClinicRoles().join(' + ') || (accountInfo.role === 'OWNER' ? 'Admin' : accountInfo.role.toLowerCase().replace(/_/g, ' '))}
                      </p>
                    </div>
                  </div>

                  <section className="rounded-lg border border-gray-200 p-4">
                    <h3 className="font-semibold text-gray-900">Password</h3>
                    <p className="mt-1 text-sm text-gray-600">
                      Send a password reset link to your login email.
                    </p>
                    {passwordResetMessage && (
                      <p role="status" className="mt-3 text-sm text-green-700">{passwordResetMessage}</p>
                    )}
                    {passwordResetError && (
                      <p role="alert" className="mt-3 text-sm text-red-700">{passwordResetError}</p>
                    )}
                    <button
                      type="button"
                      onClick={() => void sendPasswordResetLink()}
                      disabled={passwordResetLoading}
                      className="mt-4 rounded-lg bg-blue-600 px-4 py-2 font-medium text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-blue-400"
                    >
                      {passwordResetLoading ? 'Sending...' : 'Send password reset link'}
                    </button>
                  </section>
                </div>
              ) : null}
            </div>
          )}

          {/* Booking Page Section */}
          {activeSection === 'booking-page' && (
            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center gap-3 mb-6">
                <QrCode className="w-6 h-6 text-blue-600" />
                <h2 className="text-2xl font-bold text-gray-900">Patient booking page</h2>
              </div>

              {readinessLoading ? (
                <p role="status" className="text-gray-600">Checking booking readiness...</p>
              ) : readinessError || !readiness ? (
                <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-red-800">
                  <p>{readinessError || 'Booking readiness could not be verified.'}</p>
                  <button type="button" onClick={() => void fetchReadiness()} className="mt-3 font-semibold underline">
                    Try again
                  </button>
                </div>
              ) : !readiness.bookingReady ? (
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-5">
                  <h3 className="font-semibold text-amber-950">Your booking page isn’t ready yet.</h3>
                  <p className="mt-1 text-sm text-amber-900">
                    Complete the required setup before sharing a booking link or QR code.
                  </p>
                  <Link to="/dashboard" className="mt-4 inline-flex rounded-lg bg-amber-700 px-4 py-2 font-semibold text-white hover:bg-amber-800 focus:outline-none focus:ring-2 focus:ring-amber-600 focus:ring-offset-2">
                    Complete setup
                  </Link>
                </div>
              ) : bookingPageUrl ? (
                <div className="space-y-6">
                  <p className="text-gray-600">
                    Share the booking link or the QR code so patients can book an appointment directly - no app required.
                    QR bookings are attributed separately; the generic link remains unchanged.
                  </p>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Booking page URL</label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        readOnly
                        value={bookingPageUrl}
                        className="flex-1 px-3 py-2 border border-gray-300 rounded-lg bg-gray-50 text-sm"
                      />
                      <button
                        type="button"
                        onClick={copyBookingUrl}
                        className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm"
                      >
                        {copied ? 'Copied!' : 'Copy'}
                      </button>
                    </div>
                    {copyError && <p role="alert" className="mt-2 text-sm text-red-700">{copyError}</p>}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">QR code</label>
                    {qrAttributionLoading ? (
                      <p role="status" className="text-sm text-gray-600">Preparing a source-tracked QR link...</p>
                    ) : qrAttributionError ? (
                      <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
                        <p>{qrAttributionError}</p>
                        <button
                          type="button"
                          onClick={() => setQrRetryVersion((current) => current + 1)}
                          className="mt-2 font-semibold underline"
                        >
                          Try again
                        </button>
                      </div>
                    ) : qrBookingPageUrl ? (
                      <>
                        <div className="inline-block p-4 bg-white border border-gray-200 rounded-lg">
                          <QRCodeCanvas id="booking-qr-canvas" value={qrBookingPageUrl} size={200} />
                        </div>
                        <div>
                          <button
                            onClick={downloadQrCode}
                            className="mt-3 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors text-sm"
                          >
                            Download QR Code
                          </button>
                        </div>
                      </>
                    ) : (
                      <p className="text-sm text-gray-600">The QR tracking link is not available yet.</p>
                    )}
                    <p className="mt-2 text-sm text-gray-500">
                      Print this at reception, in the waiting room, or on prescriptions - scanning it opens your booking page directly.
                    </p>
                  </div>

                  <div className="border-t border-gray-200 pt-6">
                    <h3 className="text-lg font-semibold text-gray-900">Booking poster</h3>
                    <p className="mb-4 mt-1 text-sm text-gray-600">
                      Download a ready-to-print poster featuring your clinic, booking QR code, and link.
                    </p>
                    {qrBookingPageUrl ? (
                      <BookingPosterTools
                        bookingUrl={qrBookingPageUrl}
                        clinicSlug={bookingSlug || ''}
                        clinicName={tenant?.name || 'Clinic'}
                        clinicLogoUrl={tenant?.logoUrl}
                        clinicPhone={tenant?.phone}
                        clinicAddress={tenant?.address}
                      />
                    ) : (
                      <p className="text-sm text-gray-600">The poster will be available once the source-tracked QR link is ready.</p>
                    )}
                  </div>
                </div>
              ) : (
                <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-red-800">
                  <p>Your clinic is ready, but its booking link is unavailable. Please refresh readiness or contact support.</p>
                  <button type="button" onClick={() => void fetchReadiness()} className="mt-3 font-semibold underline">
                    Refresh
                  </button>
                </div>
              )}
            </div>
          )}

          {activeSection === 'booking-reliability' && (
            <div className="rounded-lg bg-white p-6 shadow">
              <div className="mb-6 flex items-center gap-3">
                <Clock className="h-6 w-6 text-blue-600" />
                <div>
                  <h2 className="text-2xl font-bold text-gray-900">Online booking policy</h2>
                  <p className="mt-1 text-sm text-gray-600">Choose whether public bookings are confirmed immediately or reviewed by your clinic.</p>
                </div>
              </div>
              {bookingPolicyLoading ? (
                <p role="status" className="text-gray-600">Loading booking policy...</p>
              ) : (
                <form onSubmit={saveBookingPolicy} className="max-w-2xl space-y-5">
                  <div>
                    <label htmlFor="default-booking-policy" className="mb-1 block text-sm font-medium text-gray-700">
                      Default policy
                    </label>
                    <select
                      id="default-booking-policy"
                      value={bookingPolicy.defaultMode}
                      onChange={(event) => setBookingPolicy({
                        ...bookingPolicy,
                        defaultMode: event.target.value as BookingPolicySettings['defaultMode'],
                      })}
                      className="min-h-11 w-full rounded-lg border border-gray-300 bg-white px-3"
                    >
                      <option value="INSTANT_CONFIRMATION">Instant confirmation</option>
                      <option value="CLINIC_APPROVAL">Clinic approval required</option>
                    </select>
                    <p className="mt-1 text-sm text-gray-500">
                      Individual services can override this default from Services. Approval requests do not reserve the selected appointment time.
                    </p>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="request-expiry-hours" className="mb-1 block text-sm font-medium text-gray-700">
                        Request expiry (hours)
                      </label>
                      <input
                        id="request-expiry-hours"
                        type="number"
                        min={1}
                        max={168}
                        required
                        value={bookingPolicy.requestExpiryHours}
                        onChange={(event) => setBookingPolicy({
                          ...bookingPolicy,
                          requestExpiryHours: Number(event.target.value),
                        })}
                        className="min-h-11 w-full rounded-lg border border-gray-300 px-3"
                      />
                    </div>
                    <div>
                      <label htmlFor="minimum-booking-lead-hours" className="mb-1 block text-sm font-medium text-gray-700">
                        Minimum lead time (hours)
                      </label>
                      <input
                        id="minimum-booking-lead-hours"
                        type="number"
                        min={1}
                        max={168}
                        required
                        value={bookingPolicy.minimumLeadTimeHours}
                        onChange={(event) => setBookingPolicy({
                          ...bookingPolicy,
                          minimumLeadTimeHours: Number(event.target.value),
                        })}
                        className="min-h-11 w-full rounded-lg border border-gray-300 px-3"
                      />
                    </div>
                  </div>
                  {bookingPolicyError && <p role="alert" className="text-sm text-red-700">{bookingPolicyError}</p>}
                  <button
                    type="submit"
                    disabled={bookingPolicySaving}
                    className="min-h-11 rounded-lg bg-blue-600 px-5 py-2 font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {bookingPolicySaving ? 'Saving...' : 'Save booking policy'}
                  </button>
                </form>
              )}
            </div>
          )}

          {/* Language & AI Section */}
          {activeSection === 'language' && (
            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center gap-3 mb-6">
                <Globe className="w-6 h-6 text-blue-600" />
                <h2 className="text-2xl font-bold text-gray-900">Language &amp; AI settings</h2>
              </div>
              <p className="mb-6 rounded-lg border border-blue-200 bg-blue-50 p-4 text-sm text-blue-800">
                <strong>Not yet available:</strong> Bookzi does not currently send AI replies to patients. These preferences are saved for a future release.
              </p>
              
              <form onSubmit={saveLanguage} className="space-y-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Preferred Language *
                  </label>
                  <select
                    value={languageData.preferredLanguage}
                    onChange={(e) => setLanguageData({ ...languageData, preferredLanguage: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    {LANGUAGES.map((lang) => (
                      <option key={lang.code} value={lang.code}>
                        {lang.name}
                      </option>
                    ))}
                  </select>
                  <p className="mt-1 text-sm text-gray-500">
                    AI responses will be translated to this language
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Custom System Prompt
                  </label>
                  <textarea
                    value={languageData.systemPrompt}
                    onChange={(e) => setLanguageData({ ...languageData, systemPrompt: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    rows={6}
                    placeholder="Override the default AI behavior with custom instructions..."
                  />
                  <p className="mt-1 text-sm text-gray-500">
                    Optional: Customize how the AI assistant responds to patients
                  </p>
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={saving.language}
                    className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:bg-blue-400"
                  >
                    {saving.language ? 'Saving...' : 'Save Language Settings'}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Staff Management Section */}
          {activeSection === 'staff' && <StaffManagementTab />}
          {activeSection === 'team' && <TeamAccessTab />}

          {/* WhatsApp Section */}
          {activeSection === 'whatsapp' && (
            <WhatsAppSettingsTab />
          )}

          {/* Reminders Section */}
          {activeSection === 'reminders' && (
            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center gap-3 mb-6">
                <Bell className="w-6 h-6 text-blue-600" />
                <h2 className="text-2xl font-bold text-gray-900">Email notifications</h2>
              </div>
              
              <form onSubmit={saveReminders} className="space-y-6">
                <section className="rounded-xl border border-blue-100 bg-blue-50/60 p-4">
                  <h3 className="font-semibold text-gray-900">Email notifications</h3>
                  <p className="mt-1 text-sm text-gray-600">Sent only when a patient has an email address. Email provider status is managed by Bookzi.</p>
                  <div className="mt-4 space-y-3">
                    {[
                      ['emailConfirmationEnabled', 'Send confirmation after an appointment is confirmed'],
                      ['emailReminderEnabled24hr', 'Send an email reminder 24 hours before'],
                      ['emailReminderEnabled2hr', 'Send an email reminder 2 hours before'],
                    ].map(([field, label]) => (
                      <label key={field} className="flex items-start gap-3 text-sm text-gray-700">
                        <input
                          type="checkbox"
                          checked={Boolean(reminderSettings[field as keyof ReminderSettings])}
                          onChange={(event) => setReminderSettings({ ...reminderSettings, [field]: event.target.checked })}
                          className="mt-0.5 h-4 w-4 rounded text-blue-600 focus:ring-2 focus:ring-blue-500"
                        />
                        <span>{label}</span>
                      </label>
                    ))}
                  </div>
                </section>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={saving.reminders}
                    className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:bg-blue-400"
                  >
                    {saving.reminders ? 'Saving...' : 'Save Reminder Settings'}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Payment Section */}
          {activeSection === 'payment' && (
            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center gap-3 mb-6">
                <CreditCard className="w-6 h-6 text-blue-600" />
                <h2 className="text-2xl font-bold text-gray-900">Payment settings</h2>
              </div>
              
              <form onSubmit={savePayment} className="space-y-6">
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
                  <p className="text-sm text-blue-800">
                    <strong>Not yet available:</strong> Bookzi does not collect payments online. Invoices record how a patient paid, and these keys are not used yet.
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Razorpay Key ID
                  </label>
                  <input
                    type="text"
                    value={paymentData.razorpayKeyId}
                    onChange={(e) => setPaymentData({ ...paymentData, razorpayKeyId: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="rzp_test_xxxxx"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Razorpay Key Secret
                  </label>
                  <input
                    type="password"
                    value={paymentData.razorpayKeySecret}
                    onChange={(e) => setPaymentData({ ...paymentData, razorpayKeySecret: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Enter key secret"
                  />
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={saving.payment}
                    className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:bg-blue-400"
                  >
                    {saving.payment ? 'Saving...' : 'Save Payment Settings'}
                  </button>
                </div>
              </form>
            </div>
          )}

          {activeSection === 'documents' && <DocumentBrandingSettings />}
        </div>
        </div>
      </div>
    </div>
  );
};

export default SettingsPage;
