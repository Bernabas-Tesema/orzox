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
    <div className="min-h-screen flex flex-col overflow-x-hidden bg-[#F8FAFC] text-slate-900">
      {/* Main White Header */}
      <header className="sticky top-0 z-40 border-b border-[#8E989E]/25 bg-white/95 backdrop-blur-xl">
        <div className="mx-auto flex h-18 max-w-[1380px] items-center justify-between px-5 lg:px-8">
          <button
            type="button"
            onClick={() => handleSelectTab('home')}
            className="flex items-center gap-3 text-left cursor-pointer"
          >
            <img
              src="/orzo-logo.jpg"
              alt="ORZO Translation & Interpretation"
              className="h-11 w-11 rounded-full object-cover shadow-md ring-2 ring-[#8E989E]/40"
            />
            <div>
              <span className="block text-lg font-black tracking-tight text-[#2E7370]">
                ORZO Ethiopia
              </span>
              <span className="block text-[9px] font-bold uppercase tracking-[0.18em] text-[#8E989E]">
                Translation &amp; Interpretation
              </span>
            </div>
          </button>

          <nav className="hidden items-center gap-1.5 text-sm font-bold lg:flex">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectTab(item.id)}
                className={`px-3.5 py-2 rounded-lg transition-colors cursor-pointer ${
                  activeTab === item.id
                    ? 'text-white bg-[#2E7370]'
                    : 'text-[#8E989E] hover:text-[#2E7370] hover:bg-[#2E7370]/10'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <button
            type="button"
            onClick={onLogin}
            className="flex items-center gap-2 rounded-lg bg-[#2E7370] hover:bg-[#245B58] px-5 py-2.5 text-sm font-bold text-white shadow-md transition cursor-pointer"
          >
            Request Interpreter <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        {/* Mobile menu strip */}
        <div className="flex lg:hidden items-center gap-1.5 overflow-x-auto border-t border-[#8E989E]/20 px-4 py-2 bg-white">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelectTab(item.id)}
              className={`shrink-0 px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                activeTab === item.id
                  ? 'bg-[#2E7370] text-white'
                  : 'bg-slate-100 text-[#8E989E]'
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
            {/* First-Screen Full Hero Image + Menu Visible Above + Both Buttons Visible at Bottom */}
            <section className="relative w-full h-[calc(100vh-4.75rem)] min-h-[480px] max-h-[760px] overflow-hidden bg-[#1e4b49] flex flex-col justify-between">
              <img
                src="/ethiopia-hero.jpg"
                alt="Ethiopian interpreter on ORZO platform"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).src = '/welcome-illustration.png';
                }}
                className="absolute inset-0 h-full w-full object-cover object-top opacity-80"
              />
              <div className="absolute inset-0 bg-gradient-to-b from-[#1a4341]/80 via-[#2E7370]/45 to-[#1a4341]/85" />

              <div className="relative z-10 mx-auto w-full max-w-[1380px] flex-1 flex flex-col justify-between px-6 sm:px-12 py-6 sm:py-9 text-center text-white">
                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.45 }}
                  className="mx-auto max-w-3xl"
                >
                  <div className="inline-flex items-center gap-2 rounded-full bg-white/15 border border-white/30 px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.2em] text-white backdrop-blur-sm">
                    <EthiopianFlag className="w-4 h-3" />
                    <span>Welcome to ORZO Ethiopia</span>
                  </div>

                  <h1 className="mt-4 text-2xl sm:text-3xl lg:text-[2.45rem] font-black leading-[1.18] tracking-tight text-white drop-shadow-sm">
                    Every Ethiopian voice
                    <span className="block text-white/90">understood clearly</span>
                  </h1>

                  <p className="mt-3 mx-auto max-w-2xl text-xs sm:text-sm leading-6 text-white/90 drop-shadow-xs">
                    Real-time Amharic, Afaan Oromoo, Tigrinya, Somali, Sidama, and Wolaytta interpretation for Ethiopian hospitals, courts, public offices, and humanitarian teams.
                  </p>
                </motion.div>

                <div className="pt-6 flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={onLogin}
                    className="h-12 rounded-xl bg-[#2E7370] hover:bg-[#245B58] border border-white/25 px-7 text-xs sm:text-sm font-bold text-white shadow-xl transition cursor-pointer"
                  >
                    Request Interpreter
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSelectTab('contact')}
                    className="h-12 rounded-xl border border-white/70 bg-[#8E989E]/35 hover:bg-[#8E989E]/55 px-7 text-xs sm:text-sm font-bold text-white backdrop-blur-sm transition cursor-pointer"
                  >
                    Contact Now
                  </button>
                </div>
              </div>
            </section>

            {/* Section 2: Centered Category Icon Row */}
            <section className="mx-auto max-w-[1380px] px-5 py-12 lg:px-8">
              <div className="text-center mb-8">
                <p className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-[0.2em] text-[#8E989E]">
                  <EthiopianFlag className="w-4 h-3" /> Ethiopian Service Sectors
                </p>
                <h2 className="mt-1.5 text-2xl sm:text-3xl font-black text-[#2E7370]">
                  Explore Ethiopian Services
                </h2>
              </div>

              <div className="grid gap-4 grid-cols-2 sm:grid-cols-3 lg:grid-cols-5">
                {services.slice(0, 5).map((service) => (
                  <button
                    key={service.title}
                    type="button"
                    onClick={() => handleSelectTab('services')}
                    className="group rounded-2xl border border-[#8E989E]/25 bg-white p-5 text-center shadow-sm hover:border-[#2E7370]/50 hover:shadow-lg transition-all cursor-pointer"
                  >
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#2E7370] text-white shadow-md group-hover:bg-[#245B58] transition-colors">
                      <service.icon className="h-5 w-5" />
                    </div>
                    <h3 className="mt-3.5 text-sm font-black text-slate-900">{service.title}</h3>
                    <p className="mt-1 text-[11px] text-[#8E989E] line-clamp-2">{service.text}</p>
                  </button>
                ))}
              </div>
              <div className="mt-6 text-center">
                <button
                  type="button"
                  onClick={() => handleSelectTab('services')}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#2E7370] hover:text-[#245B58] cursor-pointer"
                >
                  View all {services.length} Ethiopian services <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </section>

            {/* Section 3: Supported Languages in Ethiopia */}
            <section className="bg-[#8E989E]/10 py-14 border-t border-[#8E989E]/20">
              <div className="mx-auto max-w-[1380px] px-5 lg:px-8">
                <div className="text-center mb-8">
                  <p className="text-[11px] font-black uppercase tracking-[0.2em] text-[#8E989E]">
                    Ethiopian Language Coverage
                  </p>
                  <h2 className="mt-1.5 text-2xl sm:text-3xl font-black text-[#2E7370]">
                    Supported Languages in Ethiopia
                  </h2>
                </div>

                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                  {visibleLanguages.map((language) => (
                    <article key={language.name} className="rounded-2xl border border-[#8E989E]/25 bg-white p-5 shadow-sm flex flex-col justify-between hover:border-[#2E7370]/40 hover:shadow-md transition-all">
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="rounded-md bg-[#2E7370] px-2.5 py-1 text-[10px] font-bold text-white">
                            {language.region}
                          </span>
                          <EthiopianFlag className="w-4 h-3" />
                        </div>
                        <h3 className="mt-4 text-lg font-black text-slate-900">{language.name}</h3>
                        <p className="text-xs font-bold text-[#2E7370]">{language.native}</p>
                        <p className="mt-2 text-xs text-[#8E989E] leading-5">{language.speakers}</p>
                      </div>
                      <div className="mt-4 pt-3 border-t border-[#8E989E]/15 flex items-center justify-between">
                        <span className="text-xs font-bold text-[#2E7370]">Audio &amp; Video</span>
                        <button
                          type="button"
                          onClick={onLogin}
                          className="rounded-lg bg-[#2E7370] hover:bg-[#245B58] px-3 py-1.5 text-[11px] font-bold text-white cursor-pointer"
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
                    className="text-sm font-bold text-[#2E7370] hover:text-[#245B58] cursor-pointer"
                  >
                    {showAllLanguages ? 'Show fewer languages' : 'View all Ethiopian languages'}
                  </button>
                </div>
              </div>
            </section>

            {/* Section 4 (Final Home Section): How It Works */}
            <section className="bg-white py-16 border-t border-[#8E989E]/20">
              <div className="mx-auto max-w-[1380px] px-5 lg:px-8">
                <div className="text-center max-w-2xl mx-auto">
                  <span className="inline-block rounded-full border border-[#8E989E]/30 bg-[#8E989E]/10 px-4 py-1 text-[10px] font-black uppercase tracking-[0.2em] text-[#8E989E]">
                    How It Works
                  </span>
                  <h2 className="mt-3 text-2xl sm:text-3xl font-black text-[#2E7370]">
                    Three Steps to Connect
                  </h2>
                  <p className="mt-2.5 text-xs sm:text-sm text-[#8E989E] leading-6">
                    Designed for speed, clinical/legal privacy, and reliable audio even on Ethiopian mobile networks.
                  </p>
                </div>

                <div className="mt-12 grid gap-8 md:grid-cols-3 items-center max-w-5xl mx-auto">
                  {steps.map((step, index) => (
                    <div
                      key={step.title}
                      className={`relative mx-auto flex h-64 w-64 flex-col items-center justify-center rounded-full border-8 border-[#8E989E]/15 bg-white p-7 text-center shadow-[0_18px_45px_rgba(46,115,112,0.1)] ${
                        index === 1 ? 'md:translate-y-4' : ''
                      }`}
                    >
                      <span className="absolute right-4 top-2 flex h-12 w-12 items-center justify-center rounded-full bg-[#2E7370] text-sm font-black text-white shadow-lg ring-4 ring-white">
                        0{index + 1}
                      </span>
                      <h3 className="text-base font-black text-[#2E7370]">{step.title}</h3>
                      <p className="mt-2 text-xs leading-5 text-[#8E989E]">{step.text}</p>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          </>
        )}

        {/* SERVICES PAGE */}
        {activeTab === 'services' && (
          <section className="mx-auto max-w-[1380px] px-5 py-10 lg:px-8 space-y-8">
            <div className="rounded-3xl bg-[#2E7370] p-8 sm:p-10 text-white shadow-xl">
              <div className="inline-flex items-center gap-2 text-xs font-black uppercase tracking-[0.22em] text-white/85">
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
                <article key={service.title} className="group flex flex-col rounded-2xl border border-[#8E989E]/25 bg-white p-6 shadow-sm transition-all hover:-translate-y-1 hover:border-[#2E7370]/50 hover:shadow-xl">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#2E7370] text-white group-hover:bg-[#245B58] transition-colors">
                    <service.icon className="h-5 w-5" />
                  </div>
                  <h2 className="mt-4 text-lg font-black text-slate-900">{service.title}</h2>
                  <p className="mt-2 text-sm leading-6 text-slate-600">{service.text}</p>
                  <p className="mt-3 text-xs leading-5 text-[#8E989E] flex-1">{service.details}</p>
                  <button
                    type="button"
                    onClick={onLogin}
                    className="mt-5 w-full h-10 rounded-xl bg-[#2E7370] hover:bg-[#245B58] text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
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
            <div className="rounded-3xl bg-[#2E7370] p-8 sm:p-10 text-white shadow-xl">
              <div className="inline-flex items-center gap-2 text-xs font-black uppercase tracking-[0.22em] text-white/85">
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
                <div key={language.name} className="rounded-2xl border border-[#8E989E]/25 bg-white p-6 shadow-sm hover:border-[#2E7370]/50 transition-colors">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#2E7370] text-white">
                      <Globe className="w-5 h-5" />
                    </span>
                    <span className="rounded-full bg-[#8E989E]/15 px-2.5 py-1 text-[11px] font-bold text-[#8E989E]">{language.region}</span>
                  </div>
                  <h2 className="mt-4 text-xl font-black text-slate-900">{language.name}</h2>
                  <p className="text-sm font-bold text-[#2E7370]">{language.native}</p>
                  <p className="mt-2 text-xs leading-5 text-[#8E989E]">{language.speakers}</p>
                </div>
              ))}
            </div>

            <div className="rounded-2xl border border-[#8E989E]/30 bg-white p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-lg font-black text-[#2E7370]">Need an uncommon Ethiopian dialect?</h3>
                <p className="mt-1 text-sm text-[#8E989E]">
                  Choose <strong>Uncertain / Other Dialect</strong> in the request form and our Addis Ababa coordinators will assist immediately.
                </p>
              </div>
              <button
                type="button"
                onClick={onLogin}
                className="shrink-0 h-11 px-6 rounded-xl bg-[#2E7370] hover:bg-[#245B58] text-white text-sm font-bold cursor-pointer"
              >
                Open Request Form
              </button>
            </div>
          </section>
        )}

        {/* HOW IT WORKS PAGE */}
        {activeTab === 'how' && (
          <div>
            {/* Primary Teal Hero Banner */}
            <section className="relative bg-[#1e4b49] text-white overflow-hidden">
              <img
                src="/ethiopia-hero.jpg"
                alt="How ORZO Ethiopia Works"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).src = '/welcome-illustration.png';
                }}
                className="absolute inset-0 h-full w-full object-cover object-center opacity-30"
              />
              <div className="absolute inset-0 bg-gradient-to-b from-[#1a4341]/85 via-[#2E7370]/75 to-[#1a4341]/90" />
              <div className="relative z-10 mx-auto max-w-[1380px] px-5 pt-14 pb-22 text-center lg:px-8">
                <div className="inline-flex items-center gap-2 text-xs font-black uppercase tracking-[0.22em] text-white/85">
                  <EthiopianFlag className="w-4 h-3" />
                  <span>ORZO Ethiopia Dispatch</span>
                </div>
                <h1 className="mt-2 text-3xl sm:text-4xl font-black tracking-tight text-white">
                  How It Works
                </h1>
                <p className="mt-2.5 max-w-xl mx-auto text-sm text-white/85">
                  Fast, human-led interpretation designed for Ethiopian hospitals, courts, and public desks.
                </p>
              </div>
            </section>

            {/* Floating Primary Dispatch CTA Bar */}
            <div className="relative z-20 mx-auto max-w-5xl px-5 -mt-11">
              <div className="rounded-2xl bg-[#2E7370] text-white px-6 py-5 sm:px-8 shadow-2xl border border-white/15 flex flex-col md:flex-row items-center justify-between gap-4">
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
                  className="shrink-0 rounded-full bg-white hover:bg-slate-100 px-5 py-2.5 text-[11px] font-black uppercase tracking-wider text-[#2E7370] shadow-md cursor-pointer transition"
                >
                  Request Interpreter
                </button>
              </div>
            </div>

            {/* White "Process We Follow" Section with 3 Circular Step Cards */}
            <section className="bg-white py-16">
              <div className="mx-auto max-w-[1380px] px-5 lg:px-8">
                <div className="text-center max-w-2xl mx-auto">
                  <span className="inline-block rounded-full border border-[#8E989E]/30 bg-[#8E989E]/10 px-4 py-1 text-[10px] font-black uppercase tracking-[0.2em] text-[#8E989E]">
                    Our Process
                  </span>
                  <h2 className="mt-3 text-3xl sm:text-4xl font-black text-[#2E7370]">
                    Process We Follow
                  </h2>
                  <p className="mt-3 text-xs sm:text-sm text-[#8E989E] leading-6">
                    Designed for speed, clinical/legal privacy, and reliable audio even on Ethiopian mobile networks.
                  </p>
                </div>

                <div className="relative mt-14 grid gap-8 md:grid-cols-3 items-center max-w-5xl mx-auto">
                  {steps.map((step, index) => (
                    <div
                      key={step.title}
                      className={`relative mx-auto flex h-64 w-64 flex-col items-center justify-center rounded-full border-8 border-[#8E989E]/15 bg-white p-7 text-center shadow-[0_18px_45px_rgba(46,115,112,0.1)] ${
                        index === 1 ? 'md:translate-y-6' : ''
                      }`}
                    >
                      <span className="absolute right-4 top-2 flex h-12 w-12 items-center justify-center rounded-full bg-[#2E7370] text-sm font-black text-white shadow-lg ring-4 ring-white">
                        0{index + 1}
                      </span>
                      <h3 className="text-base font-black text-[#2E7370]">{step.title}</h3>
                      <p className="mt-2 text-xs leading-5 text-[#8E989E]">{step.text}</p>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* Frequently Asked Questions */}
            <section className="mx-auto max-w-4xl px-5 py-14 lg:px-8">
              <div className="text-center mb-8">
                <span className="inline-block rounded-full border border-[#8E989E]/30 bg-[#8E989E]/10 px-4 py-1 text-[10px] font-black uppercase tracking-[0.2em] text-[#8E989E]">
                  FAQ
                </span>
                <h2 className="mt-3 text-2xl sm:text-3xl font-black text-[#2E7370]">
                  Frequently Asked Questions
                </h2>
                <p className="mt-2 text-xs sm:text-sm text-[#8E989E]">
                  Everything Ethiopian hospitals, courts, and interpreters need to know about ORZO.
                </p>
              </div>
              <div className="space-y-3.5">
                {questions.map((item, index) => {
                  const isOpen = openQuestion === index;
                  return (
                    <div
                      key={item.q}
                      className={`rounded-2xl border transition-all duration-200 overflow-hidden ${
                        isOpen
                          ? 'border-[#2E7370]/40 bg-white shadow-lg shadow-[#2E7370]/10'
                          : 'border-[#8E989E]/25 bg-white hover:border-[#2E7370]/30 shadow-xs'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setOpenQuestion(isOpen ? null : index)}
                        className="flex w-full items-center justify-between gap-4 px-5 py-4 sm:px-6 sm:py-5 text-left cursor-pointer"
                      >
                        <div className="flex items-center gap-3.5">
                          <span
                            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-xs font-black transition-colors ${
                              isOpen
                                ? 'bg-[#2E7370] text-white'
                                : 'bg-[#8E989E]/15 text-[#2E7370]'
                            }`}
                          >
                            0{index + 1}
                          </span>
                          <span className="text-sm sm:text-base font-extrabold text-[#2E7370]">
                            {item.q}
                          </span>
                        </div>
                        <span
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-colors ${
                            isOpen ? 'bg-[#2E7370]/10 text-[#2E7370]' : 'text-[#8E989E]'
                          }`}
                        >
                          <ChevronDown className={`h-4 w-4 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
                        </span>
                      </button>
                      {isOpen && (
                        <div className="px-5 pb-5 sm:px-6 sm:pb-6 pl-[4.25rem] sm:pl-[4.75rem]">
                          <p className="text-xs sm:text-sm leading-6 text-slate-600 border-t border-[#8E989E]/15 pt-3">
                            {item.a}
                          </p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        )}

        {/* CONTACT PAGE */}
        {activeTab === 'contact' && (
          <div>
            {/* Hero Banner */}
            <section className="relative bg-[#1e4b49] text-white overflow-hidden">
              <img
                src="/ethiopia-hero.jpg"
                alt="Addis Ababa Ethiopia"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).src = '/welcome-illustration.png';
                }}
                className="absolute inset-0 h-full w-full object-cover object-center opacity-30"
              />
              <div className="absolute inset-0 bg-gradient-to-b from-[#1a4341]/85 via-[#2E7370]/75 to-[#1a4341]/90" />
              <div className="relative z-10 mx-auto max-w-3xl px-5 py-14 sm:py-18 text-center">
                <h1 className="text-3xl sm:text-4xl font-black tracking-wide text-white uppercase">
                  Contact Us
                </h1>
                <div className="mt-3 flex items-center justify-center gap-1.5">
                  {[0, 1, 2, 3, 4, 5].map((dot) => (
                    <span key={dot} className="h-1 w-1 rounded-full bg-white/75" />
                  ))}
                </div>
                <p className="mt-4 text-sm sm:text-base text-white/90 leading-relaxed max-w-xl mx-auto">
                  Need an Ethiopian interpreter or institution onboarding? You are more than welcome to leave your contact info and we will be in touch shortly.
                </p>
              </div>
            </section>

            {/* 3-Column Centered Info Strip */}
            <section className="bg-white border-b border-[#8E989E]/20">
              <div className="mx-auto max-w-[1200px] px-5 py-14 lg:px-8">
                <div className="grid gap-10 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[#8E989E]/25 text-center">
                  <div className="pt-4 md:pt-0 md:px-6 flex flex-col items-center">
                    <Building2 className="w-9 h-9 text-[#2E7370]" />
                    <h2 className="mt-4 text-sm font-black uppercase tracking-wider text-slate-900">Visit Us</h2>
                    <p className="mt-2 text-xs text-[#8E989E] leading-5 max-w-xs">
                      Addis Ababa coordination hub serving hospitals, courts, and public desks across Ethiopia.
                    </p>
                    <p className="mt-3 text-xs font-extrabold text-[#2E7370]">
                      Bole Sub-City, Addis Ababa, Ethiopia
                    </p>
                  </div>

                  <div className="pt-8 md:pt-0 md:px-6 flex flex-col items-center">
                    <PhoneCall className="w-9 h-9 text-[#2E7370]" />
                    <h2 className="mt-4 text-sm font-black uppercase tracking-wider text-slate-900">Call Us</h2>
                    <p className="mt-2 text-xs text-[#8E989E] leading-5 max-w-xs">
                      24/7 live emergency dispatch and institutional support (East Africa Time · UTC+3).
                    </p>
                    <p className="mt-3 text-xs font-extrabold text-[#2E7370]">
                      +251 11 000 0000
                    </p>
                  </div>

                  <div className="pt-8 md:pt-0 md:px-6 flex flex-col items-center">
                    <Mail className="w-9 h-9 text-[#2E7370]" />
                    <h2 className="mt-4 text-sm font-black uppercase tracking-wider text-slate-900">Contact Us</h2>
                    <p className="mt-2 text-xs text-[#8E989E] leading-5 max-w-xs">
                      Reach our Ethiopian operations team for onboarding, dialect coverage, or interpreter inquiries.
                    </p>
                    <p className="mt-3 text-xs font-extrabold text-[#2E7370]">
                      support@orzo.et
                    </p>
                  </div>
                </div>
              </div>
            </section>

            {/* Inquiry Form Below */}
            <section className="mx-auto max-w-4xl px-5 py-12 lg:px-8">
              <div className="rounded-2xl border border-[#8E989E]/25 bg-white p-6 sm:p-8 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-xl font-black text-[#2E7370]">Send an Inquiry</h2>
                    <p className="mt-1 text-xs text-[#8E989E]">
                      Tell us about your Ethiopian hospital, court, organization, or interpreter application.
                    </p>
                  </div>
                  <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#8E989E]">
                    <Clock className="w-4 h-4 text-[#2E7370]" />
                    <span>Mon–Sat 8:00 AM – 6:00 PM EAT</span>
                  </div>
                </div>

                {contactSent ? (
                  <div className="mt-6 rounded-2xl border border-[#2E7370]/30 bg-[#2E7370]/5 p-6 text-center space-y-3">
                    <CheckCircle2 className="w-10 h-10 text-[#2E7370] mx-auto" />
                    <h3 className="text-lg font-black text-slate-900">Message received</h3>
                    <p className="text-xs text-[#8E989E]">
                      Thank you for contacting ORZO Ethiopia. Our Addis Ababa coordination team will respond shortly.
                    </p>
                    <button
                      type="button"
                      onClick={() => setContactSent(false)}
                      className="h-10 px-5 rounded-xl bg-[#2E7370] text-white text-xs font-bold cursor-pointer"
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
                          className="w-full h-11 px-3.5 text-sm rounded-xl border border-[#8E989E]/35 focus:outline-none focus:ring-2 focus:ring-[#2E7370]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">Institution / Organization</label>
                        <div className="relative">
                          <Building2 className="w-4 h-4 text-[#8E989E] absolute left-3 top-3.5" />
                          <input
                            type="text"
                            required
                            value={contactOrg}
                            onChange={(e) => setContactOrg(e.target.value)}
                            placeholder="e.g. Tikur Anbessa Hospital"
                            className="w-full h-11 pl-9 pr-3.5 text-sm rounded-xl border border-[#8E989E]/35 focus:outline-none focus:ring-2 focus:ring-[#2E7370]"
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
                          className="w-full h-11 px-3.5 text-sm rounded-xl border border-[#8E989E]/35 focus:outline-none focus:ring-2 focus:ring-[#2E7370]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">Topic</label>
                        <select
                          value={contactTopic}
                          onChange={(e) => setContactTopic(e.target.value)}
                          className="w-full h-11 px-3 text-sm rounded-xl border border-[#8E989E]/35 bg-white focus:outline-none focus:ring-2 focus:ring-[#2E7370]"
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
                        className="w-full p-3.5 text-sm rounded-xl border border-[#8E989E]/35 focus:outline-none focus:ring-2 focus:ring-[#2E7370]"
                      />
                    </div>
                    <button
                      type="submit"
                      className="w-full h-12 rounded-xl bg-[#2E7370] hover:bg-[#245B58] text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg cursor-pointer"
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

      <footer className="bg-[#2E7370] text-white border-t border-white/15">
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
              <p className="text-xs text-white/75">© 2026 Addis Ababa, Ethiopia. All rights reserved.</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-5">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectTab(item.id)}
                className="cursor-pointer text-white/85 hover:text-white"
              >
                {item.label}
              </button>
            ))}
            <button type="button" onClick={onLogin} className="cursor-pointer font-bold text-white underline underline-offset-4 hover:text-white/80">
              Log in
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};
