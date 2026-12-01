import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import ProtectedRoute from './routes/ProtectedRoute';
import DashboardLayout from './layouts/DashboardLayout';
import LoadingSpinner from './components/LoadingSpinner';
import ClinicRoleRoute from './routes/ClinicRoleRoute';
import ClinicalFeatureRoute from './routes/ClinicalFeatureRoute';
import PlatformAdminRoute from './routes/PlatformAdminRoute';
import RouteMetadata from './components/RouteMetadata';

// Lazy load pages for code splitting
const LandingPage = lazy(() => import('./pages/LandingPage'));
const LoginPage = lazy(() => import('./pages/LoginPage'));
const OnboardingPage = lazy(() => import('./pages/OnboardingPage'));
const ResetPasswordPage = lazy(() => import('./pages/ResetPasswordPage'));
const PrivacyPolicyPage = lazy(() => import('./pages/PrivacyPolicyPage'));
const TermsPage = lazy(() => import('./pages/TermsPage'));
const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const PatientsPage = lazy(() => import('./pages/PatientsPage'));
const PatientDetailPage = lazy(() => import('./pages/PatientDetailPage'));
const ServicesPage = lazy(() => import('./pages/ServicesPage'));
const AppointmentsPage = lazy(() => import('./pages/AppointmentsPage'));
const InvoicesPage = lazy(() => import('./pages/InvoicesPage'));
const FeedbackPage = lazy(() => import('./pages/FeedbackPage'));
const SettingsPage = lazy(() => import('./pages/SettingsPage'));
const WhatsAppCallbackPage = lazy(() => import('./pages/WhatsAppCallbackPage'));
const PublicClinicPage = lazy(() => import('./pages/PublicClinicPage'));
const PublicBookingRequestStatusPage = lazy(() => import('./pages/PublicBookingRequestStatusPage'));
const BookingRequestsPage = lazy(() => import('./pages/BookingRequestsPage'));
const BookingInsightsPage = lazy(() => import('./pages/BookingInsightsPage'));
const PublicFeedbackPage = lazy(() => import('./pages/PublicFeedbackPage'));
const HelpCenterPage = lazy(() => import('./pages/HelpCenterPage'));
const HelpGettingStartedPage = lazy(() => import('./pages/HelpGettingStartedPage'));
const HelpReceptionistPage = lazy(() => import('./pages/HelpReceptionistPage'));
const HelpPatientBookingPage = lazy(() => import('./pages/HelpPatientBookingPage'));
const HelpAppointmentsPage = lazy(() => import('./pages/HelpAppointmentsPage'));
const HelpDocumentBrandingPage = lazy(() => import('./pages/HelpDocumentBrandingPage'));
const AcceptInvitationPage = lazy(() => import('./pages/AcceptInvitationPage'));
const ClinicalVisitPage = lazy(() => import('./pages/ClinicalVisitPage'));
const DoctorProfessionalProfilePage = lazy(() => import('./pages/DoctorProfessionalProfilePage'));
const FounderConsolePage = lazy(() => import('./pages/FounderConsolePage'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));

function App() {
  return (
    <BrowserRouter>
      <RouteMetadata />
      <Suspense fallback={<LoadingSpinner />}>
        <Routes>
          {/* Public routes */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/onboarding" element={<OnboardingPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
          <Route path="/accept-invitation" element={<AcceptInvitationPage />} />
          <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
          <Route path="/terms" element={<TermsPage />} />
          <Route path="/help" element={<HelpCenterPage />} />
          <Route path="/help/getting-started" element={<HelpGettingStartedPage />} />
          <Route path="/help/receptionist" element={<HelpReceptionistPage />} />
          <Route path="/help/patient-booking" element={<HelpPatientBookingPage />} />
          <Route path="/help/appointments" element={<HelpAppointmentsPage />} />
          <Route path="/help/invoices" element={<HelpDocumentBrandingPage />} />

          {/* Public patient booking page - bookzi.in/c/{slug} */}
          <Route path="/c/:slug" element={<PublicClinicPage />} />
          <Route path="/r" element={<PublicBookingRequestStatusPage />} />
          <Route path="/f/:token" element={<PublicFeedbackPage />} />

          <Route
            path="/platform"
            element={<PlatformAdminRoute><FounderConsolePage /></PlatformAdminRoute>}
          />
          <Route
            path="/platform/clinics/:clinicId"
            element={<PlatformAdminRoute><FounderConsolePage /></PlatformAdminRoute>}
          />

          {/* Keep old setup links working without forcing the sequential wizard. */}
          <Route element={<ProtectedRoute />}>
            <Route path="/setup" element={<Navigate to="/dashboard" replace />} />
            <Route path="/settings/whatsapp/callback" element={<WhatsAppCallbackPage />} />
          </Route>

          {/* Protected routes with Dashboard Layout */}
          <Route element={<ProtectedRoute />}>
            <Route path="/chats" element={<Navigate to="/dashboard" replace />} />
            <Route element={<DashboardLayout />}>
              <Route path="/dashboard" element={<ClinicRoleRoute roles={['ADMIN', 'RECEPTIONIST']}><DashboardPage /></ClinicRoleRoute>} />
              <Route path="/patients" element={<ClinicRoleRoute roles={['ADMIN', 'RECEPTIONIST']}><PatientsPage /></ClinicRoleRoute>} />
              <Route path="/patients/:patientId" element={<ClinicRoleRoute roles={['ADMIN', 'RECEPTIONIST']}><PatientDetailPage /></ClinicRoleRoute>} />
              <Route path="/services" element={<ClinicRoleRoute roles={['ADMIN']}><ServicesPage /></ClinicRoleRoute>} />
              <Route path="/appointments" element={<AppointmentsPage />} />
              <Route path="/booking-requests" element={<ClinicRoleRoute roles={['ADMIN', 'RECEPTIONIST', 'DOCTOR']}><BookingRequestsPage /></ClinicRoleRoute>} />
              <Route path="/booking-insights" element={<ClinicRoleRoute roles={['ADMIN', 'RECEPTIONIST']}><BookingInsightsPage /></ClinicRoleRoute>} />
              <Route path="/clinical/visits/:visitId" element={<ClinicalFeatureRoute><ClinicalVisitPage /></ClinicalFeatureRoute>} />
              <Route path="/clinical/profile" element={<ClinicalFeatureRoute><DoctorProfessionalProfilePage /></ClinicalFeatureRoute>} />
              <Route path="/invoices" element={<ClinicRoleRoute roles={['ADMIN', 'RECEPTIONIST']}><InvoicesPage /></ClinicRoleRoute>} />
              <Route path="/invoices/:invoiceId" element={<ClinicRoleRoute roles={['ADMIN', 'RECEPTIONIST']}><InvoicesPage /></ClinicRoleRoute>} />
              <Route path="/feedback" element={<ClinicRoleRoute roles={['ADMIN']}><FeedbackPage /></ClinicRoleRoute>} />
              <Route path="/settings" element={<ClinicRoleRoute roles={['ADMIN']}><SettingsPage /></ClinicRoleRoute>} />
            </Route>
          </Route>

          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}

export default App;
