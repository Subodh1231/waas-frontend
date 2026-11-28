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
  const menuItems = [
    ...(!doctor || admin || receptionist ? [{ path: '/dashboard', label: 'Dashboard' }] : []),
    { path: '/appointments', label: 'Appointments' },
    ...(clinicalFeatureEnabled && doctor && !receptionist
      ? [{ path: '/clinical/profile', label: 'Doctor profile' }]
      : []),
    ...(admin || receptionist ? [{ path: '/invoices', label: 'Invoices' }] : []),
    ...(admin || receptionist ? [{ path: '/patients', label: 'Patients' }] : []),
    ...(admin ? [{ path: '/services', label: 'Services' }] : []),
    ...(admin ? [{ path: '/feedback', label: 'Feedback' }] : []),
    ...(admin ? [{ path: '/settings', label: 'Settings' }] : []),
    ...(isPlatformAdmin() ? [{ path: '/platform', label: 'Founder Console' }] : []),
    { path: '/help', label: 'Help' },
  ];

  const handleLogout = () => {
    logout();
  };

  return (
    <aside className="hidden w-60 shrink-0 bg-white border-r border-gray-200 lg:flex lg:flex-col">
      {/* Logo/Brand */}
      <div className="min-h-16 flex items-center gap-3 px-4 border-b border-gray-200">
        <h1 className="text-xl font-bold text-blue-600">Bookzi</h1>
        <ClinicSwitcher />
      </div>

      {/* Navigation Menu */}
      <nav className="flex-1 p-4 space-y-1">
        {menuItems.map((item) => (
          <SidebarItem
            key={item.path}
            to={item.path}
            label={item.label}
            active={location.pathname === item.path
              || (item.path === '/invoices' && location.pathname.startsWith('/invoices/'))
              || (item.path === '/patients' && location.pathname.startsWith('/patients/'))}
          />
        ))}
      </nav>

      {/* Logout Button - Separated at bottom */}
      <div className="p-4 border-t border-gray-200">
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
