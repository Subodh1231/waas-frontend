import { useLocation } from 'react-router-dom';
import SidebarItem from './SidebarItem';
import { hasClinicRole, isPlatformAdmin, logout } from '../lib/auth';
import ClinicSwitcher from './ClinicSwitcher';
import { clinicalFeatureEnabled } from '../lib/clinical';

const Sidebar = () => {
  const location = useLocation();

  const admin = hasClinicRole('ADMIN');
  const receptionist = hasClinicRole('RECEPTIONIST');
  const doctor = hasClinicRole('DOCTOR');
  type Item = { path: string; label: string };
  const group = (label: string, items: Item[]) => ({ label, items });
  const groups = [
    group('Daily work', [
      ...(!doctor || admin || receptionist ? [{ path: '/dashboard', label: 'Dashboard' }] : []),
      { path: '/appointments', label: 'Appointments' },
      ...(admin || receptionist || doctor ? [{ path: '/booking-requests', label: 'Booking requests' }] : []),
      ...(admin || receptionist ? [{ path: '/patients', label: 'Patients' }] : []),
      ...(clinicalFeatureEnabled && doctor && !receptionist
        ? [{ path: '/clinical/profile', label: 'Doctor profile' }]
        : []),
    ]),
    group('Billing and reports', [
      ...(admin || receptionist ? [{ path: '/invoices', label: 'Invoices' }] : []),
      ...(admin || receptionist ? [{ path: '/booking-insights', label: 'Booking insights' }] : []),
      ...(admin ? [{ path: '/feedback', label: 'Feedback' }] : []),
    ]),
    group('Clinic setup', [
      ...(admin ? [{ path: '/services', label: 'Services' }] : []),
      ...(admin ? [{ path: '/settings', label: 'Settings' }] : []),
    ]),
    group('', [
      ...(isPlatformAdmin() ? [{ path: '/platform', label: 'Founder console' }] : []),
      { path: '/help', label: 'Help' },
    ]),
  ].filter((entry) => entry.items.length > 0);

  const handleLogout = () => {
    logout();
  };

  return (
    <aside className="hidden h-full min-h-0 w-60 shrink-0 border-r border-gray-200 bg-white lg:flex lg:flex-col">
      {/* Logo/Brand */}
      <div className="min-h-16 shrink-0 flex items-center gap-3 px-4 border-b border-gray-200">
        <span className="text-xl font-bold text-blue-600">Bookzi</span>
        <ClinicSwitcher />
      </div>

      {/* Navigation Menu: scrolls on short screens so Logout stays visible */}
      <nav aria-label="Main" className="min-h-0 flex-1 overflow-y-auto p-4">
        {groups.map((entry, index) => (
          <div key={entry.label || index} className={index > 0 ? 'mt-4' : ''}>
            {entry.label && (
              <p className="mb-1 px-4 text-xs font-semibold uppercase tracking-wide text-gray-500">{entry.label}</p>
            )}
            <div className="space-y-1">
              {entry.items.map((item) => (
                <SidebarItem
                  key={item.path}
                  to={item.path}
                  label={item.label}
                  active={location.pathname === item.path
                    || (item.path === '/invoices' && location.pathname.startsWith('/invoices/'))
                    || (item.path === '/patients' && location.pathname.startsWith('/patients/'))}
                />
              ))}
            </div>
          </div>
        ))}
      </nav>

      {/* Logout Button - Separated at bottom */}
      <div className="shrink-0 p-4 border-t border-gray-200">
        <SidebarItem
          label="Logout"
          to=""
          active={false}
          onClick={handleLogout}
        />
      </div>
    </aside>
  );
};

export default Sidebar;
