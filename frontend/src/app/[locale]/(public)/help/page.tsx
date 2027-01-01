"use client";

import { useRef, useState } from "react";
import { useLocale } from "next-intl";
import { CheckCircle2, ChevronDown, Loader2, Mail, MapPin, Phone } from "lucide-react";
import PublicHeader from "@/components/layout/public-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { cn } from "@/lib/utils";
import { telHref, usePublicContact } from "@/hooks/usePublicContact";
import { FaqAnswer, useFaqVars, usePublicFaqs } from "@/features/public-portal/faq/faqContent";
import {
  CONTACT_TOPICS,
  type ContactTopic,
  useSubmitContactMessageMutation,
} from "@/redux/api/websiteApi";

const inputClass =
  "w-full rounded-[10px] border border-slate-300 bg-white px-3.5 text-base text-slate-900 outline-none transition-[border-color,box-shadow] placeholder:text-slate-500 hover:border-slate-400 focus-visible:border-[#073A55] focus-visible:ring-4 focus-visible:ring-[#E8C468]/50 aria-[invalid=true]:border-red-600";
const labelClass = "mb-2 block text-sm font-semibold text-slate-900";
const optionalClass = "font-normal text-slate-500";
const cardClass = "rounded-[16px] bg-white p-6 shadow-[0_10px_28px_rgba(3,30,45,0.08)]";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type FormState = {
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  organization: string;
  topic: ContactTopic;
  message: string;
  website: string; // honeypot
};

const EMPTY: FormState = {
  first_name: "",
  last_name: "",
  email: "",
  phone: "",
  organization: "",
  topic: "GENERAL",
  message: "",
  website: "",
};

type Errors = Partial<Record<keyof FormState, string>>;

function validate(f: FormState): Errors {
  const e: Errors = {};
  if (!f.first_name.trim()) e.first_name = "Enter your first name.";
  if (!f.email.trim()) e.email = "Enter your email address so we can reply.";
  else if (!EMAIL_RE.test(f.email.trim())) e.email = "Enter a valid email address, like name@company.com.";
  if (!f.message.trim()) e.message = "Write your message.";
  else if (f.message.trim().length < 10) e.message = "Your message is too short. Add a little more detail.";
  return e;
}

export default function HelpPage() {
  const locale = useLocale();
  const contact = usePublicContact();
  const { faqs: faqList, isLoading: faqsLoading } = usePublicFaqs();
  const faqVars = useFaqVars();
  const [submitMessage, { isLoading: sending }] = useSubmitContactMessageMutation();

  const [form, setForm] = useState<FormState>(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const formRef = useRef<HTMLFormElement>(null);
  const successRef = useRef<HTMLDivElement>(null);

  const set = (key: keyof FormState) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const value = e.target.value;
    setForm((f) => ({ ...f, [key]: value }));
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError(null);
    const found = validate(form);
    setErrors(found);
    const firstInvalid = (Object.keys(found) as (keyof FormState)[])[0];
    if (firstInvalid) {
      formRef.current?.querySelector<HTMLElement>(`[name="${firstInvalid}"]`)?.focus();
      return;
    }
    try {
      await submitMessage({
        first_name: form.first_name.trim(),
        last_name: form.last_name.trim() || undefined,
        email: form.email.trim(),
        phone: form.phone.trim() || undefined,
        organization: form.organization.trim() || undefined,
        topic: form.topic,
        message: form.message.trim(),
        locale,
        website: form.website,
      }).unwrap();
      setSent(true);
      setForm(EMPTY);
      requestAnimationFrame(() => successRef.current?.focus());
    } catch (err) {
      const data = (err as { status?: number; data?: { message?: string; errors?: Errors; error?: { message?: string } } })
        ?.data;
      if (data?.errors) setErrors(data.errors);
      setServerError(
        data?.error?.message ||
          (data?.errors ? "Please check the highlighted fields." : null) ||
          "Your message could not be sent. Check your connection and try again."
      );
    }
  };

  const contactItems = [
    contact.email && { icon: Mail, label: "Email us", value: contact.email, href: `mailto:${contact.email}` },
    contact.phone && { icon: Phone, label: "Call us", value: contact.phone, href: telHref(contact.phone) },
    contact.address && { icon: MapPin, label: "Visit us", value: contact.address, href: null },
  ].filter(Boolean) as { icon: typeof Mail; label: string; value: string; href: string | null }[];

  const fieldError = (key: keyof FormState) =>
    errors[key] ? (
      <p id={`help-${key}-error`} className="mt-1.5 text-sm font-medium text-red-700">
        {errors[key]}
      </p>
    ) : null;
  const a11y = (key: keyof FormState) => ({
    name: key,
    "aria-invalid": errors[key] ? true : undefined,
    "aria-describedby": errors[key] ? `help-${key}-error` : undefined,
  });

  return (
    <div className="relative min-h-screen bg-[#F4F6F8] font-sans text-slate-800">
      <PublicHeader />

      <header className="bg-[radial-gradient(circle_at_80%_15%,rgba(232,196,104,0.22),transparent_42%),linear-gradient(135deg,#052B40_0%,#073A55_100%)] pb-32 pt-[calc(var(--public-nav-h)+3rem)] text-white">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
          <h1 className="text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl">Help &amp; Contact</h1>
          <p className="mt-4 max-w-2xl text-lg text-white/85">
            Ask about registration, booths, sponsorship or the programme. The organising team reads every message.
          </p>
        </div>
      </header>

      <main className="relative mx-auto -mt-20 grid max-w-[1248px] items-start gap-6 px-4 pb-20 sm:px-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <section aria-labelledby="message-title" className={cn(cardClass, "sm:p-10")}>
          <h2 id="message-title" className="text-2xl font-extrabold text-[#052B40]">
            Send us a message
          </h2>

          {sent ? (
            <div
              ref={successRef}
              tabIndex={-1}
              role="status"
              className="mt-6 rounded-xl border border-green-200 bg-green-50 p-6 outline-none"
            >
              <div className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 size-6 shrink-0 text-green-700" aria-hidden="true" />
                <div>
                  <p className="text-lg font-bold text-green-900">Thank you, your message has been sent.</p>
                  <p className="mt-1 text-green-900/85">
                    The team will reply to the email address you gave us.
                  </p>
                  <button
                    type="button"
                    onClick={() => setSent(false)}
                    className="mt-4 inline-flex min-h-11 items-center font-bold text-[#073A55] underline underline-offset-4 outline-none focus-visible:ring-4 focus-visible:ring-[#E8C468]/50"
                  >
                    Send another message
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <form ref={formRef} noValidate className="mt-6 space-y-5" onSubmit={onSubmit}>
              <p className="text-sm text-slate-600">Fields marked “optional” can be left empty.</p>

              {/* Honeypot: hidden from people and screen readers; bots fill it in. */}
              <div className="absolute -left-[9999px] h-px w-px overflow-hidden" aria-hidden="true">
                <label htmlFor="help-website">Website</label>
                <input
                  id="help-website"
                  name="website"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={form.website}
                  onChange={set("website")}
                />
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor="help-first_name" className={labelClass}>
                    First name
                  </label>
                  <input
                    id="help-first_name"
                    type="text"
                    autoComplete="given-name"
                    maxLength={120}
                    value={form.first_name}
                    onChange={set("first_name")}
                    className={cn(inputClass, "h-12")}
                    {...a11y("first_name")}
                  />
                  {fieldError("first_name")}
                </div>
                <div>
                  <label htmlFor="help-last_name" className={labelClass}>
                    Last name <span className={optionalClass}>(optional)</span>
                  </label>
                  <input
                    id="help-last_name"
                    type="text"
                    autoComplete="family-name"
                    maxLength={120}
                    value={form.last_name}
                    onChange={set("last_name")}
                    className={cn(inputClass, "h-12")}
                    {...a11y("last_name")}
                  />
                </div>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor="help-email" className={labelClass}>
                    Email address
                  </label>
                  <input
                    id="help-email"
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    maxLength={255}
                    placeholder="you@company.com"
                    value={form.email}
                    onChange={set("email")}
                    className={cn(inputClass, "h-12")}
                    {...a11y("email")}
                  />
                  {fieldError("email")}
                </div>
                <div>
                  <label htmlFor="help-phone" className={labelClass}>
                    Phone <span className={optionalClass}>(optional)</span>
                  </label>
                  <input
                    id="help-phone"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    maxLength={50}
                    value={form.phone}
                    onChange={set("phone")}
                    className={cn(inputClass, "h-12")}
                    {...a11y("phone")}
                  />
                </div>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor="help-organization" className={labelClass}>
                    Organisation <span className={optionalClass}>(optional)</span>
                  </label>
                  <input
                    id="help-organization"
                    type="text"
                    autoComplete="organization"
                    maxLength={255}
                    value={form.organization}
                    onChange={set("organization")}
                    className={cn(inputClass, "h-12")}
                    {...a11y("organization")}
                  />
                </div>
                <div>
                  <label htmlFor="help-topic" className={labelClass}>
                    Topic
                  </label>
                  <div className="relative">
                    <select
                      id="help-topic"
                      value={form.topic}
                      onChange={set("topic")}
                      className={cn(inputClass, "h-12 appearance-none pr-10")}
                      {...a11y("topic")}
                    >
                      {CONTACT_TOPICS.map((t) => (
                        <option key={t.value} value={t.value}>
                          {t.label}
                        </option>
                      ))}
                    </select>
                    <ChevronDown
                      className="pointer-events-none absolute right-3 top-1/2 size-5 -translate-y-1/2 text-slate-500"
                      aria-hidden="true"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label htmlFor="help-message" className={labelClass}>
                  Message
                </label>
                <textarea
                  id="help-message"
                  rows={6}
                  maxLength={5000}
                  placeholder="How can we help you?"
                  value={form.message}
                  onChange={set("message")}
                  className={cn(inputClass, "resize-y py-3 leading-relaxed")}
                  {...a11y("message")}
                />
                {fieldError("message")}
              </div>

              {serverError && (
                <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800">
                  {serverError}
                </p>
              )}

              <button
                type="submit"
                disabled={sending}
                className="inline-flex min-h-[54px] w-full items-center justify-center gap-2 rounded-full bg-[#E8C468] px-8 font-extrabold text-[#052B40] transition-colors hover:bg-[#F0D27F] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#E8C468]/50 disabled:cursor-wait disabled:opacity-80 sm:w-auto"
              >
                {sending && <Loader2 className="size-5 animate-spin" aria-hidden="true" />}
                {sending ? "Sending…" : "Send message"}
              </button>
            </form>
          )}
        </section>

        <div className="grid gap-6">
          <section aria-labelledby="contact-title" className={cn(cardClass, "sm:p-8")}>
            <h2 id="contact-title" className="text-xl font-extrabold text-[#052B40]">
              Contact information
            </h2>
            {contactItems.length > 0 ? (
              <ul className="mt-3 divide-y divide-slate-200">
                {contactItems.map(({ icon: Icon, label, value, href }) => {
                  const inner = (
                    <>
                      <Icon className="size-5 shrink-0 text-[#8B6A0E]" aria-hidden="true" />
                      <span className="min-w-0">
                        <span className="block text-sm text-slate-600">{label}</span>
                        <span
                          className={cn(
                            "block whitespace-pre-line break-words font-bold text-[#073A55]",
                            href && "underline-offset-4 group-hover:underline"
                          )}
                        >
                          {value}
                        </span>
                      </span>
                    </>
                  );
                  return (
                    <li key={label}>
                      {href ? (
                        <a
                          href={href}
                          className="group -mx-2 flex min-h-16 items-center gap-4 rounded-xl px-2 py-2 outline-none focus-visible:ring-4 focus-visible:ring-[#E8C468]/50"
                        >
                          {inner}
                        </a>
                      ) : (
                        <div className="-mx-2 flex min-h-16 items-center gap-4 px-2 py-2">{inner}</div>
                      )}
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="mt-3 leading-relaxed text-slate-600">
                {contact.isLoading
                  ? "Loading contact details…"
                  : "Use the form and the organising team will reply by email."}
              </p>
            )}
          </section>

          <section aria-labelledby="faq-title" className={cn(cardClass, "sm:p-8")}>
            <h2 id="faq-title" className="text-xl font-extrabold text-[#052B40]">
              Frequently asked questions
            </h2>
            {faqsLoading ? (
              <p className="mt-3 text-slate-600">Loading questions…</p>
            ) : faqList.length === 0 ? (
              <p className="mt-3 text-slate-600">No questions yet. Use the form to ask the organising team.</p>
            ) : (
            <div className="mt-3 divide-y divide-slate-200">
              {faqList.map((faq, idx) => {
                const isOpen = openFaqIndex === idx;
                return (
                  <div key={faq.faq_id}>
                    <h3>
                      <button
                        type="button"
                        id={`faq-${idx}`}
                        aria-expanded={isOpen}
                        aria-controls={`faq-panel-${idx}`}
                        onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                        className="-mx-2 flex min-h-14 w-[calc(100%+1rem)] items-center justify-between gap-4 rounded-xl px-2 py-3 text-left font-bold text-[#052B40] outline-none focus-visible:ring-4 focus-visible:ring-[#E8C468]/50"
                      >
                        {faq.question}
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
                      <FaqAnswer text={faq.answer} vars={faqVars} />
                    </div>
                  </div>
                );
              })}
            </div>
            )}
          </section>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
