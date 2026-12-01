import { useCallback, useEffect, useRef, useState } from 'react';
import { Check, Clock3, X } from 'lucide-react';
import {
  approveBookingRequest,
  declineBookingRequest,
  getApiErrorMessage,
  getBookingRequests,
  type BookingRequestStaffResponse,
  type BookingRequestStatus,
} from '../lib/api';
import { badgeClass, requestStatus } from '../lib/status';
import { useDialogBehavior } from '../hooks/useDialogBehavior';

const requestStatuses: BookingRequestStatus[] = ['PENDING', 'APPROVED', 'DECLINED', 'EXPIRED', 'CANCELLED'];

const formatDateTime = (value: string) =>
  new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));

const timeLeft = (expiresAt: string) => {
  const minutes = Math.floor((new Date(expiresAt).getTime() - Date.now()) / 60000);
  if (minutes < 1) return 'Expires in under a minute';
  if (minutes < 60) return `Expires in ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  return hours < 24 ? `Expires in ${hours} h` : `Expires in ${Math.floor(hours / 24)} days`;
};

const rsvpText: Record<string, string> = {
  WILL_ATTEND: 'Patient plans to attend',
  CANNOT_ATTEND: 'Patient cannot attend',
};

const BookingRequestsPage = () => {
  const [status, setStatus] = useState<BookingRequestStatus>('PENDING');
  const [requests, setRequests] = useState<BookingRequestStaffResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [decliningRequest, setDecliningRequest] = useState<BookingRequestStaffResponse | null>(null);
  const [declineReason, setDeclineReason] = useState('');
  const [declineError, setDeclineError] = useState('');
  const declineDialogRef = useRef<HTMLElement>(null);
  useDialogBehavior(decliningRequest !== null, declineDialogRef, () => {
    if (busyId === null) setDecliningRequest(null);
  });

  const loadRequests = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setRequests(await getBookingRequests(status));
    } catch (requestError: unknown) {
      setError(getApiErrorMessage(requestError, 'Could not load booking requests.'));
    } finally {
      setLoading(false);
    }
  }, [status]);

  useEffect(() => {
    void loadRequests();
  }, [loadRequests]);

  const handleApprove = async (request: BookingRequestStaffResponse) => {
    setBusyId(request.id);
    setError('');
    try {
      await approveBookingRequest(request.id);
      await loadRequests();
    } catch (requestError: unknown) {
      setError(getApiErrorMessage(requestError, 'Could not approve this request. The requested time may no longer be available.'));
    } finally {
      setBusyId(null);
    }
  };

  const handleDecline = async () => {
    if (!decliningRequest) return;
    setBusyId(decliningRequest.id);
    setDeclineError('');
    try {
      await declineBookingRequest(decliningRequest.id, declineReason.trim() || undefined);
      setDecliningRequest(null);
      setDeclineReason('');
      await loadRequests();
    } catch (requestError: unknown) {
      setDeclineError(getApiErrorMessage(requestError, 'Could not decline this request.'));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="h-full overflow-y-auto bg-gray-50 px-4 py-5 pb-24 sm:px-8 sm:py-8 lg:pb-8">
      <header className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">Booking requests</h1>
          <p className="mt-1 text-sm text-gray-600">
            Requests need clinic approval before they become appointments. They do not reserve the requested time.
          </p>
        </div>
        <button type="button" onClick={() => void loadRequests()} disabled={loading} className="btn-secondary">
          Refresh
        </button>
      </header>

      <div className="mb-5 flex gap-2 overflow-x-auto pb-2" role="group" aria-label="Filter requests by status">
        {requestStatuses.map((value) => (
          <button
            key={value}
            type="button"
            onClick={() => setStatus(value)}
            aria-pressed={status === value}
            className={`min-h-11 shrink-0 rounded-lg px-4 py-2 text-sm font-medium ${
              status === value ? 'bg-blue-600 text-white' : 'border border-gray-300 bg-white text-gray-700'
            }`}
          >
            {value === 'PENDING' ? 'Pending' : requestStatus(value).label}
          </button>
        ))}
      </div>

      {error && <p role="alert" className="alert-error mb-4">{error}</p>}

      {loading ? (
        <div role="status" className="rounded-xl bg-white p-8 text-center text-gray-600 shadow-sm">Loading booking requests…</div>
      ) : requests.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-300 bg-white p-8 text-center text-gray-600">
          {status === 'PENDING'
            ? 'No requests are waiting for a decision.'
            : `No ${requestStatus(status).label.toLowerCase()} requests.`}
        </div>
      ) : (
        <div className="space-y-3">
          {requests.map((request) => {
            const expired = request.status === 'PENDING' && new Date(request.expiresAt).getTime() <= Date.now();
            const effective = expired ? 'EXPIRED' : request.status;
            const waiting = request.status === 'PENDING' && !expired;
            const closed = !waiting;
            const rsvp = rsvpText[request.patientAttendanceIntent];
            const decisionWho = request.decidedByName ? ` by ${request.decidedByName}` : '';
            return (
              <article
                key={request.id}
                className={`rounded-xl border bg-white p-4 shadow-sm sm:p-5 ${waiting ? 'border-amber-300' : 'border-gray-200'}`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="text-lg font-semibold text-gray-900">{request.patientName}</h2>
                    <p className="mt-1 text-sm text-gray-700">{request.serviceName} with {request.providerName}</p>
                  </div>
                  <span className={badgeClass(requestStatus(effective).tone)}>{requestStatus(effective).label}</span>
                </div>

                <dl className="mt-3 grid gap-x-6 gap-y-1.5 text-sm text-gray-700 sm:grid-cols-2">
                  <div className="flex items-center gap-1.5">
                    <Clock3 className="h-4 w-4 shrink-0 text-gray-500" aria-hidden="true" />
                    <dt className="sr-only">Requested time</dt>
                    <dd className="font-medium">{formatDateTime(request.requestedStartTime)} · {request.durationMinutes} min</dd>
                  </div>
                  <div>
                    <dt className="sr-only">Phone</dt>
                    <dd><a className="text-blue-700 underline" href={`tel:${request.patientPhone}`}>{request.patientPhone}</a></dd>
                  </div>
                  {request.contactEmail && (
                    <div className="break-all"><dt className="sr-only">Email</dt><dd>{request.contactEmail}</dd></div>
                  )}
                  <div className="text-gray-600"><dt className="sr-only">Received</dt><dd>Received {formatDateTime(request.createdAt)}</dd></div>
                </dl>

                {waiting && (
                  <p className="mt-3 text-sm font-medium text-amber-800">
                    {timeLeft(request.expiresAt)}
                    {rsvp ? ` · ${rsvp}` : ''}
                  </p>
                )}

                {closed && (
                  <div className="mt-3 rounded-lg bg-gray-50 p-3 text-sm text-gray-700">
                    {request.status === 'DECLINED' && (
                      <p>
                        <span className="font-medium">Declined{decisionWho}</span>
                        {request.decisionAt ? ` · ${formatDateTime(request.decisionAt)}` : ''}
                        <span className="block text-gray-600">{request.decisionReason || 'No reason provided.'}</span>
                      </p>
                    )}
                    {request.status === 'APPROVED' && (
                      <p>
                        <span className="font-medium">Approved{decisionWho}</span>
                        {request.decisionAt ? ` · ${formatDateTime(request.decisionAt)}` : ''}
                        {rsvp && <span className="block text-gray-600">{rsvp}</span>}
                      </p>
                    )}
                    {request.status === 'CANCELLED' && (
                      <p>
                        <span className="font-medium">Withdrawn by the patient</span>
                        {request.decisionAt ? ` · ${formatDateTime(request.decisionAt)}` : ''}
                      </p>
                    )}
                    {effective === 'EXPIRED' && <p>No decision was made before the deadline.</p>}
                  </div>
                )}

                {waiting && (
                  <div className="mt-4 flex flex-wrap gap-2 border-t pt-4">
                    <button
                      type="button"
                      onClick={() => void handleApprove(request)}
                      disabled={busyId === request.id}
                      className="btn bg-green-700 text-white hover:bg-green-800"
                    >
                      <Check className="h-4 w-4" aria-hidden="true" />
                      {busyId === request.id ? 'Approving…' : 'Approve'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDecliningRequest(request);
                        setDeclineReason('');
                        setDeclineError('');
                      }}
                      disabled={busyId === request.id}
                      className="btn-secondary"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                      Decline
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {decliningRequest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <section
            ref={declineDialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="decline-title"
            tabIndex={-1}
            className="w-full max-w-md rounded-xl bg-white p-5 shadow-xl"
          >
            <h2 id="decline-title" className="text-lg font-semibold text-gray-900">Decline booking request</h2>
            <p className="mt-2 text-sm text-gray-600">
              The patient will be notified if they provided an email address. A reason is optional.
            </p>
            <label htmlFor="decline-reason" className="field-label mt-4">Reason (optional)</label>
            <textarea
              id="decline-reason"
              maxLength={1000}
              value={declineReason}
              onChange={(event) => setDeclineReason(event.target.value)}
              className="field-input min-h-24"
            />
            {declineError && <p role="alert" className="field-error">{declineError}</p>}
            <div className="mt-4 flex justify-end gap-2">
              <button type="button" onClick={() => setDecliningRequest(null)} disabled={busyId === decliningRequest.id} className="btn-secondary">
                Keep request
              </button>
              <button type="button" onClick={() => void handleDecline()} disabled={busyId === decliningRequest.id} className="btn-danger">
                {busyId === decliningRequest.id ? 'Declining…' : 'Decline request'}
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
};

export default BookingRequestsPage;
