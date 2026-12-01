import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CalendarDays,
  Check,
  ClipboardList,
  FileText,
  QrCode,
  Stethoscope,
  UserCog,
  Users,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';

const SUPPORT_EMAIL = 'admin@bookzi.in';

const benefits = [
  {
    icon: ClipboardList,
    title: 'Everything in one workspace',
    text: 'Appointments, patient information, consultation records and billing stay connected instead of living in separate notebooks and spreadsheets.',
  },
  {
    icon: UserCog,
    title: 'A smoother clinic day',
    text: 'Receptionists, doctors and admins sign in with their own accounts and see the tools that match their role.',
  },
  {
    icon: QrCode,
    title: 'Convenient booking for patients',
    text: 'Share a clinic-specific booking link or QR code. Patients book from their phone browser; no app to install.',
  },
];

const workflow = [
  { title: 'Set up your clinic', text: 'Create an account, verify your email, then follow the dashboard checklist for your profile, doctors, services and availability.' },
  { title: 'Share your booking page', text: 'Copy your clinic link, or download its QR code or a printable poster from Settings.' },
  { title: 'Run the front desk', text: 'Online bookings and appointments for calls and walk-ins appear in one calendar and list.' },
  { title: 'See the patient', text: 'Doctors review patient history, record consultation notes and prepare prescriptions.' },
  { title: 'Bill and follow up', text: 'Create invoices or receipts, print, save or email them, and request patient feedback.' },
];

const capabilityGroups = [
  {
    icon: CalendarDays,
    title: 'Appointments and booking',
    items: [
      'Booking page with a shareable link, QR code and printable poster',
      'Online, phone and walk-in appointments in one calendar',
      'Doctor schedules, services and conflict-checked time slots',
    ],
  },
  {
    icon: Users,
    title: 'Patients and clinical visits',
    items: [
      'Search patients and see their appointment history',
      'Consultation notes and prescriptions for doctors with a completed profile',
      'Prescription PDFs to review, print or download',
    ],
  },
  {
    icon: FileText,
    title: 'Billing and communication',
    items: [
      'Invoices and receipts with your logo, seal and billing signature',
      'Print, save as PDF or email',
      'Confirmation and reminder emails, plus post-visit feedback requests',
    ],
  },
  {
    icon: UserCog,
    title: 'Team and access',
    items: [
      'Separate Admin, Receptionist and Doctor roles',
      'Invite team members by email',
      'Each clinic’s data stays separate from other clinics',
    ],
  },
];

const faqs = [
  { question: 'Does a patient need to install an app?', answer: 'No. Patients open your clinic booking page in a web browser from the link or QR code.' },
  { question: 'What if a patient calls instead of booking online?', answer: 'Your receptionist can create the appointment in Bookzi. Online, phone and walk-in appointments are managed in the same schedule.' },
  { question: 'Do I need to finish everything at signup?', answer: 'No. Create and verify your account, then complete the dashboard checklist at your own pace. Online booking opens up once your doctors, services and availability are set.' },
  { question: 'Does Bookzi send emails to patients?', answer: 'Clinics can enable confirmation emails and optional 24-hour and 2-hour reminder emails. Emails are sent when the patient provides an email address. Bookzi does not send WhatsApp or SMS messages.' },
  { question: 'How do prescriptions work?', answer: 'Doctors who complete their professional profile can record consultation notes and prepare prescriptions. Doctors and clinics remain responsible for clinical content and for meeting their professional and legal requirements. Bookzi does not provide medical advice.' },
  { question: 'Can I create invoices and take payments?', answer: 'You can create invoices and receipts, record how a patient paid, and print, save or email them. Bookzi does not collect payments online and does not calculate GST or issue GST tax invoices.' },
  { question: 'Who can see patient information?', answer: 'Only signed-in members of your clinic, based on their role. Clinical records are limited to authorised clinic users.' },
  { question: 'What does it cost?', answer: `Create an account to get started. For questions about pricing or pilot terms, email ${SUPPORT_EMAIL}.` },
];

const HeroPreview = () => (
  <div
    className="relative mx-auto w-full max-w-xl rounded-2xl border border-gray-200 bg-white p-4 shadow-xl sm:p-5"
    role="img"
    aria-label="Illustration of the Bookzi appointment schedule and clinic booking page, using sample data"
  >
    <div className="flex items-center justify-between gap-3 border-b border-gray-100 pb-3">
      <p className="text-sm font-semibold text-gray-900">Today's schedule</p>
      <span className="badge-neutral">Illustration · sample data</span>
    </div>
    <ul className="mt-3 divide-y divide-gray-100 text-sm" aria-hidden="true">
      {[
        { time: '10:00', name: 'Sample patient A', detail: 'New consultation · Dr. Rao', status: 'Confirmed', tone: 'badge-info' },
        { time: '10:30', name: 'Sample patient B', detail: 'Follow-up · Dr. Rao', status: 'Checked in', tone: 'badge-warning' },
        { time: '11:00', name: 'Sample patient C', detail: 'Consultation · Dr. Iyer', status: 'Completed', tone: 'badge-success' },
      ].map((row) => (
        <li key={row.time} className="flex items-center gap-3 py-3">
          <span className="w-12 shrink-0 font-semibold text-gray-700">{row.time}</span>
          <span className="min-w-0 flex-1">
            <span className="block truncate font-medium text-gray-900">{row.name}</span>
            <span className="block truncate text-xs text-gray-500">{row.detail}</span>
          </span>
          <span className={row.tone}>{row.status}</span>
        </li>
      ))}
    </ul>
    <div className="mt-3 flex items-center gap-4 rounded-xl bg-blue-50 p-3" aria-hidden="true">
      <div className="shrink-0 rounded-lg bg-white p-2">
        <QRCodeSVG value="https://bookzi.in/c/your-clinic" size={72} level="M" />
      </div>
      <div className="min-w-0 text-sm">
        <p className="font-semibold text-gray-900">Patient booking page</p>
        <p className="truncate text-xs text-blue-700">bookzi.in/c/your-clinic</p>
        <p className="mt-1 text-xs text-gray-600">Example link and QR; not a live clinic.</p>
      </div>
    </div>
  </div>
);

const LandingPage = () => (
  <div className="min-h-screen w-full overflow-x-hidden bg-white text-gray-900">
    <a href="#main" className="skip-link">Skip to main content</a>

    <header className="sticky top-0 z-30 border-b border-gray-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-8">
        <Link to="/" className="flex items-center gap-2" aria-label="Bookzi home">
          <img src="/favicon.svg" alt="" width="32" height="32" className="h-8 w-8" />
          <span className="text-xl font-bold text-gray-900">Bookzi</span>
        </Link>
        <nav aria-label="Primary" className="flex items-center gap-1 sm:gap-2">
          <a href="#features" className="hidden rounded-lg px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 md:inline-flex">Features</a>
          <a href="#how-it-works" className="hidden rounded-lg px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 md:inline-flex">How it works</a>
          <Link to="/help" className="hidden rounded-lg px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 sm:inline-flex">Help</Link>
          <Link to="/login" className="inline-flex min-h-11 items-center rounded-lg px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100">Sign in</Link>
          <Link to="/onboarding" className="btn-primary">Get Started</Link>
        </nav>
      </div>
    </header>

    <main id="main">
      <section className="bg-gradient-to-b from-blue-50 to-white px-4 py-12 sm:px-8 sm:py-20">
        <div className="mx-auto grid max-w-7xl items-center gap-10 lg:grid-cols-2 lg:gap-14">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-blue-700">Digital Front Desk for Clinics</p>
            <h1 className="mt-3 text-4xl font-bold leading-tight tracking-tight text-gray-900 sm:text-5xl">
              Run your clinic, from bookings to prescriptions.
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-8 text-gray-600">
              Manage appointments, patient visits, prescriptions and billing in one simple place. Give patients an easy way to book online, and give your team a clearer way to work.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link to="/onboarding" className="btn-primary px-7 py-3 text-base">Get Started</Link>
              <a href="#how-it-works" className="btn-secondary px-7 py-3 text-base">
                See How It Works <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>
            <p className="mt-4 text-sm text-gray-600">No app for patients. Set up at your own pace.</p>
          </div>
          <HeroPreview />
        </div>
      </section>

      <section className="px-4 py-14 sm:px-8 sm:py-20" aria-labelledby="benefits-heading">
        <div className="mx-auto max-w-7xl">
          <h2 id="benefits-heading" className="max-w-2xl text-2xl font-bold text-gray-900 sm:text-3xl">
            Built around how an independent clinic actually works
          </h2>
          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {benefits.map(({ icon: Icon, title, text }) => (
              <article key={title} className="rounded-xl border border-gray-200 bg-white p-6">
                <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <h3 className="mt-4 text-lg font-semibold text-gray-900">{title}</h3>
                <p className="mt-2 leading-7 text-gray-600">{text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="how-it-works" className="scroll-mt-20 bg-gray-50 px-4 py-14 sm:px-8 sm:py-20" aria-labelledby="workflow-heading">
        <div className="mx-auto max-w-7xl">
          <h2 id="workflow-heading" className="text-3xl font-bold text-gray-900">How it works</h2>
          <p className="mt-3 max-w-2xl text-gray-600">From first setup to a finished visit, in one connected flow.</p>
          <ol className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {workflow.map(({ title, text }, index) => (
              <li key={title} className="rounded-xl border border-gray-200 bg-white p-5">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-600 text-sm font-bold text-white" aria-hidden="true">{index + 1}</span>
                <h3 className="mt-3 font-semibold text-gray-900">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-gray-600">{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section id="features" className="scroll-mt-20 px-4 py-14 sm:px-8 sm:py-20" aria-labelledby="features-heading">
        <div className="mx-auto max-w-7xl">
          <h2 id="features-heading" className="text-3xl font-bold text-gray-900">What you can do with Bookzi today</h2>
          <div className="mt-8 grid gap-5 md:grid-cols-2">
            {capabilityGroups.map(({ icon: Icon, title, items }) => (
              <article key={title} className="rounded-xl border border-gray-200 bg-white p-6">
                <div className="flex items-center gap-3">
                  <Icon className="h-5 w-5 text-blue-700" aria-hidden="true" />
                  <h3 className="text-lg font-semibold text-gray-900">{title}</h3>
                </div>
                <ul className="mt-4 space-y-2.5">
                  {items.map((item) => (
                    <li key={item} className="flex items-start gap-2.5 text-sm leading-6 text-gray-700">
                      <Check className="mt-1 h-4 w-4 shrink-0 text-green-600" aria-hidden="true" />
                      {item}
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="faq" className="scroll-mt-20 bg-gray-50 px-4 py-14 sm:px-8 sm:py-20" aria-labelledby="faq-heading">
        <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-[1fr_1.6fr]">
          <div>
            <h2 id="faq-heading" className="text-3xl font-bold text-gray-900">Clear answers before you start</h2>
            <p className="mt-3 text-gray-600">
              Questions? Email{' '}
              <a href={`mailto:${SUPPORT_EMAIL}`} className="font-medium text-blue-700 underline underline-offset-2">{SUPPORT_EMAIL}</a>{' '}
              or visit the <Link to="/help" className="font-medium text-blue-700 underline underline-offset-2">Help Center</Link>.
            </p>
            <div className="mt-6 rounded-xl border border-gray-200 bg-white p-5">
              <h3 className="flex items-center gap-2 font-semibold text-gray-900">
                <Stethoscope className="h-4 w-4 text-blue-700" aria-hidden="true" /> Questions about limits?
              </h3>
              <p className="mt-2 text-sm text-gray-700">
                Bookzi does not collect payments online, send WhatsApp or SMS messages, or calculate GST. The answers on the right explain each limit.
              </p>
            </div>
          </div>
          <div className="divide-y divide-gray-200 rounded-xl border border-gray-200 bg-white px-5">
            {faqs.map(({ question, answer }) => (
              <details key={question} className="group py-4">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded font-semibold text-gray-900 marker:hidden">
                  {question}
                  <span aria-hidden="true" className="text-xl text-blue-700 transition-transform group-open:rotate-45">+</span>
                </summary>
                <p className="mt-3 text-sm leading-7 text-gray-600">{answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="px-4 py-14 sm:px-8 sm:py-20" aria-labelledby="cta-heading">
        <div className="mx-auto max-w-4xl rounded-2xl bg-blue-700 px-6 py-10 text-center text-white sm:px-12">
          <h2 id="cta-heading" className="text-3xl font-bold">Bring bookings, visits and billing together</h2>
          <p className="mx-auto mt-3 max-w-2xl text-blue-50">
            Create your clinic account, work through the setup checklist, and share your booking page when you're ready.
          </p>
          <Link to="/onboarding" className="mt-7 inline-flex min-h-11 items-center justify-center rounded-lg bg-white px-8 py-3 text-base font-semibold text-blue-700 hover:bg-blue-50">
            Get Started
          </Link>
        </div>
      </section>
    </main>

    <footer className="border-t border-gray-200 bg-white px-4 py-8 sm:px-8">
      <div className="mx-auto flex max-w-7xl flex-col gap-4 text-sm text-gray-600 md:flex-row md:items-center md:justify-between">
        <p>© {new Date().getFullYear()} Bookzi. All rights reserved.</p>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-5 gap-y-1">
          <Link to="/help" className="inline-flex min-h-11 items-center hover:text-gray-900">Help</Link>
          <Link to="/privacy-policy" className="inline-flex min-h-11 items-center hover:text-gray-900">Privacy Policy</Link>
          <Link to="/terms" className="inline-flex min-h-11 items-center hover:text-gray-900">Terms of Service</Link>
          <Link to="/login" className="inline-flex min-h-11 items-center hover:text-gray-900">Sign in</Link>
          <a href={`mailto:${SUPPORT_EMAIL}`} className="inline-flex min-h-11 items-center hover:text-gray-900">{SUPPORT_EMAIL}</a>
        </nav>
      </div>
    </footer>
  </div>
);

export default LandingPage;
