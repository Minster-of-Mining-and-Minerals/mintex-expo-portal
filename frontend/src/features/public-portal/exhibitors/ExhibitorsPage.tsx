"use client";

import { useMemo, useState } from "react";
import { Link } from "@/i18n/navigation";
import { useSearchParams } from "next/navigation";
import PublicHeader from "@/components/layout/public-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useGetPublicExhibitorBySlugQuery, useGetPublicExhibitorsQuery } from "@/redux/api/eventManagementApi";
import type { CompanyExhibitionProfileItem, CompanyPromotedProductItem } from "@/redux/types/eventManagement";
import { BELOW_NAV_DIALOG } from "@/features/public-portal/event/speakerUi";
import { toFileSrc } from "@/utils/fileUrl";
import { cn } from "@/lib/utils";
import {
  ArrowRight,
  ExternalLink,
  Globe2,
  LayoutGrid,
  List,
  Mail,
  MapPin,
  Package,
  Phone,
  Search,
  Star,
} from "lucide-react";

/** The list endpoint also returns a count and the first three products. */
type Exhibitor = CompanyExhibitionProfileItem & {
  products_count?: number;
  products_sample?: CompanyPromotedProductItem[];
};

const ALL = "ALL";
const LOGO_TONES = ["bg-[#073A55]", "bg-[#0E5A6B]", "bg-[#7A4E12]", "bg-[#3D4F7A]", "bg-[#2F6B4F]", "bg-[#6B3A5A]"];

const pillPrimary =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-[#E8C468] px-5 font-bold text-[#052B40] hover:bg-[#F0D184] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8C468] focus-visible:ring-offset-2 focus-visible:ring-offset-[#052B40]";
const pillGhostDark =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-full border-[1.5px] border-white/60 px-5 font-bold text-white hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white";
const pillOutline =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-full border-[1.5px] border-[#073A55] bg-white px-5 font-bold text-[#073A55] hover:bg-[#E8F0F4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#073A55] focus-visible:ring-offset-2";
const selectCls =
  "h-[46px] rounded-full border border-slate-300 bg-white px-4 text-[15px] text-slate-900 focus-visible:border-[#073A55] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#073A55]/30";

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter((w) => /^[A-Za-z0-9]/.test(w))
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");

const toneFor = (name: string) => {
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return LOGO_TONES[h % LOGO_TONES.length];
};

const uniqueSorted = (values: (string | undefined | null)[]) =>
  Array.from(new Set(values.filter((v): v is string => !!v))).sort((a, b) => a.localeCompare(b));

function ExhibitorLogo({ exhibitor, size = "md" }: { exhibitor: Exhibitor; size?: "sm" | "md" | "lg" }) {
  const src = toFileSrc(exhibitor.logo_url);
  const box = {
    sm: "h-11 w-11 rounded-lg text-sm",
    md: "h-14 w-14 rounded-xl text-base",
    lg: "h-20 w-20 rounded-2xl text-2xl",
  }[size];
  return src ? (
    <img
      src={src}
      alt={`${exhibitor.company_name} logo`}
      className={cn(box, "shrink-0 border border-slate-200 bg-white object-contain p-1.5")}
    />
  ) : (
    <span
      aria-hidden="true"
      className={cn(box, toneFor(exhibitor.company_name), "flex shrink-0 items-center justify-center font-extrabold tracking-wide text-white")}
    >
      {initials(exhibitor.company_name)}
    </span>
  );
}

function Cover({ exhibitor, className }: { exhibitor: Exhibitor; className?: string }) {
  const src = toFileSrc(exhibitor.cover_image_url);
  return src ? (
    <img src={src} alt="" className={cn("w-full object-cover", className)} />
  ) : (
    <div
      aria-hidden="true"
      className={cn("w-full bg-[#073A55]", className)}
      style={{
        backgroundImage:
          "radial-gradient(circle at 85% 20%, rgba(232,196,104,0.35), transparent 45%), linear-gradient(135deg, #073A55, #0A4A6B 50%, #052B40)",
      }}
    />
  );
}

function BoothBadge({ code, onDark }: { code?: string; onDark?: boolean }) {
  if (!code) return null;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold",
        onDark ? "bg-[#E8C468] text-[#052B40]" : "bg-[#FDF4DC] text-[#6B4A06]"
      )}
    >
      <MapPin className="h-3 w-3" aria-hidden="true" />
      Booth {code}
    </span>
  );
}

function ExhibitorCard({ exhibitor, onOpen }: { exhibitor: Exhibitor; onOpen: () => void }) {
  return (
    <li className="flex">
      <button
        type="button"
        onClick={onOpen}
        className="group flex w-full flex-col rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-[0_1px_2px_rgba(3,30,45,0.04)] transition hover:-translate-y-0.5 hover:border-[#073A55]/40 hover:shadow-[0_10px_24px_rgba(3,30,45,0.08)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#073A55] focus-visible:ring-offset-2 sm:p-5"
      >
        <div className="flex items-start gap-3">
          <ExhibitorLogo exhibitor={exhibitor} />
          <div className="min-w-0 flex-1">
            <h3 className="line-clamp-2 font-bold leading-snug text-[#052B40] group-hover:underline">{exhibitor.company_name}</h3>
            <p className="mt-0.5 truncate text-sm text-slate-600">
              {[exhibitor.business_category, exhibitor.country].filter(Boolean).join(" · ")}
            </p>
          </div>
        </div>
        {exhibitor.description && <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-slate-700">{exhibitor.description}</p>}
        <div className="mt-auto flex flex-wrap items-center gap-2 pt-4">
          <BoothBadge code={exhibitor.booth?.slot_code} />
          {!!exhibitor.products_count && (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600">
              <Package className="h-3.5 w-3.5" aria-hidden="true" />
              {exhibitor.products_count} {exhibitor.products_count === 1 ? "product" : "products"}
            </span>
          )}
          <span className="ml-auto inline-flex items-center gap-1 text-sm font-bold text-[#073A55]">
            View <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" aria-hidden="true" />
          </span>
        </div>
      </button>
    </li>
  );
}

function FeaturedCard({ exhibitor, onOpen }: { exhibitor: Exhibitor; onOpen: () => void }) {
  return (
    <li className="flex">
      <button
        type="button"
        onClick={onOpen}
        className="group flex w-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white text-left shadow-[0_6px_18px_rgba(3,30,45,0.06)] transition hover:-translate-y-0.5 hover:shadow-[0_14px_30px_rgba(3,30,45,0.1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#073A55] focus-visible:ring-offset-2"
      >
        <div className="relative">
          <Cover exhibitor={exhibitor} className="h-28 sm:h-36" />
          <span className="absolute right-3 top-3">
            <BoothBadge code={exhibitor.booth?.slot_code} onDark />
          </span>
          <span className="absolute -bottom-7 left-5 rounded-2xl bg-white p-1 shadow-md">
            <ExhibitorLogo exhibitor={exhibitor} />
          </span>
        </div>
        <div className="flex flex-1 flex-col px-5 pb-5 pt-10">
          <h3 className="text-lg font-bold leading-snug text-[#052B40] group-hover:underline">{exhibitor.company_name}</h3>
          <p className="mt-0.5 text-sm text-slate-600">
            {[exhibitor.business_category, exhibitor.country].filter(Boolean).join(" · ")}
          </p>
          {exhibitor.description && <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-slate-700">{exhibitor.description}</p>}
          <span className="mt-auto inline-flex items-center gap-1 pt-4 text-sm font-bold text-[#073A55]">
            View showcase <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" aria-hidden="true" />
          </span>
        </div>
      </button>
    </li>
  );
}

function ExhibitorTable({ exhibitors, onOpen }: { exhibitors: Exhibitor[]; onOpen: (e: Exhibitor) => void }) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
      <table className="w-full min-w-[640px] text-left text-sm">
        <caption className="sr-only">Exhibitors</caption>
        <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-600">
          <tr>
            <th scope="col" className="px-4 py-3 font-semibold">Company</th>
            <th scope="col" className="px-4 py-3 font-semibold">Sector</th>
            <th scope="col" className="px-4 py-3 font-semibold">Country</th>
            <th scope="col" className="px-4 py-3 font-semibold">Booth</th>
            <th scope="col" className="px-4 py-3 font-semibold">Hall</th>
            <th scope="col" className="px-4 py-3"><span className="sr-only">Open</span></th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {exhibitors.map((ex) => (
            <tr key={ex.id} className="hover:bg-slate-50">
              <td className="px-4 py-3">
                <div className="flex items-center gap-3">
                  <ExhibitorLogo exhibitor={ex} size="sm" />
                  <span className="font-bold text-[#052B40]">{ex.company_name}</span>
                </div>
              </td>
              <td className="px-4 py-3 text-slate-700">{ex.business_category || "—"}</td>
              <td className="px-4 py-3 text-slate-700">{ex.country || "—"}</td>
              <td className="px-4 py-3 font-semibold text-slate-900">{ex.booth?.slot_code || "—"}</td>
              <td className="px-4 py-3 text-slate-700">{ex.booth?.area_name || "—"}</td>
              <td className="px-4 py-3 text-right">
                <button
                  type="button"
                  onClick={() => onOpen(ex)}
                  className="inline-flex min-h-10 items-center gap-1 rounded-full px-3 font-bold text-[#073A55] hover:bg-[#E8F0F4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#073A55]"
                >
                  View <span className="sr-only">{ex.company_name}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ShowcaseDialog({ exhibitor, onClose }: { exhibitor: Exhibitor | null; onClose: () => void }) {
  // Full showcase (all products, contact details) comes from the single-exhibitor endpoint
  const { data: detailResp } = useGetPublicExhibitorBySlugQuery(exhibitor?.slug ?? "", { skip: !exhibitor?.slug });
  const detail = detailResp?.data?.id === exhibitor?.id ? detailResp?.data : undefined;
  const ex: Exhibitor | null = exhibitor ? { ...exhibitor, ...detail } : null;
  const products = detail?.products ?? exhibitor?.products_sample ?? [];
  const booth = ex?.booth;

  return (
    <Dialog open={!!exhibitor} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className={cn(BELOW_NAV_DIALOG, "gap-0 overflow-x-hidden p-0 sm:p-0 [&>button]:bg-white/90 [&>button]:text-slate-800 [&>button]:shadow sm:max-w-[min(920px,calc(100%-3rem))]")}>
        {ex && (
          <>
            <div className="relative">
              <Cover exhibitor={ex} className="h-28 sm:h-40" />
              <span className="absolute -bottom-9 left-5 rounded-2xl bg-white p-1 shadow-md sm:left-7">
                <ExhibitorLogo exhibitor={ex} size="lg" />
              </span>
            </div>

            <div className="px-5 pb-6 pt-12 sm:px-7">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0">
                  <DialogTitle className="text-2xl font-extrabold leading-tight text-[#052B40]">{ex.company_name}</DialogTitle>
                  <DialogDescription className="mt-1 text-slate-600">
                    {[ex.business_category, ex.country].filter(Boolean).join(" · ") || "Exhibitor"}
                  </DialogDescription>
                </div>
                {ex.website && (
                  <a href={ex.website} target="_blank" rel="noopener noreferrer" className={pillOutline}>
                    <Globe2 className="h-4 w-4" aria-hidden="true" />
                    Website
                    <span className="sr-only">(opens in a new tab)</span>
                  </a>
                )}
              </div>

              <div className="mt-6 grid gap-6 md:grid-cols-[1fr_280px]">
                <div className="min-w-0 space-y-6">
                  {ex.description && (
                    <section>
                      <h3 className="text-sm font-bold uppercase tracking-wide text-slate-500">About</h3>
                      <p className="mt-2 leading-relaxed text-slate-800">{ex.description}</p>
                    </section>
                  )}

                  <section>
                    <h3 className="text-sm font-bold uppercase tracking-wide text-slate-500">Products and services</h3>
                    {products.length === 0 ? (
                      <p className="mt-2 text-slate-600">This exhibitor hasn&apos;t listed products yet.</p>
                    ) : (
                      <ul className="mt-3 grid gap-3 sm:grid-cols-2">
                        {products.map((p) => {
                          const img = toFileSrc(p.images?.[0]);
                          return (
                            <li key={p.id} className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white">
                              {img ? (
                                <img src={img} alt="" className="h-28 w-full object-cover" />
                              ) : (
                                <div aria-hidden="true" className="flex h-20 items-center justify-center bg-slate-100 text-slate-400">
                                  <Package className="h-6 w-6" />
                                </div>
                              )}
                              <div className="flex flex-1 flex-col p-3">
                                <p className="font-bold text-[#052B40]">{p.name}</p>
                                {p.description && <p className="mt-1 line-clamp-2 text-sm text-slate-600">{p.description}</p>}
                                {p.inquiry_url && (
                                  <a
                                    href={p.inquiry_url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="mt-auto inline-flex items-center gap-1 pt-2 text-sm font-bold text-[#073A55] hover:underline"
                                  >
                                    Enquire <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                                    <span className="sr-only">about {p.name} (opens in a new tab)</span>
                                  </a>
                                )}
                              </div>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </section>
                </div>

                <aside className="space-y-4">
                  <section className="rounded-2xl bg-[#052B40] p-5 text-white">
                    <h3 className="text-sm font-bold uppercase tracking-wide text-white/70">Find the booth</h3>
                    {booth ? (
                      <>
                        <p className="mt-2 text-3xl font-extrabold text-[#E8C468]">{booth.slot_code}</p>
                        <dl className="mt-3 space-y-1.5 text-sm">
                          <div className="flex justify-between gap-3">
                            <dt className="text-white/70">Hall</dt>
                            <dd className="text-right font-semibold">{booth.area_name}</dd>
                          </div>
                          {booth.floor && (
                            <div className="flex justify-between gap-3">
                              <dt className="text-white/70">Floor</dt>
                              <dd className="text-right font-semibold">{booth.floor}</dd>
                            </div>
                          )}
                          {booth.dimensions && (
                            <div className="flex justify-between gap-3">
                              <dt className="text-white/70">Size</dt>
                              <dd className="text-right font-semibold">{booth.dimensions}</dd>
                            </div>
                          )}
                        </dl>
                        <Link
                          href="/floor-plan"
                          className="mt-4 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-[#E8C468] px-4 font-bold text-[#052B40] hover:bg-[#F0D184]"
                        >
                          <MapPin className="h-4 w-4" aria-hidden="true" />
                          See all booths
                        </Link>
                      </>
                    ) : (
                      <p className="mt-2 text-white/80">The booth hasn&apos;t been assigned yet.</p>
                    )}
                  </section>

                  {(ex.email || ex.phone) && (
                    <section className="rounded-2xl border border-slate-200 p-5">
                      <h3 className="text-sm font-bold uppercase tracking-wide text-slate-500">Contact</h3>
                      <ul className="mt-2 space-y-2 text-sm">
                        {ex.email && (
                          <li>
                            <a href={`mailto:${ex.email}`} className="inline-flex items-center gap-2 break-all font-semibold text-[#073A55] hover:underline">
                              <Mail className="h-4 w-4 shrink-0" aria-hidden="true" />
                              {ex.email}
                            </a>
                          </li>
                        )}
                        {ex.phone && (
                          <li>
                            <a href={`tel:${ex.phone}`} className="inline-flex items-center gap-2 font-semibold text-[#073A55] hover:underline">
                              <Phone className="h-4 w-4 shrink-0" aria-hidden="true" />
                              {ex.phone}
                            </a>
                          </li>
                        )}
                      </ul>
                    </section>
                  )}
                </aside>
              </div>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

export default function ExhibitorsPage() {
  const { data: response, isLoading } = useGetPublicExhibitorsQuery();
  const all = useMemo(() => (response?.data || []) as Exhibitor[], [response]);

  // ?q= pre-fills the search (used by "View their showcase" on the Booths page)
  const searchParams = useSearchParams();
  const [search, setSearch] = useState(() => searchParams.get("q") ?? "");
  const [sector, setSector] = useState(ALL);
  const [hall, setHall] = useState(ALL);
  const [country, setCountry] = useState(ALL);
  const [view, setView] = useState<"grid" | "list">("grid");
  const [open, setOpen] = useState<Exhibitor | null>(null);

  const sectors = useMemo(() => uniqueSorted(all.map((e) => e.business_category)), [all]);
  const halls = useMemo(() => uniqueSorted(all.map((e) => e.booth?.area_name)), [all]);
  const countries = useMemo(() => uniqueSorted(all.map((e) => e.country)), [all]);

  const q = search.trim().toLowerCase();
  const filtering = !!q || sector !== ALL || hall !== ALL || country !== ALL;

  const shown = all.filter((e) => {
    if (sector !== ALL && e.business_category !== sector) return false;
    if (hall !== ALL && e.booth?.area_name !== hall) return false;
    if (country !== ALL && e.country !== country) return false;
    if (!q) return true;
    const haystack = [
      e.company_name,
      e.description,
      e.business_category,
      e.booth?.slot_code,
      ...(e.products_sample || []).map((p) => p.name),
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    return haystack.includes(q);
  });

  const featured = all.filter((e) => e.is_featured);
  const sectorCount = (s: string) => (s === ALL ? all.length : all.filter((e) => e.business_category === s).length);

  const clear = () => {
    setSearch("");
    setSector(ALL);
    setHall(ALL);
    setCountry(ALL);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <PublicHeader />

      <header className="relative overflow-hidden bg-[#052B40] text-white">
        <div
          aria-hidden="true"
          className="absolute inset-0 opacity-60"
          style={{
            backgroundImage:
              "radial-gradient(circle at 85% 15%, rgba(232,196,104,0.22), transparent 40%), radial-gradient(circle at 10% 90%, rgba(14,90,107,0.6), transparent 45%)",
          }}
        />
        <div className="relative mx-auto flex max-w-[1280px] flex-col gap-4 px-4 pb-14 pt-[calc(var(--public-nav-h)+3rem)] sm:px-6">
          <nav aria-label="Breadcrumb" className="text-sm text-white/75">
            <ol className="flex flex-wrap items-center gap-2">
              <li>
                <Link href="/event" className="-mx-2 inline-flex min-h-10 items-center rounded px-2 text-white/85 underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-[#E8C468]">
                  Event
                </Link>
              </li>
              <li aria-hidden="true">›</li>
              <li aria-current="page" className="font-semibold text-white">
                Exhibitors
              </li>
            </ol>
          </nav>
          <h1 className="text-[clamp(36px,5vw,56px)] font-extrabold leading-[1.08] tracking-[-0.02em]">Exhibitors</h1>
          <p className="max-w-[680px] text-lg leading-relaxed text-white/85">
            Mining companies, equipment makers, labs and investors exhibiting at MINTEX Expo. Open a company to see its
            products and where to find its booth.
          </p>
          {all.length > 0 && (
            <ul className="flex flex-wrap gap-2 text-sm">
              {[
                `${all.length} exhibitors`,
                `${countries.length} ${countries.length === 1 ? "country" : "countries"}`,
                `${halls.length} ${halls.length === 1 ? "hall" : "halls"}`,
              ].map((t) => (
                <li key={t} className="rounded-full bg-white/10 px-3 py-1.5 font-semibold text-white/90">
                  {t}
                </li>
              ))}
            </ul>
          )}
          <div className="mt-2 flex flex-wrap gap-3">
            <Link href="/reserve" className={pillPrimary}>
              Book a booth
            </Link>
            <Link href="/floor-plan" className={pillGhostDark}>
              <MapPin className="h-4 w-4" aria-hidden="true" />
              Booths
            </Link>
          </div>
        </div>
      </header>

      {/* Search and filters stay below the navbar while scrolling (tablet and up) */}
      <div className="z-10 border-b border-slate-200 bg-white shadow-[0_6px_16px_rgba(3,30,45,0.05)] md:sticky md:top-[var(--public-nav-h)]">
        <div className="mx-auto flex max-w-[1280px] flex-col gap-3 px-4 py-4 sm:px-6">
          <div className="flex flex-wrap items-center gap-3">
            <label htmlFor="exh-search" className="sr-only">
              Search exhibitors
            </label>
            <div className="relative w-full sm:max-w-[380px] sm:flex-[1_1_280px]">
              <Search className="absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-slate-500" aria-hidden="true" />
              <input
                id="exh-search"
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search company, product or booth code"
                className="h-[46px] w-full rounded-full border border-slate-300 bg-white pl-[42px] pr-3.5 text-[15px] text-slate-900 placeholder:text-slate-500 focus-visible:border-[#073A55] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#073A55]/30"
              />
            </div>
            <div className="grid w-full grid-cols-2 gap-3 sm:flex sm:w-auto">
              <label className="sr-only" htmlFor="exh-hall">
                Hall
              </label>
              <select id="exh-hall" value={hall} onChange={(e) => setHall(e.target.value)} className={cn(selectCls, "min-w-0")}>
                <option value={ALL}>All halls</option>
                {halls.map((h) => (
                  <option key={h} value={h}>
                    {h}
                  </option>
                ))}
              </select>
              <label className="sr-only" htmlFor="exh-country">
                Country
              </label>
              <select id="exh-country" value={country} onChange={(e) => setCountry(e.target.value)} className={cn(selectCls, "min-w-0")}>
                <option value={ALL}>All countries</option>
                {countries.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div role="group" aria-label="Layout" className="ml-auto hidden rounded-full border border-slate-300 p-1 sm:flex">
              {(
                [
                  ["grid", "Grid", LayoutGrid],
                  ["list", "List", List],
                ] as const
              ).map(([v, label, Icon]) => (
                <button
                  key={v}
                  type="button"
                  aria-pressed={view === v}
                  onClick={() => setView(v)}
                  className={cn(
                    "inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#073A55]",
                    view === v ? "bg-[#073A55] text-white" : "text-slate-700 hover:bg-slate-100"
                  )}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <div
              role="group"
              aria-label="Filter by sector"
              className="-mx-4 flex w-[calc(100%+2rem)] gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:w-auto sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0"
            >
              {[ALL, ...sectors].map((s) => {
                const on = sector === s;
                return (
                  <button
                    key={s}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setSector(s)}
                    className={cn(
                      "min-h-[42px] shrink-0 whitespace-nowrap rounded-full border px-4 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#073A55] focus-visible:ring-offset-2",
                      on ? "border-[#073A55] bg-[#073A55] text-white" : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                    )}
                  >
                    {s === ALL ? "All sectors" : s} <span className="font-medium opacity-75">{sectorCount(s)}</span>
                  </button>
                );
              })}
            </div>
            <span aria-live="polite" className="ml-auto text-sm text-slate-600">
              Showing {shown.length} of {all.length}
            </span>
          </div>
        </div>
      </div>

      <main className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6 sm:py-12">
        {isLoading ? (
          <p className="py-16 text-center text-slate-600">Loading exhibitors…</p>
        ) : (
          <>
            {!filtering && featured.length > 0 && (
              <section aria-labelledby="featured-h" className="mb-12">
                <h2 id="featured-h" className="mb-5 flex items-center gap-2 text-2xl font-extrabold text-[#052B40]">
                  <Star className="h-5 w-5 fill-[#E8C468] text-[#C9A13B]" aria-hidden="true" />
                  Featured exhibitors
                </h2>
                <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {featured.map((e) => (
                    <FeaturedCard key={e.id} exhibitor={e} onOpen={() => setOpen(e)} />
                  ))}
                </ul>
              </section>
            )}

            <section aria-labelledby="all-h">
              <h2 id="all-h" className="mb-5 text-2xl font-extrabold text-[#052B40]">
                {filtering ? "Results" : "All exhibitors"}
              </h2>
              {shown.length === 0 ? (
                <div className="flex flex-col items-center gap-4 rounded-2xl border border-slate-200 bg-white px-6 py-16 text-center">
                  <p className="text-lg font-bold text-[#052B40]">
                    {all.length === 0 ? "Exhibitors will be listed here soon" : "No exhibitors match your search"}
                  </p>
                  <p className="text-slate-600">
                    {all.length === 0
                      ? "Approved exhibitors appear here once their showcase is published."
                      : "Try another company or booth code, or clear the filters."}
                  </p>
                  {filtering && (
                    <button type="button" onClick={clear} className={pillOutline}>
                      Clear search and filters
                    </button>
                  )}
                </div>
              ) : view === "list" ? (
                <>
                  <div className="sm:hidden">
                    <ul className="grid gap-3">
                      {shown.map((e) => (
                        <ExhibitorCard key={e.id} exhibitor={e} onOpen={() => setOpen(e)} />
                      ))}
                    </ul>
                  </div>
                  <div className="hidden sm:block">
                    <ExhibitorTable exhibitors={shown} onOpen={setOpen} />
                  </div>
                </>
              ) : (
                <ul className="grid gap-3 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4">
                  {shown.map((e) => (
                    <ExhibitorCard key={e.id} exhibitor={e} onOpen={() => setOpen(e)} />
                  ))}
                </ul>
              )}
            </section>
          </>
        )}

        <section className="mt-14 flex flex-col items-start gap-5 rounded-3xl bg-[#052B40] p-7 text-white sm:flex-row sm:items-center sm:justify-between sm:p-10">
          <div>
            <h2 className="text-2xl font-extrabold">Exhibit at MINTEX</h2>
            <p className="mt-2 max-w-[560px] text-white/80">
              Show your company to investors, buyers and government delegations. Book a booth or register as an exhibitor.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/reserve" className={pillPrimary}>
              Book a booth
            </Link>
            <Link href="/register?card=exhibitor-registration" className={pillGhostDark}>
              Register as exhibitor
            </Link>
          </div>
        </section>
      </main>

      <ShowcaseDialog exhibitor={open} onClose={() => setOpen(null)} />
      <SiteFooter />
    </div>
  );
}
