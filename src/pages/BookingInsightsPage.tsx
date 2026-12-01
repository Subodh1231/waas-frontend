import { useCallback, useEffect, useState } from 'react';
import { format, subDays } from 'date-fns';
import { getApiErrorMessage, getBookingReliabilityMetrics, type BookingReliabilityMetrics } from '../lib/api';

const today = () => format(new Date(), 'yyyy-MM-dd');

export const formatDecisionTime = (minutes: number | null) => {
  if (minutes == null) return 'No decisions yet';
  if (minutes < 0.1) return 'Under 1 minute';
  if (minutes < 1) return `${Math.round(minutes * 60)} seconds`;
  if (minutes < 60) return `${Math.round(minutes)} min`;
  if (minutes < 60 * 24) return `${(minutes / 60).toFixed(1)} hours`;
  return `${(minutes / (60 * 24)).toFixed(1)} days`;
};

const percent = (value: number | null) => (value == null ? '–' : `${value.toFixed(1)}%`);

const MetricCard = ({ label, value, detail }: { label: string; value: string | number; detail?: string }) => (
  <article className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
    <h3 className="text-sm font-medium text-gray-600">{label}</h3>
    <p className="mt-2 text-2xl font-bold text-gray-900">{value}</p>
    {detail && <p className="mt-1 text-xs leading-5 text-gray-600">{detail}</p>}
  </article>
);

const BookingInsightsPage = () => {
  const [from, setFrom] = useState(format(subDays(new Date(), 29), 'yyyy-MM-dd'));
  const [to, setTo] = useState(today());
  const [metrics, setMetrics] = useState<BookingReliabilityMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadMetrics = useCallback(async () => {
    if (!from || !to || from > to) {
      setMetrics(null);
      setError('Choose a valid date range.');
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      setMetrics(await getBookingReliabilityMetrics(from, to));
    } catch (requestError: unknown) {
      setMetrics(null);
      setError(getApiErrorMessage(requestError, 'Could not load booking insights.'));
    } finally {
      setLoading(false);
    }
  }, [from, to]);

  useEffect(() => {
    void loadMetrics();
  }, [loadMetrics]);

  const hasActivity = metrics != null && (metrics.totalAppointments > 0 || metrics.totalRequests > 0);

  return (
    <div className="h-full overflow-y-auto bg-gray-50 px-4 py-5 pb-24 sm:px-8 sm:py-8 lg:pb-8">
      <header className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">Booking insights</h1>
        <p className="mt-1 text-sm text-gray-600">How appointments and attendance are going for the selected dates.</p>
      </header>

      <section aria-label="Date range" className="mb-6 rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label htmlFor="insights-from" className="field-label">From</label>
            <input id="insights-from" type="date" value={from} max={to || undefined} onChange={(event) => setFrom(event.target.value)} className="field-input" />
          </div>
          <div>
            <label htmlFor="insights-to" className="field-label">To</label>
            <input id="insights-to" type="date" value={to} min={from || undefined} onChange={(event) => setTo(event.target.value)} className="field-input" />
          </div>
          <button type="button" onClick={() => void loadMetrics()} disabled={loading} className="btn-primary">
            {loading ? 'Loading…' : 'Refresh'}
          </button>
        </div>
        <p className="mt-3 text-xs text-gray-600">Dates use your clinic's time zone, and the end date is included.</p>
      </section>

      {error && <p role="alert" className="alert-error mb-4">{error}</p>}
      {loading ? (
        <div role="status" className="rounded-xl bg-white p-8 text-center text-gray-600 shadow-sm">Loading booking insights…</div>
      ) : metrics && !hasActivity ? (
        <div className="rounded-xl border border-dashed border-gray-300 bg-white p-8 text-center">
          <h2 className="text-lg font-semibold text-gray-900">No bookings in this period</h2>
          <p className="mt-1 text-sm text-gray-600">Try a wider date range. Insights appear here once appointments are booked.</p>
        </div>
      ) : metrics && (
        <>
          <section aria-labelledby="appointments-heading" className="mb-8">
            <h2 id="appointments-heading" className="text-lg font-semibold text-gray-900">Appointments and attendance</h2>
            <p className="mb-3 mt-1 text-sm text-gray-600">Appointments that start within the selected dates.</p>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <MetricCard label="Appointments" value={metrics.totalAppointments} detail="All appointments in this period, whatever their status." />
              <MetricCard label="Attendance rate" value={percent(metrics.attendanceRatePercent)} detail={metrics.attendanceRatePercent == null
                ? 'Shown once an appointment is checked in, completed or marked no-show.'
                : 'Checked in or completed, out of checked in, completed and no-show.'} />
              <MetricCard label="No-shows" value={metrics.noShowAppointments} detail="Marked no-show by clinic staff." />
              <MetricCard label="Completed" value={metrics.completedAppointments} detail="Visits marked complete." />
              <MetricCard label="Checked in" value={metrics.checkedInAppointments} detail="Arrived and not yet completed." />
              <MetricCard label="Confirmed" value={metrics.confirmedAppointments} detail="Booked and not yet checked in, completed, no-show or cancelled." />
            </div>
          </section>

          <section aria-labelledby="cancellations-heading" className="mb-8">
            <h2 id="cancellations-heading" className="text-lg font-semibold text-gray-900">Cancellations</h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              <MetricCard label="Cancelled appointments" value={metrics.cancelledAppointments} detail="Appointments in this period that are now cancelled." />
              <MetricCard label="Cancelled by patients" value={metrics.patientCancelledAppointments} detail="Patient cancellations recorded in this period." />
              <MetricCard label="Cancelled by clinic" value={metrics.clinicCancelledAppointments} detail="Clinic cancellations recorded in this period." />
            </div>
          </section>

          <section aria-labelledby="requests-heading" className="mb-6">
            <h2 id="requests-heading" className="text-lg font-semibold text-gray-900">Approval requests</h2>
            {metrics.totalRequests === 0 ? (
              <p className="mt-1 text-sm text-gray-600">No approval requests were made in this period.</p>
            ) : (
              <>
                <p className="mb-3 mt-1 text-sm text-gray-600">
                  {metrics.totalRequests} request{metrics.totalRequests === 1 ? '' : 's'} created in this period, grouped by what happened to each.
                </p>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  <MetricCard label="Approved" value={metrics.approvedRequests} detail={metrics.approvedLaterCancelled > 0
                    ? `Includes ${metrics.approvedLaterCancelled} later cancelled by the patient.`
                    : 'Turned into confirmed appointments.'} />
                  <MetricCard label="Declined" value={metrics.declinedRequests} detail="Declined by clinic staff." />
                  <MetricCard label="Expired" value={metrics.expiredRequests} detail="No decision before the deadline." />
                  <MetricCard label="Withdrawn" value={metrics.withdrawnRequests} detail="Withdrawn by the patient before a decision." />
                  <MetricCard label="Still waiting" value={metrics.pendingRequests} detail="Awaiting a decision." />
                  <MetricCard label="Approval rate" value={percent(metrics.approvalRatePercent)} detail="Approved, out of approved, declined and expired. Withdrawn requests are left out." />
                  <MetricCard label="Average decision time" value={formatDecisionTime(metrics.averageDecisionMinutes)} detail="From request to the approve or decline decision." />
                </div>
              </>
            )}
          </section>
        </>
      )}
    </div>
  );
};

export default BookingInsightsPage;
