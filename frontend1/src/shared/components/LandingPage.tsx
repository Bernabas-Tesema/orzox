import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  Building2,
  BriefcaseBusiness,
  CheckCircle2,
  ChevronDown,
  Clock,
  Globe,
  GraduationCap,
  Headphones,
  HeartPulse,
  Languages,
  Landmark,
  Mail,
  MapPin,
  PhoneCall,
  Plane,
  Scale,
  Send,
  ShieldCheck,
  Siren,
  Stethoscope,
  Video,
  Users,
} from 'lucide-react';

interface LandingPageProps {
  onLogin: () => void;
}

type LandingTab = 'home' | 'services' | 'languages' | 'how' | 'contact';

const services = [
  {
    icon: HeartPulse,
    title: 'Healthcare & Clinics',
    text: 'Clear patient–doctor communication in Ethiopian hospitals, health centers, and maternal clinics.',
    details: 'Triage, emergency room, maternity wards, pharmacy counseling, and outpatient consultations.',
  },
  {
    icon: Scale,
    title: 'Courts & Legal Aid',
    text: 'Accurate interpretation for federal and regional courts, woreda desks, and legal proceedings.',
    details: 'Hearings, witness statements, mediation, notary offices, and public defender consultations.',
  },
  {
    icon: BriefcaseBusiness,
    title: 'Public & Kebele Services',
    text: 'Serve citizens across municipal offices, kebele/woreda desks, and civil registration.',
    details: 'Vital records, citizen support windows, social protection, and local administration.',
  },
  {
    icon: GraduationCap,
    title: 'Education & Universities',
    text: 'Support Ethiopian universities, schools, parent–teacher conferences, and academic advising.',
    details: 'Admissions, student health, inclusive education, and campus administration.',
  },
  {
    icon: Plane,
    title: 'Immigration & Refugee Desks',
    text: 'Compassionate, accurate communication for border desks, IDPs, and humanitarian protection.',
    details: 'Registration interviews, protection screening, family tracing, and camp clinics.',
  },
  {
    icon: Landmark,
    title: 'Banking & Microfinance',
    text: 'Clear financial guidance at Ethiopian banks, SACCOs, and rural microfinance branches.',
    details: 'Account opening, loan agreements, mobile money onboarding, and customer care.',
  },
  {
    icon: Siren,
    title: 'Emergency & Ambulance',
    text: 'Instant dispatch for urgent medical calls, 911/ambulance coordination, and crisis response.',
    details: 'Priority routing with under-minute connection for critical emergency requests.',
  },
  {
    icon: Stethoscope,
    title: 'Telemedicine & Rural Health',
    text: 'Bridge specialist doctors in Addis Ababa with regional health posts over low-bandwidth audio.',
    details: 'Remote consultations, maternal follow-ups, and community health worker support.',
  },
];

const steps = [
  {
    title: 'Select Ethiopian languages',
    text: 'Pick the speaker’s language (such as Afaan Oromoo, Amharic, Tigrinya, Somali, Sidama, or Wolaytta) and staff language.',
  },
  {
    title: 'Send your request',
    text: 'Choose your Ethiopian service desk and audio or video preference in seconds.',
  },
  {
    title: 'Connect with a local interpreter',
    text: 'Speak live over low-bandwidth audio or HD video optimized for Ethiopian networks.',
  },
];

const ethiopianLanguages = [
  { name: 'Amharic', native: 'አማርኛ', region: 'Federal / Nationwide', speakers: 'Working language across federal & regional institutions' },
  { name: 'Afaan Oromoo', native: 'Oromiffa', region: 'Oromia & Addis Ababa', speakers: 'Healthcare, courts, education & public service desks' },
  { name: 'Tigrinya', native: 'ትግርኛ', region: 'Tigray & Northern Desks', speakers: 'Hospitals, legal aid & community services' },
  { name: 'Somali', native: 'Af-Soomaali', region: 'Somali Region & Dire Dawa', speakers: 'Clinics, humanitarian & cross-border desks' },
  { name: 'Sidama', native: 'Sidaamu Afoo', region: 'Sidama Region', speakers: 'Hawassa & regional hospitals, schools & offices' },
  { name: 'Wolaytta', native: 'Wolayttatto', region: 'South Ethiopia', speakers: 'Regional clinics, courts & community outreach' },
  { name: 'English', native: 'English', region: 'Institutional & Medical', speakers: 'Referral hospitals, NGOs & international partners' },
  { name: 'Arabic', native: 'العربية', region: 'Regional & Diplomatic', speakers: 'Travel, diplomatic & humanitarian support' },
];

const ethiopianCities = [
  'Addis Ababa',
  'Adama',
  'Hawassa',
  'Bahir Dar',
  'Mekelle',
  'Dire Dawa',
  'Jimma',
  'Gondar',
];

const questions = [
  {
    q: 'Which Ethiopian languages are supported on ORZO?',
    a: 'ORZO supports Amharic (አማርኛ), Afaan Oromoo, Tigrinya (ትግርኛ), Af-Soomaali, Sidaamu Afoo, Wolayttatto, English, and Arabic — with dialect escalation when needed.',
  },
  {
    q: 'Does it work on slower mobile networks in Ethiopia?',
    a: 'Yes. ORZO includes a low-bandwidth audio mode and lightweight live sessions designed for hospitals, health centers, and field desks across Ethiopia.',
  },
  {
    q: 'What if a patient speaks an unrecognized local dialect?',
    a: 'Select "Uncertain / Other Dialect" on the request form. ORZO Support and coordinators help identify the language without guessing.',
  },
  {
    q: 'Who uses the ORZO Ethiopia platform?',
    a: 'Ethiopian referral hospitals, clinics, courts, kebele/woreda offices, NGOs, and certified Ethiopian interpreters.',
  },
];

export const LandingPage: React.FC<LandingPageProps> = ({ onLogin }) => {
  const [activeTab, setActiveTab] = useState<LandingTab>('home');
  const [openQuestion, setOpenQuestion] = useState<number | null>(0);
  const [showAllLanguages, setShowAllLanguages] = useState(false);

  // Contact form state
  const [contactName, setContactName] = useState('');
  const [contactOrg, setContactOrg] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactTopic, setContactTopic] = useState('Hospital / Health Center Onboarding');
  const [contactMessage, setContactMessage] = useState('');
  const [contactSent, setContactSent] = useState(false);

  const visibleLanguages = showAllLanguages ? ethiopianLanguages : ethiopianLanguages.slice(0, 4);

  const navItems: Array<{ id: LandingTab; label: string }> = [
    { id: 'home', label: 'Home' },
    { id: 'services', label: 'Services' },
    { id: 'languages', label: 'Ethiopian Languages' },
    { id: 'how', label: 'How It Works' },
    { id: 'contact', label: 'Contact' },
  ];

  const handleSelectTab = (tab: LandingTab) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setContactSent(true);
    setContactName('');
    setContactOrg('');
    setContactEmail('');
    setContactMessage('');
  };

  return (
    <div className="min-h-screen flex flex-col overflow-x-hidden bg-[#F8FAFC] text-[#111827]">
      {/* Subtle Ethiopian tricolor top ribbon */}
      <div className="h-1.5 w-full bg-gradient-to-r from-emerald-600 via-amber-400 to-red-600" />

      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-xl">
        <div className="mx-auto flex h-20 max-w-[1380px] items-center justify-between px-5 lg:px-8">
          <button
            type="button"
            onClick={() => handleSelectTab('home')}
            className="flex items-center gap-3 text-left cursor-pointer"
          >
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-[#0d3b9e] to-[#059669] text-white shadow-lg shadow-emerald-900/15">
              <Languages className="h-6 w-6" />
            </div>
            <div>
              <span className="block text-xl font-black tracking-tight text-[#111827]">
                ORZO <span className="text-emerald-700">Ethiopia</span>
              </span>
              <span className="block text-[9px] font-bold uppercase tracking-[0.2em] text-slate-500">
                Addis Ababa · Nationwide Language Access
              </span>
            </div>
          </button>

          <nav className="hidden items-center gap-2 text-sm font-bold text-slate-600 lg:flex">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectTab(item.id)}
                className={`px-3.5 py-2 rounded-xl transition-colors cursor-pointer ${
                  activeTab === item.id
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'text-slate-600 hover:text-emerald-700 hover:bg-slate-50'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onLogin}
              className="hidden rounded-xl border border-emerald-600/40 px-4 py-2.5 text-sm font-bold text-emerald-800 hover:bg-emerald-50 sm:block cursor-pointer"
            >
              Staff &amp; Desk Login
            </button>
            <button
              type="button"
              onClick={onLogin}
              className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#0d3b9e] via-[#0e7490] to-[#059669] px-4 py-2.5 text-sm font-bold text-white shadow-lg shadow-blue-900/15 hover:-translate-y-0.5 transition cursor-pointer"
            >
              Request Interpreter <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Mobile menu strip */}
        <div className="flex lg:hidden items-center gap-1.5 overflow-x-auto border-t border-slate-100 px-4 py-2 bg-white">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelectTab(item.id)}
              className={`shrink-0 px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                activeTab === item.id
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-100 text-slate-600'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </header>

      <main className="flex-1">
        {/* HOME PAGE */}
        {activeTab === 'home' && (
          <>
            <section className="relative overflow-hidden">
              <div className="mx-auto grid min-h-[580px] max-w-[1380px] items-center gap-8 px-5 py-12 lg:grid-cols-[52%_48%] lg:px-8">
                <motion.div
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.45 }}
                  className="relative z-10 max-w-3xl"
                >
                  <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm font-bold text-emerald-800">
                    <MapPin className="h-4 w-4 text-emerald-600" /> Built for Ethiopia · Serving All Regions
                  </div>
                  <h1 className="text-3xl font-black leading-[1.12] tracking-[-0.03em] text-[#0f172a] sm:text-4xl lg:text-[3.1rem]">
                    Every Ethiopian voice
                    <span className="block">
                      understood <span className="bg-gradient-to-r from-emerald-700 via-teal-600 to-blue-700 bg-clip-text text-transparent">clearly</span>
                    </span>
                  </h1>
                  <p className="mt-5 max-w-xl text-base sm:text-lg leading-7 text-slate-600">
                    Real-time Amharic, Afaan Oromoo, Tigrinya, Somali, Sidama, and Wolaytta interpretation for Ethiopian hospitals, courts, public offices, and humanitarian teams.
                  </p>
                  <div className="mt-7 flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={onLogin}
                      className="flex h-13 items-center gap-3 rounded-2xl bg-gradient-to-r from-[#0d3b9e] via-[#0e7490] to-[#059669] px-7 text-sm sm:text-base font-bold text-white shadow-xl shadow-blue-900/20 hover:-translate-y-1 transition cursor-pointer"
                    >
                      Request an Interpreter <ArrowRight className="h-5 w-5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSelectTab('services')}
                      className="flex h-13 items-center gap-3 rounded-2xl border-2 border-slate-200 bg-white px-7 text-sm sm:text-base font-bold text-slate-800 hover:border-emerald-500 transition cursor-pointer"
                    >
                      Explore Services
                    </button>
                  </div>
                  <div className="mt-7 flex flex-wrap gap-x-6 gap-y-3 text-sm font-bold text-slate-600">
                    <span className="flex items-center gap-2"><ShieldCheck className="h-5 w-5 text-emerald-600" /> Ethiopian healthcare &amp; court ready</span>
                    <span className="flex items-center gap-2"><Users className="h-5 w-5 text-blue-600" /> Certified local interpreters</span>
                    <span className="flex items-center gap-2"><Video className="h-5 w-5 text-amber-500" /> Low-bandwidth audio &amp; video</span>
                  </div>
                  <div className="mt-6 flex flex-wrap items-center gap-2">
                    {ethiopianCities.map((city) => (
                      <span key={city} className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-600">
                        {city}
                      </span>
                    ))}
                  </div>
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.5 }}
                  className="relative min-h-[400px] self-center lg:min-h-[480px]"
                >
                  <div className="absolute inset-4 rounded-[3rem] bg-[radial-gradient(circle_at_70%_30%,#d1fae5,transparent_45%),linear-gradient(145deg,#eff6ff,#fefce8)] border border-emerald-100" />
                  <img
                    src="/ethiopia-hero.jpg"
                    alt="Ethiopian interpreter on ORZO platform"
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).src = '/welcome-illustration.png';
                    }}
                    className="relative z-10 mx-auto h-[390px] lg:h-[470px] w-full rounded-[2.5rem] object-cover object-top shadow-2xl"
                  />
                  <motion.div
                    animate={{ y: [0, -6, 0] }}
                    transition={{ duration: 3.5, repeat: Infinity, ease: 'easeInOut' }}
                    className="absolute right-4 top-8 z-20 rounded-2xl border border-emerald-200 bg-white/95 px-4 py-3 shadow-xl backdrop-blur"
                  >
                    <p className="text-[11px] font-black uppercase tracking-wider text-emerald-700">Addis Ababa Hub</p>
                    <p className="mt-0.5 text-sm font-bold text-slate-900">አማርኛ ↔ Afaan Oromoo ↔ ትግርኛ</p>
                  </motion.div>
                </motion.div>
              </div>
            </section>

            <section className="mx-auto max-w-[1380px] px-5 pb-16 lg:px-8">
              <div className="mb-6 flex items-center justify-between">
                <div>
                  <p className="text-xs font-black uppercase tracking-[0.2em] text-emerald-700">Ethiopian Sector Coverage</p>
                  <h2 className="mt-1 text-2xl font-black text-slate-900">Services across Ethiopia</h2>
                </div>
                <button
                  type="button"
                  onClick={() => handleSelectTab('services')}
                  className="inline-flex items-center gap-1.5 text-sm font-bold text-emerald-700 hover:text-emerald-900 cursor-pointer"
                >
                  View all {services.length} services <ArrowRight className="w-4 h-4" />
                </button>
              </div>
              <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
                {services.slice(0, 4).map((service) => (
                  <article key={service.title} className="group relative overflow-hidden rounded-3xl border border-slate-200/90 bg-white p-6 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:border-emerald-400 hover:shadow-xl hover:shadow-emerald-100/60">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100 transition-colors group-hover:bg-emerald-600 group-hover:text-white">
                      <service.icon className="h-6 w-6" />
                    </div>
                    <h3 className="mt-5 text-lg font-black text-slate-900">{service.title}</h3>
                    <p className="mt-2 min-h-12 text-sm leading-6 text-slate-500">{service.text}</p>
                    <button type="button" onClick={onLogin} className="mt-4 flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 text-emerald-700 transition-colors group-hover:border-emerald-600 group-hover:bg-emerald-600 group-hover:text-white cursor-pointer" aria-label={`Request ${service.title}`}>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </article>
                ))}
              </div>
            </section>

            <section className="mx-auto grid max-w-[1380px] gap-5 px-5 pb-16 lg:grid-cols-[1fr_360px] lg:px-8">
              <div className="rounded-[1.75rem] border border-slate-200 bg-white p-7 shadow-sm">
                <p className="text-sm font-black uppercase tracking-[0.18em] text-emerald-700">Ethiopian language coverage</p>
                <h2 className="mt-2 text-2xl font-black">Supported languages across Ethiopia</h2>
                <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {visibleLanguages.map((language) => (
                    <div key={language.name} className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
                      <p className="text-sm font-black text-slate-900">{language.name}</p>
                      <p className="text-xs font-semibold text-emerald-700">{language.native}</p>
                      <p className="mt-1 text-[11px] text-slate-500">{language.region}</p>
                    </div>
                  ))}
                </div>
                <button type="button" onClick={() => setShowAllLanguages((value) => !value)} className="mt-5 text-sm font-bold text-emerald-700 hover:text-emerald-900 cursor-pointer">
                  {showAllLanguages ? 'Show fewer' : 'View all Ethiopian languages'}
                </button>
              </div>

              <aside className="rounded-[1.75rem] bg-gradient-to-br from-amber-400 to-amber-500 p-7 text-[#111827]">
                <ShieldCheck className="h-8 w-8" />
                <h2 className="mt-5 text-2xl font-black">Need dialect help?</h2>
                <p className="mt-2 text-sm font-medium leading-6">Contact our Addis Ababa coordination desk or sign in for urgent Ethiopian dialect support.</p>
                <button type="button" onClick={() => handleSelectTab('contact')} className="mt-6 h-11 rounded-xl bg-[#111827] px-5 text-sm font-bold text-white cursor-pointer hover:bg-slate-800">
                  Contact Us
                </button>
              </aside>
            </section>
          </>
        )}

        {/* SERVICES PAGE */}
        {activeTab === 'services' && (
          <section className="mx-auto max-w-[1380px] px-5 py-12 lg:px-8 space-y-8">
            <div className="rounded-3xl bg-gradient-to-r from-[#0d2e6e] via-[#105b7a] to-[#0c7a5f] p-8 sm:p-10 text-white shadow-xl">
              <p className="text-xs font-black uppercase tracking-[0.22em] text-amber-300">ORZO Ethiopia Services</p>
              <h1 className="mt-2 text-3xl sm:text-4xl font-black tracking-tight">
                Interpretation built for every Ethiopian institution
              </h1>
              <p className="mt-3 max-w-2xl text-sm sm:text-base text-white/85">
                From emergency hospital triage in Addis Ababa to regional courts, kebele desks, banks, and rural telemedicine posts across Ethiopia.
              </p>
            </div>

            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {services.map((service) => (
                <article key={service.title} className="group flex flex-col rounded-3xl border border-slate-200 bg-white p-6 shadow-sm transition-all hover:-translate-y-1 hover:border-emerald-400 hover:shadow-xl">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100 group-hover:bg-emerald-600 group-hover:text-white transition-colors">
                    <service.icon className="h-6 w-6" />
                  </div>
                  <h2 className="mt-5 text-lg font-black text-slate-900">{service.title}</h2>
                  <p className="mt-2 text-sm leading-6 text-slate-600">{service.text}</p>
                  <p className="mt-3 text-xs leading-5 text-slate-500 flex-1">{service.details}</p>
                  <button
                    type="button"
                    onClick={onLogin}
                    className="mt-5 w-full h-10 rounded-xl bg-slate-900 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    Request for {service.title.split(' ')[0]} <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </article>
              ))}
            </div>
          </section>
        )}

        {/* ETHIOPIAN LANGUAGES PAGE */}
        {activeTab === 'languages' && (
          <section className="mx-auto max-w-[1380px] px-5 py-12 lg:px-8 space-y-8">
            <div className="rounded-3xl bg-gradient-to-r from-[#0d3b9e] via-[#0e7490] to-[#059669] p-8 sm:p-10 text-white shadow-xl">
              <p className="text-xs font-black uppercase tracking-[0.22em] text-amber-300">Ethiopian Language Coverage</p>
              <h1 className="mt-2 text-3xl sm:text-4xl font-black tracking-tight">
                Languages &amp; Dialects Across Ethiopia
              </h1>
              <p className="mt-3 max-w-2xl text-sm sm:text-base text-white/85">
                Every request routes strictly to certified interpreters fluent in the exact Ethiopian language pair and institutional domain.
              </p>
            </div>

            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {ethiopianLanguages.map((language) => (
                <div key={language.name} className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm hover:border-emerald-400 transition-colors">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                      <Globe className="w-5 h-5" />
                    </span>
                    <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-600">{language.region}</span>
                  </div>
                  <h2 className="mt-4 text-xl font-black text-slate-900">{language.name}</h2>
                  <p className="text-sm font-bold text-emerald-700">{language.native}</p>
                  <p className="mt-2 text-xs leading-5 text-slate-500">{language.speakers}</p>
                </div>
              ))}
            </div>

            <div className="rounded-3xl border border-amber-200 bg-amber-50 p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-lg font-black text-slate-900">Need an uncommon Ethiopian dialect?</h3>
                <p className="mt-1 text-sm text-slate-700">
                  Choose <strong>Uncertain / Other Dialect</strong> in the request form and our Addis Ababa coordinators will assist immediately.
                </p>
              </div>
              <button
                type="button"
                onClick={onLogin}
                className="shrink-0 h-11 px-6 rounded-xl bg-slate-900 hover:bg-emerald-700 text-white text-sm font-bold cursor-pointer"
              >
                Open Request Form
              </button>
            </div>
          </section>
        )}

        {/* HOW IT WORKS PAGE */}
        {activeTab === 'how' && (
          <section className="mx-auto max-w-[1380px] px-5 py-12 lg:px-8 space-y-10">
            <div className="rounded-3xl bg-[#0f172a] p-8 sm:p-12 text-white shadow-xl">
              <div className="text-center max-w-2xl mx-auto">
                <p className="text-xs font-black uppercase tracking-[0.24em] text-amber-300">How ORZO Ethiopia Works</p>
                <h1 className="mt-3 text-3xl sm:text-4xl font-black">Three steps to clear communication</h1>
                <p className="mt-3 text-sm text-slate-300">
                  Designed for speed, clinical/legal privacy, and reliable audio even on Ethiopian mobile networks.
                </p>
              </div>
              <div className="mt-10 grid gap-6 md:grid-cols-3">
                {steps.map((step, index) => (
                  <article key={step.title} className="rounded-3xl border border-white/10 bg-white/[0.06] p-7">
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-sm font-black shadow-lg">{index + 1}</div>
                    <h2 className="mt-5 text-xl font-black">{step.title}</h2>
                    <p className="mt-2 text-sm leading-6 text-slate-300">{step.text}</p>
                  </article>
                ))}
              </div>
            </div>

            <div className="rounded-[1.75rem] border border-slate-200 bg-white p-7 sm:p-9">
              <h2 className="text-2xl font-black">Frequently asked questions</h2>
              <div className="mt-5 divide-y divide-slate-200">
                {questions.map((item, index) => (
                  <div key={item.q}>
                    <button type="button" onClick={() => setOpenQuestion(openQuestion === index ? null : index)} className="flex w-full items-center justify-between py-4 text-left font-bold cursor-pointer">
                      {item.q}
                      <ChevronDown className={`h-5 w-5 transition-transform ${openQuestion === index ? 'rotate-180' : ''}`} />
                    </button>
                    {openQuestion === index && <p className="pb-4 text-sm leading-6 text-slate-600">{item.a}</p>}
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* CONTACT PAGE */}
        {activeTab === 'contact' && (
          <section className="mx-auto max-w-[1380px] px-5 py-12 lg:px-8 space-y-8">
            <div className="rounded-3xl bg-gradient-to-r from-[#0d2e6e] via-[#105b7a] to-[#0c7a5f] p-8 sm:p-10 text-white shadow-xl">
              <p className="text-xs font-black uppercase tracking-[0.22em] text-amber-300">Contact ORZO Ethiopia</p>
              <h1 className="mt-2 text-3xl sm:text-4xl font-black tracking-tight">Get in touch with our Addis Ababa team</h1>
              <p className="mt-3 max-w-2xl text-sm sm:text-base text-white/85">
                Partner your Ethiopian hospital, court, university, NGO, or public office with certified on-demand interpreters.
              </p>
            </div>

            <div className="grid gap-6 lg:grid-cols-[0.95fr_1.05fr]">
              <div className="space-y-4">
                <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-5">
                  <h2 className="text-xl font-black text-slate-900">Addis Ababa Operations Desk</h2>
                  <div className="flex items-start gap-3.5">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                      <MapPin className="w-5 h-5" />
                    </span>
                    <div>
                      <p className="text-sm font-bold text-slate-900">Headquarters</p>
                      <p className="text-xs text-slate-600">Bole Sub-City, Addis Ababa, Ethiopia</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3.5">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                      <PhoneCall className="w-5 h-5" />
                    </span>
                    <div>
                      <p className="text-sm font-bold text-slate-900">Dispatch &amp; Support Line</p>
                      <p className="text-xs text-slate-600">+251 11 000 0000 (Ethiopia 24/7 Urgent Desk)</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3.5">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
                      <Mail className="w-5 h-5" />
                    </span>
                    <div>
                      <p className="text-sm font-bold text-slate-900">Email</p>
                      <p className="text-xs text-slate-600">support@orzo.et</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3.5">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
                      <Clock className="w-5 h-5" />
                    </span>
                    <div>
                      <p className="text-sm font-bold text-slate-900">Hours (East Africa Time · UTC+3)</p>
                      <p className="text-xs text-slate-600">24/7 Live Emergency Dispatch · Office Mon–Sat 8:00 AM – 6:00 PM EAT</p>
                    </div>
                  </div>
                </div>

                <div className="rounded-3xl border border-emerald-200 bg-emerald-50 p-6 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <Headphones className="w-8 h-8 text-emerald-700 shrink-0" />
                    <div>
                      <p className="text-sm font-black text-slate-900">Already have an institution account?</p>
                      <p className="text-xs text-slate-600">Sign in to connect immediately with an interpreter.</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onLogin}
                    className="shrink-0 h-10 px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold cursor-pointer"
                  >
                    Sign In
                  </button>
                </div>
              </div>

              <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm">
                <h2 className="text-xl font-black text-slate-900">Send an Inquiry</h2>
                <p className="mt-1 text-xs text-slate-500">
                  Tell us about your Ethiopian hospital, court, organization, or interpreter application.
                </p>

                {contactSent ? (
                  <div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-center space-y-3">
                    <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
                    <h3 className="text-lg font-black text-slate-900">Message received</h3>
                    <p className="text-xs text-slate-600">
                      Thank you for contacting ORZO Ethiopia. Our Addis Ababa coordination team will respond shortly.
                    </p>
                    <button
                      type="button"
                      onClick={() => setContactSent(false)}
                      className="h-10 px-5 rounded-xl bg-slate-900 text-white text-xs font-bold cursor-pointer"
                    >
                      Send another message
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleContactSubmit} className="mt-5 space-y-4">
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">Full Name</label>
                        <input
                          type="text"
                          required
                          value={contactName}
                          onChange={(e) => setContactName(e.target.value)}
                          placeholder="e.g. Dr. Abebe Bikila"
                          className="w-full h-11 px-3.5 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">Institution / Organization</label>
                        <div className="relative">
                          <Building2 className="w-4 h-4 text-slate-400 absolute left-3 top-3.5" />
                          <input
                            type="text"
                            required
                            value={contactOrg}
                            onChange={(e) => setContactOrg(e.target.value)}
                            placeholder="e.g. Tikur Anbessa Hospital"
                            className="w-full h-11 pl-9 pr-3.5 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                          />
                        </div>
                      </div>
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">Email or Phone</label>
                        <input
                          type="text"
                          required
                          value={contactEmail}
                          onChange={(e) => setContactEmail(e.target.value)}
                          placeholder="name@hospital.et or +251..."
                          className="w-full h-11 px-3.5 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">Topic</label>
                        <select
                          value={contactTopic}
                          onChange={(e) => setContactTopic(e.target.value)}
                          className="w-full h-11 px-3 text-sm rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                        >
                          <option>Hospital / Health Center Onboarding</option>
                          <option>Court / Legal Institution Access</option>
                          <option>Interpreter Application (Ethiopia)</option>
                          <option>Technical Support</option>
                        </select>
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Message</label>
                      <textarea
                        rows={4}
                        required
                        value={contactMessage}
                        onChange={(e) => setContactMessage(e.target.value)}
                        placeholder="How can our team in Ethiopia help?"
                        className="w-full p-3.5 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>
                    <button
                      type="submit"
                      className="w-full h-12 rounded-xl bg-gradient-to-r from-[#0d3b9e] via-[#0e7490] to-[#059669] hover:opacity-95 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg cursor-pointer"
                    >
                      <Send className="w-4 h-4" />
                      Send Message
                    </button>
                  </form>
                )}
              </div>
            </div>
          </section>
        )}
      </main>

      <footer className="bg-[#0f172a] text-slate-300 border-t border-emerald-500/20">
        <div className="mx-auto flex max-w-[1380px] flex-col gap-5 px-5 py-8 text-sm md:flex-row md:items-center md:justify-between lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#0d3b9e] to-[#059669] text-white">
              <Languages className="h-5 w-5" />
            </div>
            <div>
              <p className="font-black text-white">ORZO Ethiopia</p>
              <p className="text-xs text-slate-400">© 2026 Addis Ababa, Ethiopia. All rights reserved.</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-5">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectTab(item.id)}
                className="cursor-pointer hover:text-white"
              >
                {item.label}
              </button>
            ))}
            <button type="button" onClick={onLogin} className="cursor-pointer font-bold text-emerald-400 hover:text-emerald-300">
              Log in
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};
