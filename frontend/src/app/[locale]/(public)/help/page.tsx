"use client";

import { useState } from "react";
import { ChevronDown, Mail, Phone } from "lucide-react";
import PublicHeader from "@/components/layout/public-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { cn } from "@/lib/utils";

const FAQS = [
  {
    q: "How can I register for the exhibition?",
    a: "You can register by clicking the 'Login' or 'Check Event' buttons on the homepage to access the registration portal.",
  },
  {
    q: "What are the event dates?",
    a: "MINTEX Ethiopia 2025 is scheduled for November 1st, 2025. Please check the countdown on our homepage for exact timing.",
  },
  {
    q: "How can my company become a sponsor?",
    a: "Please visit the Sponsor page for detailed packages, or contact us using the form below.",
  },
];

const CONTACTS = [
  { icon: Mail, label: "Email us", value: "info@mintexethiopia.com", href: "mailto:info@mintexethiopia.com" },
  { icon: Phone, label: "Call us", value: "+251 11 123 4567", href: "tel:+251111234567" },
];

const inputClass =
  "w-full rounded-[10px] border border-slate-300 bg-white px-3.5 text-base text-slate-900 outline-none transition-[border-color,box-shadow] placeholder:text-slate-500 hover:border-slate-400 focus-visible:border-[#073A55] focus-visible:ring-4 focus-visible:ring-[#E8C468]/50";
const labelClass = "mb-2 block text-sm font-semibold text-slate-900";

export default function HelpPage() {
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  return (
    <div className="relative min-h-screen bg-[#F4F6F8] font-sans text-slate-800">
      <PublicHeader />

      <header className="bg-[radial-gradient(circle_at_80%_15%,rgba(232,196,104,0.22),transparent_42%),linear-gradient(135deg,#052B40_0%,#073A55_100%)] pb-32 pt-[calc(var(--public-nav-h)+3rem)] text-white">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
          <h1 className="text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl">Help &amp; Contact</h1>
          <p className="mt-4 max-w-2xl text-lg text-white/85">We are here to assist you.</p>
        </div>
      </header>

      <main className="relative mx-auto -mt-20 grid max-w-[1248px] items-start gap-6 px-4 pb-20 sm:px-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <section
          aria-labelledby="message-title"
          className="rounded-[16px] bg-white p-6 shadow-[0_10px_28px_rgba(3,30,45,0.08)] sm:p-10"
        >
          <h2 id="message-title" className="text-2xl font-extrabold text-[#052B40]">
            Send us a message
          </h2>
          <form className="mt-6 space-y-5" onSubmit={(e) => e.preventDefault()}>
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label htmlFor="help-first" className={labelClass}>
                  First name
                </label>
                <input id="help-first" type="text" autoComplete="given-name" className={cn(inputClass, "h-12")} />
              </div>
              <div>
                <label htmlFor="help-last" className={labelClass}>
                  Last name
                </label>
                <input id="help-last" type="text" autoComplete="family-name" className={cn(inputClass, "h-12")} />
              </div>
            </div>
            <div>
              <label htmlFor="help-email" className={labelClass}>
                Email address
              </label>
              <input
                id="help-email"
                type="email"
                autoComplete="email"
                placeholder="you@company.com"
                className={cn(inputClass, "h-12")}
              />
            </div>
            <div>
              <label htmlFor="help-message" className={labelClass}>
                Message
              </label>
              <textarea
                id="help-message"
                rows={6}
                placeholder="How can we help you?"
                className={cn(inputClass, "resize-y py-3 leading-relaxed")}
              />
            </div>
            <button
              type="submit"
              className="inline-flex min-h-[54px] w-full items-center justify-center rounded-full bg-[#E8C468] px-8 font-extrabold text-[#052B40] transition-colors hover:bg-[#F0D27F] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#E8C468]/50 sm:w-auto"
            >
              Submit message
            </button>
          </form>
        </section>

        <div className="grid gap-6">
          <section
            aria-labelledby="contact-title"
            className="rounded-[16px] bg-white p-6 shadow-[0_10px_28px_rgba(3,30,45,0.08)] sm:p-8"
          >
            <h2 id="contact-title" className="text-xl font-extrabold text-[#052B40]">
              Contact information
            </h2>
            <ul className="mt-3 divide-y divide-slate-200">
              {CONTACTS.map(({ icon: Icon, label, value, href }) => (
                <li key={label}>
                  <a
                    href={href}
                    className="group -mx-2 flex min-h-16 items-center gap-4 rounded-xl px-2 outline-none focus-visible:ring-4 focus-visible:ring-[#E8C468]/50"
                  >
                    <Icon className="size-5 shrink-0 text-[#8B6A0E]" aria-hidden="true" />
                    <span className="min-w-0">
                      <span className="block text-sm text-slate-600">{label}</span>
                      <span className="block break-words font-bold text-[#073A55] underline-offset-4 group-hover:underline">
                        {value}
                      </span>
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </section>

          <section
            aria-labelledby="faq-title"
            className="rounded-[16px] bg-white p-6 shadow-[0_10px_28px_rgba(3,30,45,0.08)] sm:p-8"
          >
            <h2 id="faq-title" className="text-xl font-extrabold text-[#052B40]">
              Frequently asked questions
            </h2>
            <div className="mt-3 divide-y divide-slate-200">
              {FAQS.map((faq, idx) => {
                const isOpen = openFaqIndex === idx;
                return (
                  <div key={faq.q}>
                    <h3>
                      <button
                        type="button"
                        id={`faq-${idx}`}
                        aria-expanded={isOpen}
                        aria-controls={`faq-panel-${idx}`}
                        onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                        className="-mx-2 flex min-h-14 w-[calc(100%+1rem)] items-center justify-between gap-4 rounded-xl px-2 py-3 text-left font-bold text-[#052B40] outline-none focus-visible:ring-4 focus-visible:ring-[#E8C468]/50"
                      >
                        {faq.q}
                        <ChevronDown
                          className={cn(
                            "size-5 shrink-0 text-slate-500 transition-transform duration-200 motion-reduce:transition-none",
                            isOpen && "rotate-180"
                          )}
                          aria-hidden="true"
                        />
                      </button>
                    </h3>
                    <div
                      id={`faq-panel-${idx}`}
                      role="region"
                      aria-labelledby={`faq-${idx}`}
                      hidden={!isOpen}
                      className="pb-5 pr-9 leading-relaxed text-slate-600"
                    >
                      {faq.a}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
