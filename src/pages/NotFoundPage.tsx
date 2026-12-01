import { Link } from 'react-router-dom';
import { isAuthenticated } from '../lib/auth';

const NotFoundPage = () => (
  <main className="flex min-h-screen items-center justify-center bg-gray-50 px-4 py-12">
    <section className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-8 text-center shadow-sm">
      <p className="text-sm font-semibold text-blue-700">Error 404</p>
      <h1 className="mt-2 text-2xl font-bold text-gray-900">We couldn't find that page</h1>
      <p className="mt-3 text-sm leading-6 text-gray-600">
        The link may be incorrect or the page may have moved. If you were trying to book with a clinic,
        use the booking link or QR code the clinic shared with you.
      </p>
      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
        <Link to={isAuthenticated() ? '/dashboard' : '/'} className="btn-primary">
          {isAuthenticated() ? 'Go to dashboard' : 'Go to Bookzi home'}
        </Link>
        <Link to="/help" className="btn-secondary">Visit Help Center</Link>
      </div>
    </section>
  </main>
);

export default NotFoundPage;
