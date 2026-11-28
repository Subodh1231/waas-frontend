import { Navigate, Outlet } from 'react-router-dom';
import { isPlatformAdmin } from '../lib/auth';

interface PlatformAdminRouteProps {
  children?: React.ReactNode;
}

const PlatformAdminRoute: React.FC<PlatformAdminRouteProps> = ({ children }) => {
  if (!isPlatformAdmin()) return <Navigate to="/dashboard" replace />;
  return children ? <>{children}</> : <Outlet />;
};

export default PlatformAdminRoute;
