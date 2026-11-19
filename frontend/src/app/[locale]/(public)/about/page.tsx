"use client";

import { useState, useEffect } from "react";
import PublicHeader from "@/components/layout/public-header";
import { Link } from "@/i18n/navigation";
import { useGetPublicRegistrationCardsQuery } from "@/redux/api/registrationApi";
import { DynamicIcon } from "@/components/registration/DynamicIcon";
import { Loader2 } from "lucide-react";

// ─── Section: Countdown & Registration Cards ──────────────────────────────────
function CountdownSection() {
  const [timeLeft, setTimeLeft] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0 });
  const eventDate = "2025-11-01T00:00:00Z";

  const { data: publicCards = [], isLoading: cardsLoading } = useGetPublicRegistrationCardsQuery();

  useEffect(() => {
    const target = new Date(eventDate).getTime();
    const timer = setInterval(() => {
      const now = new Date().getTime();
      const diff = target - now;
      if (diff <= 0) {
        clearInterval(timer);
        setTimeLeft({ days: 0, hours: 0, minutes: 0, seconds: 0 });
        return;
      }
      setTimeLeft({
        days: Math.floor(diff / (1000 * 60 * 60 * 24)),
        hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
        minutes: Math.floor((diff / 1000 / 60) % 60),
        seconds: Math.floor((diff / 1000) % 60),
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [eventDate]);

  return (
    <div className="relative min-h-screen flex flex-col justify-center items-center bg-center bg-cover" style={{ backgroundImage: "url('/mintex/constract.png')" }}>
      <div className="absolute inset-0 bg-black/30 z-10" />
      <div className="max-w-[1200px] mx-auto flex flex-col justify-center items-center w-full relative z-20 py-32 h-full gap-16 md:gap-24">
        <div className="bg-black/70 text-white px-6 md:px-12 py-10 md:py-16 rounded-xl flex flex-col lg:flex-row items-center justify-between gap-10 md:gap-20 w-[90%] sm:w-auto shadow-2xl">
          <div className="text-center lg:text-left">
            <div className="text-xs sm:text-sm mb-2 uppercase tracking-widest text-gray-300">Event Countdown</div>
            <div className="text-2xl sm:text-4xl font-bold text-[#b88f14] whitespace-nowrap tracking-tight">{timeLeft.days} DAYS TO GO</div>
          </div>
          
          <div className="flex items-end gap-6 sm:gap-10 text-center">
            <div className="flex flex-col items-center">
              <div className="text-3xl sm:text-5xl md:text-6xl font-semibold tabular-nums">{timeLeft.hours.toString().padStart(2, '0')}</div>
              <div className="text-xs sm:text-sm opacity-70 mt-2 tracking-widest uppercase text-[#009CA6]">Hours</div>
            </div>
            <div className="text-3xl sm:text-5xl md:text-6xl font-light opacity-30 pb-6">:</div>
            <div className="flex flex-col items-center">
              <div className="text-3xl sm:text-5xl md:text-6xl font-semibold tabular-nums">{timeLeft.minutes.toString().padStart(2, '0')}</div>
              <div className="text-xs sm:text-sm opacity-70 mt-2 tracking-widest uppercase text-[#009CA6]">Minutes</div>
            </div>
            <div className="text-3xl sm:text-5xl md:text-6xl font-light opacity-30 pb-6">:</div>
            <div className="flex flex-col items-center">
              <div className="text-3xl sm:text-5xl md:text-6xl font-semibold tabular-nums text-[#ffbd67]">{timeLeft.seconds.toString().padStart(2, '0')}</div>
              <div className="text-xs sm:text-sm opacity-70 mt-2 tracking-widest uppercase text-[#009CA6]">Seconds</div>
            </div>
          </div>
        </div>

        {/* Dynamic Registration Cards */}
        {cardsLoading ? (
          <div className="flex items-center gap-2 text-white bg-black/50 px-6 py-4 rounded-xl z-20 backdrop-blur-sm">
            <Loader2 className="w-5 h-5 animate-spin text-[#b88f14]" />
            <span className="text-sm font-medium">Loading registration options...</span>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 z-20 w-[90%] max-w-[1200px] mt-4">
            {publicCards.map((card) => {
              const isOpen = card.availability?.is_open ?? true;
              return (
                <Link
                  key={card.id}
                  href={`/register?card=${card.slug}`}
                  className="group bg-white/95 backdrop-blur-sm shadow-xl hover:shadow-2xl px-6 py-7 rounded-2xl flex flex-col justify-between gap-4 relative text-left hover:-translate-y-1.5 transition-all duration-300 border border-white/50 cursor-pointer overflow-hidden"
                >
                  {/* Top indicator bar */}
                  <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-[#b88f14] to-[#f5d774] opacity-80 group-hover:opacity-100 transition-opacity" />

                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="w-10 h-10 rounded-xl bg-[#b88f14]/10 text-[#b88f14] flex items-center justify-center group-hover:bg-[#b88f14] group-hover:text-white transition-colors">
                        <DynamicIcon name={card.icon} className="w-5 h-5" />
                      </div>

                      {card.badge_text && (
                        <span className="text-[11px] font-bold uppercase tracking-wider bg-gray-100 text-[#2F4858] px-2.5 py-1 rounded-full">
                          {card.badge_text}
                        </span>
                      )}
                    </div>

                    <div className="font-bold text-lg text-[#2F4858] group-hover:text-[#b88f14] transition-colors leading-snug">
                      {card.title}
                    </div>

                    <div className="text-xs sm:text-sm text-gray-600 line-clamp-3 leading-relaxed">
                      {card.short_description}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-gray-100 flex items-center justify-between text-xs font-semibold">
                    <span
                      className={`inline-flex items-center gap-1.5 ${
                        isOpen ? "text-emerald-700" : "text-amber-700"
                      }`}
                    >
                      <span
                        className={`w-2 h-2 rounded-full ${
                          isOpen ? "bg-emerald-600" : "bg-amber-500"
                        }`}
                      />
                      {card.availability?.label || "Register"}
                    </span>

                    <div className="w-7 h-7 rounded-full border border-gray-300 group-hover:border-[#b88f14] group-hover:bg-[#b88f14] group-hover:text-white flex items-center justify-center transition-all text-gray-700">
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M7 7h10v10M7 17 17 7" />
                      </svg>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Section: About Us ────────────────────────────────────────────────────────
function AboutSection() {
  const stats = [
    { value: "500+", label: "Exhibitors" },
    { value: "20,000+", label: "Visitors" },
    { value: "1,500+", label: "Executives" },
    { value: "50+", label: "Sponsors" },
    { value: "100+", label: "Companies" },
    { value: "$50M+", label: "Transaction Volume" },
    { value: "10M+", label: "Total Media Reach" },
  ];

  return (
    <section className="w-full bg-white py-16 flex flex-col items-center max-w-[1200px] mx-auto px-4">
      <div className="mb-6">
        <span className="bg-[#b88f14] text-white px-6 py-2 rounded-full text-sm font-medium">
          About Us
        </span>
      </div>
      <h2 className="text-xl md:text-2xl font-bold text-[#2F4858] max-w-3xl mb-8 text-center md:text-justify leading-relaxed">
        MINTEX Ethiopia 2025 is the premier mining and minerals exhibition in East Africa, bringing together industry leaders, investors, and innovators to shape the future of Ethiopia's mining sector.
      </h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-[46rem] w-full mb-16 justify-center">
        <div className="bg-white border border-gray-200 rounded-lg p-6 text-gray-700 shadow-sm hover:shadow-md transition-shadow">
          <div className="font-bold text-lg mb-2 text-[#2F4858]">Our Mission</div>
          <div className="whitespace-pre-line text-sm text-justify break-words leading-relaxed">
            To create a world-class platform that connects Ethiopia's mining sector with global investors, technology providers, and industry experts — fostering growth and sustainable development.
          </div>
        </div>
        <div className="bg-white border border-gray-200 rounded-lg p-6 text-gray-700 shadow-sm hover:shadow-md transition-shadow">
          <div className="font-bold text-lg mb-2 text-[#2F4858]">Innovation Hub</div>
          <div className="whitespace-pre-line text-sm text-justify break-words leading-relaxed">
            Showcasing cutting-edge mining technologies, equipment, and solutions from around the world to drive sustainable development of Ethiopia's rich mineral resources.
          </div>
        </div>
      </div>

      <div className="w-full max-w-5xl mx-auto flex flex-col gap-10 mt-8 mb-16">
        <h3 className="text-2xl font-bold text-[#2F4858] text-center mb-6">The Journey of MINTEX</h3>
        
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="bg-gray-50 border-l-4 border-[#b88f14] rounded-r-lg p-6 shadow-sm">
            <h4 className="font-bold text-[#2F4858] text-lg mb-2">Inaugural Edition</h4>
            <p className="text-sm text-gray-600 text-justify leading-relaxed">
              Aimed to position Ethiopia as a prominent hub for mining and technology in Africa. Over 270 local and international companies participated, showcasing innovations across the mining value chain. A highlight was the debut of the EthiopianMinerals.apk gemstone trading platform.
            </p>
          </div>

          <div className="bg-gray-50 border-l-4 border-[#b88f14] rounded-r-lg p-6 shadow-sm">
            <h4 className="font-bold text-[#2F4858] text-lg mb-2">Second Edition</h4>
            <p className="text-sm text-gray-600 text-justify leading-relaxed">
              Expanded its scope, attracting a diverse array of stakeholders including miners, investors, and technology providers. The event featured a symposium on "Investing in Ethiopia" and showcased contributions to the local and international gem community.
            </p>
          </div>

          <div className="bg-gray-50 border-l-4 border-[#b88f14] rounded-r-lg p-6 shadow-sm">
            <h4 className="font-bold text-[#2F4858] text-lg mb-2">Third Edition</h4>
            <p className="text-sm text-gray-600 text-justify leading-relaxed">
              Focused on promoting minerals, creating market linkages for mineral products, and showcasing technology. It featured various forums on the opportunities, challenges, solutions, and successes of the mining sector, emphasizing the government's commitment.
            </p>
          </div>

          <div className="bg-gradient-to-br from-[#2F4858] to-[#1a2933] border-l-4 border-[#b88f14] rounded-r-lg p-6 shadow-md text-white">
            <h4 className="font-bold text-[#f5d774] text-lg mb-2">MINTEX 2025 (4th Edition)</h4>
            <p className="text-sm text-gray-200 text-justify leading-relaxed">
              Set to be the most ambitious edition yet. Organized by the Ministry of Mines, this event brings together investors, policymakers, and SMEs to explore transformative growth through thematic forums, hands-on demonstrations, and investor matchmaking.
            </p>
          </div>
        </div>
      </div>
      <div className="flex flex-wrap justify-center gap-8 md:gap-12 mt-8">
        {stats.map((stat, idx) => (
          <div key={idx} className="flex flex-col items-center text-center">
            <span className="text-2xl md:text-3xl font-bold text-[#2F4858]">{stat.value}</span>
            <span className="text-sm text-gray-500 font-medium mt-1 uppercase tracking-wider">{stat.label}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

// ─── Footer ───────────────────────────────────────────────────────────────────
function Footer() {
  return (
    <footer className="w-full bg-white py-8 px-4 border-t border-gray-200 flex flex-col items-center">
      <div className="w-full max-w-[1200px] flex flex-col lg:flex-row md:justify-between items-center mb-6 gap-8 md:gap-0">
        <img src="/mintex/logo.png" alt="MINTEX Ethiopia" className="w-20 h-20 object-contain mb-4 md:mb-0" />
        <div className="flex-1 flex flex-col items-center w-full">
          <div className="font-semibold text-black text-center mb-4 text-lg">
            Don't miss our future updates! Subscribe<br />to our newsletter.
          </div>
          <div className="flex w-full max-w-md mx-auto shadow-sm">
            <input
              type="email"
              placeholder="Enter email address"
              className="border border-gray-300 rounded-l-full px-4 py-2 w-full focus:outline-none focus:ring-1 focus:ring-[#b88f14]"
            />
            <button
              type="button"
              className="bg-[#25343A] text-white rounded-r-full px-6 py-2 font-medium hover:bg-gray-800 transition text-sm"
            >
              Subscribe
            </button>
          </div>
        </div>
      </div>
      <div className="flex justify-center items-center space-x-3 mt-6">
        <p className="font-medium text-[#2F4858] text-sm">Powered By WAFA</p>
      </div>
      <div className="text-xs text-gray-400 mt-4 text-center">
        © {new Date().getFullYear()} MINTEX Ethiopia. Ministry of Mines and Minerals. All rights reserved.
      </div>
    </footer>
  );
}

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-gray-50 font-sans relative" style={{ fontFamily: "Poppins, sans-serif" }}>
      <PublicHeader />
      <CountdownSection />
      <AboutSection />
      <Footer />
    </div>
  );
}
