import { useRef, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { login } from '../lib/auth';
import { useDialogBehavior } from '../hooks/useDialogBehavior';

const LoginPage = () => {
  const navigate = useNavigate();
  const resetDialogRef = useRef<HTMLDivElement>(null);
  
  // Form state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [forgotPasswordEmail, setForgotPasswordEmail] = useState('');
  const [forgotPasswordSuccess, setForgotPasswordSuccess] = useState(false);
  const [forgotPasswordLoading, setForgotPasswordLoading] = useState(false);
  const [forgotPasswordError, setForgotPasswordError] = useState('');

  const closeForgotPassword = () => {
    setShowForgotPassword(false);
    setForgotPasswordSuccess(false);
    setForgotPasswordEmail('');
    setForgotPasswordError('');
  };

  useDialogBehavior(showForgotPassword, resetDialogRef, () => {
    if (!forgotPasswordLoading) closeForgotPassword();
  });

  const handleForgotPassword = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!forgotPasswordEmail) {
      setForgotPasswordError('Please enter your email address');
      return;
    }

    setForgotPasswordLoading(true);
    setForgotPasswordError('');

    try {
      const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080';
      const response = await fetch(`${API_BASE_URL}/api/auth/forgot-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: forgotPasswordEmail }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || 'Failed to send reset link');
      }
      setForgotPasswordSuccess(true);
    } catch (err: unknown) {
      setForgotPasswordError(err instanceof Error && err.message ? err.message : 'Failed to send reset link');
    } finally {
      setForgotPasswordLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Reset error
    setError('');
    
    // Validation
    if (!email || !password) {
      setError('Please enter both email and password');
      return;
    }
    
    setLoading(true);
    
    try {
      // Call login function from auth.ts
      const session = await login(email, password);
      
      // Success - navigate to dashboard
      if (session.platformAdmin) {
        navigate('/platform');
        return;
      }
      const roles = session.memberships?.find((membership) => membership.tenantId === session.tenantId)?.roles || [];
      const doctorOnly = roles.includes('DOCTOR') && !roles.includes('ADMIN') && !roles.includes('RECEPTIONIST');
      navigate(doctorOnly ? '/appointments' : '/dashboard');
    } catch (err: any) {
      // Failure - show error
      const errorMessage = err.response?.data?.message || err.message || 'Login failed. Please try again.';
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen flex items-center justify-center bg-gray-50 px-4 py-8">
      <div className="w-full max-w-md">
        <Link to="/" className="mb-6 flex items-center justify-center gap-2" aria-label="Bookzi home">
          <img src="/favicon.svg" alt="" width="36" height="36" className="h-9 w-9" />
          <span className="text-2xl font-bold text-gray-900">Bookzi</span>
        </Link>
        {/* Login Card */}
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 sm:p-8">
          {/* Header */}
          <div className="text-center mb-8">
            <h1 className="text-2xl font-bold text-gray-900 mb-2">
              Sign in to your clinic
            </h1>
            <p className="text-gray-600">
              Welcome back. Enter your details to continue.
            </p>
          </div>

          {/* Login Form */}
          <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            {/* Email Input */}
            <div>
              <label htmlFor="email" className="field-label">
                Email
              </label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="your@email.com"
                autoComplete="email"
                className="field-input"
                disabled={loading}
                aria-invalid={error ? true : undefined}
              />
            </div>

            {/* Password Input */}
            <div>
              <label htmlFor="password" className="field-label">
                Password
              </label>
              <input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                autoComplete="current-password"
                className="field-input"
                disabled={loading}
                aria-invalid={error ? true : undefined}
              />
            </div>

            {/* Forgot Password Link */}
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setShowForgotPassword(true)}
                className="min-h-11 px-1 text-sm font-medium text-blue-700 hover:text-blue-900"
                disabled={loading}
              >
                Forgot password?
              </button>
            </div>

            {/* Error Message */}
            {error && (
              <div role="alert" className="alert-error">
                {error}
              </div>
            )}

            {/* Login Button */}
            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full py-3 text-base"
            >
              {loading ? (
                <span className="flex items-center justify-center">
                  <svg 
                    className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" 
                    xmlns="http://www.w3.org/2000/svg" 
                    fill="none" 
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <circle 
                      className="opacity-25" 
                      cx="12" 
                      cy="12" 
                      r="10" 
                      stroke="currentColor" 
                      strokeWidth="4"
                    />
                    <path 
                      className="opacity-75" 
                      fill="currentColor" 
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    />
                  </svg>
                  Signing in...
                </span>
              ) : (
                'Sign in'
              )}
            </button>
          </form>

          {/* Sign Up Link */}
          <div className="mt-6 text-center">
            <p className="text-gray-600 text-sm">
              New to Bookzi?{' '}
              <Link
                to="/onboarding"
                className="font-semibold text-blue-700 hover:text-blue-900"
              >
                Create a clinic account
              </Link>
            </p>
          </div>
        </div>

        {/* Footer Text */}
        <p className="text-center text-gray-600 text-sm mt-6">
          Your clinic's digital front desk
        </p>
      </div>

      {/* Forgot Password Modal */}
      {showForgotPassword && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 px-4">
          <div
            ref={resetDialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="reset-dialog-title"
            tabIndex={-1}
            className="bg-white rounded-xl shadow-xl max-w-md w-full p-6"
          >
            <div className="flex justify-between items-center mb-4">
              <h2 id="reset-dialog-title" className="text-xl font-bold text-gray-900">Reset password</h2>
              <button
                type="button"
                onClick={closeForgotPassword}
                aria-label="Close reset password dialog"
                className="flex h-11 w-11 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 hover:text-gray-700"
              >
                <span aria-hidden="true">✕</span>
              </button>
            </div>

            {!forgotPasswordSuccess ? (
              <form onSubmit={handleForgotPassword} noValidate>
                <p className="text-gray-600 mb-4">
                  Enter your email address and we'll send you instructions to reset your password.
                </p>
                <div className="mb-4">
                  <label htmlFor="forgot-email" className="field-label">
                    Email address
                  </label>
                  <input
                    id="forgot-email"
                    type="email"
                    value={forgotPasswordEmail}
                    onChange={(e) => setForgotPasswordEmail(e.target.value)}
                    placeholder="your@email.com"
                    autoComplete="email"
                    className="field-input"
                  />
                </div>
                {/* Error Message */}
                {forgotPasswordError && (
                  <div role="alert" className="alert-error mb-4">
                    {forgotPasswordError}
                  </div>
                )}
                
                <div className="flex gap-3">
                  <button
                    type="submit"
                    disabled={forgotPasswordLoading}
                    className="btn-primary flex-1"
                  >
                    {forgotPasswordLoading ? 'Sending...' : 'Send reset link'}
                  </button>
                  <button
                    type="button"
                    onClick={closeForgotPassword}
                    disabled={forgotPasswordLoading}
                    className="btn-secondary flex-1"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            ) : (
              <>
                <div role="status" className="alert-success mb-4">
                  <p className="font-medium mb-1">
                    Reset link sent
                  </p>
                  <p className="text-sm">
                    If an account exists with <strong>{forgotPasswordEmail}</strong>, you will receive a password reset link shortly.
                  </p>
                </div>
                <p className="text-gray-600 mb-4 text-sm">
                  Please check your email and click the reset link to create a new password.
                  If you don't see the email within a few minutes, check your spam folder.
                </p>
                <p className="text-xs text-gray-500 mb-4">
                  The reset link will expire in 1 hour for security reasons.
                </p>
                <button
                  type="button"
                  onClick={closeForgotPassword}
                  className="btn-primary w-full"
                >
                  Close
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </main>
  );
};

export default LoginPage;
