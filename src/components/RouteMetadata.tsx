import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { applyPageMeta, getPageMeta } from '../lib/seo';

// Keeps title, description, canonical and robots in sync with the active route.
const RouteMetadata = () => {
  const { pathname } = useLocation();

  useEffect(() => {
    applyPageMeta(getPageMeta(pathname));
  }, [pathname]);

  return null;
};

export default RouteMetadata;
