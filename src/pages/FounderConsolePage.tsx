import { useCallback, useEffect, useState } from 'react';
import type { Dispatch, FormEvent, ReactNode, SetStateAction } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  Activity, ArrowLeft, Building2, CalendarDays, ClipboardList, Copy, ExternalLink,
  FileText, HeartPulse, LoaderCircle, RefreshCw, Search, ShieldCheck, Users,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import api, { getApiErrorMessage } from '../lib/api';
import { getClinicRoles, isPlatformAdmin, logout } from '../lib/auth';

type Overview = {
  periodStart: string;
  periodEnd: string;
  metrics: Record<string, number>;
  featureAdoption: Record<string, number>;
  insights: { type: string; count: number; message: string }[];
  definitions: Record<string, string>;
};

type Plan = {
  id: number;
  plan_code: string;
  plan_name: string;
  description?: string;
  monthly_price: number;
  annual_price?: number;
  currency: string;
  billing_cycle: string;
  is_active: boolean;
};

type ClinicRow = {
  id: string;
  name: string;
  phone?: string;
  address?: string;
  slug?: string;
  created_at: string;
  is_active: boolean;
  onboarding_status: string;
  activity_status: string;
  last_meaningful_activity?: string;
  provider_count: number;
  active_staff_count: number;
  appointments_in_period: number;
  plan_id?: number;
  plan_name: string;
  trial_ends_on?: string;
  trial_status: string;
};

type ClinicPage = {
  items: ClinicRow[];
  page: number;
  size: number;
  total: number;
  totalPages: number;
};

type Commercial = {
  planId: number | null;
  planName: string;
  planCode?: string;
  commercialStatus: string;
  trialStartsOn: string | null;
  trialEndsOn: string | null;
  agreedMonthlyPrice: number | string | null;
  promotionalDiscountPercent: number | string | null;
  effectiveFrom: string | null;
  reason: string | null;
  version: number;
  paymentStatus?: string;
  note?: string;
};

type ClinicDetail = {
  clinicId: string;
  name: string;
  registrationDate: string;
  active: boolean;
  bookingSlug?: string;
  publicBookingUrl?: string;
  phone?: string;
  address?: string;
  specialization?: string;
  storedOnboardingStatus: string;
  bookingReady: boolean;
  firstMeaningfulActivity?: string;
  lastMeaningfulActivity?: string;
  counts: Record<string, number>;
  bookingSourceBreakdown: {
    booking_origin: string;
    acquisition_source: string;
    count: number;
  }[];
  recentActivityTrend: {
    report_date: string;
    appointments: number;
    clinical_visits: number;
  }[];
  featureAdoption: Record<string, string>;
  commercial: Commercial;
  dataLimitations: string[];
};

type AuditPage = {
  items: {
    id: string;
    actor: string;
    action: string;
    target_type: string;
    target_id?: string;
    reason?: string;
    before_state?: string;
    after_state?: string;
    metadata?: string;
    occurred_at: string;
  }[];
  page: number;
  size: number;
  total: number;
};

type Note = {
  id: string;
  author_email: string;
  content: string;
  created_at: string;
  updated_at: string;
};

const formatDate = (value?: string | null) => {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString('en-IN');
};

const formatDateTime = (value?: string | null) => {
  if (!value) return 'No recorded activity';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString('en-IN');
};

const formatMoney = (value: number | string | null | undefined, currency = 'INR') => {
  if (value === null || value === undefined || value === '') return 'Not configured';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency,
    maximumFractionDigits: 2,
  }).format(Number(value));
};

const MetricCard = ({ label, value, icon: Icon, detail }: {
  label: string;
  value: number | string;
  icon: LucideIcon;
  detail?: string;
}) => (
  <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-5">
    <div className="flex items-start justify-between gap-3">
      <div>
        <p className="text-sm font-medium text-gray-500">{label}</p>
        <p className="mt-2 text-2xl font-bold text-gray-900">{value}</p>
        {detail && <p className="mt-1 text-xs text-gray-500">{detail}</p>}
      </div>
      <span className="rounded-lg bg-blue-50 p-2 text-blue-700"><Icon className="h-5 w-5" /></span>
    </div>
  </div>
);

const StatusPill = ({ value }: { value: string }) => {
  const styles: Record<string, string> = {
    ACTIVE: 'bg-green-50 text-green-700',
    COMPLETED: 'bg-green-50 text-green-700',
    USED: 'bg-green-50 text-green-700',
    INACTIVE: 'bg-gray-100 text-gray-600',
    INCOMPLETE: 'bg-amber-50 text-amber-800',
    EXPIRED: 'bg-red-50 text-red-700',
    CONFIGURED: 'bg-blue-50 text-blue-700',
    NOT_CONFIGURED: 'bg-gray-100 text-gray-600',
    NONE: 'bg-gray-100 text-gray-600',
  };
  return (
    <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${styles[value] || 'bg-gray-100 text-gray-700'}`}>
      {value.replaceAll('_', ' ')}
    </span>
  );
};

const FounderConsolePage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { clinicId } = useParams<{ clinicId: string }>();
  const [overview, setOverview] = useState<Overview | null>(null);
  const [growth, setGrowth] = useState<{ trends: Record<string, number | string>[] } | null>(null);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [clinicPage, setClinicPage] = useState<ClinicPage | null>(null);
  const [detail, setDetail] = useState<ClinicDetail | null>(null);
  const [audit, setAudit] = useState<AuditPage | null>(null);
  const [health, setHealth] = useState<{ available: boolean; scope: string; counts: Record<string, number>; limitations: string[] } | null>(null);
  const [notes, setNotes] = useState<Note[]>([]);
  const [periodDays, setPeriodDays] = useState(30);
  const [tab, setTab] = useState('overview');
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [onboardingFilter, setOnboardingFilter] = useState('');
  const [activityFilter, setActivityFilter] = useState('');
  const [trialFilter, setTrialFilter] = useState('');
  const [planFilter, setPlanFilter] = useState('');
  const [registeredFrom, setRegisteredFrom] = useState('');
  const [registeredTo, setRegisteredTo] = useState('');
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortDirection, setSortDirection] = useState('desc');
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [error, setError] = useState('');
  const [detailError, setDetailError] = useState('');
  const [noteText, setNoteText] = useState('');
  const [commercialForm, setCommercialForm] = useState({
    planId: '',
    commercialStatus: 'NOT_CONFIGURED',
    trialStartsOn: '',
    trialEndsOn: '',
    agreedMonthlyPrice: '',
    promotionalDiscountPercent: '',
    effectiveFrom: new Date().toISOString().slice(0, 10),
    reason: '',
    expectedVersion: 0,
  });
  const [savingNote, setSavingNote] = useState(false);
  const [savingCommercial, setSavingCommercial] = useState(false);
  const [actionMessage, setActionMessage] = useState('');
  const [actionError, setActionError] = useState('');

  const clinicRoles = getClinicRoles();
  const canReturnToClinic = clinicRoles.length > 0;

  useEffect(() => {
    const requestedTab = new URLSearchParams(location.search).get('tab');
    if (requestedTab && ['overview', 'growth', 'clinics', 'audit', 'health'].includes(requestedTab)) {
      setTab(requestedTab);
    }
  }, [location.search]);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [overviewResponse, growthResponse, plansResponse] = await Promise.all([
        api.get<Overview>('/api/platform/overview', { params: { days: periodDays } }),
        api.get('/api/platform/growth', { params: { days: periodDays } }),
        api.get<Plan[]>('/api/platform/plans'),
      ]);
      setOverview(overviewResponse.data);
      setGrowth(growthResponse.data);
      setPlans(plansResponse.data);
    } catch (requestError: unknown) {
      setError(getApiErrorMessage(requestError, 'Could not load Founder Console data.'));
    } finally {
      setLoading(false);
    }
  }, [periodDays]);

  useEffect(() => {
    if (!isPlatformAdmin()) return;
    void loadOverview();
    api.get('/api/platform/health')
      .then(({ data }) => setHealth(data))
      .catch(() => setHealth(null));
  }, [loadOverview]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(0);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const loadClinics = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await api.get<ClinicPage>('/api/platform/clinics', {
        params: {
          search: search || undefined,
          onboardingStatus: onboardingFilter || undefined,
          activityStatus: activityFilter || undefined,
          trialStatus: trialFilter || undefined,
          planId: planFilter || undefined,
          registeredFrom: registeredFrom || undefined,
          registeredTo: registeredTo || undefined,
          sortBy,
          sortDirection,
          page,
          size: 25,
        },
      });
      setClinicPage(response.data);
    } catch (requestError: unknown) {
      setError(getApiErrorMessage(requestError, 'Could not load the clinic directory.'));
    } finally {
      setLoading(false);
    }
  }, [search, onboardingFilter, activityFilter, trialFilter, planFilter,
    registeredFrom, registeredTo, sortBy, sortDirection, page]);

  useEffect(() => {
    if (tab === 'clinics' && !clinicId) void loadClinics();
  }, [tab, clinicId, loadClinics]);

  const loadClinicDetail = useCallback(async () => {
    if (!clinicId) return;
    setDetailLoading(true);
    setDetailError('');
    try {
      const [detailResponse, notesResponse, auditResponse] = await Promise.all([
        api.get<ClinicDetail>(`/api/platform/clinics/${clinicId}`),
        api.get<Note[]>(`/api/platform/clinics/${clinicId}/notes`),
        api.get<AuditPage>('/api/platform/audit', { params: { clinicId, page: 0, size: 10 } }),
      ]);
      setDetail(detailResponse.data);
      setNotes(notesResponse.data);
      setAudit(auditResponse.data);
      const commercial = detailResponse.data.commercial;
      setCommercialForm({
        planId: commercial.planId == null ? '' : String(commercial.planId),
        commercialStatus: commercial.commercialStatus || 'NOT_CONFIGURED',
        trialStartsOn: commercial.trialStartsOn || '',
        trialEndsOn: commercial.trialEndsOn || '',
        agreedMonthlyPrice: commercial.agreedMonthlyPrice == null ? '' : String(commercial.agreedMonthlyPrice),
        promotionalDiscountPercent: commercial.promotionalDiscountPercent == null
          ? '' : String(commercial.promotionalDiscountPercent),
        effectiveFrom: commercial.effectiveFrom || new Date().toISOString().slice(0, 10),
        reason: commercial.reason || '',
        expectedVersion: commercial.version || 0,
      });
    } catch (requestError: unknown) {
      setDetailError(getApiErrorMessage(requestError, 'Could not load this clinic.'));
    } finally {
      setDetailLoading(false);
    }
  }, [clinicId]);

  useEffect(() => {
    if (clinicId) void loadClinicDetail();
  }, [clinicId, loadClinicDetail]);

  const trends = growth?.trends || [];

  const changeTab = (nextTab: string) => {
    setTab(nextTab);
    navigate(`/platform?tab=${nextTab}`);
  };

  const addNote = async (event: FormEvent) => {
    event.preventDefault();
    if (!clinicId || !noteText.trim()) return;
    setSavingNote(true);
    setActionMessage('');
    setActionError('');
    try {
      await api.post(`/api/platform/clinics/${clinicId}/notes`, { content: noteText });
      setNoteText('');
      setActionMessage('Private clinic note saved.');
      await loadClinicDetail();
    } catch (requestError: unknown) {
      setActionError(getApiErrorMessage(requestError, 'Could not save this note.'));
    } finally {
      setSavingNote(false);
    }
  };

  const saveCommercial = async (event: FormEvent) => {
    event.preventDefault();
    if (!clinicId) return;
    if (!window.confirm('Save these internal commercial terms? This does not charge the clinic or change patient-facing service prices.')) return;
    setSavingCommercial(true);
    setActionMessage('');
    setActionError('');
    try {
      await api.put(`/api/platform/clinics/${clinicId}/commercial`, {
        planId: commercialForm.planId ? Number(commercialForm.planId) : null,
        commercialStatus: commercialForm.commercialStatus,
        trialStartsOn: commercialForm.trialStartsOn || null,
        trialEndsOn: commercialForm.trialEndsOn || null,
        agreedMonthlyPrice: commercialForm.agreedMonthlyPrice || null,
        promotionalDiscountPercent: commercialForm.promotionalDiscountPercent || null,
        effectiveFrom: commercialForm.effectiveFrom || null,
        reason: commercialForm.reason,
        expectedVersion: commercialForm.expectedVersion,
      });
      setActionMessage('Commercial settings saved and audit history recorded.');
      await loadClinicDetail();
    } catch (requestError: unknown) {
      setActionError(getApiErrorMessage(requestError, 'Could not save commercial settings.'));
    } finally {
      setSavingCommercial(false);
    }
  };

  const copyBookingUrl = async () => {
    if (!detail?.publicBookingUrl) return;
    try {
      await navigator.clipboard.writeText(`${window.location.origin}${detail.publicBookingUrl}`);
      setActionMessage('Public booking URL copied.');
      setActionError('');
    } catch {
      setActionError('Could not copy the booking URL. Please copy it manually.');
    }
  };

  if (!isPlatformAdmin()) {
    return (
      <main className="min-h-screen bg-gray-50 p-6">
        <div role="alert" className="mx-auto max-w-xl rounded-xl border border-red-200 bg-white p-6 text-red-800">
          Platform administrator access is required. Backend authorization is enforced independently of this page.
        </div>
      </main>
    );
  }

  if (clinicId) {
    return (
      <main className="min-h-screen bg-gray-50 p-4 sm:p-8">
        <div className="mx-auto max-w-7xl space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button type="button" onClick={() => navigate('/platform?tab=clinics')} className="inline-flex items-center gap-2 text-sm font-semibold text-blue-700 hover:text-blue-900">
              <ArrowLeft className="h-4 w-4" /> Clinic directory
            </button>
            <div className="flex items-center gap-3">
              {canReturnToClinic && <Link to="/dashboard" className="text-sm font-semibold text-blue-700 hover:text-blue-900">Clinic dashboard</Link>}
              <button type="button" onClick={() => void loadClinicDetail()} className="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-700">
                <RefreshCw className="h-4 w-4" /> Refresh
              </button>
            </div>
          </div>
          {detailError && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">{detailError}</p>}
          {detailLoading && !detail ? (
            <LoadingState />
          ) : detail ? (
            <ClinicDetails
              detail={detail}
              plans={plans}
              notes={notes}
              audit={audit}
              noteText={noteText}
              setNoteText={setNoteText}
              commercialForm={commercialForm}
              setCommercialForm={setCommercialForm}
              actionMessage={actionMessage}
              actionError={actionError}
              savingNote={savingNote}
              savingCommercial={savingCommercial}
              addNote={addNote}
              saveCommercial={saveCommercial}
              copyBookingUrl={copyBookingUrl}
              onViewAudit={() => navigate(`/platform?tab=audit&clinicId=${clinicId}`)}
            />
          ) : !detailError ? <EmptyState text="Clinic not found." /> : null}
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-50 p-4 sm:p-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-blue-700">
              <ShieldCheck className="h-5 w-5" />
              <p className="text-sm font-semibold uppercase tracking-wide">Private platform workspace</p>
            </div>
            <h1 className="mt-1 text-2xl font-bold text-gray-900 sm:text-3xl">Founder Console</h1>
            <p className="mt-1 text-sm text-gray-600">Business-level clinic usage and internal commercial settings. No patient clinical records.</p>
          </div>
          <div className="flex items-center gap-3">
            {canReturnToClinic && <Link to="/dashboard" className="text-sm font-semibold text-blue-700 hover:text-blue-900">Clinic dashboard</Link>}
            <button type="button" onClick={() => void loadOverview()} className="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-700">
              <RefreshCw className="h-4 w-4" /> Refresh
            </button>
            <button type="button" onClick={logout} className="text-sm font-semibold text-red-700 hover:text-red-900">Log out</button>
          </div>
        </header>

        <nav aria-label="Founder Console sections" className="flex gap-2 overflow-x-auto rounded-xl border border-gray-200 bg-white p-2">
          {[
            ['overview', 'Overview'],
            ['growth', 'Growth & usage'],
            ['clinics', 'Clinics'],
            ['audit', 'Audit'],
            ['health', 'Platform health'],
          ].map(([id, label]) => (
            <button key={id} type="button" onClick={() => changeTab(id)}
              className={`whitespace-nowrap rounded-lg px-4 py-2 text-sm font-semibold ${tab === id ? 'bg-blue-600 text-white' : 'text-gray-600 hover:bg-gray-100'}`}>
              {label}
            </button>
          ))}
        </nav>

        {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}</p>}
        {loading && !overview && <LoadingState />}

        {tab === 'overview' && overview && (
          <section className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-gray-900">Business overview</h2>
                <p className="text-sm text-gray-500">Reporting timezone: {overview ? 'Asia/Kolkata' : '—'}</p>
              </div>
              <label className="flex items-center gap-2 text-sm text-gray-600">
                Selected period
                <select value={periodDays} onChange={(event) => setPeriodDays(Number(event.target.value))}
                  className="rounded-lg border border-gray-300 bg-white px-3 py-2">
                  {[7, 30, 90, 365].map((days) => <option key={days} value={days}>Last {days} days</option>)}
                </select>
              </label>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <MetricCard label="Registered clinics" value={overview.metrics.registeredClinics || 0} icon={Building2} detail={`+${overview.metrics.newClinicsLast30Days || 0} in 30 days`} />
              <MetricCard label="Booking-ready clinics" value={overview.metrics.onboardedClinics || 0} icon={ShieldCheck} detail={`${overview.metrics.incompleteOnboardingClinics || 0} still need setup`} />
              <MetricCard label="Active · last 7 days" value={overview.metrics.activeClinicsLast7Days || 0} icon={Activity} />
              <MetricCard label="Active · last 30 days" value={overview.metrics.activeClinicsLast30Days || 0} icon={Users} detail={`${overview.metrics.inactiveClinicsLast30Days || 0} without activity`} />
              <MetricCard label="Appointments created" value={overview.metrics.appointmentsCreated || 0} icon={CalendarDays} detail={`Selected period: ${overview.periodStart} – ${overview.periodEnd}`} />
              <MetricCard label="Patient records" value={overview.metrics.patientRecords || 0} icon={Users} detail="Aggregate count only; no patient list" />
              <MetricCard label="Bookable providers" value={overview.metrics.bookableProviders || 0} icon={Users} />
              <MetricCard label="Clinical visits created" value={overview.metrics.clinicalVisitsCreated || 0} icon={FileText} detail={`${overview.metrics.finalizedClinicalVisits || 0} finalized`} />
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              <section className="rounded-xl border border-gray-200 bg-white p-5">
                <h3 className="font-bold text-gray-900">Appointment origin · selected period</h3>
                <div className="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
                  <DataStat label="Public online" value={overview.metrics.publicOnlineAppointments || 0} />
                  <DataStat label="Staff/manual" value={overview.metrics.staffManualAppointments || 0} />
                  <DataStat label="Walk-in" value={overview.metrics.walkInAppointments || 0} />
                  <DataStat label="Unknown historical origin" value={overview.metrics.appointmentsWithUnknownOrigin || 0} />
                  <DataStat label="QR-attributed" value={overview.metrics.attributedClinicQrAppointments || 0} />
                  <DataStat label="Completed / cancelled / no-show" value={`${overview.metrics.completedAppointments || 0} / ${overview.metrics.cancelledAppointments || 0} / ${overview.metrics.noShowAppointments || 0}`} />
                </div>
                <p className="mt-4 text-xs leading-5 text-gray-500">A public booking is not assumed to be a QR booking. Historical bookings are classified only from the source data available.</p>
              </section>
              <section className="rounded-xl border border-gray-200 bg-white p-5">
                <h3 className="font-bold text-gray-900">Commercial information</h3>
                <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
                  <DataStat label="Free / pilot / trial clinics" value={overview.metrics.freeOrPilotClinics || 0} />
                  <DataStat label="Agreed commercial terms" value={overview.metrics.clinicsWithAgreedCommercialTerms || 0} />
                  <DataStat label="Invoices generated" value={overview.metrics.invoicesGenerated || 0} />
                  <DataStat label="Payments / subscription revenue" value="Not tracked" />
                </div>
                <p className="mt-4 text-xs leading-5 text-gray-500">Invoice counts are clinic-to-patient documents, not Bookzi subscription revenue. An agreed price is not proof of payment.</p>
              </section>
            </div>

            <section className="rounded-xl border border-gray-200 bg-white p-5">
              <h3 className="font-bold text-gray-900">Actionable observations</h3>
              <div className="mt-3 grid gap-3 md:grid-cols-2">
                {overview.insights.map((insight) => (
                  <div key={insight.type} className="rounded-lg bg-amber-50 p-4">
                    <p className="text-2xl font-bold text-amber-900">{insight.count}</p>
                    <p className="mt-1 text-sm text-amber-950">{insight.message}</p>
                  </div>
                ))}
              </div>
            </section>
            <MetricDefinitions definitions={overview.definitions} />
          </section>
        )}

        {tab === 'growth' && overview && (
          <section className="space-y-6">
            <div>
              <h2 className="text-lg font-bold text-gray-900">Growth & usage</h2>
              <p className="text-sm text-gray-500">Daily registrations, appointments, and clinics with meaningful activity. No inferred revenue.</p>
            </div>
            <div className="grid gap-6 lg:grid-cols-2">
              <TrendChart trends={trends} valueKey="new_clinics" title="New clinic registrations" color="bg-violet-500" />
              <TrendChart trends={trends} valueKey="appointments" title="Appointments created" color="bg-blue-500" />
              <TrendChart trends={trends} valueKey="clinics_with_activity" title="Clinics with activity that day" color="bg-green-500" />
              <TrendChart trends={trends} valueKey="clinical_visits" title="Clinical visits created" color="bg-amber-500" />
            </div>
            <section className="rounded-xl border border-gray-200 bg-white p-5">
              <h3 className="font-bold text-gray-900">Feature adoption · all time</h3>
              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {Object.entries(overview.featureAdoption).map(([key, value]) => (
                  <DataStat key={key} label={humanize(key)} value={value} />
                ))}
              </div>
            </section>
            <section className="rounded-xl border border-gray-200 bg-white p-5">
              <h3 className="font-bold text-gray-900">Prescription states · selected period</h3>
              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <DataStat label="Draft" value={overview.metrics.draftPrescriptions || 0} />
                <DataStat label="Prepared for signature" value={overview.metrics.prescriptionsPreparedForSignature || 0} />
                <DataStat label="Physically handed over" value={overview.metrics.prescriptionsHandedOver || 0} />
                <DataStat label="Signed copy uploaded" value={overview.metrics.signedCopiesUploaded || 0} />
                <DataStat label="Signed copy attested" value={overview.metrics.signedCopiesAttested || 0} />
              </div>
              <p className="mt-3 text-xs text-gray-500">Draft prescriptions are displayed separately and are not represented as issued.</p>
            </section>
          </section>
        )}

        {tab === 'clinics' && (
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-gray-900">Clinic directory</h2>
                <p className="text-sm text-gray-500">Server-filtered and paginated business metadata only.</p>
              </div>
              <span className="text-sm text-gray-500">{clinicPage?.total ?? 0} clinics</span>
            </div>
            <div className="grid gap-3 rounded-xl border border-gray-200 bg-white p-4 md:grid-cols-2 xl:grid-cols-5">
              <label className="relative md:col-span-2 xl:col-span-1">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <input value={searchInput} onChange={(event) => setSearchInput(event.target.value)} placeholder="Search clinics" className="w-full rounded-lg border border-gray-300 py-2 pl-9 pr-3 text-sm" />
              </label>
              <FilterSelect label="Onboarding" value={onboardingFilter} onChange={(value) => { setOnboardingFilter(value); setPage(0); }} options={['COMPLETED', 'INCOMPLETE']} />
              <FilterSelect label="Activity" value={activityFilter} onChange={(value) => { setActivityFilter(value); setPage(0); }} options={['ACTIVE', 'INACTIVE']} />
              <FilterSelect label="Trial" value={trialFilter} onChange={(value) => { setTrialFilter(value); setPage(0); }} options={['ACTIVE', 'EXPIRED', 'NONE']} />
              <label className="text-xs font-medium text-gray-600">
                Plan
                <select value={planFilter} onChange={(event) => { setPlanFilter(event.target.value); setPage(0); }} className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm">
                  <option value="">All plans</option>
                  {plans.map((plan) => <option key={plan.id} value={plan.id}>{plan.plan_name}</option>)}
                </select>
              </label>
              <DateField label="Registered from" value={registeredFrom} onChange={(value) => { setRegisteredFrom(value); setPage(0); }} />
              <DateField label="Registered to" value={registeredTo} onChange={(value) => { setRegisteredTo(value); setPage(0); }} />
              <label className="text-xs font-medium text-gray-600">
                Sort clinics by
                <select value={sortBy} onChange={(event) => { setSortBy(event.target.value); setPage(0); }} className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm">
                  <option value="createdAt">Registration date</option>
                  <option value="name">Clinic name</option>
                  <option value="lastActivity">Last activity</option>
                  <option value="appointments">Appointments in period</option>
                  <option value="providers">Provider count</option>
                </select>
              </label>
              <label className="text-xs font-medium text-gray-600">
                Direction
                <select value={sortDirection} onChange={(event) => { setSortDirection(event.target.value); setPage(0); }} className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm">
                  <option value="desc">Newest / highest first</option>
                  <option value="asc">Oldest / lowest first</option>
                </select>
              </label>
            </div>
            {loading && <LoadingState />}
            {clinicPage && <ClinicDirectory
              page={clinicPage}
              onOpen={(id) => navigate(`/platform/clinics/${id}`)}
              onPageChange={setPage}
            />}
          </section>
        )}

        {tab === 'audit' && (
          <AuditSection clinicId={new URLSearchParams(location.search).get('clinicId') || undefined} audit={audit} setAudit={setAudit} />
        )}

        {tab === 'health' && (
          <section className="rounded-xl border border-gray-200 bg-white p-5">
            <div className="flex items-center gap-2">
              <HeartPulse className="h-5 w-5 text-blue-700" />
              <h2 className="text-lg font-bold text-gray-900">Platform health</h2>
            </div>
            {health ? (
              <>
                <p className="mt-2 text-sm text-gray-600">{health.scope}</p>
                <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {Object.entries(health.counts || {}).map(([status, value]) => <DataStat key={status} label={humanize(status)} value={value} />)}
                </div>
                {health.limitations.map((limitation) => <p key={limitation} className="mt-3 text-xs leading-5 text-gray-500">{limitation}</p>)}
              </>
            ) : (
              <p role="status" className="mt-3 text-sm text-gray-600">Email outbox status is unavailable. No overall healthy/unhealthy state is inferred.</p>
            )}
          </section>
        )}

        {loading && overview && <p role="status" className="text-sm text-gray-500">Refreshing platform data…</p>}
      </div>
    </main>
  );
};

const ClinicDetails = ({
  detail, plans, notes, audit, noteText, setNoteText, commercialForm, setCommercialForm,
  actionMessage, actionError, savingNote, savingCommercial, addNote, saveCommercial,
  copyBookingUrl, onViewAudit,
}: {
  detail: ClinicDetail;
  plans: Plan[];
  notes: Note[];
  audit: AuditPage | null;
  noteText: string;
  setNoteText: (value: string) => void;
  commercialForm: {
    planId: string;
    commercialStatus: string;
    trialStartsOn: string;
    trialEndsOn: string;
    agreedMonthlyPrice: string;
    promotionalDiscountPercent: string;
    effectiveFrom: string;
    reason: string;
    expectedVersion: number;
  };
  setCommercialForm: Dispatch<SetStateAction<{
    planId: string;
    commercialStatus: string;
    trialStartsOn: string;
    trialEndsOn: string;
    agreedMonthlyPrice: string;
    promotionalDiscountPercent: string;
    effectiveFrom: string;
    reason: string;
    expectedVersion: number;
  }>>;
  actionMessage: string;
  actionError: string;
  savingNote: boolean;
  savingCommercial: boolean;
  addNote: (event: FormEvent) => void;
  saveCommercial: (event: FormEvent) => void;
  copyBookingUrl: () => void;
  onViewAudit: () => void;
}) => {
  const counts = detail.counts;
  return (
    <section className="space-y-6">
      <div className="rounded-xl border border-gray-200 bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm text-gray-500">Clinic business profile</p>
            <h1 className="mt-1 text-2xl font-bold text-gray-900">{detail.name}</h1>
            <p className="mt-2 break-all text-xs text-gray-500">Clinic ID: {detail.clinicId}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <StatusPill value={detail.bookingReady ? 'COMPLETED' : 'INCOMPLETE'} />
            <StatusPill value={detail.active ? 'ACTIVE' : 'INACTIVE'} />
          </div>
        </div>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <DataStat label="Registered" value={formatDate(detail.registrationDate)} />
          <DataStat label="Specialization" value={detail.specialization || 'Not recorded'} />
          <DataStat label="Clinic phone" value={detail.phone || 'Not recorded'} />
          <DataStat label="Address / locality" value={detail.address || 'Not recorded'} />
          <DataStat label="First meaningful activity" value={formatDateTime(detail.firstMeaningfulActivity)} />
          <DataStat label="Last meaningful activity" value={formatDateTime(detail.lastMeaningfulActivity)} />
          <DataStat label="Booking readiness" value={detail.bookingReady ? 'Ready' : 'Setup incomplete'} />
          <DataStat label="Stored onboarding state" value={humanize(detail.storedOnboardingStatus || 'Unknown')} />
          <DataStat label="Current plan" value={detail.commercial.planName || 'Not configured'} />
        </div>
        {detail.publicBookingUrl && (
          <div className="mt-5 flex flex-wrap items-center gap-2 rounded-lg bg-blue-50 p-3">
            <span className="min-w-0 flex-1 break-all text-sm text-blue-900">{window.location.origin}{detail.publicBookingUrl}</span>
            <button type="button" onClick={copyBookingUrl} className="inline-flex items-center gap-2 rounded-lg bg-white px-3 py-2 text-sm font-semibold text-blue-700">
              <Copy className="h-4 w-4" /> Copy booking URL
            </button>
            <a href={`${window.location.origin}${detail.publicBookingUrl}`} target="_blank" rel="noreferrer" aria-label="Open public booking page" className="rounded-lg bg-white p-2 text-blue-700">
              <ExternalLink className="h-4 w-4" />
            </a>
          </div>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          ['Providers', counts.providerCount],
          ['Active staff logins', counts.activeStaffMemberships],
          ['Services', counts.serviceCount],
          ['Patient records', counts.patientRecords],
          ['Appointments this week', counts.appointmentsThisWeek],
          ['Appointments this month', counts.appointmentsThisMonth],
          ['Clinical visits', counts.clinicalVisits],
          ['Issued invoices', counts.issuedInvoices],
        ].map(([label, value]) => <MetricCard key={label} label={String(label)} value={Number(value || 0)} icon={Users} />)}
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <section className="rounded-xl border border-gray-200 bg-white p-5">
          <h2 className="font-bold text-gray-900">Appointment and feature use</h2>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
            <DataStat label="Public online" value={counts.publicOnlineAppointments || 0} />
            <DataStat label="Staff/manual" value={counts.staffManualAppointments || 0} />
            <DataStat label="Walk-in" value={counts.walkInAppointments || 0} />
            <DataStat label="Unknown origin" value={counts.unknownOriginAppointments || 0} />
            <DataStat label="QR attributed" value={counts.clinicQrAppointments || 0} />
            <DataStat label="Draft prescriptions" value={counts.draftPrescriptions || 0} />
            <DataStat label="Prepared for signature" value={counts.preparedPrescriptions || 0} />
            <DataStat label="Physically handed over" value={counts.handedOverPrescriptions || 0} />
            <DataStat label="Signed copies uploaded" value={counts.uploadedSignedCopies || 0} />
            <DataStat label="Signed copies attested" value={counts.attestedSignedCopies || 0} />
          </div>
          <h3 className="mt-5 text-sm font-semibold text-gray-800">Feature adoption</h3>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            {Object.entries(detail.featureAdoption).map(([name, status]) => (
              <div key={name} className="flex items-center justify-between gap-2 rounded-lg bg-gray-50 px-3 py-2">
                <span className="text-sm text-gray-700">{humanize(name)}</span>
                <StatusPill value={status} />
              </div>
            ))}
          </div>
        </section>
        <section className="rounded-xl border border-gray-200 bg-white p-5">
          <h2 className="font-bold text-gray-900">Origin and acquisition source</h2>
          {detail.bookingSourceBreakdown.length ? (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[400px] text-left text-sm">
                <thead className="border-b text-xs uppercase text-gray-500"><tr><th className="py-2">Creation origin</th><th className="py-2">Acquisition source</th><th className="py-2 text-right">Count</th></tr></thead>
                <tbody className="divide-y">
                  {detail.bookingSourceBreakdown.map((item) => (
                    <tr key={`${item.booking_origin}-${item.acquisition_source}`}>
                      <td className="py-2">{humanize(item.booking_origin)}</td>
                      <td className="py-2">{humanize(item.acquisition_source)}</td>
                      <td className="py-2 text-right font-semibold">{item.count}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <p className="mt-3 text-sm text-gray-500">No appointment source data is recorded yet.</p>}
          <h3 className="mt-6 font-semibold text-gray-800">Recent activity · 14 days</h3>
          <div className="mt-3 flex h-28 items-end gap-1">
            {detail.recentActivityTrend.map((day) => {
              const height = Math.max(4, Math.min(100, (day.appointments + day.clinical_visits) * 12));
              return <div key={day.report_date} title={`${day.report_date}: ${day.appointments} appointments, ${day.clinical_visits} visits`} className="flex-1 rounded-t bg-blue-500" style={{ height: `${height}%` }} />;
            })}
          </div>
          <p className="mt-2 text-xs text-gray-500">Counts show appointments and visits created per day; bars are scaled for display.</p>
        </section>
      </div>

      {actionMessage && <p role="status" className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-800">{actionMessage}</p>}
      {actionError && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">{actionError}</p>}

      <div className="grid gap-6 xl:grid-cols-2">
        <section className="rounded-xl border border-gray-200 bg-white p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-bold text-gray-900">Internal founder notes</h2>
            <span className="text-xs text-gray-500">Private to platform admins</span>
          </div>
          <form onSubmit={addNote} className="mt-4 space-y-3">
            <label htmlFor="founder-note" className="block text-sm font-medium text-gray-700">Add a business relationship note</label>
            <textarea id="founder-note" value={noteText} onChange={(event) => setNoteText(event.target.value)} maxLength={4000} rows={3}
              placeholder="Follow-up, product feedback, or commercial discussion only."
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" />
            <p className="text-xs text-amber-800">Do not enter patient details, diagnoses, prescriptions, or other medical information.</p>
            <button disabled={savingNote || !noteText.trim()} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
              {savingNote ? 'Saving…' : 'Save note'}
            </button>
          </form>
          <div className="mt-5 space-y-3">
            {notes.map((note) => (
              <article key={note.id} className="rounded-lg border border-gray-200 p-3">
                <p className="whitespace-pre-wrap text-sm text-gray-800">{note.content}</p>
                <p className="mt-2 text-xs text-gray-500">{note.author_email} · {formatDateTime(note.created_at)}</p>
              </article>
            ))}
            {!notes.length && <p className="text-sm text-gray-500">No internal notes yet.</p>}
          </div>
        </section>

        <section className="rounded-xl border border-gray-200 bg-white p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-bold text-gray-900">Internal commercial terms</h2>
            <span className="text-xs text-gray-500">Version {commercialForm.expectedVersion}</span>
          </div>
          <p className="mt-2 text-xs leading-5 text-gray-500">These settings do not charge clinics, grant entitlements, or change clinic-to-patient service prices. Keep reasons and notes business-only; never enter patient or medical information.</p>
          <form onSubmit={saveCommercial} className="mt-4 space-y-3">
            <label className="block text-sm font-medium text-gray-700">Bookzi plan
              <select value={commercialForm.planId} onChange={(event) => setCommercialForm((form) => ({ ...form, planId: event.target.value }))} className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2">
                <option value="">No plan assigned</option>
                {plans.filter((plan) => plan.is_active).map((plan) => (
                  <option key={plan.id} value={plan.id}>{plan.plan_name} · catalog {formatMoney(plan.monthly_price, plan.currency)}/month</option>
                ))}
              </select>
            </label>
            <label className="block text-sm font-medium text-gray-700">Commercial status
              <select value={commercialForm.commercialStatus} onChange={(event) => setCommercialForm((form) => ({ ...form, commercialStatus: event.target.value }))} className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2">
                {['NOT_CONFIGURED', 'PILOT', 'TRIAL', 'AGREED', 'COMPLIMENTARY'].map((status) => <option key={status} value={status}>{humanize(status)}</option>)}
              </select>
            </label>
            <div className="grid gap-3 sm:grid-cols-2">
              <DateField label="Trial starts" value={commercialForm.trialStartsOn} onChange={(value) => setCommercialForm((form) => ({ ...form, trialStartsOn: value }))} />
              <DateField label="Trial ends" value={commercialForm.trialEndsOn} onChange={(value) => setCommercialForm((form) => ({ ...form, trialEndsOn: value }))} />
              <label className="block text-sm font-medium text-gray-700">Agreed monthly price (₹)
                <input type="number" min="0" step="0.01" value={commercialForm.agreedMonthlyPrice} onChange={(event) => setCommercialForm((form) => ({ ...form, agreedMonthlyPrice: event.target.value }))} className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2" />
              </label>
              <label className="block text-sm font-medium text-gray-700">Discount (%) 
                <input type="number" min="0" max="100" step="0.01" value={commercialForm.promotionalDiscountPercent} onChange={(event) => setCommercialForm((form) => ({ ...form, promotionalDiscountPercent: event.target.value }))} className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2" />
              </label>
            </div>
            <DateField label="Effective from" value={commercialForm.effectiveFrom} onChange={(value) => setCommercialForm((form) => ({ ...form, effectiveFrom: value }))} />
            <label className="block text-sm font-medium text-gray-700">Reason for this change
              <textarea required minLength={1} maxLength={1000} value={commercialForm.reason} onChange={(event) => setCommercialForm((form) => ({ ...form, reason: event.target.value }))} rows={2} className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2" />
            </label>
            <button disabled={savingCommercial} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
              {savingCommercial ? 'Saving…' : 'Save internal terms'}
            </button>
          </form>
          <button type="button" onClick={onViewAudit} className="mt-4 text-sm font-semibold text-blue-700 hover:text-blue-900">View plan, pricing, trial, and note audit history</button>
          {audit?.items.slice(0, 5).map((event) => (
            <div key={event.id} className="mt-3 border-t border-gray-100 pt-3 text-xs text-gray-600">
              <span className="font-semibold">{humanize(event.action)}</span> · {event.actor} · {formatDateTime(event.occurred_at)}
            </div>
          ))}
        </section>
      </div>
      <section className="rounded-xl border border-gray-200 bg-white p-5">
        <h2 className="font-bold text-gray-900">Data limitations</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-gray-600">
          {detail.dataLimitations.map((limitation) => <li key={limitation}>{limitation}</li>)}
        </ul>
      </section>
    </section>
  );
};

const ClinicDirectory = ({ page, onOpen, onPageChange }: {
  page: ClinicPage;
  onOpen: (clinicId: string) => void;
  onPageChange: (page: number) => void;
}) => (
  <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
    {page.items.length ? (
      <div className="overflow-x-auto">
        <table className="w-full min-w-[1100px] text-left text-sm">
          <thead className="bg-gray-50 text-xs uppercase text-gray-500">
            <tr>
              <th className="px-4 py-3">Clinic</th><th className="px-4 py-3">Registered</th>
              <th className="px-4 py-3">Onboarding</th><th className="px-4 py-3">Activity</th>
              <th className="px-4 py-3">Providers / staff</th><th className="px-4 py-3">Appts · last 30 days</th>
              <th className="px-4 py-3">Plan / trial end</th><th className="px-4 py-3">Last activity</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {page.items.map((clinic) => (
              <tr key={clinic.id} className="hover:bg-blue-50/50">
                <td className="px-4 py-3">
                  <button type="button" onClick={() => onOpen(clinic.id)} className="text-left font-semibold text-blue-700 hover:underline">{clinic.name}</button>
                  <p className="mt-1 max-w-xs truncate text-xs text-gray-500">{clinic.address || clinic.phone || clinic.id}</p>
                </td>
                <td className="px-4 py-3 whitespace-nowrap">{formatDate(clinic.created_at)}</td>
                <td className="px-4 py-3"><StatusPill value={clinic.onboarding_status} /></td>
                <td className="px-4 py-3"><StatusPill value={clinic.activity_status} /></td>
                <td className="px-4 py-3">{clinic.provider_count} / {clinic.active_staff_count}</td>
                <td className="px-4 py-3">{clinic.appointments_in_period}</td>
                <td className="px-4 py-3">
                  <p>{clinic.plan_name}</p>
                  <p className="mt-1 text-xs text-gray-500">{clinic.trial_ends_on ? `Trial ends ${formatDate(clinic.trial_ends_on)}` : 'No trial end recorded'}</p>
                </td>
                <td className="px-4 py-3 whitespace-nowrap text-xs text-gray-600">{formatDateTime(clinic.last_meaningful_activity)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    ) : <EmptyState text="No clinics match these filters." />}
    <div className="flex items-center justify-between border-t border-gray-200 px-4 py-3 text-sm">
      <span className="text-gray-500">Page {page.totalPages ? page.page + 1 : 0} of {page.totalPages}</span>
      <div className="flex gap-2">
        <button type="button" onClick={() => onPageChange(Math.max(0, page.page - 1))} disabled={page.page === 0} className="rounded border border-gray-300 px-3 py-1.5 disabled:opacity-40">Previous</button>
        <button type="button" onClick={() => onPageChange(Math.min(page.totalPages - 1, page.page + 1))} disabled={page.page + 1 >= page.totalPages} className="rounded border border-gray-300 px-3 py-1.5 disabled:opacity-40">Next</button>
      </div>
    </div>
  </div>
);

const AuditSection = ({ clinicId, audit, setAudit }: {
  clinicId?: string;
  audit: AuditPage | null;
  setAudit: (value: AuditPage) => void;
}) => {
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    api.get<AuditPage>('/api/platform/audit', { params: { page, size: 25, clinicId } })
      .then(({ data }) => {
        if (!active) return;
        setAudit(data);
        setError('');
      })
      .catch((requestError: unknown) => {
        if (active) setError(getApiErrorMessage(requestError, 'Could not load audit history.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [page, clinicId, setAudit]);
  return (
    <section className="rounded-xl border border-gray-200 bg-white p-5">
      <div className="flex items-center gap-2"><ClipboardList className="h-5 w-5 text-blue-700" /><h2 className="text-lg font-bold text-gray-900">Append-only platform audit</h2></div>
      {clinicId && <p className="mt-1 text-xs text-gray-500">Filtered to clinic {clinicId}</p>}
      {error && <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}
      {loading && <LoadingState />}
      {audit?.items.length ? (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[700px] text-left text-sm">
            <thead className="border-b text-xs uppercase text-gray-500"><tr><th className="py-2">Time</th><th className="py-2">Actor</th><th className="py-2">Action</th><th className="py-2">Target</th><th className="py-2">Reason</th></tr></thead>
            <tbody className="divide-y">
              {audit.items.map((event) => <tr key={event.id}>
                <td className="py-3 whitespace-nowrap">{formatDateTime(event.occurred_at)}</td>
                <td className="py-3">{event.actor}</td>
                <td className="py-3 font-medium">{humanize(event.action)}</td>
                <td className="py-3">{humanize(event.target_type)}{event.target_id ? ` · ${event.target_id.slice(0, 8)}` : ''}</td>
                <td className="py-3">
                  {event.reason || '—'}
                  {(event.before_state || event.after_state) && (
                    <details className="mt-1">
                      <summary className="cursor-pointer text-xs text-blue-700">Change details</summary>
                      <pre className="mt-2 max-w-lg whitespace-pre-wrap break-words rounded bg-gray-50 p-2 text-[10px]">
                        {formatAuditState(event.before_state, event.after_state)}
                      </pre>
                    </details>
                  )}
                </td>
              </tr>)}
            </tbody>
          </table>
        </div>
      ) : !loading && <EmptyState text="No platform actions are recorded yet." />}
      <div className="mt-4 flex justify-end gap-2">
        <button type="button" onClick={() => setPage((value) => Math.max(0, value - 1))} disabled={page === 0} className="rounded border border-gray-300 px-3 py-1.5 text-sm disabled:opacity-40">Previous</button>
        <button type="button" onClick={() => setPage((value) => value + 1)} disabled={!audit || (page + 1) * 25 >= audit.total} className="rounded border border-gray-300 px-3 py-1.5 text-sm disabled:opacity-40">Next</button>
      </div>
    </section>
  );
};

const TrendChart = ({ trends, valueKey, title, color }: {
  trends: Record<string, number | string>[];
  valueKey: string;
  title: string;
  color: string;
}) => {
  const maxValue = Math.max(1, ...trends.map((row) => Number(row[valueKey] || 0)));
  return (
    <section className="rounded-xl border border-gray-200 bg-white p-5">
      <h3 className="font-bold text-gray-900">{title}</h3>
      <div className="mt-4 flex h-36 items-end gap-1 overflow-x-auto">
        {trends.map((day) => {
          const value = Number(day[valueKey] || 0);
          const height = Math.max(value ? 5 : 2, (value / maxValue) * 100);
          return <div key={String(day.report_date)} title={`${day.report_date}: ${value}`} className={`min-w-2 flex-1 rounded-t ${color}`} style={{ height: `${height}%` }} />;
        })}
      </div>
      <div className="mt-2 flex justify-between text-[10px] text-gray-500">
        <span>{formatDate(String(trends[0]?.report_date || ''))}</span>
        <span>{formatDate(String(trends[trends.length - 1]?.report_date || ''))}</span>
      </div>
    </section>
  );
};

const MetricDefinitions = ({ definitions }: { definitions: Record<string, string> }) => (
  <details className="rounded-xl border border-gray-200 bg-white p-5">
    <summary className="cursor-pointer font-semibold text-gray-800">Metric definitions and limitations</summary>
    <dl className="mt-4 space-y-3">
      {Object.entries(definitions).map(([key, value]) => (
        <div key={key}><dt className="text-sm font-semibold text-gray-800">{humanize(key)}</dt><dd className="mt-1 text-sm text-gray-600">{value}</dd></div>
      ))}
    </dl>
  </details>
);

const DataStat = ({ label, value }: { label: string; value: ReactNode }) => (
  <div className="rounded-lg bg-gray-50 p-3">
    <p className="text-xs text-gray-500">{label}</p>
    <p className="mt-1 break-words text-sm font-semibold text-gray-900">{value}</p>
  </div>
);

const FilterSelect = ({ label, value, onChange, options }: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: string[];
}) => (
  <label className="text-xs font-medium text-gray-600">{label}
    <select value={value} onChange={(event) => onChange(event.target.value)} className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm">
      <option value="">All</option>
      {options.map((option) => <option key={option} value={option}>{humanize(option)}</option>)}
    </select>
  </label>
);

const DateField = ({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) => (
  <label className="block text-sm font-medium text-gray-700">{label}
    <input type="date" value={value} onChange={(event) => onChange(event.target.value)} className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2" />
  </label>
);

const LoadingState = () => (
  <div role="status" className="flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white p-10 text-sm text-gray-600">
    <LoaderCircle className="h-5 w-5 animate-spin" /> Loading platform data…
  </div>
);

const EmptyState = ({ text }: { text: string }) => (
  <div className="p-8 text-center text-sm text-gray-500">{text}</div>
);

const humanize = (value: string) => value.replace(/([a-z])([A-Z])/g, '$1 $2').replaceAll('_', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());

const formatAuditState = (before?: string, after?: string) => {
  const parse = (value?: string) => {
    if (!value) return null;
    try {
      return JSON.parse(value) as unknown;
    } catch {
      return value;
    }
  };
  return JSON.stringify({ before: parse(before), after: parse(after) }, null, 2);
};

export default FounderConsolePage;
