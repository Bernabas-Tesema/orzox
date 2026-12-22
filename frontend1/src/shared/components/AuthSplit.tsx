import React from 'react';

const LANGUAGES = ['አማርኛ', 'English', 'Afaan Oromoo', 'Sidaamu Afoo', 'Wolayttatto', 'ትግርኛ'];

export function AuthBrandPanel({
  eyebrow,
  title,
  accent,
}: {
  eyebrow: string;
  title: string;
  accent: string;
}) {
  return (
    <aside className="relative flex min-h-[220px] flex-col justify-center overflow-hidden rounded-[2rem] bg-[#0F2B4D] p-6 text-white shadow-[0_30px_80px_-40px_rgba(0,0,0,0.7)] sm:p-8 lg:min-h-[680px] lg:justify-between lg:p-10">
      <div className="orzo-grid absolute inset-0" aria-hidden="true" />
      <div className="pointer-events-none absolute -left-16 bottom-0 h-64 w-64 rounded-full bg-[#0E9384]/45 blur-3xl" aria-hidden="true" />
      <div className="pointer-events-none absolute -right-10 top-0 h-56 w-56 rounded-full bg-[#D9A23B]/25 blur-3xl" aria-hidden="true" />
      <p aria-hidden="true" className="pointer-events-none absolute -right-4 top-16 select-none text-[7rem] font-extrabold leading-none text-white/[.06] lg:text-[9rem]">ሰላም</p>

      <div className="relative flex items-center gap-3">
        <img src="/orzo-logo.jpg" alt="" className="h-12 w-12 rounded-full object-cover ring-2 ring-[#D9A23B]/70" />
        <div>
          <p className="text-lg font-extrabold tracking-tight">ORZO Ethiopia</p>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#D9A23B]">Translation &amp; Interpretation</p>
        </div>
      </div>

      <div className="relative mt-8 hidden overflow-hidden rounded-[1.5rem] bg-white lg:block">
        <img src="/ethiopia-hero.jpg" alt="" className="aspect-[5/4] w-full object-contain" />
      </div>

      <div className="relative mt-6">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#D9A23B]">{eyebrow}</p>
        <h2 className="mt-3 max-w-md text-3xl font-extrabold leading-tight tracking-tight lg:text-4xl">
          {title}{' '}
          <span className="bg-gradient-to-r from-[#2BB5A6] via-emerald-300 to-[#D9A23B] bg-clip-text text-transparent">{accent}</span>
        </h2>
        <ul className="mt-5 hidden grid-cols-2 gap-2 lg:grid" aria-label="Supported languages">
          {LANGUAGES.map((language) => (
            <li key={language} className="rounded-full bg-white/10 px-3 py-1.5 text-center text-xs font-semibold ring-1 ring-white/10">
              {language}
            </li>
          ))}
        </ul>
      </div>
    </aside>
  );
}

export function AuthSplit({ brand, children }: { brand: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="relative min-h-screen overflow-hidden bg-[#0A1B33] px-4 py-5 sm:px-6 sm:py-7">
      <div className="pointer-events-none absolute -left-24 top-8 h-80 w-80 rounded-full bg-[#0E9384]/30 blur-3xl" aria-hidden="true" />
      <div className="pointer-events-none absolute -right-16 bottom-0 h-80 w-80 rounded-full bg-[#D9A23B]/20 blur-3xl" aria-hidden="true" />
      <div className="relative mx-auto grid w-full max-w-6xl gap-4 lg:min-h-[calc(100vh-3.5rem)] lg:grid-cols-2 lg:gap-5">
        {brand}
        <section className="flex items-center justify-center rounded-[2rem] bg-[#F6F7F4] px-5 py-8 shadow-[0_30px_80px_-40px_rgba(0,0,0,0.55)] sm:px-10 sm:py-10 lg:min-h-[680px]">
          <div className="w-full max-w-md">{children}</div>
        </section>
      </div>
    </div>
  );
}
