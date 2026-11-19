"use client";

import { useRef } from "react";
import PublicHeader from "@/components/layout/public-header";
import { Link } from "@/i18n/navigation";
import { useGetPublicSponsorshipLevelsQuery } from "@/redux/api/sponsorshipApi";
import { DynamicIcon } from "@/components/registration/DynamicIcon";
import { Loader2, Check, Award, AlertCircle, Sparkles } from "lucide-react";

export default function SponsorPage() {
  const localCarouselRef = useRef<HTMLDivElement>(null);
  const foreignCarouselRef = useRef<HTMLDivElement>(null);

  const { data: levels = [], isLoading, isError } = useGetPublicSponsorshipLevelsQuery();

  const scrollCarousel = (ref: React.RefObject<HTMLDivElement | null>, direction: 'left' | 'right') => {
    if (ref.current) {
      const scrollAmount = 400;
      ref.current.scrollBy({ left: direction === 'left' ? -scrollAmount : scrollAmount, behavior: 'smooth' });
    }
  };

  // Helper for level visual styling
  const getLevelStyling = (slug: string, isFeatured: boolean) => {
    const s = slug.toLowerCase();
    if (s.includes("platinum") || isFeatured) {
      return {
        cardBorder: "border-[#b88f14] shadow-xl hover:shadow-2xl scale-[1.02]",
        bgGradient: "bg-gradient-to-b from-white via-amber-50/20 to-amber-100/10",
        titleColor: "text-[#2F4858]",
        priceColor: "text-[#b88f14]",
        btnStyle: "bg-gradient-to-r from-[#b88f14] to-[#dfb636] text-white hover:brightness-105 shadow-md",
        badgeBg: "bg-[#b88f14] text-white",
        iconColor: "text-[#b88f14]",
      };
    }
    if (s.includes("gold")) {
      return {
        cardBorder: "border-amber-300 shadow-lg hover:shadow-xl",
        bgGradient: "bg-gradient-to-b from-white to-amber-50/30",
        titleColor: "text-[#b88f14]",
        priceColor: "text-[#2F4858]",
        btnStyle: "bg-[#2F4858] text-white hover:bg-[#1e2f3a] shadow-md",
        badgeBg: "bg-amber-100 text-[#b88f14]",
        iconColor: "text-[#b88f14]",
      };
    }
    if (s.includes("silver")) {
      return {
        cardBorder: "border-slate-300 shadow-md hover:shadow-lg",
        bgGradient: "bg-gradient-to-b from-white to-slate-50",
        titleColor: "text-slate-700",
        priceColor: "text-slate-900",
        btnStyle: "border-2 border-slate-700 text-slate-700 hover:bg-slate-700 hover:text-white",
        badgeBg: "bg-slate-100 text-slate-700",
        iconColor: "text-slate-500",
      };
    }
    return {
      cardBorder: "border-amber-700/30 shadow-md hover:shadow-lg",
      bgGradient: "bg-gradient-to-b from-white to-orange-50/20",
      titleColor: "text-amber-900",
      priceColor: "text-[#2F4858]",
      btnStyle: "border-2 border-amber-800 text-amber-800 hover:bg-amber-800 hover:text-white",
      badgeBg: "bg-amber-50 text-amber-900",
      iconColor: "text-amber-700",
    };
  };

  return (
    <div className="min-h-screen bg-gray-50 font-sans relative" style={{ fontFamily: "Poppins, sans-serif" }}>
      <PublicHeader />
      <div className="pt-[72px]" />

      {/* Hero */}
      <div className="relative h-[40vh] min-h-[300px] flex items-center justify-center bg-cover bg-center" style={{ backgroundImage: "url('/mintex/constract.png')" }}>
        <div className="absolute inset-0 bg-black/60 z-10" />
        <div className="relative z-20 text-center px-4">
          <h1 className="text-4xl md:text-5xl font-bold text-white mb-4">Sponsorship Opportunities</h1>
          <p className="text-[#b88f14] text-lg max-w-2xl mx-auto font-medium">Partner with MINTEX Ethiopia 2025 and elevate your brand on a global stage.</p>
        </div>
      </div>

      <main className="max-w-[1240px] mx-auto px-4 py-16">
        <div className="text-center mb-16">
          <span className="text-xs font-bold uppercase tracking-widest text-[#b88f14] bg-[#b88f14]/10 px-3.5 py-1.5 rounded-full inline-block mb-3">
            Strategic Brand Elevation
          </span>
          <h2 className="text-3xl md:text-4xl font-extrabold text-[#2F4858] mb-4">Why Sponsor MINTEX Ethiopia?</h2>
          <p className="text-gray-600 max-w-3xl mx-auto text-justify md:text-center leading-relaxed">
            Sponsoring MINTEX Ethiopia provides unparalleled access to key decision-makers, government officials, and industry leaders.
            It is an exceptional platform to showcase your products, services, and commitment to the development of the mining sector.
          </p>
        </div>

        {/* Dynamic Sponsorship Packages */}
        {isLoading ? (
          <div className="flex flex-col items-center justify-center p-16 bg-white rounded-3xl shadow-sm border border-gray-100 mb-20">
            <Loader2 className="w-10 h-10 text-[#b88f14] animate-spin mb-3" />
            <div className="text-base font-semibold text-[#2F4858]">Loading Sponsorship Packages...</div>
            <p className="text-xs text-gray-500 mt-1">Fetching live sponsorship levels and pricing</p>
          </div>
        ) : isError ? (
          <div className="p-12 bg-amber-50 rounded-2xl border border-amber-200 text-center mb-20">
            <AlertCircle className="w-10 h-10 text-amber-600 mx-auto mb-2" />
            <h3 className="text-lg font-bold text-amber-900">Unable to load sponsorship packages</h3>
            <p className="text-sm text-amber-700 mt-1">Please refresh the page or contact the organizing committee.</p>
          </div>
        ) : levels.length === 0 ? (
          <div className="p-12 bg-white rounded-2xl border border-gray-200 text-center mb-20 shadow-sm">
            <Award className="w-12 h-12 text-[#b88f14] mx-auto mb-3" />
            <h3 className="text-lg font-bold text-gray-800">Sponsorship packages will open soon</h3>
            <p className="text-sm text-gray-500 mt-1">Custom strategic partnerships are being finalized. Check back shortly.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8 mb-20 items-stretch">
            {levels.map((lvl) => {
              const styling = getLevelStyling(lvl.slug, lvl.is_featured);
              const isOpen = lvl.availability?.is_open ?? true;

              return (
                <div
                  key={lvl.id}
                  className={`p-6 sm:p-7 rounded-3xl border-2 ${styling.cardBorder} ${styling.bgGradient} transition-all duration-300 flex flex-col justify-between relative group`}
                >
                  {/* Featured / Badge Tag */}
                  {(lvl.badge_text || lvl.is_featured) && (
                    <div className="absolute -top-3.5 left-1/2 -translate-x-1/2">
                      <span className={`text-[11px] font-extrabold uppercase px-3.5 py-1 rounded-full shadow-md tracking-wider flex items-center gap-1 ${styling.badgeBg}`}>
                        <Sparkles className="w-3 h-3" />
                        {lvl.badge_text || "Featured"}
                      </span>
                    </div>
                  )}

                  {/* Top: Icon & Title */}
                  <div>
                    <div className="flex items-center justify-between mb-4 mt-1">
                      <div className="w-12 h-12 rounded-2xl bg-white shadow-sm border border-gray-100 flex items-center justify-center">
                        <DynamicIcon name={lvl.icon || "Award"} className={`w-6 h-6 ${styling.iconColor}`} />
                      </div>
                      <span className={`text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
                        isOpen ? "bg-emerald-50 text-emerald-700 border border-emerald-200" : "bg-amber-50 text-amber-700 border border-amber-200"
                      }`}>
                        {lvl.availability?.label || (isOpen ? "Available" : "Closed")}
                      </span>
                    </div>

                    <h3 className={`text-xl sm:text-2xl font-black mb-2 tracking-tight ${styling.titleColor}`}>
                      {lvl.name}
                    </h3>

                    {/* Price */}
                    <div className="mb-4 pb-4 border-b border-gray-200/80">
                      <div className="text-2xl sm:text-3xl font-black text-[#2F4858] tracking-tight">
                        {lvl.currency} {Number(lvl.amount).toLocaleString()}
                      </div>
                      {lvl.description && (
                        <p className="text-xs text-gray-500 mt-1 line-clamp-2 leading-relaxed">
                          {lvl.description}
                        </p>
                      )}
                    </div>

                    {/* Benefits List */}
                    <div className="mb-8">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-gray-400 mb-3">
                        Included Privileges:
                      </div>
                      <ul className="space-y-3">
                        {lvl.benefits && lvl.benefits.length > 0 ? (
                          lvl.benefits.map((b, i) => (
                            <li key={b.id || i} className="flex items-start gap-2.5 text-xs text-gray-700">
                              <span className="w-4 h-4 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0 mt-0.5">
                                <Check className="w-2.5 h-2.5 stroke-[3]" />
                              </span>
                              <span className="leading-snug">{b.title}</span>
                            </li>
                          ))
                        ) : (
                          <li className="text-xs text-gray-400 italic">Exclusive sponsorship benefits package</li>
                        )}
                      </ul>
                    </div>
                  </div>

                  {/* Action Button */}
                  <div className="pt-4 border-t border-gray-100">
                    {isOpen ? (
                      <Link
                        href={`/register?card=sponsor-registration&level=${lvl.slug}`}
                        className={`w-full py-3.5 rounded-2xl font-bold text-center text-sm transition-all block cursor-pointer ${styling.btnStyle}`}
                      >
                        Become a {lvl.name}
                      </Link>
                    ) : (
                      <button
                        type="button"
                        disabled
                        className="w-full py-3.5 rounded-2xl font-bold text-center text-sm bg-gray-200 text-gray-500 cursor-not-allowed"
                      >
                        {lvl.availability?.label || "Unavailable"}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* Participation Packages Section - Local */}
      <div 
        className="relative bg-[#E9EBEE] overflow-hidden bg-cover bg-center bg-no-repeat" 
        style={{ backgroundImage: "url('/mintex/hands.jpg')" }}
      >
        <div className="absolute inset-0 bg-black/30 z-0"></div>
        <div className="relative z-10 pt-40 pb-16 max-w-[1200px] mx-auto px-4 flex flex-col items-start text-left">
          <h2 className="text-3xl md:text-4xl font-bold mb-4 max-w-2xl text-white">Participation Package for local companies</h2>
          <p className="text-lg mb-8 max-w-2xl bg-white/10 lg:bg-transparent backdrop-blur lg:backdrop-blur-none p-2 rounded-md text-justify text-white">
            MINTEX Ethiopia 2025 will host a curated lineup of influential speakers who will address current and future industry trends, focusing on actionable insights and global best practices.
          </p>
          <div className="flex items-center gap-4 mb-4 bg-white/10 lg:bg-transparent backdrop-blur lg:backdrop-blur-none p-2 rounded-full w-fit">
            <button className="cursor-pointer" onClick={() => scrollCarousel(localCarouselRef, 'left')}>
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-chevron-left w-10 h-10 text-white hover:text-[#b88f14] transition-colors" aria-hidden="true">
                <path d="m15 18-6-6 6-6"></path>
              </svg>
            </button>
            <button className="cursor-pointer" onClick={() => scrollCarousel(localCarouselRef, 'right')}>
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-chevron-right w-10 h-10 text-white hover:text-[#b88f14] transition-colors" aria-hidden="true">
                <path d="m9 18 6-6-6-6"></path>
              </svg>
            </button>
          </div>
          <div className="w-full">
            <div ref={localCarouselRef} className="flex overflow-x-auto hide-scrollbar snap-x snap-mandatory gap-6 pb-6" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
              {[
                { title: "Premium booth", detail: "18m2 booth premium spot" },
                { title: "Special booth", detail: "18m2 booth special spot" },
                { title: "Regular booth", detail: "9m2 booth regular spot" },
                { title: "Double regular booth", detail: "18m2 booth regular spot" },
                { title: "Roll up banner placement", detail: "2×1 size roll up banner" },
              ].map((item, i) => (
                <div key={i} className="snap-center shrink-0 w-[340px] md:w-[400px] lg:w-[500px]">
                  <div className="flex items-center rounded-lg shadow-lg overflow-hidden h-52">
                    <img className="w-40 h-52 object-cover" src="/mintex/scroll.png" alt="Scroll" />
                    <div className="px-6 py-10 flex flex-col justify-center gap-2 w-full h-full bg-[#1E1E1E] text-[#b88f14]">
                      <p className="text-xl lg:text-2xl font-semibold">{item.title}</p>
                      <span className="text-gray-300 text-sm lg:text-base">{item.detail}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-4 inline-block bg-[#1E1E1E] px-6 py-3 rounded-full text-[#b88f14] font-semibold text-sm">
              Registration fee 250USD applies. Custom packages available upon request.
            </div>
          </div>
        </div>
      </div>

      {/* Participation Packages Section - Foreign */}
      <div className="relative bg-[#1E1E1E] overflow-hidden bg-cover bg-center bg-no-repeat">
        <div className="relative z-10 pt-20 pb-16 max-w-[1200px] mx-auto px-4 flex flex-col items-start text-left">
          <h2 className="text-3xl md:text-4xl font-bold mb-4 max-w-2xl text-white">Participation Package for foreign companies</h2>
          <p className="text-lg mb-8 max-w-2xl bg-white/10 lg:bg-transparent backdrop-blur lg:backdrop-blur-none p-2 rounded-md text-justify text-gray-300">
            MINTEX Ethiopia 2025 will host a curated lineup of influential speakers who will address current and future industry trends, focusing on actionable insights and global best practices.
          </p>
          <div className="flex items-center gap-4 mb-4 bg-white/10 lg:bg-transparent backdrop-blur lg:backdrop-blur-none p-2 rounded-full w-fit">
            <button className="cursor-pointer" onClick={() => scrollCarousel(foreignCarouselRef, 'left')}>
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-chevron-left w-10 h-10 text-gray-400 hover:text-white transition-colors" aria-hidden="true">
                <path d="m15 18-6-6 6-6"></path>
              </svg>
            </button>
            <button className="cursor-pointer" onClick={() => scrollCarousel(foreignCarouselRef, 'right')}>
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-chevron-right w-10 h-10 text-gray-400 hover:text-white transition-colors" aria-hidden="true">
                <path d="m9 18 6-6-6-6"></path>
              </svg>
            </button>
          </div>
          <div className="w-full">
            <div ref={foreignCarouselRef} className="flex overflow-x-auto hide-scrollbar snap-x snap-mandatory gap-6 pb-6" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
              {[
                { title: "Premium booth", detail: "18m2 booth premium spot" },
                { title: "Regular booth", detail: "9m2 booth regular spot" },
                { title: "Double regular booth", detail: "18m2 booth regular spot" },
                { title: "Roll up banner placement", detail: "2×1 size roll up banner" },
              ].map((item, i) => (
                <div key={i} className="snap-center shrink-0 w-[340px] md:w-[400px] lg:w-[500px]">
                  <div className="flex items-center rounded-lg shadow-lg overflow-hidden h-52">
                    <img className="w-40 h-52 object-cover" src="/mintex/scroll.png" alt="Scroll" />
                    <div className="px-6 py-10 flex flex-col justify-center gap-2 w-full h-full bg-white text-[#b88f14]">
                      <p className="text-xl lg:text-2xl font-semibold">{item.title}</p>
                      <span className="text-gray-600 text-sm lg:text-base">{item.detail}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-4 inline-block bg-white px-6 py-3 rounded-full text-[#b88f14] font-semibold text-sm">
              A registration fee 250USD applies
            </div>
          </div>
        </div>
      </div>

      <main className="max-w-[1200px] mx-auto px-4 pt-20">

        {/* Payment Instructions Section */}
        <div className="mb-24">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-[#2F4858] mb-4">For payments please use</h2>
            <div className="w-16 h-1 bg-[#b88f14] mx-auto rounded-full" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* CBE */}
            <div className="bg-white rounded-2xl p-8 shadow-sm border border-gray-100 flex flex-col items-center text-center hover:-translate-y-1 transition-transform">
              <img src="/mintex/cbe.png" alt="CBE" className="h-16 object-contain mb-6" />
              <h4 className="font-bold text-lg text-gray-900 mb-4">Commercial Bank of Ethiopia (CBE)</h4>
              <div className="space-y-2 w-full text-sm">
                <div className="flex justify-between border-b border-gray-50 pb-2">
                  <span className="text-gray-500">Account</span>
                  <span className="font-bold text-[#b88f14]">1000721733665</span>
                </div>
                <div className="flex justify-between border-b border-gray-50 pb-2">
                  <span className="text-gray-500">Swift Code</span>
                  <span className="font-semibold text-gray-800">CBETETAA</span>
                </div>
                <div className="flex justify-between pb-2">
                  <span className="text-gray-500">Branch</span>
                  <span className="font-semibold text-gray-800">Beklo Bet</span>
                </div>
              </div>
            </div>

            {/* Awash */}
            <div className="bg-white rounded-2xl p-8 shadow-sm border border-gray-100 flex flex-col items-center text-center hover:-translate-y-1 transition-transform">
              <img src="/mintex/awash.png" alt="Awash Bank" className="h-16 object-contain mb-6" />
              <h4 className="font-bold text-lg text-gray-900 mb-4">Awash Bank</h4>
              <div className="space-y-2 w-full text-sm">
                <div className="flex justify-between border-b border-gray-50 pb-2">
                  <span className="text-gray-500">Account</span>
                  <span className="font-bold text-[#b88f14]">014100985417900</span>
                </div>
                <div className="flex justify-between border-b border-gray-50 pb-2">
                  <span className="text-gray-500">Swift Code</span>
                  <span className="font-semibold text-gray-800">AWINETAXXX</span>
                </div>
                <div className="flex justify-between pb-2">
                  <span className="text-gray-500">Branch</span>
                  <span className="font-semibold text-gray-800">Temenja yaze</span>
                </div>
              </div>
            </div>

            {/* BOA */}
            <div className="bg-white rounded-2xl p-8 shadow-sm border border-gray-100 flex flex-col items-center text-center hover:-translate-y-1 transition-transform">
              <img src="/mintex/boa.png" alt="Bank Of Abyssinia" className="h-16 object-contain mb-6" />
              <h4 className="font-bold text-lg text-gray-900 mb-4">Bank Of Abyssinia</h4>
              <div className="space-y-2 w-full text-sm">
                <div className="flex justify-between border-b border-gray-50 pb-2">
                  <span className="text-gray-500">Account</span>
                  <span className="font-bold text-[#b88f14]">239492533</span>
                </div>
                <div className="flex justify-between border-b border-gray-50 pb-2">
                  <span className="text-gray-500">Swift Code</span>
                  <span className="font-semibold text-gray-800">ABYSETAAXXX</span>
                </div>
                <div className="flex justify-between pb-2">
                  <span className="text-gray-500">Branch</span>
                  <span className="font-semibold text-gray-800">Wubshet werqalemahu</span>
                </div>
              </div>
            </div>
          </div>
        </div>



        {/* CTA */}
        <div className="bg-[#1E1E1E] rounded-3xl p-8 md:p-12 flex flex-col md:flex-row items-center justify-between gap-8 text-white relative overflow-hidden">
          <div className="absolute inset-0">
            <img src="/mintex/black-hands.png" alt="" className="w-full h-full object-cover opacity-20" />
          </div>
          <div className="relative z-10 max-w-xl">
            <h2 className="text-3xl font-bold mb-4">Ready to Become a Sponsor?</h2>
            <p className="text-gray-300">Contact our sponsorship team to discuss custom packages tailored to your specific marketing objectives and budget.</p>
          </div>
          <Link href="/help" className="relative z-10 bg-[#b88f14] text-[#2F4858] px-8 py-4 rounded-full font-bold hover:bg-[#b88f14] transition-colors whitespace-nowrap">
            Contact Sponsorship Team
          </Link>
        </div>
      </main>

      <footer className="w-full bg-white py-8 px-4 border-t border-gray-200 flex flex-col items-center">
        <div className="text-xs text-gray-400 text-center">
          © {new Date().getFullYear()} MINTEX Ethiopia. Ministry of Mines and Minerals. All rights reserved.
        </div>
      </footer>
    </div>
  );
}
