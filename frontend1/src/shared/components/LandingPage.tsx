import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  BriefcaseBusiness,
  ChevronDown,
  GraduationCap,
  HeartPulse,
  Languages,
  MapPin,
  Scale,
  ShieldCheck,
  Video,
  Users,
} from 'lucide-react';

interface LandingPageProps {
  onLogin: () => void;
}

const services = [
  {
    icon: HeartPulse,
    title: 'Healthcare & Clinics',
    text: 'Clear patient–doctor communication in Ethiopian hospitals, health centers, and maternal clinics.',
  },
  {
    icon: Scale,
    title: 'Courts & Legal Aid',
    text: 'Accurate interpretation for federal and regional courts, woreda desks, and legal proceedings.',
  },
  {
    icon: BriefcaseBusiness,
    title: 'Public & Kebele Services',
    text: 'Serve citizens across immigration, municipal offices, banks, and community desks.',
  },
  {
    icon: GraduationCap,
    title: 'Education & NGOs',
    text: 'Support Ethiopian universities, schools, and humanitarian field teams nationwide.',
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
  { name: 'Amharic', native: 'አማርኛ', region: 'Federal / Nationwide' },
  { name: 'Afaan Oromoo', native: 'Oromiffa', region: 'Oromia & Addis Ababa' },
  { name: 'Tigrinya', native: 'ትግርኛ', region: 'Tigray & Northern Desks' },
  { name: 'Somali', native: 'Af-Soomaali', region: 'Somali Region & Dire Dawa' },
  { name: 'Sidama', native: 'Sidaamu Afoo', region: 'Sidama Region' },
  { name: 'Wolaytta', native: 'Wolayttatto', region: 'South Ethiopia' },
  { name: 'English', native: 'English', region: 'Institutional & Medical' },
  { name: 'Arabic', native: 'العربية', region: 'Regional & Diplomatic' },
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
  const [openQuestion, setOpenQuestion] = useState<number | null>(0);
  const [showAllLanguages, setShowAllLanguages] = useState(false);
  const visibleLanguages = showAllLanguages ? ethiopianLanguages : ethiopianLanguages.slice(0, 4);

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#F8FAFC] text-[#111827]">
      {/* Subtle Ethiopian tricolor top ribbon */}
      <div className="h-1.5 w-full bg-gradient-to-r from-emerald-600 via-amber-400 to-red-600" />

      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-xl">
        <div className="mx-auto flex h-20 max-w-[1380px] items-center justify-between px-5 lg:px-8">
          <a href="#top" className="flex items-center gap-3">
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
          </a>

          <nav className="hidden items-center gap-8 text-sm font-bold text-slate-600 lg:flex">
            <a className="text-[#0d3b9e]" href="#top">Home</a>
            <a className="hover:text-[#059669]" href="#services">Services</a>
            <a className="hover:text-[#059669]" href="#languages">Ethiopian Languages</a>
            <a className="hover:text-[#059669]" href="#how">How It Works</a>
            <a className="hover:text-[#059669]" href="#help">Contact</a>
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
      </header>

      <main id="top">
        <section id="about" className="relative overflow-hidden">
          <div className="mx-auto grid min-h-[620px] max-w-[1380px] items-center gap-8 px-5 py-12 lg:grid-cols-[52%_48%] lg:px-8">
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              className="relative z-10 max-w-3xl"
            >
              <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm font-bold text-emerald-800">
                <MapPin className="h-4 w-4 text-emerald-600" /> Built for Ethiopia · Serving All Regions
              </div>
              <h1 className="text-[2.9rem] font-black leading-[1.05] tracking-[-0.04em] text-[#0f172a] sm:text-[4rem] lg:text-[4.85rem]">
                Every Ethiopian voice
                <span className="block">
                  understood <span className="bg-gradient-to-r from-emerald-700 via-teal-600 to-blue-700 bg-clip-text text-transparent">clearly</span>
                </span>
              </h1>
              <p className="mt-6 max-w-xl text-lg leading-8 text-slate-600">
                Real-time Amharic, Afaan Oromoo, Tigrinya, Somali, Sidama, and Wolaytta interpretation for Ethiopian hospitals, courts, public offices, and humanitarian teams.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={onLogin}
                  className="flex h-14 items-center gap-3 rounded-2xl bg-gradient-to-r from-[#0d3b9e] via-[#0e7490] to-[#059669] px-7 text-base font-bold text-white shadow-xl shadow-blue-900/20 hover:-translate-y-1 transition cursor-pointer"
                >
                  Request an Interpreter <ArrowRight className="h-5 w-5" />
                </button>
                <a
                  href="#services"
                  className="flex h-14 items-center gap-3 rounded-2xl border-2 border-slate-200 bg-white px-7 text-base font-bold text-slate-800 hover:border-emerald-500 transition"
                >
                  Explore Services
                </a>
              </div>
              <div className="mt-8 flex flex-wrap gap-x-6 gap-y-3 text-sm font-bold text-slate-600">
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
              className="relative min-h-[430px] self-center lg:min-h-[520px]"
            >
              <div className="absolute inset-4 rounded-[3rem] bg-[radial-gradient(circle_at_70%_30%,#d1fae5,transparent_45%),linear-gradient(145deg,#eff6ff,#fefce8)] border border-emerald-100" />
              <img
                src="/ethiopia-hero.jpg"
                alt="Ethiopian interpreter on ORZO platform"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).src = '/welcome-illustration.png';
                }}
                className="relative z-10 mx-auto h-[420px] lg:h-[500px] w-full rounded-[2.5rem] object-cover object-top shadow-2xl"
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

        <section id="services" className="mx-auto max-w-[1380px] px-5 pb-16 lg:px-8">
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
            {services.map((service) => (
              <article key={service.title} className="group relative overflow-hidden rounded-3xl border border-slate-200/90 bg-white p-6 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:border-emerald-400 hover:shadow-xl hover:shadow-emerald-100/60">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100 transition-colors group-hover:bg-emerald-600 group-hover:text-white">
                  <service.icon className="h-6 w-6" />
                </div>
                <h2 className="mt-5 text-lg font-black text-slate-900">{service.title}</h2>
                <p className="mt-2 min-h-12 text-sm leading-6 text-slate-500">{service.text}</p>
                <button type="button" onClick={onLogin} className="mt-4 flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 text-emerald-700 transition-colors group-hover:border-emerald-600 group-hover:bg-emerald-600 group-hover:text-white cursor-pointer" aria-label={`Request ${service.title}`}>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </article>
            ))}
          </div>
        </section>

        <section id="how" className="bg-[#0f172a] py-20 text-white">
          <div className="mx-auto max-w-[1380px] px-5 lg:px-8">
            <div className="text-center">
              <p className="text-sm font-black uppercase tracking-[0.24em] text-amber-300">How it works in Ethiopia</p>
              <h2 className="mt-3 text-3xl font-black sm:text-4xl">Three steps to clear communication</h2>
            </div>
            <div className="mt-12 grid gap-6 md:grid-cols-3">
              {steps.map((step, index) => (
                <article key={step.title} className="rounded-3xl border border-white/10 bg-white/[0.06] p-7 backdrop-blur-sm transition-colors hover:border-emerald-400/50 hover:bg-white/[0.09]">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-sm font-black shadow-lg">{index + 1}</div>
                  <h3 className="mt-5 text-xl font-black">{step.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-slate-300">{step.text}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto grid max-w-[1380px] gap-5 px-5 py-16 lg:grid-cols-[1fr_360px] lg:px-8">
          <div id="languages" className="rounded-[1.75rem] border border-slate-200 bg-white p-7 shadow-sm">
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

          <aside id="help" className="rounded-[1.75rem] bg-gradient-to-br from-amber-400 to-amber-500 p-7 text-[#111827]">
            <ShieldCheck className="h-8 w-8" />
            <h2 className="mt-5 text-2xl font-black">Need dialect help?</h2>
            <p className="mt-2 text-sm font-medium leading-6">Sign in and use ORZO Support for Ethiopian dialect identification and urgent dispatch help.</p>
            <button type="button" onClick={onLogin} className="mt-6 h-11 rounded-xl bg-[#111827] px-5 text-sm font-bold text-white cursor-pointer hover:bg-slate-800">
              Contact Support
            </button>
          </aside>
        </section>

        <section className="mx-auto max-w-[1380px] px-5 pb-16 lg:px-8">
          <div className="rounded-[1.75rem] border border-slate-200 bg-white p-7">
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
            <a href="#about">About ORZO</a>
            <a href="#languages">Ethiopian Languages</a>
            <a href="#how">How It Works</a>
            <button type="button" onClick={onLogin} className="cursor-pointer hover:text-white">Log in</button>
          </div>
        </div>
      </footer>
    </div>
  );
};
