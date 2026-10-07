"use client";

import { useRef } from "react";
import PublicHeader from "@/components/layout/public-header";
import { Link } from "@/i18n/navigation";

export default function SponsorPage() {
  const localCarouselRef = useRef<HTMLDivElement>(null);
  const foreignCarouselRef = useRef<HTMLDivElement>(null);

  const scrollCarousel = (ref: React.RefObject<HTMLDivElement | null>, direction: 'left' | 'right') => {
    if (ref.current) {
      const scrollAmount = 400; // approximately one card width
      ref.current.scrollBy({ left: direction === 'left' ? -scrollAmount : scrollAmount, behavior: 'smooth' });
    }
  };

  const packages = [
    {
      title: "Platinum",
      price: "Premium",
      perks: [
        "Keynote speaking slot",
        "Premium spot 18sqm booth",
        "Top-tier branding",
        "Media interviews",
        "Naming rights",
        "Exclusive branding",
        "VIP access",
        "Right of first refusal",
        "Digital exposure",
        "Comprehensive marketing",
        "Post-event reporting"
      ],
      color: "border-[#e5e4e2] bg-gradient-to-br from-white to-[#e5e4e2]/30",
      textColor: "text-[#2F4858]",
      btnStyle: "border-[#2F4858] text-[#2F4858] hover:bg-[#2F4858] hover:text-white"
    },
    {
      title: "Gold",
      price: "Featured",
      perks: [
        "Panel sponsorship & participation",
        "Second premium spot 18sqm booth",
        "Prominent logo placement",
        "Exclusive naming rights for conference track or session",
        "Branding on event mobile app",
        "Complimentary A5 size advertisement on the event guide publication",
        "VIP access to exclusive networking events"
      ],
      color: "border-[#b88f14] bg-gradient-to-br from-white to-[#b88f14]/10",
      textColor: "text-[#b88f14]",
      btnStyle: "bg-[#b88f14] border-[#b88f14] text-white hover:bg-transparent hover:text-[#b88f14]"
    },
    {
      title: "Silver",
      price: "Standard",
      perks: [
        "18sqm booth placement on 3rd premium spot",
        "Logo placement",
        "Complimentary A7 size advert on the event guide publication",
        "Exclusive invitations to networking events",
        "Private meeting facilitation"
      ],
      color: "border-[#C0C0C0] bg-gradient-to-br from-white to-[#C0C0C0]/20",
      textColor: "text-[#708090]",
      btnStyle: "border-[#708090] text-[#708090] hover:bg-[#708090] hover:text-white"
    }
  ];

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

      <main className="max-w-[1200px] mx-auto px-4 py-16">
        <div className="text-center mb-16">
          <h2 className="text-3xl font-bold text-[#2F4858] mb-4">Why Sponsor?</h2>
          <p className="text-gray-600 max-w-3xl mx-auto text-justify md:text-center leading-relaxed">
            Sponsoring MINTEX Ethiopia provides unparalleled access to key decision-makers, government officials, and industry leaders.
            It is an exceptional platform to showcase your products, services, and commitment to the development of the mining sector.
          </p>
        </div>

        {/* Packages */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-20">
          {packages.map((pkg, idx) => (
            <div key={idx} className={`p-8 rounded-2xl border-2 ${pkg.color} shadow-sm hover:shadow-lg transition-all flex flex-col`}>
              <h3 className={`text-2xl font-bold mb-2 ${pkg.textColor}`}>{pkg.title}</h3>
              <div className="text-gray-500 font-semibold mb-6 pb-6 border-b border-gray-200">{pkg.price}</div>
              <ul className="space-y-4 flex-1 mb-8">
                {pkg.perks.map((perk, i) => (
                  <li key={i} className="flex items-start gap-3">
                    <svg className={`w-5 h-5 shrink-0 mt-0.5 ${pkg.textColor}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    <span className="text-gray-700 text-sm">{perk}</span>
                  </li>
                ))}
              </ul>
              <Link href="/sponsor-registration" className={`w-full py-3 rounded-full font-bold text-center border-2 transition-colors ${pkg.btnStyle}`}>
                Inquire Now
              </Link>
            </div>
          ))}
        </div>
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
