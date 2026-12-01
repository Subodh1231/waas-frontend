export interface PageMeta {
  title: string;
  description?: string;
  // Public, indexable pages get a canonical URL; everything else is kept out of search results.
  indexable: boolean;
  canonicalPath?: string;
}

const SITE_URL = 'https://bookzi.in';
const DEFAULT_TITLE = 'Bookzi | Digital Front Desk for Clinics';
const DEFAULT_DESCRIPTION =
  'Bookzi helps independent clinics manage appointments, patient visits, prescriptions and billing in one simple place, with an online booking page patients can use from a link or QR code.';

const exactRoutes: Record<string, PageMeta> = {
  '/': {
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
    indexable: true,
    canonicalPath: '/',
  },
  '/help': {
    title: 'Help Center | Bookzi',
    description: 'Short, task-based guides for setting up your clinic, sharing your booking page and managing daily appointments in Bookzi.',
    indexable: true,
    canonicalPath: '/help',
  },
  '/help/getting-started': {
    title: 'Getting started with Bookzi | Bookzi Help',
    description: 'Set up your clinic profile, doctors, services and availability so patients can book online.',
    indexable: true,
    canonicalPath: '/help/getting-started',
  },
  '/help/receptionist': {
    title: 'Receptionist guide | Bookzi Help',
    description: 'How receptionists find patients, create appointments and manage the day in Bookzi.',
    indexable: true,
    canonicalPath: '/help/receptionist',
  },
  '/help/patient-booking': {
    title: 'Patient booking page and QR code | Bookzi Help',
    description: 'Share your clinic booking link or QR code and understand what patients see when they book.',
    indexable: true,
    canonicalPath: '/help/patient-booking',
  },
  '/help/appointments': {
    title: 'Managing appointments | Bookzi Help',
    description: 'View, create, update and cancel appointments in Bookzi.',
    indexable: true,
    canonicalPath: '/help/appointments',
  },
  '/help/invoices': {
    title: 'Invoices and document branding | Bookzi Help',
    description: 'Create invoices and receipts, and add your clinic logo, seal and billing signature.',
    indexable: true,
    canonicalPath: '/help/invoices',
  },
  '/privacy-policy': {
    title: 'Privacy Policy | Bookzi',
    description: 'How Bookzi handles clinic and patient information.',
    indexable: true,
    canonicalPath: '/privacy-policy',
  },
  '/terms': {
    title: 'Terms of Service | Bookzi',
    description: 'The terms that apply to using Bookzi.',
    indexable: true,
    canonicalPath: '/terms',
  },
  '/login': { title: 'Sign in | Bookzi', indexable: false },
  '/onboarding': { title: 'Create your clinic account | Bookzi', indexable: false },
  '/reset-password': { title: 'Reset password | Bookzi', indexable: false },
  '/accept-invitation': { title: 'Accept invitation | Bookzi', indexable: false },
};

const prefixRoutes: Array<{ prefix: string; meta: PageMeta }> = [
  { prefix: '/c/', meta: { title: 'Book an appointment | Bookzi', indexable: false } },
  { prefix: '/r', meta: { title: 'Appointment request | Bookzi', indexable: false } },
  { prefix: '/f/', meta: { title: 'Share your feedback | Bookzi', indexable: false } },
];

const knownPrivatePrefixes = [
  '/dashboard', '/patients', '/services', '/appointments', '/booking-requests', '/booking-insights',
  '/clinical', '/invoices', '/feedback', '/settings', '/platform', '/setup', '/chats',
];

export const getPageMeta = (pathname: string): PageMeta => {
  const normalized = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
  const exact = exactRoutes[normalized];
  if (exact) return exact;
  const prefixed = prefixRoutes.find(({ prefix }) =>
    prefix.endsWith('/') ? normalized.startsWith(prefix) : normalized === prefix);
  if (prefixed) return prefixed.meta;
  if (knownPrivatePrefixes.some((prefix) => normalized === prefix || normalized.startsWith(`${prefix}/`))) {
    return { title: 'Bookzi', indexable: false };
  }
  return { title: 'Page not found | Bookzi', indexable: false };
};

const upsertMeta = (selector: string, create: () => HTMLElement, apply: (element: HTMLElement) => void) => {
  let element = document.head.querySelector<HTMLElement>(selector);
  if (!element) {
    element = create();
    document.head.appendChild(element);
  }
  apply(element);
};

const metaTag = (attribute: 'name' | 'property', key: string, content: string) => {
  upsertMeta(
    `meta[${attribute}="${key}"]`,
    () => {
      const element = document.createElement('meta');
      element.setAttribute(attribute, key);
      return element;
    },
    (element) => element.setAttribute('content', content),
  );
};

export const applyPageMeta = (meta: PageMeta) => {
  const description = meta.description ?? DEFAULT_DESCRIPTION;
  const url = meta.canonicalPath ? `${SITE_URL}${meta.canonicalPath === '/' ? '/' : meta.canonicalPath}` : null;

  document.title = meta.title;
  metaTag('name', 'description', description);
  metaTag('name', 'robots', meta.indexable ? 'index, follow' : 'noindex, nofollow');
  metaTag('property', 'og:title', meta.title);
  metaTag('property', 'og:description', description);
  metaTag('name', 'twitter:title', meta.title);
  metaTag('name', 'twitter:description', description);

  const existingCanonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (url) {
    metaTag('property', 'og:url', url);
    metaTag('name', 'twitter:url', url);
    if (existingCanonical) {
      existingCanonical.href = url;
    } else {
      const link = document.createElement('link');
      link.rel = 'canonical';
      link.href = url;
      document.head.appendChild(link);
    }
  } else if (existingCanonical) {
    existingCanonical.remove();
  }
};
