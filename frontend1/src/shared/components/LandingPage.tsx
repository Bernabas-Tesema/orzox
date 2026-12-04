import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useInView, useReducedMotion, useScroll, useSpring } from 'motion/react';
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

const EASE = [0.22, 1, 0.36, 1] as const;

const fadeUp = {
  initial: { opacity: 0, y: 28 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.15 },
  transition: { duration: 0.7, ease: EASE },
};

/** Cards rise, un-tilt and scale in as they scroll into view, then lift on hover. */
const cardReveal = (index: number) => ({
  initial: { opacity: 0, y: 40, scale: 0.96, rotateX: 8 },
  whileInView: { opacity: 1, y: 0, scale: 1, rotateX: 0 },
  viewport: { once: true, amount: 0.2 },
  transition: { duration: 0.7, ease: EASE, delay: (index % 4) * 0.09 },
  whileHover: { y: -8, transition: { type: 'spring' as const, stiffness: 320, damping: 22 } },
  whileTap: { scale: 0.98 },
  style: { transformPerspective: 900 },
});

const pageTransition = {
  initial: { opacity: 0, y: 24, filter: 'blur(6px)' },
  animate: { opacity: 1, y: 0, filter: 'blur(0px)' },
  exit: { opacity: 0, y: -12, filter: 'blur(4px)', transition: { duration: 0.2, ease: EASE } },
  transition: { duration: 0.45, ease: EASE },
};

const SectionHeading: React.FC<{
  eyebrow: React.ReactNode;
  title: string;
  description?: string;
  align?: 'center' | 'left';
}> = ({ eyebrow, title, description, align = 'center' }) => (
  <motion.div {...fadeUp} className={align === 'center' ? 'mx-auto max-w-2xl text-center' : 'max-w-2xl'}>
    <p
      className={`inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-[#2E7370] ${
        align === 'center' ? 'justify-center' : ''
      }`}
    >
      <span className="h-px w-6 bg-[#2E7370]/40" aria-hidden="true" />
      {eyebrow}
      <span className="h-px w-6 bg-[#2E7370]/40" aria-hidden="true" />
    </p>
    <h2 className="mt-3 text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">{title}</h2>
    {description && <p className="mt-4 text-base leading-7 text-[#5F6B72]">{description}</p>}
  </motion.div>
);

const PageHero: React.FC<{
  eyebrow: string;
  title: string;
  description: string;
  children?: React.ReactNode;
}> = ({ eyebrow, title, description, children }) => (
  <section className="relative overflow-hidden bg-[#13302f] text-white">
    <div className="absolute inset-0 orzo-grid opacity-60" aria-hidden="true" />
    <div className="absolute -top-32 left-1/2 h-80 w-[44rem] -translate-x-1/2 rounded-full bg-[#2E7370]/50 blur-3xl" aria-hidden="true" />
    <div className="relative mx-auto max-w-[1280px] px-5 pt-16 pb-20 sm:pt-20 sm:pb-24 text-center lg:px-8">
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45 }}>
        <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-white/80">
          <EthiopianFlag className="w-4 h-3" />
          {eyebrow}
        </span>
        <h1 className="mx-auto mt-5 max-w-3xl text-4xl sm:text-5xl font-extrabold tracking-tight">{title}</h1>
        <p className="mx-auto mt-5 max-w-2xl text-base sm:text-lg leading-8 text-white/75">{description}</p>
        {children}
      </motion.div>
    </div>
  </section>
);

const STEP_INTERVAL = 2800;

const StepTimeline: React.FC = () => {
  const ref = useRef<HTMLOListElement>(null);
  const inView = useInView(ref, { amount: 0.35 });
  const reduceMotion = useReducedMotion();
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (!inView || paused || reduceMotion) return;
    const id = window.setInterval(() => setActive((current) => (current + 1) % steps.length), STEP_INTERVAL);
    return () => window.clearInterval(id);
  }, [inView, paused, reduceMotion]);

  const progress = steps.length > 1 ? active / (steps.length - 1) : 0;

  return (
    <ol
      ref={ref}
      onMouseLeave={() => setPaused(false)}
      className="relative mt-14 grid gap-10 md:grid-cols-3 md:gap-8 max-w-5xl mx-auto"
    >
      {/* Desktop connector: fills from step 1 to step 3 */}
      <div className="absolute left-[16.66%] right-[16.66%] top-7 hidden h-[3px] -translate-y-1/2 rounded-full bg-[#2E7370]/10 md:block" aria-hidden="true">
        <motion.div
          className="h-full rounded-full bg-gradient-to-r from-[#2E7370] to-[#4f9b96]"
          initial={false}
          animate={{ width: `${progress * 100}%` }}
          transition={{ duration: 0.9, ease: EASE }}
        />
        <motion.span
          className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#2E7370] ring-4 ring-[#2E7370]/20"
          initial={false}
          animate={{ left: `${progress * 100}%` }}
          transition={{ duration: 0.9, ease: EASE }}
        />
      </div>

      {/* Mobile connector: vertical line through the step tiles */}
      <div className="absolute left-1/2 top-14 bottom-24 w-[3px] -translate-x-1/2 rounded-full bg-[#2E7370]/10 md:hidden" aria-hidden="true">
        <motion.div
          className="w-full rounded-full bg-gradient-to-b from-[#2E7370] to-[#4f9b96]"
          initial={false}
          animate={{ height: `${progress * 100}%` }}
          transition={{ duration: 0.9, ease: EASE }}
        />
      </div>

      {steps.map((step, index) => {
        const isActive = index === active;
        const isDone = index < active;
        return (
          <motion.li
            key={step.title}
            {...fadeUp}
            transition={{ ...fadeUp.transition, delay: index * 0.12 }}
            onMouseEnter={() => {
              setPaused(true);
              setActive(index);
            }}
            className="relative flex flex-col items-center text-center"
          >
            <span className="relative z-10 flex h-14 w-14 items-center justify-center">
              {isActive && !reduceMotion && (
                <motion.span
                  key={`pulse-${active}`}
                  className="absolute inset-0 rounded-2xl bg-[#2E7370]/30"
                  initial={{ scale: 1, opacity: 0.6 }}
                  animate={{ scale: 1.6, opacity: 0 }}
                  transition={{ duration: 1.4, repeat: Infinity, ease: 'easeOut' }}
                  aria-hidden="true"
                />
              )}
              <motion.span
                initial={false}
                animate={{
                  scale: isActive ? 1.12 : 1,
                  backgroundColor: isActive || isDone ? '#2E7370' : '#ffffff',
                  color: isActive || isDone ? '#ffffff' : '#2E7370',
                }}
                transition={{ type: 'spring', stiffness: 300, damping: 20 }}
                className="relative flex h-14 w-14 items-center justify-center rounded-2xl text-lg font-bold shadow-[0_8px_24px_rgba(46,115,112,0.18)] ring-1 ring-[#2E7370]/15"
              >
                0{index + 1}
              </motion.span>
            </span>
            <div className="relative z-10 mt-6 rounded-2xl bg-white px-2 pb-1">
              <motion.h3
                initial={false}
                animate={{ color: isActive ? '#245B58' : '#0f172a' }}
                className="text-lg font-bold"
              >
                {step.title}
              </motion.h3>
              <motion.p
                initial={false}
                animate={{ opacity: isActive ? 1 : 0.7 }}
                className="mt-2 max-w-xs text-sm leading-6 text-[#5F6B72]"
              >
                {step.text}
              </motion.p>
              <div className="mx-auto mt-4 h-1 w-24 overflow-hidden rounded-full bg-slate-100" aria-hidden="true">
                {isActive && (
                  <motion.div
                    key={`timer-${active}-${paused}`}
                    className="h-full rounded-full bg-[#2E7370]"
                    initial={{ width: paused || reduceMotion ? '100%' : '0%' }}
                    animate={{ width: '100%' }}
                    transition={{ duration: paused || reduceMotion ? 0 : STEP_INTERVAL / 1000, ease: 'linear' }}
                  />
                )}
              </div>
            </div>
          </motion.li>
        );
      })}
    </ol>
  );
};

export const LandingPage: React.FC<LandingPageProps> = ({ onLogin }) => {
  const [activeTab, setActiveTab] = useState<LandingTab>('home');
  const { scrollYProgress } = useScroll();
  const scrollBar = useSpring(scrollYProgress, { stiffness: 140, damping: 30, mass: 0.3 });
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
    if (tab === activeTab) return;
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

  const fieldClass =
    'w-full h-12 px-4 text-sm rounded-xl border border-slate-200 bg-white text-slate-900 placeholder:text-slate-400 transition focus:outline-none focus:border-[#2E7370] focus:ring-4 focus:ring-[#2E7370]/15';

  return (
    <div className="min-h-screen flex flex-col overflow-x-hidden bg-white text-slate-900">
      {/* Header */}
      <header className="sticky top-0 z-40 safe-top border-b border-slate-200/70 bg-white/85 backdrop-blur-xl">
        <motion.div
          className="absolute inset-x-0 bottom-0 h-[2px] origin-left bg-gradient-to-r from-[#2E7370] via-[#4f9b96] to-[#a6eee4]"
          style={{ scaleX: scrollBar }}
          aria-hidden="true"
        />
        <div className="mx-auto flex h-16 sm:h-[4.5rem] max-w-[1280px] items-center justify-between gap-3 px-4 sm:px-5 lg:px-8">
          <button
            type="button"
            onClick={() => handleSelectTab('home')}
            className="flex min-w-0 items-center gap-2.5 sm:gap-3 text-left cursor-pointer"
          >
            <img
              src="/orzo-logo.jpg"
              alt="ORZO Translation & Interpretation"
              className="h-10 w-10 sm:h-11 sm:w-11 shrink-0 rounded-full object-cover ring-1 ring-slate-200"
            />
            <div>
              <span className="block truncate text-base sm:text-lg font-bold tracking-tight text-slate-900">
                ORZO <span className="text-[#2E7370]">Ethiopia</span>
              </span>
              <span className="hidden sm:block text-[10px] font-semibold uppercase tracking-[0.16em] text-[#5F6B72]">
                Translation &amp; Interpretation
              </span>
            </div>
          </button>

          <nav className="hidden items-center gap-1 rounded-full border border-slate-200 bg-slate-50/80 p-1 text-sm font-semibold lg:flex">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectTab(item.id)}
                aria-current={activeTab === item.id ? 'page' : undefined}
                className={`relative px-4 py-2 rounded-full transition-colors cursor-pointer ${
                  activeTab === item.id ? 'text-[#2E7370]' : 'text-[#5F6B72] hover:text-slate-900'
                }`}
              >
                {activeTab === item.id && (
                  <motion.span
                    layoutId="landing-nav-pill"
                    className="absolute inset-0 rounded-full bg-white shadow-sm ring-1 ring-slate-200"
                    transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                    aria-hidden="true"
                  />
                )}
                <span className="relative">{item.label}</span>
              </button>
            ))}
          </nav>

          <button
            type="button"
            onClick={onLogin}
            className="group flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full bg-[#2E7370] hover:bg-[#245B58] px-4 sm:px-5 h-10 sm:h-11 text-[13px] sm:text-sm font-semibold text-white shadow-sm shadow-[#2E7370]/30 transition cursor-pointer"
          >
            Request Interpreter
            <ArrowRight className="hidden sm:block h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </button>
        </div>

        {/* Mobile menu strip */}
        <div className="flex lg:hidden items-center gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden border-t border-slate-100 px-4 py-2">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelectTab(item.id)}
              aria-current={activeTab === item.id ? 'page' : undefined}
              className={`relative shrink-0 px-3.5 py-1.5 rounded-full text-[13px] font-semibold cursor-pointer transition-colors ${
                activeTab === item.id ? 'text-white' : 'text-[#5F6B72] hover:bg-slate-100'
              }`}
            >
              {activeTab === item.id && (
                <motion.span
                  layoutId="landing-nav-pill-mobile"
                  className="absolute inset-0 rounded-full bg-[#2E7370]"
                  transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                  aria-hidden="true"
                />
              )}
              <span className="relative">{item.label}</span>
            </button>
          ))}
        </div>
      </header>

      <main className="flex-1">
        <AnimatePresence mode="wait" initial={false}>
        <motion.div key={activeTab} {...pageTransition}>
        {/* HOME PAGE */}
        {activeTab === 'home' && (
          <>
            {/* Hero */}
            <section className="relative overflow-hidden bg-[#13302f] text-white">
              <div className="absolute inset-0 orzo-grid" aria-hidden="true" />
              <div className="absolute -left-40 top-1/3 h-[28rem] w-[28rem] rounded-full bg-[#2E7370]/45 blur-3xl" aria-hidden="true" />
              <div className="absolute -right-24 -top-24 h-96 w-96 rounded-full bg-[#a6eee4]/10 blur-3xl" aria-hidden="true" />

              <div className="relative mx-auto grid max-w-[1280px] items-center gap-12 px-5 py-14 sm:py-20 lg:grid-cols-[1.05fr_1fr] lg:gap-16 lg:px-8 lg:py-24">
                <motion.div
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                  className="text-center lg:text-left"
                >
                  <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-white/85 backdrop-blur-sm">
                    <EthiopianFlag className="w-4 h-3" />
                    Welcome to ORZO Ethiopia
                  </span>

                  <h1 className="mt-6 text-[2.1rem] sm:text-5xl lg:text-[3.5rem] font-extrabold leading-[1.08] tracking-tight">
                    Every Ethiopian voice
                    <span className="block bg-gradient-to-r from-[#a6eee4] to-[#7fd3c8] bg-clip-text text-transparent">
                      understood clearly
                    </span>
                  </h1>

                  <p className="mx-auto lg:mx-0 mt-6 max-w-xl text-base sm:text-lg leading-8 text-white/75">
                    Real-time Amharic, Afaan Oromoo, Tigrinya, Somali, Sidama, and Wolaytta interpretation for Ethiopian hospitals, courts, public offices, and humanitarian teams.
                  </p>

                  <div className="mt-9 mx-auto lg:mx-0 flex w-full max-w-sm sm:max-w-none flex-col sm:flex-row items-stretch sm:items-center justify-center lg:justify-start gap-3">
                    <button
                      type="button"
                      onClick={onLogin}
                      className="group inline-flex h-12 items-center justify-center gap-2 rounded-full bg-white px-7 text-sm font-semibold text-[#1f4a48] shadow-lg shadow-black/20 transition hover:bg-[#eef7f6] cursor-pointer"
                    >
                      Request Interpreter
                      <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSelectTab('contact')}
                      className="inline-flex h-12 items-center justify-center rounded-full border border-white/25 bg-white/5 px-7 text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-white/10 cursor-pointer"
                    >
                      Contact Now
                    </button>
                  </div>

                  <ul className="mt-10 flex flex-wrap justify-center lg:justify-start gap-2" aria-label="Supported languages">
                    {ethiopianLanguages.slice(0, 6).map((language, index) => (
                      <motion.li
                        key={language.name}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.4, delay: 0.5 + index * 0.07, ease: EASE }}
                        className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs font-medium text-white/70"
                      >
                        {language.native}
                      </motion.li>
                    ))}
                  </ul>
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.7, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
                  className="relative mx-auto w-full max-w-md lg:max-w-none"
                >
                  <div className="absolute -inset-4 rounded-[2.5rem] bg-gradient-to-br from-[#a6eee4]/25 to-transparent blur-2xl" aria-hidden="true" />
                  <div className="relative overflow-hidden rounded-[2rem] border border-white/15 bg-[#1f4a48] shadow-2xl shadow-black/40">
                    <img
                      src="/ethiopia-hero.jpg"
                      alt="Ethiopian interpreter on ORZO platform"
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).src = '/welcome-illustration.png';
                      }}
                      className="aspect-[4/3] w-full object-cover"
                    />
                  </div>

                  <motion.div
                    animate={{ y: [0, -8, 0] }}
                    transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
                    className="absolute -bottom-5 left-4 sm:-left-6 flex items-center gap-3 rounded-2xl border border-slate-200/70 bg-white px-4 py-3 text-slate-900 shadow-xl"
                  >
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#2E7370]/10 text-[#2E7370]">
                      <Headphones className="h-5 w-5" />
                    </span>
                    <div>
                      <p className="text-sm font-bold leading-tight">ORZO Ethiopia</p>
                      <p className="text-xs text-[#5F6B72]">Translation &amp; Interpretation</p>
                    </div>
                  </motion.div>

                  <motion.div
                    animate={{ y: [0, 8, 0] }}
                    transition={{ duration: 4.2, repeat: Infinity, ease: 'easeInOut', delay: 0.6 }}
                    className="absolute -top-4 right-4 sm:-right-4 hidden sm:flex items-center gap-2 rounded-full border border-slate-200/70 bg-white px-3.5 py-2 text-xs font-semibold text-slate-900 shadow-lg">
                    <span className="relative flex h-2 w-2">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                      <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
                    </span>
                    Audio &amp; Video
                  </motion.div>
                </motion.div>
              </div>
            </section>

            {/* Services */}
            <section className="bg-white py-20 sm:py-24">
              <div className="mx-auto max-w-[1280px] px-5 lg:px-8">
                <SectionHeading
                  eyebrow={<><EthiopianFlag className="w-4 h-3" /> Ethiopian Service Sectors</>}
                  title="Explore Ethiopian Services"
                />

                <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {services.slice(0, 5).map((service, index) => (
                    <motion.button
                      key={service.title}
                      type="button"
                      {...cardReveal(index)}
                      onClick={() => handleSelectTab('services')}
                      className="group relative flex flex-col rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 text-left transition-[border-color,box-shadow,background-color] hover:border-[#2E7370]/30 hover:shadow-[0_20px_40px_-20px_rgba(46,115,112,0.35)] cursor-pointer"
                    >
                      <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#2E7370]/10 text-[#2E7370] transition-all duration-300 group-hover:bg-[#2E7370] group-hover:text-white group-hover:rotate-[-6deg] group-hover:scale-110">
                        <service.icon className="h-5 w-5" />
                      </span>
                      <h3 className="mt-5 text-lg font-bold text-slate-900">{service.title}</h3>
                      <p className="mt-2 text-sm leading-6 text-[#5F6B72]">{service.text}</p>
                      <ArrowRight className="absolute right-6 top-7 h-4 w-4 text-slate-300 transition-all group-hover:translate-x-0.5 group-hover:text-[#2E7370]" />
                    </motion.button>
                  ))}

                  <motion.button
                    type="button"
                    {...cardReveal(5)}
                    onClick={() => handleSelectTab('services')}
                    className="group relative flex flex-col justify-between overflow-hidden rounded-2xl bg-[#2E7370] p-6 text-left text-white transition-[border-color,box-shadow,background-color] hover:bg-[#245B58] cursor-pointer"
                  >
                    <div className="absolute inset-0 orzo-grid opacity-40" aria-hidden="true" />
                    <span className="relative flex h-12 w-12 items-center justify-center rounded-xl bg-white/15">
                      <Globe className="h-5 w-5" />
                    </span>
                    <span className="relative mt-10 flex items-center justify-between gap-3 text-lg font-bold">
                      View all {services.length} Ethiopian services
                      <ArrowRight className="h-5 w-5 shrink-0 transition-transform group-hover:translate-x-1" />
                    </span>
                  </motion.button>
                </div>
              </div>
            </section>

            {/* Languages */}
            <section className="relative bg-slate-50 py-20 sm:py-24 border-y border-slate-200/70">
              <div className="mx-auto max-w-[1280px] px-5 lg:px-8">
                <SectionHeading eyebrow="Ethiopian Language Coverage" title="Supported Languages in Ethiopia" />

                <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                  {visibleLanguages.map((language, index) => (
                    <motion.article
                      key={language.name}
                      {...cardReveal(index)}
                      className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white transition-[border-color,box-shadow,background-color] hover:shadow-[0_20px_40px_-20px_rgba(15,23,42,0.25)]"
                    >
                      <div className="relative flex h-28 items-center justify-center overflow-hidden bg-gradient-to-br from-[#eef7f6] to-[#d6ebe9]">
                        <span className="text-3xl font-bold text-[#245B58]" lang="und">{language.native}</span>
                        <EthiopianFlag className="absolute right-4 top-4 w-5 h-3.5" />
                      </div>
                      <div className="flex flex-1 flex-col p-5">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-lg font-bold text-slate-900">{language.name}</h3>
                        </div>
                        <span className="mt-2 inline-flex w-fit rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-[#5F6B72]">
                          {language.region}
                        </span>
                        <p className="mt-3 flex-1 text-sm leading-6 text-[#5F6B72]">{language.speakers}</p>
                        <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2E7370]">
                            <Headphones className="h-3.5 w-3.5" />
                            Audio &amp; Video
                          </span>
                          <button
                            type="button"
                            onClick={onLogin}
                            className="inline-flex items-center gap-1 rounded-full bg-[#2E7370] hover:bg-[#245B58] px-3.5 py-1.5 text-xs font-semibold text-white cursor-pointer"
                          >
                            Request
                            <ArrowRight className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    </motion.article>
                  ))}
                </div>

                <div className="mt-10 text-center">
                  <button
                    type="button"
                    onClick={() => setShowAllLanguages((value) => !value)}
                    aria-expanded={showAllLanguages}
                    className="inline-flex h-11 items-center gap-2 rounded-full border border-slate-300 bg-white px-6 text-sm font-semibold text-slate-800 hover:border-[#2E7370] hover:text-[#2E7370] cursor-pointer"
                  >
                    {showAllLanguages ? 'Show fewer languages' : 'View all Ethiopian languages'}
                    <ChevronDown className={`h-4 w-4 transition-transform ${showAllLanguages ? 'rotate-180' : ''}`} />
                  </button>
                </div>
              </div>
            </section>

            {/* How It Works */}
            <section className="bg-white py-20 sm:py-24">
              <div className="mx-auto max-w-[1280px] px-5 lg:px-8">
                <SectionHeading
                  eyebrow="How It Works"
                  title="Three Steps to Connect"
                  description="Designed for speed, clinical/legal privacy, and reliable audio even on Ethiopian mobile networks."
                />
                <StepTimeline />
                <div className="mt-14 flex justify-center">
                  <button
                    type="button"
                    onClick={onLogin}
                    className="group inline-flex h-12 items-center gap-2 rounded-full bg-[#2E7370] hover:bg-[#245B58] px-7 text-sm font-semibold text-white shadow-lg shadow-[#2E7370]/25 cursor-pointer"
                  >
                    Request Interpreter
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                  </button>
                </div>
              </div>
            </section>
          </>
        )}

        {/* SERVICES PAGE */}
        {activeTab === 'services' && (
          <>
            <PageHero
              eyebrow="ORZO Ethiopia Services"
              title="Interpretation built for every Ethiopian institution"
              description="From emergency hospital triage in Addis Ababa to regional courts, kebele desks, banks, and rural telemedicine posts across Ethiopia."
            />
            <section className="relative mx-auto -mt-10 max-w-[1280px] px-5 pb-20 lg:px-8">
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {services.map((service, index) => (
                  <motion.article
                    key={service.title}
                    {...cardReveal(index)}
                    className="group flex flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-[border-color,box-shadow,background-color] hover:border-[#2E7370]/30 hover:shadow-[0_20px_40px_-20px_rgba(46,115,112,0.35)]"
                  >
                    <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#2E7370]/10 text-[#2E7370] transition-all duration-300 group-hover:bg-[#2E7370] group-hover:text-white group-hover:rotate-[-6deg] group-hover:scale-110">
                      <service.icon className="h-5 w-5" />
                    </span>
                    <h2 className="mt-5 text-lg font-bold text-slate-900">{service.title}</h2>
                    <p className="mt-2 text-sm leading-6 text-slate-600">{service.text}</p>
                    <p className="mt-3 flex-1 border-t border-slate-100 pt-3 text-xs leading-5 text-[#5F6B72]">{service.details}</p>
                    <button
                      type="button"
                      onClick={onLogin}
                      className="mt-5 inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-full border border-[#2E7370]/25 text-xs font-semibold text-[#2E7370] transition-colors hover:bg-[#2E7370] hover:text-white cursor-pointer"
                    >
                      Request for {service.title.split(' ')[0]} <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </motion.article>
                ))}
              </div>
            </section>
          </>
        )}

        {/* ETHIOPIAN LANGUAGES PAGE */}
        {activeTab === 'languages' && (
          <>
            <PageHero
              eyebrow="Ethiopian Language Coverage"
              title="Languages & Dialects Across Ethiopia"
              description="Every request routes strictly to certified interpreters fluent in the exact Ethiopian language pair and institutional domain."
            />
            <section className="relative mx-auto -mt-10 max-w-[1280px] px-5 pb-20 lg:px-8 space-y-8">
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {ethiopianLanguages.map((language, index) => (
                  <motion.div
                    key={language.name}
                    {...cardReveal(index)}
                    className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-[border-color,box-shadow,background-color] hover:shadow-[0_20px_40px_-20px_rgba(15,23,42,0.25)]"
                  >
                    <div className="flex h-24 items-center justify-between bg-gradient-to-br from-[#eef7f6] to-[#d6ebe9] px-5">
                      <span className="text-2xl font-bold text-[#245B58]" lang="und">{language.native}</span>
                      <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#2E7370] shadow-sm">
                        <Globe className="w-4 h-4" />
                      </span>
                    </div>
                    <div className="flex flex-1 flex-col p-5">
                      <h2 className="text-lg font-bold text-slate-900">{language.name}</h2>
                      <span className="mt-2 inline-flex w-fit rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-[#5F6B72]">
                        {language.region}
                      </span>
                      <p className="mt-3 text-sm leading-6 text-[#5F6B72]">{language.speakers}</p>
                    </div>
                  </motion.div>
                ))}
              </div>

              <motion.div
                {...fadeUp}
                className="relative overflow-hidden rounded-3xl bg-[#13302f] p-8 sm:p-10 text-white flex flex-col md:flex-row items-start md:items-center justify-between gap-6"
              >
                <div className="absolute inset-0 orzo-grid opacity-60" aria-hidden="true" />
                <div className="relative">
                  <h3 className="text-xl sm:text-2xl font-bold">Need an uncommon Ethiopian dialect?</h3>
                  <p className="mt-2 max-w-2xl text-sm sm:text-base leading-7 text-white/75">
                    Choose <strong className="text-white">Uncertain / Other Dialect</strong> in the request form and our Addis Ababa coordinators will assist immediately.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onLogin}
                  className="relative shrink-0 inline-flex h-12 items-center gap-2 px-6 rounded-full bg-white hover:bg-[#eef7f6] text-[#1f4a48] text-sm font-semibold cursor-pointer"
                >
                  Open Request Form
                  <ArrowRight className="h-4 w-4" />
                </button>
              </motion.div>
            </section>
          </>
        )}

        {/* HOW IT WORKS PAGE */}
        {activeTab === 'how' && (
          <div>
            <PageHero
              eyebrow="ORZO Ethiopia Dispatch"
              title="How It Works"
              description="Fast, human-led interpretation designed for Ethiopian hospitals, courts, and public desks."
            />

            {/* Dispatch CTA bar */}
            <div className="relative z-20 mx-auto max-w-5xl px-5 -mt-10">
              <div className="rounded-2xl border border-slate-200 bg-white px-6 py-5 sm:px-8 shadow-xl shadow-slate-900/5 flex flex-col md:flex-row items-center justify-between gap-5">
                <div className="flex items-center gap-4 shrink-0">
                  <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#2E7370] text-white">
                    <PhoneCall className="w-5 h-5" />
                  </span>
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#5F6B72]">24/7 Ethiopian Dispatch</p>
                    <p className="text-lg font-bold tracking-tight text-slate-900">+251 11 000 0000</p>
                  </div>
                </div>
                <p className="text-sm text-[#5F6B72] text-center md:text-left max-w-md leading-6">
                  Connect Ethiopian hospitals, courts, and public desks with certified local interpreters in seconds.
                </p>
                <button
                  type="button"
                  onClick={onLogin}
                  className="shrink-0 inline-flex h-11 items-center rounded-full bg-[#2E7370] hover:bg-[#245B58] px-6 text-sm font-semibold text-white cursor-pointer transition"
                >
                  Request Interpreter
                </button>
              </div>
            </div>

            <section className="bg-white py-20">
              <div className="mx-auto max-w-[1280px] px-5 lg:px-8">
                <SectionHeading
                  eyebrow="Our Process"
                  title="Process We Follow"
                  description="Designed for speed, clinical/legal privacy, and reliable audio even on Ethiopian mobile networks."
                />
                <StepTimeline />
              </div>
            </section>

            {/* Frequently Asked Questions */}
            <section className="bg-slate-50 border-t border-slate-200/70 py-20">
              <div className="mx-auto max-w-3xl px-5 lg:px-8">
                <SectionHeading
                  eyebrow="FAQ"
                  title="Frequently Asked Questions"
                  description="Everything Ethiopian hospitals, courts, and interpreters need to know about ORZO."
                />
                <div className="mt-12 divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white shadow-sm">
                  {questions.map((item, index) => {
                    const isOpen = openQuestion === index;
                    return (
                      <div key={item.q}>
                        <button
                          type="button"
                          onClick={() => setOpenQuestion(isOpen ? null : index)}
                          aria-expanded={isOpen}
                          className="flex w-full items-center justify-between gap-4 px-5 py-5 sm:px-6 text-left cursor-pointer"
                        >
                          <span className={`text-base font-semibold ${isOpen ? 'text-[#2E7370]' : 'text-slate-900'}`}>
                            {item.q}
                          </span>
                          <span
                            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition-colors ${
                              isOpen ? 'border-[#2E7370] bg-[#2E7370] text-white' : 'border-slate-200 text-[#5F6B72]'
                            }`}
                          >
                            <ChevronDown className={`h-4 w-4 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
                          </span>
                        </button>
                        {isOpen && (
                          <div className="px-5 pb-6 sm:px-6 -mt-1">
                            <p className="text-sm sm:text-[15px] leading-7 text-slate-600">{item.a}</p>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>
          </div>
        )}

        {/* CONTACT PAGE */}
        {activeTab === 'contact' && (
          <div>
            <PageHero
              eyebrow="ORZO Ethiopia"
              title="Contact Us"
              description="Need an Ethiopian interpreter or institution onboarding? You are more than welcome to leave your contact info and we will be in touch shortly."
            />

            <section className="relative mx-auto -mt-10 max-w-[1280px] px-5 pb-20 lg:px-8">
              <div className="grid gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.4fr)]">
                {/* Contact details */}
                <div className="space-y-4">
                  {[
                    { icon: MapPin, title: 'Visit Us', text: 'Addis Ababa coordination hub serving hospitals, courts, and public desks across Ethiopia.', value: 'Bole Sub-City, Addis Ababa, Ethiopia' },
                    { icon: PhoneCall, title: 'Call Us', text: '24/7 live emergency dispatch and institutional support (East Africa Time · UTC+3).', value: '+251 11 000 0000' },
                    { icon: Mail, title: 'Contact Us', text: 'Reach our Ethiopian operations team for onboarding, dialect coverage, or interpreter inquiries.', value: 'support@orzo.et' },
                  ].map((item, index) => (
                    <motion.div
                      key={item.title}
                      {...cardReveal(index)}
                      className="flex gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                    >
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#2E7370]/10 text-[#2E7370]">
                        <item.icon className="h-5 w-5" />
                      </span>
                      <div>
                        <h2 className="text-base font-bold text-slate-900">{item.title}</h2>
                        <p className="mt-1 text-sm leading-6 text-[#5F6B72]">{item.text}</p>
                        <p className="mt-2 text-sm font-semibold text-[#2E7370]">{item.value}</p>
                      </div>
                    </motion.div>
                  ))}
                  <div className="flex items-center gap-2 rounded-2xl bg-[#2E7370]/5 px-5 py-4 text-sm font-medium text-[#245B58]">
                    <Clock className="w-4 h-4 shrink-0" />
                    <span>Mon–Sat 8:00 AM – 6:00 PM EAT</span>
                  </div>
                </div>

                {/* Inquiry form */}
                <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xl shadow-slate-900/5">
                  <h2 className="text-2xl font-bold tracking-tight text-slate-900">Send an Inquiry</h2>
                  <p className="mt-2 text-sm text-[#5F6B72]">
                    Tell us about your Ethiopian hospital, court, organization, or interpreter application.
                  </p>

                  {contactSent ? (
                    <div role="status" className="mt-8 rounded-2xl border border-[#2E7370]/20 bg-[#2E7370]/5 p-8 text-center space-y-3">
                      <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#2E7370] text-white">
                        <CheckCircle2 className="w-7 h-7" />
                      </span>
                      <h3 className="text-lg font-bold text-slate-900">Message received</h3>
                      <p className="text-sm text-[#5F6B72]">
                        Thank you for contacting ORZO Ethiopia. Our Addis Ababa coordination team will respond shortly.
                      </p>
                      <button
                        type="button"
                        onClick={() => setContactSent(false)}
                        className="h-11 px-6 rounded-full bg-[#2E7370] hover:bg-[#245B58] text-white text-sm font-semibold cursor-pointer"
                      >
                        Send another message
                      </button>
                    </div>
                  ) : (
                    <form onSubmit={handleContactSubmit} className="mt-7 space-y-5">
                      <div className="grid gap-5 sm:grid-cols-2">
                        <div>
                          <label htmlFor="contact-name" className="block text-sm font-semibold text-slate-700 mb-1.5">Full Name</label>
                          <input
                            id="contact-name"
                            type="text"
                            required
                            value={contactName}
                            onChange={(e) => setContactName(e.target.value)}
                            placeholder="e.g. Dr. Abebe Bikila"
                            className={fieldClass}
                          />
                        </div>
                        <div>
                          <label htmlFor="contact-org" className="block text-sm font-semibold text-slate-700 mb-1.5">Institution / Organization</label>
                          <div className="relative">
                            <Building2 className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                            <input
                              id="contact-org"
                              type="text"
                              required
                              value={contactOrg}
                              onChange={(e) => setContactOrg(e.target.value)}
                              placeholder="e.g. Tikur Anbessa Hospital"
                              className={`${fieldClass} pl-10`}
                            />
                          </div>
                        </div>
                      </div>
                      <div className="grid gap-5 sm:grid-cols-2">
                        <div>
                          <label htmlFor="contact-email" className="block text-sm font-semibold text-slate-700 mb-1.5">Email or Phone</label>
                          <input
                            id="contact-email"
                            type="text"
                            required
                            value={contactEmail}
                            onChange={(e) => setContactEmail(e.target.value)}
                            placeholder="name@hospital.et or +251..."
                            className={fieldClass}
                          />
                        </div>
                        <div>
                          <label htmlFor="contact-topic" className="block text-sm font-semibold text-slate-700 mb-1.5">Topic</label>
                          <div className="relative">
                            <select
                              id="contact-topic"
                              value={contactTopic}
                              onChange={(e) => setContactTopic(e.target.value)}
                              className={`${fieldClass} appearance-none pr-10 cursor-pointer`}
                            >
                              <option>Hospital / Health Center Onboarding</option>
                              <option>Court / Legal Institution Access</option>
                              <option>Interpreter Application (Ethiopia)</option>
                              <option>Technical Support</option>
                            </select>
                            <ChevronDown className="w-4 h-4 text-slate-400 absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                          </div>
                        </div>
                      </div>
                      <div>
                        <label htmlFor="contact-message" className="block text-sm font-semibold text-slate-700 mb-1.5">Message</label>
                        <textarea
                          id="contact-message"
                          rows={5}
                          required
                          value={contactMessage}
                          onChange={(e) => setContactMessage(e.target.value)}
                          placeholder="How can our team in Ethiopia help?"
                          className="w-full p-4 text-sm rounded-xl border border-slate-200 bg-white text-slate-900 placeholder:text-slate-400 transition focus:outline-none focus:border-[#2E7370] focus:ring-4 focus:ring-[#2E7370]/15"
                        />
                      </div>
                      <div className="flex justify-end">
                        <button
                          type="submit"
                          className="w-full sm:w-auto h-12 px-7 rounded-full bg-[#2E7370] hover:bg-[#245B58] text-white font-semibold text-sm inline-flex items-center justify-center gap-2 shadow-lg shadow-[#2E7370]/25 cursor-pointer"
                        >
                          <Send className="w-4 h-4" />
                          Send Message
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              </div>
            </section>
          </div>
        )}
        </motion.div>
        </AnimatePresence>
      </main>

      <footer className="relative overflow-hidden bg-[#0f2524] text-white">
        <div className="absolute inset-0 orzo-grid opacity-40" aria-hidden="true" />
        <div className="relative mx-auto max-w-[1280px] px-5 lg:px-8">
          <div className="flex flex-col gap-10 py-14 md:flex-row md:items-start md:justify-between">
            <div className="max-w-sm">
              <div className="flex items-center gap-3">
                <img src="/orzo-logo.jpg" alt="ORZO" className="h-11 w-11 rounded-full object-cover ring-1 ring-white/20" />
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-lg font-bold">ORZO Ethiopia</p>
                    <EthiopianFlag className="w-4 h-3" />
                  </div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-white/50">Translation &amp; Interpretation</p>
                </div>
              </div>
              <p className="mt-5 text-sm leading-6 text-white/60">
                Real-time Amharic, Afaan Oromoo, Tigrinya, Somali, Sidama, and Wolaytta interpretation for Ethiopian hospitals, courts, public offices, and humanitarian teams.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-10 sm:gap-16">
              <nav aria-label="Footer">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-white/40">ORZO Ethiopia</p>
                <ul className="mt-4 space-y-3 text-sm">
                  {navItems.map((item) => (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => handleSelectTab(item.id)}
                        className="cursor-pointer text-white/70 hover:text-white"
                      >
                        {item.label}
                      </button>
                    </li>
                  ))}
                </ul>
              </nav>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-white/40">Contact</p>
                <ul className="mt-4 space-y-3 text-sm text-white/70">
                  <li>+251 11 000 0000</li>
                  <li>support@orzo.et</li>
                  <li>Bole Sub-City, Addis Ababa, Ethiopia</li>
                  <li>
                    <button type="button" onClick={onLogin} className="cursor-pointer font-semibold text-[#a6eee4] hover:text-white">
                      Log in →
                    </button>
                  </li>
                </ul>
              </div>
            </div>
          </div>
          <div className="border-t border-white/10 py-6 text-xs text-white/50">
            © 2026 Addis Ababa, Ethiopia. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
};
