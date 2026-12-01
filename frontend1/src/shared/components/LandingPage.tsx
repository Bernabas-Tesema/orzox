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
} from 'lucide-react';

interface LandingPageProps {
  onLogin: () => void;
}

type LandingTab = 'home' | 'services' | 'languages' | 'how' | 'contact';

const EthiopianFlag: React.FC<{ className?: string }> = ({ className = 'w-6 h-4' }) => (
  <svg viewBox="0 0 36 24" className={`${className} rounded-[3px] shadow-xs shrink-0`} aria-label="Flag of Ethiopia">
    <rect width="36" height="8" y="0" fill="#078930" />
    <rect width="36" height="8" y="8" fill="#FCDD09" />
    <rect width="36" height="8" y="16" fill="#DA121A" />
    <circle cx="18" cy="12" r="5" fill="#0F47AF" />
    <polygon
      points="18,8.2 19,11 21.8,11 19.5,12.7 20.4,15.5 18,13.8 15.6,15.5 16.5,12.7 14.2,11 17,11"
      fill="#FCDD09"
    />
  </svg>
);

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
    text: 'Instant dispatch for urgent medical calls, ambulance coordination, and crisis response.',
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
  const [quickPatientLang, setQuickPatientLang] = useState('Afaan Oromoo');
  const [quickStaffLang, setQuickStaffLang] = useState('Amharic (አማርኛ)');
  const [quickService, setQuickService] = useState('Healthcare & Clinics');
  const [quickCity, setQuickCity] = useState('Addis Ababa');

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
      {/* Slim navy utility bar (matching reference template) */}
      <div className="bg-[#10255a] text-white text-xs">
        <div className="mx-auto flex max-w-[1380px] flex-wrap items-center justify-between gap-2 px-5 py-2 lg:px-8">
          <div className="flex flex-wrap items-center gap-4">
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <EthiopianFlag className="w-5 h-3.5" />
              <span>Ethiopia</span>
            </span>
            <span className="hidden sm:inline-flex items-center gap-1.5 text-blue-100">
              <PhoneCall className="w-3.5 h-3.5 text-amber-300" />
              +251 11 000 0000
            </span>
            <span className="hidden md:inline-flex items-center gap-1.5 text-blue-100">
              <Mail className="w-3.5 h-3.5 text-amber-300" />
              support@orzo.et
            </span>
          </div>
          <button
            type="button"
            onClick={onLogin}
            className="font-bold text-blue-100 hover:text-white cursor-pointer"
          >
            Login / Staff Portal
          </button>
        </div>
      </div>

      {/* Main White Header */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-xl">
        <div className="mx-auto flex h-18 max-w-[1380px] items-center justify-between px-5 lg:px-8">
          <button
            type="button"
            onClick={() => handleSelectTab('home')}
            className="flex items-center gap-3 text-left cursor-pointer"
          >
            <img
              src="/orzo-logo.jpg"
              alt="ORZO Translation & Interpretation"
              className="h-11 w-11 rounded-full object-cover shadow-md ring-2 ring-slate-200"
            />
            <div>
              <span className="block text-lg font-black tracking-tight text-[#10255a]">
                ORZO <span className="text-emerald-700">Ethiopia</span>
              </span>
              <span className="block text-[9px] font-bold uppercase tracking-[0.18em] text-slate-500">
                Translation &amp; Interpretation
              </span>
            </div>
          </button>

          <nav className="hidden items-center gap-1.5 text-sm font-bold text-slate-600 lg:flex">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectTab(item.id)}
                className={`px-3.5 py-2 rounded-lg transition-colors cursor-pointer ${
                  activeTab === item.id
                    ? 'text-[#10255a] bg-blue-50'
                    : 'text-slate-600 hover:text-[#10255a] hover:bg-slate-50'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <button
            type="button"
            onClick={onLogin}
            className="flex items-center gap-2 rounded-lg bg-[#e67e22] hover:bg-[#d35400] px-5 py-2.5 text-sm font-bold text-white shadow-md transition cursor-pointer"
          >
            Request Interpreter <ArrowRight className="h-4 w-4" />
          </button>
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
                  ? 'bg-[#10255a] text-white'
                  : 'bg-slate-100 text-slate-600'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </header>

      <main className="flex-1">
        {/* HOME PAGE (structured like the second reference image, keeping all ORZO Ethiopia contents) */}
        {activeTab === 'home' && (
          <>
            {/* Rounded Hero Showcase with Aligned Top Text + Background Image + Floating White Bar */}
            <section className="mx-auto max-w-[1380px] px-4 sm:px-6 lg:px-8 pt-5 pb-12">
              <div className="relative overflow-hidden rounded-3xl bg-[#0d1f44] shadow-2xl">
                {/* Background hero image aligned at the top */}
                <img
                  src="/ethiopia-hero.jpg"
                  alt="Ethiopian interpreter on ORZO platform"
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).src = '/welcome-illustration.png';
                  }}
                  className="absolute inset-0 h-full w-full object-cover object-top opacity-40"
                />
                <div className="absolute inset-0 bg-gradient-to-b from-[#0b1b3a]/85 via-[#0f2957]/75 to-[#0b1b3a]/90" />

                <div className="relative z-10 px-6 sm:px-12 pt-10 pb-10 text-center text-white">
                  <motion.div
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.45 }}
                    className="mx-auto max-w-3xl"
                  >
                    <div className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/20 px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.2em] text-blue-100 backdrop-blur-sm">
                      <EthiopianFlag className="w-4 h-3" />
                      <span>Welcome to ORZO Ethiopia</span>
                    </div>

                    <h1 className="mt-4 text-2xl sm:text-3xl lg:text-[2.45rem] font-black leading-[1.18] tracking-tight text-white">
                      Every Ethiopian voice
                      <span className="block text-amber-300">understood clearly</span>
                    </h1>

                    <p className="mt-3 mx-auto max-w-2xl text-xs sm:text-sm leading-6 text-slate-200">
                      Real-time Amharic, Afaan Oromoo, Tigrinya, Somali, Sidama, and Wolaytta interpretation for Ethiopian hospitals, courts, public offices, and humanitarian teams.
                    </p>

                    <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                      <button
                        type="button"
                        onClick={onLogin}
                        className="h-11 rounded-lg bg-[#e67e22] hover:bg-[#d35400] px-6 text-xs sm:text-sm font-bold text-white shadow-lg transition cursor-pointer"
                      >
                        Request Interpreter
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSelectTab('contact')}
                        className="h-11 rounded-lg border border-white/60 bg-white/10 hover:bg-white/20 px-6 text-xs sm:text-sm font-bold text-white backdrop-blur-sm transition cursor-pointer"
                      >
                        Contact Now
                      </button>
                    </div>
                  </motion.div>

                  {/* Floating White Quick-Filter Bar (like reference image) */}
                  <div className="mt-8 mx-auto max-w-5xl rounded-2xl bg-white p-3 shadow-2xl text-left">
                    <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_1fr_auto]">
                      <select
                        value={quickPatientLang}
                        onChange={(e) => setQuickPatientLang(e.target.value)}
                        aria-label="Patient Language"
                        className="h-11 px-3 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        {ethiopianLanguages.map((l) => (
                          <option key={l.name} value={l.name}>Patient: {l.name}</option>
                        ))}
                      </select>
                      <select
                        value={quickStaffLang}
                        onChange={(e) => setQuickStaffLang(e.target.value)}
                        aria-label="Staff Language"
                        className="h-11 px-3 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="Amharic (አማርኛ)">Staff: Amharic (አማርኛ)</option>
                        <option value="English">Staff: English</option>
                        <option value="Afaan Oromoo">Staff: Afaan Oromoo</option>
                        <option value="Tigrinya (ትግርኛ)">Staff: Tigrinya (ትግርኛ)</option>
                      </select>
                      <select
                        value={quickService}
                        onChange={(e) => setQuickService(e.target.value)}
                        aria-label="Service Sector"
                        className="h-11 px-3 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        {services.map((s) => (
                          <option key={s.title} value={s.title}>{s.title}</option>
                        ))}
                      </select>
                      <select
                        value={quickCity}
                        onChange={(e) => setQuickCity(e.target.value)}
                        aria-label="Ethiopia City"
                        className="h-11 px-3 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        {ethiopianCities.map((c) => (
                          <option key={c} value={c}>{c}, Ethiopia</option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={onLogin}
                        className="h-11 px-6 rounded-xl bg-[#e67e22] hover:bg-[#d35400] text-white text-xs font-extrabold cursor-pointer transition"
                      >
                        Connect
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Section 2: Centered Category Icon Row (like "Explore Apartment Types") */}
            <section className="mx-auto max-w-[1380px] px-5 py-10 lg:px-8">
              <div className="text-center mb-8">
                <p className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-[0.2em] text-[#10255a]">
                  <EthiopianFlag className="w-4 h-3" /> Ethiopian Service Sectors
                </p>
                <h2 className="mt-1.5 text-2xl sm:text-3xl font-black text-[#10255a]">
                  Explore Ethiopian Services
                </h2>
              </div>

              <div className="grid gap-4 grid-cols-2 sm:grid-cols-3 lg:grid-cols-5">
                {services.slice(0, 5).map((service) => (
                  <button
                    key={service.title}
                    type="button"
                    onClick={() => handleSelectTab('services')}
                    className="group rounded-2xl border border-slate-200 bg-white p-5 text-center shadow-sm hover:border-[#10255a]/40 hover:shadow-lg transition-all cursor-pointer"
                  >
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#10255a] text-white shadow-md group-hover:bg-emerald-700 transition-colors">
                      <service.icon className="h-5 w-5" />
                    </div>
                    <h3 className="mt-3.5 text-sm font-black text-slate-900">{service.title}</h3>
                    <p className="mt-1 text-[11px] text-slate-500 line-clamp-2">{service.text}</p>
                  </button>
                ))}
              </div>
              <div className="mt-6 text-center">
                <button
                  type="button"
                  onClick={() => handleSelectTab('services')}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#10255a] hover:text-emerald-700 cursor-pointer"
                >
                  View all {services.length} Ethiopian services <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </section>

            {/* Section 3: Featured Ethiopian Languages (like "Featured Properties" cards) */}
            <section className="bg-slate-100/70 py-14 border-t border-slate-200/70">
              <div className="mx-auto max-w-[1380px] px-5 lg:px-8">
                <div className="text-center mb-8">
                  <p className="text-[11px] font-black uppercase tracking-[0.2em] text-emerald-700">
                    Ethiopian Language Coverage
                  </p>
                  <h2 className="mt-1.5 text-2xl sm:text-3xl font-black text-[#10255a]">
                    Supported Languages in Ethiopia
                  </h2>
                </div>

                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                  {visibleLanguages.map((language) => (
                    <article key={language.name} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow">
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="rounded-md bg-[#10255a] px-2.5 py-1 text-[10px] font-bold text-white">
                            {language.region}
                          </span>
                          <EthiopianFlag className="w-4 h-3" />
                        </div>
                        <h3 className="mt-4 text-lg font-black text-slate-900">{language.name}</h3>
                        <p className="text-xs font-bold text-emerald-700">{language.native}</p>
                        <p className="mt-2 text-xs text-slate-500 leading-5">{language.speakers}</p>
                      </div>
                      <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                        <span className="text-xs font-bold text-[#10255a]">Audio &amp; Video</span>
                        <button
                          type="button"
                          onClick={onLogin}
                          className="rounded-lg bg-[#e67e22] hover:bg-[#d35400] px-3 py-1.5 text-[11px] font-bold text-white cursor-pointer"
                        >
                          Request
                        </button>
                      </div>
                    </article>
                  ))}
                </div>

                <div className="mt-7 text-center">
                  <button
                    type="button"
                    onClick={() => setShowAllLanguages((value) => !value)}
                    className="text-sm font-bold text-[#10255a] hover:text-emerald-700 cursor-pointer"
                  >
                    {showAllLanguages ? 'Show fewer languages' : 'View all Ethiopian languages'}
                  </button>
                </div>
              </div>
            </section>
          </>
        )}

        {/* SERVICES PAGE */}
        {activeTab === 'services' && (
          <section className="mx-auto max-w-[1380px] px-5 py-10 lg:px-8 space-y-8">
            <div className="rounded-3xl bg-gradient-to-r from-[#10255a] via-[#105b7a] to-[#0c7a5f] p-8 sm:p-10 text-white shadow-xl">
              <div className="inline-flex items-center gap-2 text-xs font-black uppercase tracking-[0.22em] text-amber-300">
                <EthiopianFlag className="w-5 h-3.5" />
                <span>ORZO Ethiopia Services</span>
              </div>
              <h1 className="mt-2 text-2xl sm:text-3xl font-black tracking-tight">
                Interpretation built for every Ethiopian institution
              </h1>
              <p className="mt-2.5 max-w-2xl text-sm text-white/85">
                From emergency hospital triage in Addis Ababa to regional courts, kebele desks, banks, and rural telemedicine posts across Ethiopia.
              </p>
            </div>

            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {services.map((service) => (
                <article key={service.title} className="group flex flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-all hover:-translate-y-1 hover:border-[#10255a]/40 hover:shadow-xl">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#10255a] text-white group-hover:bg-emerald-700 transition-colors">
                    <service.icon className="h-5 w-5" />
                  </div>
                  <h2 className="mt-4 text-lg font-black text-slate-900">{service.title}</h2>
                  <p className="mt-2 text-sm leading-6 text-slate-600">{service.text}</p>
                  <p className="mt-3 text-xs leading-5 text-slate-500 flex-1">{service.details}</p>
                  <button
                    type="button"
                    onClick={onLogin}
                    className="mt-5 w-full h-10 rounded-xl bg-[#e67e22] hover:bg-[#d35400] text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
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
          <section className="mx-auto max-w-[1380px] px-5 py-10 lg:px-8 space-y-8">
            <div className="rounded-3xl bg-gradient-to-r from-[#10255a] via-[#0e7490] to-[#059669] p-8 sm:p-10 text-white shadow-xl">
              <div className="inline-flex items-center gap-2 text-xs font-black uppercase tracking-[0.22em] text-amber-300">
                <EthiopianFlag className="w-5 h-3.5" />
                <span>Ethiopian Language Coverage</span>
              </div>
              <h1 className="mt-2 text-2xl sm:text-3xl font-black tracking-tight">
                Languages &amp; Dialects Across Ethiopia
              </h1>
              <p className="mt-2.5 max-w-2xl text-sm text-white/85">
                Every request routes strictly to certified interpreters fluent in the exact Ethiopian language pair and institutional domain.
              </p>
            </div>

            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {ethiopianLanguages.map((language) => (
                <div key={language.name} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm hover:border-[#10255a]/40 transition-colors">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#10255a] text-white">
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

            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-lg font-black text-slate-900">Need an uncommon Ethiopian dialect?</h3>
                <p className="mt-1 text-sm text-slate-700">
                  Choose <strong>Uncertain / Other Dialect</strong> in the request form and our Addis Ababa coordinators will assist immediately.
                </p>
              </div>
              <button
                type="button"
                onClick={onLogin}
                className="shrink-0 h-11 px-6 rounded-xl bg-[#e67e22] hover:bg-[#d35400] text-white text-sm font-bold cursor-pointer"
              >
                Open Request Form
              </button>
            </div>
          </section>
        )}

        {/* HOW IT WORKS PAGE (Image 2 UI & Layout, ORZO content only, no services grid) */}
        {activeTab === 'how' && (
          <div>
            {/* Dark Hero Banner */}
            <section className="relative bg-[#22252a] text-white overflow-hidden">
              <img
                src="/ethiopia-hero.jpg"
                alt="How ORZO Ethiopia Works"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).src = '/welcome-illustration.png';
                }}
                className="absolute inset-0 h-full w-full object-cover object-top opacity-20 grayscale"
              />
              <div className="relative z-10 mx-auto max-w-[1380px] px-5 pt-16 pb-24 text-center lg:px-8">
                <div className="inline-flex items-center gap-2 text-xs font-black uppercase tracking-[0.22em] text-amber-300">
                  <EthiopianFlag className="w-4 h-3" />
                  <span>ORZO Ethiopia Dispatch</span>
                </div>
                <h1 className="mt-2 text-3xl sm:text-4xl font-black tracking-tight text-white">
                  How It Works
                </h1>
                <p className="mt-2.5 max-w-xl mx-auto text-sm text-slate-300">
                  Fast, human-led interpretation designed for Ethiopian hospitals, courts, and public desks.
                </p>
              </div>
            </section>

            {/* Floating Coral/Orange Dispatch CTA Bar */}
            <div className="relative z-20 mx-auto max-w-5xl px-5 -mt-11">
              <div className="rounded-2xl bg-[#f05232] text-white px-6 py-5 sm:px-8 shadow-2xl flex flex-col md:flex-row items-center justify-between gap-4">
                <div className="flex items-center gap-3.5 shrink-0">
                  <span className="flex h-11 w-11 items-center justify-center rounded-full border border-white/40 bg-white/10">
                    <PhoneCall className="w-5 h-5" />
                  </span>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-white/85">24/7 Ethiopian Dispatch</p>
                    <p className="text-lg font-black tracking-tight">+251 11 000 0000</p>
                  </div>
                </div>
                <p className="text-xs text-white/90 text-center md:text-left max-w-md leading-5">
                  Connect Ethiopian hospitals, courts, and public desks with certified local interpreters in seconds.
                </p>
                <button
                  type="button"
                  onClick={onLogin}
                  className="shrink-0 rounded-full bg-white hover:bg-slate-100 px-5 py-2.5 text-[11px] font-black uppercase tracking-wider text-slate-900 shadow-md cursor-pointer transition"
                >
                  Request Interpreter
                </button>
              </div>
            </div>

            {/* White "Process We Follow" Section with 3 Circular Step Cards */}
            <section className="bg-white py-16">
              <div className="mx-auto max-w-[1380px] px-5 lg:px-8">
                <div className="text-center max-w-2xl mx-auto">
                  <span className="inline-block rounded-full border border-slate-200 bg-slate-50 px-4 py-1 text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">
                    Our Process
                  </span>
                  <h2 className="mt-3 text-3xl sm:text-4xl font-black text-slate-900">
                    <span className="text-[#f05232]">Process</span> We Follow
                  </h2>
                  <p className="mt-3 text-xs sm:text-sm text-slate-500 leading-6">
                    Designed for speed, clinical/legal privacy, and reliable audio even on Ethiopian mobile networks.
                  </p>
                </div>

                <div className="relative mt-14 grid gap-8 md:grid-cols-3 items-center max-w-5xl mx-auto">
                  {steps.map((step, index) => (
                    <div
                      key={step.title}
                      className={`relative mx-auto flex h-64 w-64 flex-col items-center justify-center rounded-full border-8 border-slate-100 bg-white p-7 text-center shadow-[0_18px_45px_rgba(15,23,42,0.08)] ${
                        index === 1 ? 'md:translate-y-6' : ''
                      }`}
                    >
                      <span className="absolute right-4 top-2 flex h-12 w-12 items-center justify-center rounded-full bg-[#f05232] text-sm font-black text-white shadow-lg ring-4 ring-white">
                        0{index + 1}
                      </span>
                      <h3 className="text-base font-black text-slate-900">{step.title}</h3>
                      <p className="mt-2 text-xs leading-5 text-slate-500">{step.text}</p>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* Frequently Asked Questions */}
            <section className="mx-auto max-w-[1380px] px-5 pb-16 lg:px-8">
              <div className="rounded-2xl border border-slate-200 bg-white p-7 sm:p-9 shadow-sm">
                <h2 className="text-2xl font-black text-[#10255a]">Frequently asked questions</h2>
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
          </div>
        )}

        {/* CONTACT PAGE (Image 1 UI & Layout, ORZO Ethiopia content) */}
        {activeTab === 'contact' && (
          <div>
            {/* Dark Slate Skyline Hero Banner */}
            <section className="relative bg-[#3b4554] text-white overflow-hidden">
              <img
                src="/ethiopia-hero.jpg"
                alt="Addis Ababa Ethiopia"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).src = '/welcome-illustration.png';
                }}
                className="absolute inset-0 h-full w-full object-cover object-center opacity-20 grayscale"
              />
              <div className="absolute inset-0 bg-gradient-to-b from-[#333d4b]/85 via-[#3f4b5c]/80 to-[#29323f]/95" />
              <div className="relative z-10 mx-auto max-w-3xl px-5 py-16 sm:py-20 text-center">
                <h1 className="text-3xl sm:text-4xl font-black tracking-wide text-[#f05232] uppercase">
                  Contact Us
                </h1>
                <div className="mt-3 flex items-center justify-center gap-1.5">
                  {[0, 1, 2, 3, 4, 5].map((dot) => (
                    <span key={dot} className="h-1 w-1 rounded-full bg-white/70" />
                  ))}
                </div>
                <p className="mt-4 text-sm sm:text-base text-slate-100 leading-relaxed max-w-xl mx-auto">
                  Need an Ethiopian interpreter or institution onboarding? You are more than welcome to leave your contact info and we will be in touch shortly.
                </p>
              </div>
            </section>

            {/* 3-Column Centered Info Strip */}
            <section className="bg-white border-b border-slate-200">
              <div className="mx-auto max-w-[1200px] px-5 py-14 lg:px-8">
                <div className="grid gap-10 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-slate-200 text-center">
                  <div className="pt-4 md:pt-0 md:px-6 flex flex-col items-center">
                    <Building2 className="w-9 h-9 text-[#f05232]" />
                    <h2 className="mt-4 text-sm font-black uppercase tracking-wider text-slate-800">Visit Us</h2>
                    <p className="mt-2 text-xs text-slate-500 leading-5 max-w-xs">
                      Addis Ababa coordination hub serving hospitals, courts, and public desks across Ethiopia.
                    </p>
                    <p className="mt-3 text-xs font-extrabold text-[#f05232]">
                      Bole Sub-City, Addis Ababa, Ethiopia
                    </p>
                  </div>

                  <div className="pt-8 md:pt-0 md:px-6 flex flex-col items-center">
                    <PhoneCall className="w-9 h-9 text-[#f05232]" />
                    <h2 className="mt-4 text-sm font-black uppercase tracking-wider text-slate-800">Call Us</h2>
                    <p className="mt-2 text-xs text-slate-500 leading-5 max-w-xs">
                      24/7 live emergency dispatch and institutional support (East Africa Time · UTC+3).
                    </p>
                    <p className="mt-3 text-xs font-extrabold text-[#f05232]">
                      +251 11 000 0000
                    </p>
                  </div>

                  <div className="pt-8 md:pt-0 md:px-6 flex flex-col items-center">
                    <Mail className="w-9 h-9 text-[#f05232]" />
                    <h2 className="mt-4 text-sm font-black uppercase tracking-wider text-slate-800">Contact Us</h2>
                    <p className="mt-2 text-xs text-slate-500 leading-5 max-w-xs">
                      Reach our Ethiopian operations team for onboarding, dialect coverage, or interpreter inquiries.
                    </p>
                    <p className="mt-3 text-xs font-extrabold text-[#f05232]">
                      support@orzo.et
                    </p>
                  </div>
                </div>
              </div>
            </section>

            {/* Inquiry Form Below */}
            <section className="mx-auto max-w-4xl px-5 py-12 lg:px-8">
              <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-xl font-black text-[#10255a]">Send an Inquiry</h2>
                    <p className="mt-1 text-xs text-slate-500">
                      Tell us about your Ethiopian hospital, court, organization, or interpreter application.
                    </p>
                  </div>
                  <div className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600">
                    <Clock className="w-4 h-4 text-[#f05232]" />
                    <span>Mon–Sat 8:00 AM – 6:00 PM EAT</span>
                  </div>
                </div>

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
                      className="h-10 px-5 rounded-xl bg-[#10255a] text-white text-xs font-bold cursor-pointer"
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
                          className="w-full h-11 px-3.5 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#f05232]"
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
                            className="w-full h-11 pl-9 pr-3.5 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#f05232]"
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
                          className="w-full h-11 px-3.5 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#f05232]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">Topic</label>
                        <select
                          value={contactTopic}
                          onChange={(e) => setContactTopic(e.target.value)}
                          className="w-full h-11 px-3 text-sm rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-[#f05232]"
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
                        className="w-full p-3.5 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#f05232]"
                      />
                    </div>
                    <button
                      type="submit"
                      className="w-full h-12 rounded-xl bg-[#f05232] hover:bg-[#d84325] text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg cursor-pointer"
                    >
                      <Send className="w-4 h-4" />
                      Send Message
                    </button>
                  </form>
                )}
              </div>
            </section>
          </div>
        )}
      </main>

      <footer className="bg-[#10255a] text-slate-200 border-t border-white/10">
        <div className="mx-auto flex max-w-[1380px] flex-col gap-5 px-5 py-8 text-sm md:flex-row md:items-center md:justify-between lg:px-8">
          <div className="flex items-center gap-3">
            <img
              src="/orzo-logo.jpg"
              alt="ORZO"
              className="h-10 w-10 rounded-full object-cover ring-2 ring-white/30"
            />
            <div>
              <div className="flex items-center gap-2">
                <p className="font-black text-white">ORZO Ethiopia</p>
                <EthiopianFlag className="w-4 h-3" />
              </div>
              <p className="text-xs text-blue-200">© 2026 Addis Ababa, Ethiopia. All rights reserved.</p>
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
            <button type="button" onClick={onLogin} className="cursor-pointer font-bold text-amber-300 hover:text-amber-200">
              Log in
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};
