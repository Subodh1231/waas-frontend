import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Circle, Copy, ExternalLink, Loader2, CalendarDays, Plus, Inbox } from 'lucide-react';
import { Link } from 'react-router-dom';
import { format } from 'date-fns';
import { getApiErrorMessage, getBookingRequests, getClinicReadiness, type ClinicReadiness } from '../lib/api';
import api from '../lib/api';
import { hasClinicRole } from '../lib/auth';
import { appointmentStatus, badgeClass } from '../lib/status';

interface DashboardBooking {
  id: string;
  customerName: string;
  serviceName: string;
  dateTime: string;
  status: string;
  appointmentStatus?: string;
  providerName?: string;
}

const effectiveStatus = (booking: DashboardBooking) =>
  (booking.appointmentStatus || booking.status || '').toUpperCase();

const Stat = ({ label, value }: { label: string; value: number }) => (
  <div className="rounded-xl border border-gray-200 bg-white p-4">
    <p className="text-2xl font-bold text-gray-900">{value}</p>
    <p className="text-sm text-gray-600">{label}</p>
  </div>
);

const DashboardPage = () => {
  const isAdmin = hasClinicRole('ADMIN');
  const canCreateAppointments = isAdmin || hasClinicRole('RECEPTIONIST') || hasClinicRole('DOCTOR');
  const [readiness, setReadiness] = useState<ClinicReadiness | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [copyMessage, setCopyMessage] = useState('');
  const [todayBookings, setTodayBookings] = useState<DashboardBooking[]>([]);
  const [todayBookingsLoading, setTodayBookingsLoading] = useState(true);
  const [todayBookingsError, setTodayBookingsError] = useState('');
  const [pendingRequests, setPendingRequests] = useState(0);

  const loadReadiness = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    setError('');
    try {
      setReadiness(await getClinicReadiness());
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, 'We could not load your clinic setup. Please try again.'));
    } finally {
      setLoading(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    if (isAdmin) {
      void loadReadiness();
    } else {
      setLoading(false);
    }
  }, [isAdmin, loadReadiness]);

  useEffect(() => {
    const today = format(new Date(), 'yyyy-MM-dd');
    const loadTodayBookings = async () => {
      try {
        const response = await api.get<{
          status: string;
          bookingsByDate?: Record<string, DashboardBooking[]>;
        }>('/api/bookings/calendar', { params: { startDate: today, endDate: today } });
        if (response.data.status !== 'success') {
          throw new Error('The appointments response was not successful.');
        }
        setTodayBookings(response.data.bookingsByDate?.[today] || []);
      } catch (err: unknown) {
        setTodayBookingsError(getApiErrorMessage(err, 'Could not load today’s appointments.'));
      } finally {
        setTodayBookingsLoading(false);
      }
    };
    void loadTodayBookings();
  }, []);

  // The pending-requests card is only shown when there is something waiting, so a failure simply hides it.
  useEffect(() => {
    let active = true;
    getBookingRequests('PENDING')
      .then((requests) => {
        if (active) setPendingRequests(requests.filter((request) => new Date(request.expiresAt).getTime() > Date.now()).length);
      })
      .catch(() => undefined);
    return () => { active = false; };
  }, []);

  const bookingUrl = readiness?.slug ? `${window.location.origin}/c/${readiness.slug}` : '';

  const copyBookingLink = async () => {
    if (!bookingUrl) return;
    try {
      await navigator.clipboard.writeText(bookingUrl);
      setCopyMessage('Booking link copied.');
    } catch {
      setCopyMessage('Could not copy the booking link. Please copy it from Settings.');
    }
  };

  if (isAdmin && loading) {
    return (
      <div className="flex min-h-64 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" aria-label="Loading clinic setup" />
      </div>
    );
  }

  if (isAdmin && (error || !readiness)) {
    return (
      <main className="h-full overflow-y-auto bg-gray-50 px-4 py-6 pb-24 sm:px-8 sm:py-8 lg:pb-8">
        <h1 className="mb-4 text-2xl font-bold text-gray-900 sm:text-3xl">Dashboard</h1>
        <div role="alert" className="alert-error max-w-2xl p-5">
          <p>{error || 'Clinic setup could not be loaded.'}</p>
          <button type="button" onClick={() => void loadReadiness()} className="btn-danger mt-3">Try again</button>
        </div>
      </main>
    );
  }

  const tasks = [
    { key: 'clinicProfileComplete', label: 'Complete clinic profile', detail: 'Add your phone, address and specialization.', href: '/settings?section=profile' },
    { key: 'doctorConfigured', label: 'Add your first doctor', detail: 'Add the provider patients can book with.', href: '/settings?section=staff' },
    { key: 'serviceConfigured', label: 'Add a service', detail: 'Choose what patients can book.', href: '/services' },
    { key: 'availabilityConfigured', label: 'Set availability', detail: 'Choose when patients can book appointments.', href: '/settings?section=staff' },
  ] as const;
  const progress = readiness?.completedSteps ?? 0;
  const setupIncomplete = isAdmin && readiness != null && !readiness.bookingReady;

  const visibleToday = todayBookings
    .filter((booking) => effectiveStatus(booking) !== 'CANCELLED')
    .sort((a, b) => new Date(a.dateTime).getTime() - new Date(b.dateTime).getTime());
  const countOf = (status: string) => visibleToday.filter((booking) => effectiveStatus(booking) === status).length;

  return (
    <main className="h-full overflow-y-auto bg-gray-50 px-4 py-6 pb-24 sm:px-8 sm:py-8 lg:pb-8">
      <div className="mx-auto max-w-4xl">
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">Dashboard</h1>
            <p className="mt-1 text-sm text-gray-600">{format(new Date(), 'EEEE, d MMMM')}</p>
          </div>
          {canCreateAppointments && (
            <Link to="/appointments?new=1" className="btn-primary">
              <Plus className="h-4 w-4" aria-hidden="true" /> New appointment
            </Link>
          )}
        </div>

        {setupIncomplete && readiness && (
          <section aria-labelledby="setup-title" className="mb-6 rounded-2xl border border-blue-100 bg-white p-5 shadow-sm sm:p-7">
            <p className="text-xs font-semibold uppercase tracking-wide text-blue-700">Finish setup</p>
            <h2 id="setup-title" className="mt-1 text-xl font-bold text-gray-900 sm:text-2xl">
              Get your clinic ready to accept appointments
            </h2>
            <p className="mt-2 text-gray-600">Complete these four essentials in any order. You can use the rest of Bookzi while you set things up.</p>

            <div className="mt-5">
              <div className="mb-2 flex items-center justify-between text-sm font-medium text-gray-700">
                <span>Setup progress</span>
                <span>{progress} of {readiness.totalSteps}</span>
              </div>
              <progress
                className="h-2 w-full accent-blue-600"
                max={readiness.totalSteps}
                value={progress}
                aria-label={`Setup progress: ${progress} of ${readiness.totalSteps} complete`}
              />
            </div>

            <ul className="mt-5 divide-y divide-gray-100" aria-label="Clinic setup checklist">
              {tasks.map((task) => {
                const complete = readiness[task.key];
                return (
                  <li key={task.key} className="flex flex-col items-start gap-3 py-4 sm:flex-row">
                    {complete
                      ? <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-green-600" aria-hidden="true" />
                      : <Circle className="mt-0.5 h-5 w-5 shrink-0 text-gray-400" aria-hidden="true" />}
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-gray-900">
                        {task.label}{complete && <span className="ml-2 text-sm font-medium text-green-700">Completed</span>}
                      </p>
                      <p className="mt-1 text-sm text-gray-600">{task.detail}</p>
                    </div>
                    <Link to={task.href} className="inline-flex min-h-11 items-center rounded-lg px-3 py-2 text-sm font-semibold text-blue-700 hover:bg-blue-50">
                      {complete ? 'Review' : task.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
            <p className="mt-3 text-sm text-gray-600">Usually takes only a few minutes. Reminders and branding are optional.</p>
          </section>
        )}

        {pendingRequests > 0 && (
          <Link
            to="/booking-requests"
            className="mb-6 flex items-center gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 hover:bg-amber-100"
          >
            <Inbox className="h-5 w-5 shrink-0 text-amber-800" aria-hidden="true" />
            <span className="min-w-0 flex-1">
              <span className="block font-semibold text-amber-950">
                {pendingRequests} booking request{pendingRequests === 1 ? '' : 's'} waiting for a decision
              </span>
              <span className="block text-sm text-amber-900">Review them before they expire.</span>
            </span>
            <span className="text-sm font-semibold text-amber-950">Review</span>
          </Link>
        )}

        <section aria-labelledby="today-appointments-title" className="mb-6">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <CalendarDays className="h-5 w-5 text-blue-600" aria-hidden="true" />
              <h2 id="today-appointments-title" className="text-lg font-semibold text-gray-900">Today’s appointments</h2>
            </div>
            <Link to="/appointments" className="inline-flex min-h-11 items-center font-semibold text-blue-700 hover:underline">View schedule</Link>
          </div>

          {!todayBookingsLoading && !todayBookingsError && visibleToday.length > 0 && (
            <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Stat label="Today" value={visibleToday.length} />
              <Stat label="Confirmed" value={countOf('CONFIRMED')} />
              <Stat label="Checked in" value={countOf('CHECKED_IN')} />
              <Stat label="Completed" value={countOf('COMPLETED')} />
            </div>
          )}

          <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm sm:p-5">
            {todayBookingsLoading ? (
              <p className="text-sm text-gray-600">Loading today’s schedule…</p>
            ) : todayBookingsError ? (
              <p role="alert" className="alert-error">{todayBookingsError}</p>
            ) : visibleToday.length === 0 ? (
              <div className="py-6 text-center">
                <p className="font-medium text-gray-900">No appointments today</p>
                <p className="mt-1 text-sm text-gray-600">New bookings will appear here as they come in.</p>
                {canCreateAppointments && (
                  <Link to="/appointments?new=1" className="btn-secondary mt-4">New appointment</Link>
                )}
              </div>
            ) : (
              <ul className="divide-y divide-gray-100">
                {visibleToday.map((booking) => {
                  const status = appointmentStatus(effectiveStatus(booking));
                  return (
                    <li key={booking.id} className="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0">
                        <p className="truncate font-medium text-gray-900">{booking.customerName || 'Patient'}</p>
                        <p className="text-sm text-gray-600">{booking.serviceName}{booking.providerName ? ` · ${booking.providerName}` : ''}</p>
                      </div>
                      <div className="flex items-center gap-2 text-sm">
                        <span className="font-semibold text-gray-900">{new Date(booking.dateTime).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}</span>
                        <span className={badgeClass(status.tone)}>{status.label}</span>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </section>

        {isAdmin && readiness?.bookingReady && bookingUrl && (
          <section aria-labelledby="booking-link-title" className="rounded-xl border border-gray-200 bg-white p-4">
            <h2 id="booking-link-title" className="text-sm font-semibold text-gray-900">Your booking page is live</h2>
            <p className="mt-1 break-all text-sm text-gray-600">{bookingUrl}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" onClick={() => void copyBookingLink()} className="btn-secondary">
                <Copy className="h-4 w-4" aria-hidden="true" /> Copy booking link
              </button>
              <a href={bookingUrl} target="_blank" rel="noreferrer" className="btn-secondary">
                Make a test booking <ExternalLink className="h-4 w-4" aria-hidden="true" />
              </a>
              <Link to="/settings?section=booking-page" className="btn-secondary">Booking page &amp; QR code</Link>
            </div>
            {copyMessage && <p role="status" className="mt-3 text-sm text-green-800">{copyMessage}</p>}
          </section>
        )}

        {!isAdmin && (
          <p className="text-sm text-gray-600">
            Clinic profile and online booking setup are managed by a clinic administrator.
          </p>
        )}
      </div>
    </main>
  );
};

export default DashboardPage;
