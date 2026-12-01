import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import EmailVerificationModal from '../components/EmailVerificationModal';
import { isAuthenticated } from '../lib/auth';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080';

// Phase 1: Email verification + clinic name only
interface ClinicDetails {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
}

const OnboardingPage = () => {
  const navigate = useNavigate();
  const [error, setError] = useState('');

  useEffect(() => {
    if (isAuthenticated()) {
      navigate('/dashboard', { replace: true });
    }
  }, [navigate]);
  
  // Email verification state
  const [showVerificationModal, setShowVerificationModal] = useState(false);
  const [isSendingOTP, setIsSendingOTP] = useState(false);

  const [data, setData] = useState<ClinicDetails>({
    name: '',
    email: '',
    password: '',
    confirmPassword: ''
  });

  const updateClinic = (clinic: Partial<ClinicDetails>) => {
    setData((prev) => ({ ...prev, ...clinic }));
  };

  // Send verification OTP
  const handleSendOTP = async () => {
    setError('');
    
    // Validate all required fields
    if (!data.name) {
      setError('Please enter clinic name');
      return;
    }
    
    if (!data.email) {
      setError('Please enter email address');
      return;
    }
    
    if (!data.password) {
      setError('Please enter password');
      return;
    }
    
    if (data.password !== data.confirmPassword) {
      setError('Passwords do not match');
      return;
    }
    
    if (data.password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }
    
    setIsSendingOTP(true);
    
    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/send-verification-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: data.email,
          password: data.password,
          formData: {
            email: data.email,
            password: data.password,
            clinic: {
              name: data.name
            }
          }
        })
      });
      
      if (response.ok) {
        setShowVerificationModal(true);
      } else {
        const errorData = await response.json();
        setError(errorData.message || 'Failed to send verification code');
      }
    } catch (err: any) {
      setError(err.message || 'Failed to send verification code');
    } finally {
      setIsSendingOTP(false);
    }
  };
  
  // Email verification creates the account; setup can be completed from the dashboard.
  const handleVerified = () => {
    setShowVerificationModal(false);
    navigate('/dashboard');
  };

  return (
    <main className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Logo/Brand */}
        <div className="text-center mb-8">
          <Link to="/" aria-label="Bookzi home" className="mb-4 inline-flex items-center gap-2">
            <img src="/favicon.svg" alt="" width="44" height="44" className="h-11 w-11" />
            <span className="text-2xl font-bold text-gray-900">Bookzi</span>
          </Link>
          <h1 className="text-2xl font-bold text-gray-900">Create your clinic account</h1>
          <p className="text-gray-600 mt-2">
            Verify your email, then finish setup from your dashboard checklist at your own pace.
          </p>
        </div>

        {/* Registration Card */}
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 sm:p-8">
          {error && (
            <div role="alert" className="alert-error mb-6">
              {error}
            </div>
          )}

          <form
            className="space-y-4"
            noValidate
            onSubmit={(event) => {
              event.preventDefault();
              void handleSendOTP();
            }}
          >
            {/* Clinic Name */}
            <div>
              <label htmlFor="clinic-name" className="field-label">
                Clinic name
              </label>
              <input
                id="clinic-name"
                type="text"
                value={data.name}
                onChange={(e) => updateClinic({ name: e.target.value })}
                placeholder="e.g., Dr. Sharma's Clinic"
                autoComplete="organization"
                required
                className="field-input"
              />
            </div>

            {/* Email */}
            <div>
              <label htmlFor="clinic-email" className="field-label">
                Email address
              </label>
              <input
                id="clinic-email"
                type="email"
                value={data.email}
                onChange={(e) => updateClinic({ email: e.target.value })}
                placeholder="your@email.com"
                autoComplete="email"
                required
                className="field-input"
              />
            </div>

            {/* Password */}
            <div>
              <label htmlFor="clinic-password" className="field-label">
                Password
              </label>
              <input
                id="clinic-password"
                type="password"
                value={data.password}
                onChange={(e) => updateClinic({ password: e.target.value })}
                placeholder="At least 6 characters"
                autoComplete="new-password"
                required
                className="field-input"
              />
            </div>

            {/* Confirm Password */}
            <div>
              <label htmlFor="clinic-confirm-password" className="field-label">
                Confirm password
              </label>
              <input
                id="clinic-confirm-password"
                type="password"
                value={data.confirmPassword}
                onChange={(e) => updateClinic({ confirmPassword: e.target.value })}
                placeholder="Re-enter your password"
                autoComplete="new-password"
                required
                className="field-input"
              />
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isSendingOTP}
              className="btn-primary w-full py-3 text-base"
            >
              {isSendingOTP ? 'Sending code...' : 'Continue'}
            </button>

            <p className="text-xs text-gray-600 text-center">
              We'll email you a verification code. See our{' '}
              <Link to="/terms" className="font-medium text-blue-700 underline underline-offset-2">Terms of Service</Link>{' '}
              and{' '}
              <Link to="/privacy-policy" className="font-medium text-blue-700 underline underline-offset-2">Privacy Policy</Link>.
            </p>
          </form>

          {/* Login Link */}
          <div className="mt-6 text-center">
            <p className="text-sm text-gray-600">
              Already have an account?{' '}
              <Link
                to="/login"
                className="font-semibold text-blue-700 hover:text-blue-900"
              >
                Sign in
              </Link>
            </p>
          </div>
        </div>
      </div>

      {/* Email Verification Modal */}
      <EmailVerificationModal
        isOpen={showVerificationModal}
        onClose={() => setShowVerificationModal(false)}
        email={data.email}
        onVerified={handleVerified}
      />
    </main>
  );
};

export default OnboardingPage;
