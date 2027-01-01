"use client";

import { useState } from "react";
import { useLocale } from "next-intl";
import { ArrowUp, CheckCircle2, Loader2, Mail, Phone } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { telHref, usePublicContact } from "@/hooks/usePublicContact";
import { useSubscribeNewsletterMutation } from "@/redux/api/websiteApi";

/*
 * Site footer for all public pages that use the site navbar (home, about, event,
 * speakers, exhibitors, booths, gallery, help, sponsor, register, browse events…).
 * Not used on standalone pages such as invitation cards and digital passes.
 */

const FOOTER_COLUMNS = [
  {
    title: "About",
    links: [
      { label: "About MINTEX", href: "/about" },
      { label: "Gallery", href: "/gallery" },
      { label: "Help & Contact", href: "/help" },
    ],
  },
  {
    title: "The Expo",
    links: [
      { label: "Event overview", href: "/event" },
      { label: "Speakers", href: "/speakers" },
      { label: "Exhibitors", href: "/exhibitors" },
      { label: "Booths", href: "/floor-plan" },
    ],
  },
  {
    title: "Take part",
    links: [
      { label: "Register", href: "/register" },
      { label: "Book a booth", href: "/reserve" },
      { label: "Become a sponsor", href: "/sponsor" },
      { label: "FAQs", href: "/help" },
    ],
  },
];

const linkClass =
  "inline-block rounded py-0.5 text-white/85 underline-offset-4 outline-none hover:text-white hover:underline focus-visible:ring-2 focus-visible:ring-golden-bright";

// Design F2: newsletter strip on top, then brand + contact and three link columns, then the bottom bar.
export function SiteFooter() {
  return (
    <footer className="bg-[#031E2D] px-4 text-[15px] text-white/85 sm:px-6">
      <div className="mx-auto max-w-[1280px]">
        <NewsletterSignup />

        <div className="grid grid-cols-2 gap-x-6 gap-y-10 py-14 md:grid-cols-[minmax(0,1.6fr)_repeat(3,minmax(0,1fr))] md:gap-10">
          <div className="col-span-2 flex flex-col gap-5 md:col-span-1">
            <div className="flex items-center gap-3.5">
              <img src="/logo-only.svg" alt="" width={64} height={64} className="size-16 shrink-0" />
              <span className="flex flex-col">
                <span className="text-lg font-bold text-white">MINTEX Ethiopia</span>
                <span className="text-sm text-white/70">Ministry of Mines</span>
                <span lang="am" className="text-sm text-white/70">
                  የማዕድን ሚኒስቴር
                </span>
              </span>
            </div>
            <FooterContact />
          </div>
          {FOOTER_COLUMNS.map((col, i) => (
            <nav key={col.title} aria-labelledby={`footer-col-${i}`} className={i === 2 ? "col-span-2 sm:col-span-1" : undefined}>
              <h2 id={`footer-col-${i}`} className="mb-4 text-xs font-extrabold uppercase tracking-[0.16em] text-golden-bright">
                {col.title}
              </h2>
              <ul className="flex flex-col gap-2.5">
                {col.links.map((l) => (
                  <li key={l.label}>
                    <Link href={l.href} className={linkClass}>
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="flex flex-col gap-3 border-t border-white/10 py-6 text-sm text-white/60 sm:flex-row sm:items-center sm:justify-between">
          <span>© {new Date().getFullYear()} MINTEX Ethiopia · Ministry of Mines. All rights reserved.</span>
          <span className="flex items-center gap-4">
            Powered by WAFA
            <BackToTop />
          </span>
        </div>
      </div>
    </footer>
  );
}

function BackToTop() {
  const onClick = () => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
    // Move keyboard focus back to the top of the page too.
    const target = document.querySelector<HTMLElement>("#main-content, main, h1");
    if (target) {
      if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
      target.focus({ preventScroll: true });
    }
  };
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex h-[38px] items-center gap-2 rounded-full border border-white/20 px-3.5 font-bold text-white transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-golden-bright"
    >
      <ArrowUp className="size-4" aria-hidden="true" />
      Back to top
    </button>
  );
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Contact lines from Settings › Branding; renders nothing when none are set. */
function FooterContact() {
  const { email, phone } = usePublicContact();
  if (!email && !phone) return null;
  const contactClass =
    "inline-flex min-h-9 items-center gap-2.5 break-all rounded text-white/85 underline-offset-4 outline-none hover:text-white hover:underline focus-visible:ring-2 focus-visible:ring-golden-bright";
  return (
    <div className="flex flex-col items-start gap-1">
      {email && (
        <a href={`mailto:${email}`} className={contactClass}>
          <Mail className="size-4 shrink-0 text-golden-bright" aria-hidden="true" />
          {email}
        </a>
      )}
      {phone && (
        <a href={telHref(phone)} className={contactClass}>
          <Phone className="size-4 shrink-0 text-golden-bright" aria-hidden="true" />
          {phone}
        </a>
      )}
    </div>
  );
}

function NewsletterSignup() {
  const locale = useLocale();
  const [email, setEmail] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [subscribe, { isLoading }] = useSubscribeNewsletterMutation();

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const value = email.trim();
    if (!EMAIL_RE.test(value)) {
      setError("Enter a valid email address, like name@company.com.");
      return;
    }
    setError(null);
    try {
      await subscribe({ email: value, locale, source: "footer", website: honeypot }).unwrap();
      setDone(true);
      setEmail("");
    } catch (err) {
      const data = (err as { data?: { message?: string; error?: { message?: string } } })?.data;
      setError(data?.error?.message || data?.message || "Could not subscribe right now. Please try again.");
    }
  };

  return (
    <section aria-labelledby="footer-news-title" className="grid items-center gap-6 border-b border-white/10 py-11 md:grid-cols-2 md:gap-12">
      <div>
        <h2 id="footer-news-title" className="text-[26px] font-extrabold tracking-tight text-white">
          Stay informed
        </h2>
        <p className="mt-1.5 text-white/70">Dates, speakers and registration openings, by email.</p>
      </div>
      {done ? (
        <p role="status" className="flex items-start gap-2 text-white">
          <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-golden-bright" aria-hidden="true" />
          Thank you. You will receive MINTEX news and updates by email.
        </p>
      ) : (
        <form noValidate onSubmit={onSubmit} className="flex flex-col gap-2">
          <label htmlFor="footer-email" className="sr-only">
            Your email address for MINTEX news
          </label>
          <div className="absolute -left-[9999px] h-px w-px overflow-hidden" aria-hidden="true">
            <input
              name="website"
              type="text"
              tabIndex={-1}
              autoComplete="off"
              value={honeypot}
              onChange={(e) => setHoneypot(e.target.value)}
            />
          </div>
          <div className="flex gap-2">
            <input
              id="footer-email"
              type="email"
              inputMode="email"
              autoComplete="email"
              placeholder="you@company.com"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (error) setError(null);
              }}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? "footer-email-error" : undefined}
              className="h-[52px] min-w-0 flex-1 rounded-full border border-white/25 bg-white/[0.08] px-5 text-base text-white placeholder:text-white/55 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-golden-bright aria-[invalid=true]:border-red-300"
            />
            <button
              type="submit"
              disabled={isLoading}
              className="inline-flex h-[52px] shrink-0 items-center gap-1.5 rounded-full bg-golden-bright px-5 font-extrabold text-[#052B40] transition-colors hover:bg-[#F0D07D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white disabled:cursor-wait disabled:opacity-80 sm:px-6"
            >
              {isLoading && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
              Subscribe
            </button>
          </div>
          {error && (
            <p id="footer-email-error" className="pl-5 text-sm font-medium text-red-200">
              {error}
            </p>
          )}
        </form>
      )}
    </section>
  );
}
