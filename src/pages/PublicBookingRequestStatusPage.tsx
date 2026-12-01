import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Loader2 } from 'lucide-react';
import {
  getApiErrorMessage,
  getPatientBookingRequestStatus,
  updatePatientBookingRequestIntent,
  type PatientBookingRequestStatus,
} from '../lib/api';

const formatAppointmentTime = (value: string) =>
  new Intl.DateTimeFormat(undefined, {
    dateStyle: 'long',
    timeStyle: 'short',
  }).format(new Date(value));

const patientStatusLabels: Record<string, { label: string; className: string }> = {
  PENDING: { label: 'Awaiting clinic approval', className: 'badge-warning' },
  APPROVED: { label: 'Confirmed', className: 'badge-success' },
  DECLINED: { label: 'Declined by the clinic', className: 'badge-error' },
  EXPIRED: { label: 'Expired', className: 'badge-neutral' },
  CANCELLED: { label: 'Cancelled', className: 'badge-neutral' },
};

const PublicBookingRequestStatusPage = () => {
  const [token] = useState(() => new URLSearchParams(window.location.hash.slice(1)).get('token') || '');
  const [status, setStatus] = useState<PatientBookingRequestStatus | null>(null);
  const [loading, setLoading] = useState(Boolean(token));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [confirmingCancel, setConfirmingCancel] = useState(false);

  const refresh = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError('');
    try {
      setStatus(await getPatientBookingRequestStatus(token));
    } catch (requestError: unknown) {
      setStatus(null);
      setError(getApiErrorMessage(requestError, 'This private link is invalid or has expired.'));
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const respond = async (intent: 'WILL_ATTEND' | 'CANNOT_ATTEND') => {
    if (!token) return;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      setStatus(await updatePatientBookingRequestIntent(token, intent));
      setConfirmingCancel(false);
      setNotice(intent === 'WILL_ATTEND'
        ? 'Your response has been sent to the clinic.'
        : 'The clinic has been told that you cannot attend.');
    } catch (requestError: unknown) {
      setError(getApiErrorMessage(requestError, 'Could not update your response. Please try again.'));
    } finally {
      setBusy(false);
    }
  };

  const patientStatus = status
    ? patientStatusLabels[status.status] ?? { label: status.status, className: 'badge-neutral' }
    : null;

  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-50 px-4 py-8">
      <section className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-lg sm:p-8">
        <h1 className="text-xl font-bold text-gray-900">Appointment request status</h1>
        {loading ? (
          <div role="status" className="flex items-center gap-3 py-8 text-gray-600">
            <Loader2 className="h-5 w-5 animate-spin text-blue-600" />
            Loading your appointment details...
          </div>
        ) : !token ? (
          <p role="alert" className="mt-4 text-sm text-red-700">
            Open the private link sent by the clinic to view this appointment request.
          </p>
        ) : error && !status ? (
          <div role="alert" className="mt-4 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
            <p>{error}</p>
            <button type="button" onClick={() => void refresh()} className="mt-3 font-semibold underline">
              Try again
            </button>
          </div>
        ) : status && patientStatus ? (
          <>
            <div className="mt-5 rounded-lg border border-gray-200 bg-gray-50 p-4">
              <p className="font-semibold text-gray-900">{status.clinicName}</p>
              <p className="mt-2 text-sm text-gray-700">{status.serviceName} with {status.providerName}</p>
              <p className="mt-1 text-sm text-gray-700">{formatAppointmentTime(status.appointmentStartTime)}</p>
              <p className={`mt-4 inline-flex ${patientStatus.className}`}>
                {patientStatus.label}
              </p>
            </div>
            <p className="mt-4 text-sm text-gray-600">
              {status.status === 'PENDING'
                ? 'This is a request, not a confirmed appointment. The requested time is not reserved until the clinic approves it.'
                : status.status === 'APPROVED'
                  ? 'Your appointment is confirmed. Your response below records your intention only; it does not mark you as physically checked in.'
                  : 'This request is no longer active.'}
            </p>
            {status.patientAttendanceIntent === 'WILL_ATTEND' && (
              <p className="mt-3 flex items-center gap-2 text-sm font-medium text-green-700">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                You told the clinic you plan to attend.
              </p>
            )}
            {status.patientAttendanceIntent === 'CANNOT_ATTEND' && (
              <p className="mt-3 text-sm font-medium text-gray-700">You told the clinic you cannot attend.</p>
            )}
            {notice && <p role="status" className="mt-4 text-sm text-green-700">{notice}</p>}
            {error && <p role="alert" className="mt-4 text-sm text-red-700">{error}</p>}
            {status.canRespond && (
              confirmingCancel ? (
                <div role="alertdialog" aria-labelledby="confirm-cancel-title" className="mt-6 rounded-lg border border-amber-200 bg-amber-50 p-4">
                  <p id="confirm-cancel-title" className="text-sm font-semibold text-amber-950">Tell the clinic you cannot attend?</p>
                  <p className="mt-1 text-sm text-amber-900">This will withdraw your request or cancel the appointment.</p>
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <button type="button" disabled={busy} onClick={() => void respond('CANNOT_ATTEND')} className="btn-danger">
                      {busy ? 'Saving...' : 'Yes, I cannot attend'}
                    </button>
                    <button type="button" disabled={busy} onClick={() => setConfirmingCancel(false)} className="btn-secondary">
                      Keep my appointment
                    </button>
                  </div>
                </div>
              ) : (
                <div className="mt-6 grid gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    disabled={busy || status.patientAttendanceIntent === 'WILL_ATTEND'}
                    onClick={() => void respond('WILL_ATTEND')}
                    className="btn-primary"
                  >
                    {busy ? 'Saving...' : 'I plan to attend'}
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => setConfirmingCancel(true)}
                    className="btn-secondary"
                  >
                    I cannot attend
                  </button>
                </div>
              )
            )}
          </>
        ) : null}
        <footer className="mt-8 border-t pt-4 text-center text-xs text-gray-500">Powered by Bookzi</footer>
      </section>
    </main>
  );
};

export default PublicBookingRequestStatusPage;
