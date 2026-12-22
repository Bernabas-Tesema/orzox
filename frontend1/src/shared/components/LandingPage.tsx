import React, { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import type { LucideIcon } from 'lucide-react';
import {
  ArrowRight,
  ArrowUpRight,
  Briefcase,
  ChevronDown,
  GraduationCap,
  Headphones,
  HeartHandshake,
  HeartPulse,
  Landmark,
  Languages,
  LifeBuoy,
  LogIn,
  Mail,
  MapPin,
  Menu,
  Mic,
  Phone,
  Radio,
  Scale,
  Send,
  Signal,
  Stethoscope,
  Video,
  X,
} from 'lucide-react';

interface LandingPageProps {
  onLogin: () => void;
}

const DEEP = '#0F2B4D';
const TEAL = '#0E9384';
const GOLD = '#D9A23B';

const NAV = [
  { id: 'home', label: 'Home' },
  { id: 'services', label: 'Services' },
  { id: 'languages', label: 'Ethiopian Languages' },
  { id: 'how', label: 'How It Works' },
  { id: 'contact', label: 'Contact' },
] as const;

const CHIPS = ['አማርኛ', 'English', 'Afaan Oromoo', 'Sidaamu Afoo', 'Wolayttatto', 'ትግርኛ'];

type Service = { icon: LucideIcon; title: string; text: string; image?: string; imageAlt?: string };

const SERVICES: Service[] = [
  { icon: Stethoscope, title: 'Healthcare & Clinics', text: 'Clear patient–doctor communication in Ethiopian hospitals, health centers, and maternal clinics.', image: '/hospital-interpretation.jpg', imageAlt: 'Interpreter supporting a patient and doctor in an Ethiopian hospital' },
  { icon: Scale, title: 'Courts & Legal Aid', text: 'Accurate interpretation for federal and regional courts, woreda desks, and legal proceedings.', image: '/court-interpretation.jpg', imageAlt: 'Interpreter supporting a hearing in an Ethiopian courtroom' },
  { icon: Landmark, title: 'Public & Kebele Services', text: 'Serve citizens across municipal offices, kebele/woreda desks, and civil registration.' },
  { icon: GraduationCap, title: 'Education & Universities', text: 'Support Ethiopian universities, schools, parent–teacher conferences, and academic advising.' },
  { icon: LifeBuoy, title: 'Immigration & Refugee Desks', text: 'Compassionate, accurate communication for border desks, IDPs, and humanitarian protection.' },
];

const MORE_SERVICES: Service[] = [
  { icon: HeartHandshake, title: 'Humanitarian & NGO Teams', text: 'Field-ready interpretation for aid distribution, assessments, and community outreach.' },
  { icon: Briefcase, title: 'Business & Banking', text: 'Interpretation for branches, contracts, and customer service across regions.' },
  { icon: Radio, title: 'Media & Public Information', text: 'Live interpretation for briefings, broadcasts, and public notices.' },
];

type LanguageCard = { native: string; name: string; region: string; text: string; gradient: string };

const LANGUAGES: LanguageCard[] = [
  { native: 'አማርኛ', name: 'Amharic', region: 'Federal / Nationwide', text: 'Working language across federal & regional institutions.', gradient: 'from-[#0E9384] to-[#0F2B4D]' },
  { native: 'English', name: 'English', region: 'Institutional & Medical', text: 'Referral hospitals, NGOs & international partners.', gradient: 'from-[#0F2B4D] to-[#0A1B33]' },
  { native: 'Afaan Oromoo', name: 'Afaan Oromo', region: 'Oromia & Addis Ababa', text: 'Healthcare, courts, education & public service desks.', gradient: 'from-[#D9A23B] to-[#0F2B4D]' },
  { native: 'Sidaamu Afoo', name: 'Sidama', region: 'Sidama Region', text: 'Hawassa & regional hospitals, schools & offices.', gradient: 'from-[#0E9384] to-[#0A1B33]' },
];

const MORE_LANGUAGES: LanguageCard[] = [
  { native: 'Wolayttatto', name: 'Wolaytta', region: 'Wolaytta Zone & South', text: 'Hospitals, courts, schools & public offices in the south.', gradient: 'from-[#0F2B4D] to-[#0E9384]' },
  { native: 'ትግርኛ', name: 'Tigrinya', region: 'Tigray & Northern Ethiopia', text: 'Public services, healthcare and humanitarian response.', gradient: 'from-[#0A1B33] to-[#D9A23B]' },
];

const STEPS: Array<{ icon: LucideIcon; title: string; text: string }> = [
  { icon: Languages, title: 'Select Ethiopian Languages', text: 'Pick the speaker’s language and the staff language. Both must be one of Amharic, English, Afaan Oromo, Sidama, Wolaytta, or Tigrinya.' },
  { icon: Send, title: 'Send Your Request', text: 'Choose your Ethiopian service desk and audio or video preference in seconds.' },
  { icon: Headphones, title: 'Connect with a Local Interpreter', text: 'Speak live over low-bandwidth audio or HD video optimized for Ethiopian networks.' },
];

const TRANSCRIPTS = [
  { from: 'English', text: 'Hello, how can we help?', to: 'አማርኛ', translation: 'ሰላም፣ እንዴት ልርዳዎት?', tone: 'bg-white/10' },
  { from: 'Afaan Oromoo', text: 'Rakkoon koo mataa na dhukkuba.', to: 'English', translation: 'My head hurts.', tone: 'bg-[#0E9384]/30' },
  { from: 'ትግርኛ', text: 'ሕማምካ ኣበይ እዩ?', to: 'English', translation: 'Where is your pain?', tone: 'bg-white/10' },
];

const pageMotion = {
  initial: { opacity: 0, y: 32 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '0px 0px -60px 0px' },
  transition: { duration: 0.7, ease: [0.22, 1, 0.36, 1] as const },
};

function scrollToSection(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

const LandingPage: React.FC<LandingPageProps> = ({ onLogin }) => {
  const reduceMotion = useReducedMotion();
  const [solidHeader, setSolidHeader] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [active, setActive] = useState<string>('home');
  const [showAllServices, setShowAllServices] = useState(false);
  const [showAllLanguages, setShowAllLanguages] = useState(false);
  const [clock, setClock] = useState('00:42');
  const [shownLines, setShownLines] = useState(reduceMotion ? TRANSCRIPTS.length : 0);

  useEffect(() => {
    const onScroll = () => setSolidHeader(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const nodes = NAV.map((item) => document.getElementById(item.id)).filter((node): node is HTMLElement => Boolean(node));
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible?.target.id) setActive(visible.target.id);
      },
      { rootMargin: '-45% 0px -50% 0px', threshold: [0.1, 0.25, 0.5] },
    );
    nodes.forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const started = Date.now();
    const tick = () => {
      const total = Math.floor((Date.now() - started) / 1000) + 42;
      setClock(`${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`);
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (reduceMotion) {
      setShownLines(TRANSCRIPTS.length);
      return;
    }
    let timers: number[] = [];
    const cycle = () => {
      setShownLines(0);
      timers = TRANSCRIPTS.map((_, index) => window.setTimeout(() => setShownLines(index + 1), 700 + index * 1900));
      timers.push(window.setTimeout(cycle, 9800));
    };
    cycle();
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [reduceMotion]);

  const services = showAllServices ? [...SERVICES, ...MORE_SERVICES] : SERVICES;
  const languages = showAllLanguages ? [...LANGUAGES, ...MORE_LANGUAGES] : LANGUAGES;

  const go = (id: string) => {
    setMenuOpen(false);
    scrollToSection(id);
  };

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#F6F7F4] text-[#0A1B33] [scroll-padding-top:5rem]">
      <style>{`
        @keyframes orzo-drift { 0%,100% { transform: translate3d(0,0,0) rotate(0); } 50% { transform: translate3d(16px,-26px,0) rotate(7deg); } }
        @keyframes orzo-spin { to { transform: rotate(360deg); } }
        @keyframes orzo-float { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-10px); } }
        @keyframes orzo-wave { 0%,100% { height: 10px; } 50% { height: var(--h); } }
        .orzo-drift { animation: orzo-drift 11s ease-in-out infinite; }
        .orzo-spin { animation: orzo-spin 70s linear infinite; }
        .orzo-float { animation: orzo-float 5s ease-in-out infinite; }
        .orzo-wave { animation: orzo-wave 1.5s ease-in-out infinite; }
        @media (prefers-reduced-motion: reduce) {
          .orzo-drift, .orzo-spin, .orzo-float, .orzo-wave { animation: none !important; }
        }
      `}</style>

      <header
        className={`fixed inset-x-0 top-0 z-50 transition-all duration-500 ${solidHeader ? 'bg-[#0A1B33]/85 backdrop-blur-xl' : ''}`}
        style={{ paddingTop: 'env(safe-area-inset-top, 0px)' }}
      >
        <nav aria-label="Main" className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 sm:px-8">
          <button type="button" onClick={() => go('home')} className="flex items-center gap-3 text-left cursor-pointer">
            <img
              src="/orzo-logo.jpg"
              alt=""
              className="h-10 w-10 shrink-0 rounded-full object-cover ring-1 ring-white/30 sm:h-11 sm:w-11"
            />
            <span className="leading-tight">
              <span className="block font-extrabold text-white">ORZO Ethiopia</span>
              <span className="block text-[11px] text-white/60">Translation &amp; Interpretation</span>
            </span>
          </button>
          <ul className="hidden items-center gap-1 lg:flex">
            {NAV.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => go(item.id)}
                  className={`rounded-full px-4 py-2 text-sm font-semibold transition-all duration-300 cursor-pointer ${
                    active === item.id ? 'bg-white/15 text-white' : 'text-white/70 hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              </li>
            ))}
          </ul>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onLogin}
              className="hidden rounded-full px-5 py-2.5 text-sm font-bold text-[#0A1B33] transition hover:bg-white sm:inline-block cursor-pointer"
              style={{ backgroundColor: GOLD }}
            >
              Login
            </button>
            <button
              type="button"
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((open) => !open)}
              className="grid h-11 w-11 place-items-center rounded-full bg-white/10 text-white lg:hidden cursor-pointer"
            >
              {menuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </nav>
        <div aria-hidden={!menuOpen} className={`mx-4 overflow-hidden rounded-3xl bg-[#0A1B33]/95 backdrop-blur-xl transition-all duration-500 lg:hidden ${menuOpen ? 'mb-4 max-h-96 opacity-100' : 'pointer-events-none max-h-0 opacity-0'}`}>
          <div className="p-3">
            {NAV.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => go(item.id)}
                className="block w-full rounded-2xl px-4 py-3.5 text-left font-semibold text-white/80 cursor-pointer"
              >
                {item.label}
              </button>
            ))}
            <button type="button" onClick={onLogin} className="mt-2 block w-full rounded-2xl px-4 py-3.5 text-center font-bold text-[#0A1B33] cursor-pointer" style={{ backgroundColor: GOLD }}>
              Login
            </button>
          </div>
        </div>
      </header>

      <main>
        <section id="home" className="relative scroll-mt-20 overflow-hidden bg-[#0A1B33] pb-28 pt-32 text-white sm:pt-36">
          <div className="absolute -right-40 -top-40 h-[34rem] w-[34rem] rounded-full bg-[#0E9384]/25 blur-3xl" />
          <div className="absolute -left-32 bottom-0 h-96 w-96 rounded-full bg-[#D9A23B]/15 blur-3xl" />
          <p aria-hidden="true" className="pointer-events-none absolute -left-6 top-24 select-none text-[16rem] font-extrabold leading-none text-white/[.025] sm:text-[22rem]">ሰላም</p>
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 select-none overflow-hidden font-extrabold text-white/[.045]">
            <span className="orzo-drift absolute left-[6%] top-[62%] text-8xl" style={{ animationDuration: '13s' }}>አ</span>
            <span className="orzo-drift absolute left-[38%] top-[12%] text-6xl" style={{ animationDelay: '-4s', animationDuration: '10s' }}>ሰ</span>
            <span className="orzo-drift absolute left-[46%] bottom-[14%] text-7xl" style={{ animationDelay: '-7s', animationDuration: '14s' }}>ል</span>
            <span className="orzo-drift absolute right-[8%] top-[10%] text-8xl" style={{ animationDelay: '-2s', animationDuration: '12s' }}>ጸ</span>
            <span className="orzo-drift absolute right-[4%] bottom-[18%] text-6xl" style={{ animationDelay: '-9s', animationDuration: '11s' }}>ደ</span>
            <span className="orzo-drift absolute left-[24%] top-[40%] text-5xl" style={{ animationDelay: '-5s', animationDuration: '9s' }}>ግ</span>
          </div>
          <svg className="absolute inset-x-0 bottom-0 w-full text-[#F6F7F4]" viewBox="0 0 1440 90" preserveAspectRatio="none" aria-hidden="true">
            <path fill="currentColor" d="M0 90V50C240 0 480 0 720 40s480 40 720-10v60z" />
          </svg>
          <div className="relative mx-auto grid max-w-7xl items-center gap-16 px-5 sm:px-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
            <div className="min-w-0">
              <motion.p {...pageMotion} className="inline-flex items-center gap-2 rounded-full border border-[#D9A23B]/30 bg-[#D9A23B]/10 px-4 py-1.5 text-sm font-semibold text-[#D9A23B]">
                <span className="h-2 w-2 rounded-full bg-[#D9A23B]" />
                Welcome to ORZO Ethiopia
              </motion.p>
              <motion.h1 {...pageMotion} transition={{ ...pageMotion.transition, delay: 0.1 }} className="mt-6 text-4xl font-extrabold leading-[1.04] tracking-tight sm:text-5xl lg:text-6xl">
                Every Ethiopian voice understood <span className="bg-gradient-to-r from-[#0E9384] via-emerald-300 to-[#D9A23B] bg-clip-text text-transparent">clearly</span>
              </motion.h1>
              <motion.p {...pageMotion} transition={{ ...pageMotion.transition, delay: 0.2 }} className="mt-6 max-w-xl text-lg leading-relaxed text-white/75">
                Real-time Amharic, English, Afaan Oromo, Sidama, Wolaytta, and Tigrinya interpretation for Ethiopian hospitals, courts, public offices, and humanitarian teams.
              </motion.p>
              <motion.div {...pageMotion} transition={{ ...pageMotion.transition, delay: 0.3 }} className="mt-9 flex flex-wrap gap-3">
                <button type="button" onClick={onLogin} className="group inline-flex items-center gap-2 rounded-full bg-[#D9A23B] px-8 py-4 font-bold text-[#0A1B33] shadow-lg shadow-[#D9A23B]/25 transition hover:-translate-y-0.5 hover:bg-white cursor-pointer">
                  Login
                  <ArrowRight className="h-5 w-5 transition duration-300 group-hover:translate-x-1" />
                </button>
                <button type="button" onClick={() => go('contact')} className="rounded-full border border-white/25 bg-white/5 px-8 py-4 font-bold backdrop-blur transition hover:-translate-y-0.5 hover:bg-white/15 cursor-pointer">
                  Contact Now
                </button>
              </motion.div>
              <ul className="mt-10 grid max-w-xl grid-cols-2 gap-2.5 sm:grid-cols-3" aria-label="Supported languages">
                {CHIPS.map((chip) => (
                  <li key={chip} className="flex items-center gap-2 rounded-2xl bg-white/[.07] px-3.5 py-2.5 text-sm font-semibold ring-1 ring-white/10">
                    <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#D9A23B]" />
                    {chip}
                  </li>
                ))}
              </ul>
            </div>

            <div className="relative mx-auto w-full min-w-0 max-w-md" aria-hidden="true">
              <div className="orzo-spin absolute -inset-8 rounded-full border border-dashed border-white/15">
                <span className="absolute -top-1.5 left-1/2 h-3 w-3 rounded-full bg-[#D9A23B] shadow-[0_0_20px_#D9A23B]" />
              </div>
              <div className="orzo-drift absolute -left-2 top-24 z-10 grid h-12 w-12 place-items-center rounded-2xl bg-white/10 text-[#D9A23B] ring-1 ring-white/15 backdrop-blur sm:-left-10" style={{ animationDuration: '9s' }}>
                <Languages className="h-5 w-5" />
              </div>
              <div className="orzo-drift absolute -right-1 top-44 z-10 grid h-12 w-12 place-items-center rounded-2xl bg-[#0E9384]/40 text-white ring-1 ring-white/20 backdrop-blur sm:-right-9" style={{ animationDelay: '-3s', animationDuration: '12s' }}>
                <HeartPulse className="h-5 w-5" />
              </div>
              <div className="orzo-drift absolute -left-1 bottom-40 z-10 grid h-12 w-12 place-items-center rounded-2xl bg-white/10 text-[#D9A23B] ring-1 ring-white/15 backdrop-blur sm:-left-12" style={{ animationDelay: '-6s', animationDuration: '10s' }}>
                <Scale className="h-5 w-5" />
              </div>
              <div className="orzo-drift absolute -right-2 bottom-24 z-10 grid h-12 w-12 place-items-center rounded-2xl bg-[#D9A23B]/90 text-[#0A1B33] ring-1 ring-white/20 backdrop-blur sm:-right-10" style={{ animationDelay: '-2s', animationDuration: '13s' }}>
                <GraduationCap className="h-5 w-5" />
              </div>
              <div className="orzo-float absolute right-2 top-2 z-10 inline-flex items-center gap-2 rounded-2xl bg-[#D9A23B] px-4 py-2 text-sm font-bold text-[#0A1B33] shadow-xl sm:-right-3 sm:-top-5">
                <Video className="h-4 w-4" />
                HD video ready
              </div>
              <div className="orzo-float absolute bottom-2 left-2 z-10 inline-flex items-center gap-2 rounded-2xl bg-[#0E9384] px-4 py-2 text-sm font-bold shadow-xl sm:-bottom-5 sm:-left-3" style={{ animationDelay: '1.5s' }}>
                <Signal className="h-4 w-4" />
                Low-bandwidth audio
              </div>
              <div className="rounded-[2rem] rounded-tr-md bg-white/[.07] p-5 shadow-2xl ring-1 ring-white/15 backdrop-blur-xl">
                <div className="flex items-center justify-between text-sm">
                  <span className="flex items-center gap-2 font-semibold">
                    <span className="relative flex h-2.5 w-2.5">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-70" />
                      <span className="relative h-2.5 w-2.5 rounded-full bg-emerald-400" />
                    </span>
                    Live interpretation
                  </span>
                  <span className="rounded-full bg-white/10 px-3 py-1 font-mono text-xs">{clock}</span>
                </div>
                <div className="mt-5 flex items-center gap-3">
                  <div className="min-w-0 flex-1 rounded-2xl bg-white/10 px-3 py-2.5">
                    <p className="text-[11px] text-white/55">Speaker</p>
                    <p className="truncate font-bold">Afaan Oromoo</p>
                  </div>
                  <div className="flex h-10 items-center gap-[3px]">
                    {Array.from({ length: 16 }, (_, index) => (
                      <span
                        key={index}
                        className="orzo-wave w-1 rounded-full bg-gradient-to-t from-[#0E9384] to-[#D9A23B]"
                        style={{ ['--h' as string]: `${18 + ((index * 17) % 40)}px`, animationDelay: `${index * 0.05}s` }}
                      />
                    ))}
                  </div>
                  <div className="min-w-0 flex-1 rounded-2xl bg-white/10 px-3 py-2.5 text-right">
                    <p className="text-[11px] text-white/55">Staff</p>
                    <p className="truncate font-bold">አማርኛ</p>
                  </div>
                </div>
                <div className="mt-5 space-y-3">
                  {TRANSCRIPTS.map((line, index) => (
                    <div
                      key={line.from}
                      className={`rounded-2xl p-3.5 transition duration-700 ${line.tone} ${index < shownLines ? 'translate-y-0 opacity-100' : 'translate-y-3 scale-[.98] opacity-0'}`}
                    >
                      <p className="text-[11px] font-bold text-white/55">{line.from}</p>
                      <p className="font-semibold leading-snug">{line.text}</p>
                      <p className="mt-1.5 border-t border-white/10 pt-1.5 text-sm text-[#D9A23B]">
                        <span className="text-[11px] text-white/50">{line.to} · </span>
                        {line.translation}
                      </p>
                    </div>
                  ))}
                </div>
                <div className="mt-5 flex items-center gap-3 rounded-full bg-[#0A1B33]/60 px-4 py-3 text-sm ring-1 ring-white/10">
                  <span className="grid h-8 w-8 place-items-center rounded-full bg-[#0E9384]">
                    <Mic className="h-4 w-4" />
                  </span>
                  <span className="text-white/70">Local interpreter connected</span>
                  <Video className="ml-auto h-4 w-4 text-[#D9A23B]" />
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="services" className="relative isolate mx-auto max-w-7xl scroll-mt-20 px-5 py-24 sm:px-8">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 select-none overflow-hidden font-extrabold text-[#0A1B33]/[0.045]">
            <span className="orzo-drift absolute -right-10 top-6 text-[7rem] sm:text-[11rem]" style={{ animationDuration: '16s' }}>አገልግሎት</span>
            <span className="orzo-drift absolute -left-16 top-48 h-44 w-44 rounded-full border-[20px] border-[#D9A23B]/15" style={{ animationDuration: '14s' }} />
            <span className="orzo-drift absolute bottom-24 right-6 h-28 w-28 rounded-full bg-[#0E9384]/10" style={{ animationDuration: '12s', animationDelay: '-5s' }} />
          </div>
          <div className="grid gap-6 lg:grid-cols-[1fr_auto] lg:items-end">
            <motion.div {...pageMotion}>
              <p className="font-semibold text-[#0E9384]">ORZO Ethiopia – Translation &amp; Interpretation</p>
              <h2 className="mt-3 text-4xl font-extrabold tracking-tight sm:text-5xl">Ethiopian Service Sectors</h2>
              <p className="mt-3 text-lg text-[#0A1B33]/65">Explore Ethiopian Services</p>
            </motion.div>
            <span className="w-fit rounded-full bg-[#FBF1DA] px-5 py-2 font-bold">Audio &amp; Video</span>
          </div>
          <ul className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-6">
            {services.map((service, index) => {
              const dark = index % 2 === 1;
              const Icon = service.icon;
              return (
                <motion.li
                  key={service.title}
                  {...pageMotion}
                  transition={{ ...pageMotion.transition, delay: (index % 4) * 0.08 }}
                  className={`group relative overflow-hidden transition duration-300 hover:-translate-y-1.5 ${
                    index < 2 ? 'lg:col-span-3' : 'p-7 lg:col-span-2'
                  } ${dark ? 'rounded-[2rem] rounded-bl-md bg-[#0F2B4D] text-white' : 'rounded-[2rem] rounded-br-md bg-white shadow-sm ring-1 ring-[#0A1B33]/5'}`}
                >
                  {service.image ? (
                    <div className="relative h-56 overflow-hidden sm:h-64">
                      <img src={service.image} alt={service.imageAlt || ''} className="h-full w-full object-cover object-center transition duration-500 group-hover:scale-105" />
                      <div className={`absolute inset-0 mix-blend-multiply ${dark ? 'bg-[#0F2B4D]/45' : 'bg-[#0E9384]/25'}`} />
                      <div className={`absolute inset-0 ${dark ? 'bg-gradient-to-t from-[#0F2B4D] via-[#0A1B33]/25 to-[#D9A23B]/20' : 'bg-gradient-to-t from-white via-[#0E9384]/10 to-[#0A1B33]/20'}`} />
                      <span className="absolute inset-x-0 bottom-0 h-1 bg-gradient-to-r from-[#0E9384] via-[#2BB5A6] to-[#D9A23B]" />
                    </div>
                  ) : (
                    <span className={`absolute -right-8 -top-8 h-32 w-32 rounded-full transition-transform duration-500 group-hover:scale-150 ${dark ? 'bg-[#0E9384]/30' : 'bg-[#FBF1DA]'}`} />
                  )}
                  <div className={service.image ? 'p-7 pt-5' : ''}>
                    <span className={`relative grid h-14 w-14 place-items-center rounded-2xl ${dark ? 'bg-[#D9A23B] text-[#0A1B33]' : 'bg-[#0E9384] text-white'}`}>
                      <Icon className="h-7 w-7" />
                    </span>
                    <h3 className="relative mt-6 text-xl font-bold">{service.title}</h3>
                    <p className={`relative mt-2 leading-relaxed ${dark ? 'text-white/70' : 'text-[#0A1B33]/65'}`}>{service.text}</p>
                  </div>
                </motion.li>
              );
            })}
          </ul>
          <div className="mt-12 text-center">
            <button
              type="button"
              aria-expanded={showAllServices}
              onClick={() => setShowAllServices((open) => !open)}
              className="inline-flex items-center gap-2 rounded-full bg-[#0A1B33] px-8 py-4 font-bold text-white transition hover:bg-[#0E9384] cursor-pointer"
            >
              {showAllServices ? 'Show Fewer Services' : 'View All 8 Ethiopian Services'}
              <ChevronDown className={`h-5 w-5 transition-transform duration-300 ${showAllServices ? 'rotate-180' : ''}`} />
            </button>
          </div>
        </section>

        <section id="languages" className="relative isolate scroll-mt-20 overflow-hidden bg-white py-24">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 select-none overflow-hidden font-extrabold text-[#0A1B33]/[0.04]">
            <span className="orzo-drift absolute -left-6 bottom-6 text-[8rem] sm:text-[13rem]" style={{ animationDuration: '17s' }}>ቋንቋ</span>
            <span className="orzo-drift absolute right-[6%] top-10 text-9xl" style={{ animationDelay: '-3s', animationDuration: '12s' }}>ሀ</span>
            <span className="orzo-drift absolute right-[12%] top-[45%] h-36 w-36 rounded-full border-[16px] border-[#0E9384]/10" style={{ animationDuration: '13s', animationDelay: '-4s' }} />
          </div>
          <div className="mx-auto max-w-7xl px-5 sm:px-8">
            <motion.div {...pageMotion}>
              <p className="font-semibold text-[#0E9384]">Ethiopian Language Coverage</p>
              <h2 className="mt-3 max-w-2xl text-4xl font-extrabold tracking-tight sm:text-5xl">Supported Languages in Ethiopia</h2>
            </motion.div>
            <ul className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {languages.map((language, index) => (
                <motion.li
                  key={language.name}
                  {...pageMotion}
                  transition={{ ...pageMotion.transition, delay: (index % 3) * 0.08 }}
                  className="overflow-hidden rounded-[2rem] bg-[#F6F7F4] ring-1 ring-[#0A1B33]/5 transition duration-300 hover:-translate-y-1.5 hover:shadow-xl"
                >
                  <div className={`relative bg-gradient-to-br ${language.gradient} px-7 pb-8 pt-7 text-white`}>
                    <svg className="absolute inset-x-0 -bottom-px w-full text-[#F6F7F4]" viewBox="0 0 400 30" preserveAspectRatio="none" aria-hidden="true">
                      <path fill="currentColor" d="M0 30V14C100-4 200-4 300 12S380 22 400 14v16z" />
                    </svg>
                    <p className="text-3xl font-extrabold">{language.native}</p>
                    <p className="mt-1 text-sm text-white/70">{language.name}</p>
                  </div>
                  <div className="p-7 pt-3">
                    <p className="flex items-center gap-2 font-bold text-[#0E9384]">
                      <MapPin className="h-4 w-4" />
                      {language.region}
                    </p>
                    <p className="mt-2 leading-relaxed text-[#0A1B33]/65">{language.text}</p>
                    <div className="mt-6 flex items-center justify-between">
                      <span className="rounded-full bg-[#FBF1DA] px-3 py-1 text-sm font-semibold">Audio &amp; Video</span>
                      <button type="button" onClick={onLogin} className="inline-flex items-center gap-1.5 rounded-full bg-[#0A1B33] px-5 py-2.5 text-sm font-bold text-white transition duration-300 hover:bg-[#0E9384] cursor-pointer">
                        Request
                        <ArrowUpRight className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </motion.li>
              ))}
            </ul>
            <div className="mt-12 text-center">
              <button
                type="button"
                aria-expanded={showAllLanguages}
                onClick={() => setShowAllLanguages((open) => !open)}
                className="inline-flex items-center gap-2 rounded-full border-2 border-[#0A1B33] px-8 py-3.5 font-bold transition hover:bg-[#0A1B33] hover:text-white cursor-pointer"
              >
                {showAllLanguages ? 'Show Fewer Languages' : 'View All Ethiopian Languages'}
                <ChevronDown className={`h-5 w-5 transition-transform duration-300 ${showAllLanguages ? 'rotate-180' : ''}`} />
              </button>
            </div>
          </div>
        </section>

        <section id="how" className="relative isolate scroll-mt-20 overflow-hidden bg-[#0A1B33] py-24 text-white">
          <div className="absolute -left-24 top-10 h-80 w-80 rounded-full bg-[#0E9384]/20 blur-3xl" />
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 select-none overflow-hidden font-extrabold text-white/[.035]">
            <span className="orzo-drift absolute -right-6 bottom-4 text-[9rem] sm:text-[15rem]" style={{ animationDuration: '18s' }}>ድምፅ</span>
            <span className="orzo-spin absolute -right-24 top-10 h-72 w-72 rounded-full border border-dashed border-white/10" />
          </div>
          <div className="relative mx-auto max-w-7xl px-5 sm:px-8">
            <motion.div {...pageMotion} className="max-w-2xl">
              <p className="font-semibold text-[#D9A23B]">How It Works</p>
              <h2 className="mt-3 text-4xl font-extrabold tracking-tight sm:text-5xl">Three Steps to Connect</h2>
              <p className="mt-4 text-lg text-white/70">Designed for speed, clinical/legal privacy, and reliable audio even on Ethiopian mobile networks.</p>
            </motion.div>
            <ol className="relative mt-16 grid gap-12 lg:grid-cols-3 lg:gap-8">
              <span className="absolute left-[16%] right-[16%] top-10 hidden border-t-2 border-dashed border-[#D9A23B]/50 lg:block" />
              {STEPS.map((step, index) => {
                const Icon = step.icon;
                return (
                  <motion.li key={step.title} {...pageMotion} transition={{ ...pageMotion.transition, delay: index * 0.15 }} className="relative">
                    <div className="relative grid h-20 w-20 place-items-center rounded-[1.75rem] rounded-tr-md text-white ring-4 ring-[#0A1B33]" style={{ background: `linear-gradient(to bottom right, ${TEAL}, ${DEEP})` }}>
                      <Icon className="h-8 w-8" />
                    </div>
                    <span className="absolute right-2 top-0 select-none text-8xl font-extrabold leading-none text-white/[.07] lg:right-6">0{index + 1}</span>
                    <p className="mt-6 text-sm font-bold text-[#D9A23B]">Step 0{index + 1}</p>
                    <h3 className="mt-1 text-2xl font-bold">{step.title}</h3>
                    <p className="mt-3 max-w-sm leading-relaxed text-white/70">{step.text}</p>
                  </motion.li>
                );
              })}
            </ol>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-5 py-24 sm:px-8">
          <motion.div {...pageMotion} className="relative overflow-hidden rounded-[2.5rem] rounded-tl-[6rem] px-8 py-16 text-center text-white sm:px-16" style={{ background: `linear-gradient(to bottom right, ${TEAL}, ${DEEP})` }}>
            <span className="absolute -bottom-20 -right-16 h-64 w-64 rounded-full bg-[#D9A23B]/30 blur-2xl" />
            <h2 className="relative mx-auto max-w-2xl text-4xl font-extrabold tracking-tight sm:text-5xl">Ready to be understood in your language?</h2>
            <p className="relative mx-auto mt-5 max-w-xl text-lg text-white/80">Log in to request an audio or video interpreter for your desk, clinic, or courtroom.</p>
            <button type="button" onClick={onLogin} className="relative mt-9 inline-flex items-center gap-2 rounded-full bg-[#D9A23B] px-9 py-4 font-bold text-[#0A1B33] shadow-xl transition hover:-translate-y-0.5 hover:bg-white cursor-pointer">
              <LogIn className="h-5 w-5" />
              Login
            </button>
          </motion.div>
        </section>
      </main>

      <footer id="contact" className="relative isolate scroll-mt-20 overflow-hidden bg-[#0A1B33] text-white">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 select-none overflow-hidden font-extrabold text-white/[.03]">
          <span className="orzo-drift absolute -right-6 bottom-8 whitespace-nowrap text-[6rem] sm:text-[12rem]" style={{ animationDuration: '18s' }}>ኢትዮጵያ</span>
        </div>
        <div className="mx-auto grid max-w-7xl gap-12 px-5 py-16 sm:px-8 md:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            <p className="text-lg font-extrabold">ORZO Ethiopia</p>
            <p className="text-xs text-white/60">Translation &amp; Interpretation</p>
            <p className="mt-5 max-w-md leading-relaxed text-white/65">
              Real-time Amharic, English, Afaan Oromo, Sidama, Wolaytta, and Tigrinya interpretation for Ethiopian hospitals, courts, public offices, and humanitarian teams.
            </p>
          </div>
          <nav aria-label="Quick links">
            <h3 className="font-bold text-[#D9A23B]">Quick Links</h3>
            <ul className="mt-4 space-y-2.5">
              {NAV.map((item) => (
                <li key={item.id}>
                  <button type="button" onClick={() => go(item.id)} className="text-white/70 hover:text-white cursor-pointer">
                    {item.label}
                  </button>
                </li>
              ))}
            </ul>
          </nav>
          <div>
            <h3 className="font-bold text-[#D9A23B]">Contact Information</h3>
            <ul className="mt-4 space-y-3 text-white/70">
              <li>
                <a className="flex items-center gap-3 hover:text-white" href="tel:+251110000000">
                  <Phone className="h-4 w-4 shrink-0 text-[#0E9384]" />
                  Phone: +251 11 000 0000
                </a>
              </li>
              <li>
                <a className="flex items-center gap-3 hover:text-white" href="mailto:support@orzo.et">
                  <Mail className="h-4 w-4 shrink-0 text-[#0E9384]" />
                  Email: support@orzo.et
                </a>
              </li>
              <li className="flex items-start gap-3">
                <MapPin className="mt-1 h-4 w-4 shrink-0 text-[#0E9384]" />
                Address: Bole Sub-City, Addis Ababa, Ethiopia
              </li>
            </ul>
            <button type="button" onClick={onLogin} className="mt-5 inline-block font-bold text-[#D9A23B] hover:text-white cursor-pointer">
              Log in →
            </button>
          </div>
        </div>
        <p className="border-t border-white/10 px-5 py-6 text-center text-sm text-white/50" style={{ paddingBottom: 'calc(1.5rem + env(safe-area-inset-bottom, 0px))' }}>
          © 2026 Addis Ababa, Ethiopia. All rights reserved.
        </p>
      </footer>
    </div>
  );
};

export { LandingPage };
