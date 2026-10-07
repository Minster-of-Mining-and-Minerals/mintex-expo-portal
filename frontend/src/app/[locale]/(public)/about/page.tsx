"use client";

import { useState, useEffect } from "react";
import PublicHeader from "@/components/layout/public-header";
import { Link } from "@/i18n/navigation";

// ─── Section: Countdown ──────────────────────────────────────────────────────
function CountdownSection() {
  const [timeLeft, setTimeLeft] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0 });
  const eventDate = "2025-11-01T00:00:00Z";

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

        <div className="flex flex-col sm:flex-row gap-6 sm:gap-8 z-20 w-[90%] sm:w-auto mt-4">
          {[
            { title: "Register", detail: "Be part of Mintex Ethiopia 2025 — Ethiopia’s premier mining, oil, and energy exhibition.", href: "/register" },
            { title: "Sponsor", detail: "Reserve your exhibition space or conference seat at Mintex Ethiopia 2025 today", href: "/sponsor-registration" },
            { title: "Reserver", detail: "Reserve your exhibition space or conference seat at Mintex Ethiopia 2025 today", href: "/reserve" }
          ].map((action, idx) => (
            <Link key={idx} href={action.href} className="group bg-white shadow-lg px-4 sm:px-6 py-6 sm:py-8 min-w-[200px] sm:min-w-[220px] max-w-full sm:max-w-[260px] rounded flex flex-col gap-3 sm:gap-4 relative text-center sm:text-left hover:-translate-y-1 transition-transform cursor-pointer">
              <div className="font-bold text-lg sm:text-xl text-[#2F4858] group-hover:text-[#b88f14] transition-colors">{action.title}</div>
              <div className="text-sm sm:text-base text-gray-700 leading-relaxed">{action.detail}</div>
              <div className="absolute top-3 sm:top-5 right-3 sm:right-5 border border-gray-700 rounded flex items-center justify-center p-1 group-hover:bg-[#b88f14] group-hover:border-[#b88f14] group-hover:text-white transition-colors">
                <svg className="w-5 h-5 sm:w-6 sm:h-6 text-inherit" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h10v10M7 17 17 7" />
                </svg>
              </div>
            </Link>
          ))}
        </div>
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
