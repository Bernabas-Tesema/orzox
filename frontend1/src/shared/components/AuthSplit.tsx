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
    <aside className="relative flex min-h-0 flex-col overflow-hidden rounded-[1.5rem] bg-[#0F2B4D] px-5 py-4 text-white shadow-[0_30px_80px_-40px_rgba(0,0,0,0.7)] lg:h-full lg:px-6 lg:py-5">
      <div className="orzo-grid absolute inset-0" aria-hidden="true" />
      <div className="pointer-events-none absolute -left-16 bottom-0 h-48 w-48 rounded-full bg-[#0E9384]/45 blur-3xl" aria-hidden="true" />
      <div className="pointer-events-none absolute -right-10 top-0 h-40 w-40 rounded-full bg-[#D9A23B]/25 blur-3xl" aria-hidden="true" />
      <p aria-hidden="true" className="pointer-events-none absolute -right-3 top-10 hidden select-none text-[6.5rem] font-extrabold leading-none text-white/[.06] lg:block">ሰላም</p>

      <div className="relative flex items-center gap-3">
        <img src="/orzo-logo.jpg" alt="" className="h-10 w-10 rounded-full object-cover ring-2 ring-[#D9A23B]/70" />
        <div>
          <p className="text-base font-extrabold tracking-tight">ORZO Ethiopia</p>
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#D9A23B]">Translation &amp; Interpretation</p>
        </div>
      </div>

      <div className="relative mt-3 hidden min-h-0 flex-1 overflow-hidden rounded-[1.15rem] bg-white lg:block">
        <img src="/ethiopia-hero.jpg" alt="" className="h-full w-full object-contain" />
      </div>

      <div className="relative mt-3">
        <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#D9A23B]">{eyebrow}</p>
        <h2 className="mt-1 text-2xl font-extrabold leading-tight tracking-tight lg:text-[1.7rem]">
          {title}{' '}
          <span className="bg-gradient-to-r from-[#2BB5A6] via-emerald-300 to-[#D9A23B] bg-clip-text text-transparent">{accent}</span>
        </h2>
        <ul className="mt-3 hidden grid-cols-3 gap-1.5 lg:grid" aria-label="Supported languages">
          {LANGUAGES.map((language) => (
            <li key={language} className="truncate rounded-full bg-white/10 px-2 py-1 text-center text-[11px] font-semibold ring-1 ring-white/10">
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
    <div className="relative h-dvh overflow-hidden bg-[#0A1B33] p-3 sm:p-4">
      <div className="pointer-events-none absolute -left-24 top-8 h-72 w-72 rounded-full bg-[#0E9384]/30 blur-3xl" aria-hidden="true" />
      <div className="pointer-events-none absolute -right-16 bottom-0 h-72 w-72 rounded-full bg-[#D9A23B]/20 blur-3xl" aria-hidden="true" />
      <div className="relative mx-auto grid h-full w-full max-w-6xl grid-rows-[auto_minmax(0,1fr)] gap-3 lg:grid-cols-2 lg:grid-rows-1">
        {brand}
        <section className="flex min-h-0 items-center justify-center overflow-hidden rounded-[1.5rem] bg-[#F6F7F4] px-5 py-4 shadow-[0_30px_80px_-40px_rgba(0,0,0,0.55)] sm:px-8">
          <div className="w-full max-w-md">{children}</div>
        </section>
      </div>
    </div>
  );
}
