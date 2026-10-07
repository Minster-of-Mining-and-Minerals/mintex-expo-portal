"use client";

import PublicHeader from "@/components/layout/public-header";
import { useState } from "react";

export default function HelpPage() {
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const faqs = [
    {
      q: "How can I register for the exhibition?",
      a: "You can register by clicking the 'Login' or 'Check Event' buttons on the homepage to access the registration portal."
    },
    {
      q: "What are the event dates?",
      a: "MINTEX Ethiopia 2025 is scheduled for November 1st, 2025. Please check the countdown on our homepage for exact timing."
    },
    {
      q: "How can my company become a sponsor?",
      a: "Please visit the Sponsor page for detailed packages, or contact us using the form below."
    }
  ];

  return (
    <div className="min-h-screen bg-gray-50 font-sans relative" style={{ fontFamily: "Poppins, sans-serif" }}>
      <PublicHeader />
      <div className="pt-[72px]" />
      
      {/* Hero */}
      <div className="relative h-[40vh] min-h-[300px] flex items-center justify-center bg-cover bg-center" style={{ backgroundImage: "url('/mintex/constract.png')" }}>
        <div className="absolute inset-0 bg-gradient-to-r from-black/80 to-black/40 z-10" />
        <div className="relative z-20 text-center px-4 w-full max-w-[1200px] flex flex-col items-center">
          <h1 className="text-4xl md:text-6xl font-bold text-white mb-4 tracking-tight drop-shadow-sm">Help & Contact</h1>
          <p className="text-[#b88f14] text-lg md:text-xl font-medium max-w-2xl mx-auto drop-shadow-sm">We are here to assist you.</p>
        </div>
      </div>

      <main className="max-w-[1200px] mx-auto px-4 py-16 grid grid-cols-1 md:grid-cols-2 gap-16">
        
        {/* Contact Form */}
        <div>
          <h2 className="text-2xl font-bold text-[#2F4858] mb-6">Send us a message</h2>
          <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100">
            <form className="space-y-6" onSubmit={(e) => e.preventDefault()}>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-semibold text-[#2F4858] mb-2">First Name</label>
                  <input type="text" className="w-full px-4 py-3 rounded-lg border border-gray-200 focus:border-[#b88f14] focus:ring-2 focus:ring-[#b88f14]/20 outline-none transition-all" placeholder="John" />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-[#2F4858] mb-2">Last Name</label>
                  <input type="text" className="w-full px-4 py-3 rounded-lg border border-gray-200 focus:border-[#b88f14] focus:ring-2 focus:ring-[#b88f14]/20 outline-none transition-all" placeholder="Doe" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-semibold text-[#2F4858] mb-2">Email Address</label>
                <input type="email" className="w-full px-4 py-3 rounded-lg border border-gray-200 focus:border-[#b88f14] focus:ring-2 focus:ring-[#b88f14]/20 outline-none transition-all" placeholder="john@company.com" />
              </div>
              <div>
                <label className="block text-sm font-semibold text-[#2F4858] mb-2">Message</label>
                <textarea rows={5} className="w-full px-4 py-3 rounded-lg border border-gray-200 focus:border-[#b88f14] focus:ring-2 focus:ring-[#b88f14]/20 outline-none transition-all resize-none" placeholder="How can we help you?"></textarea>
              </div>
              <button type="submit" className="w-full bg-[#b88f14] hover:bg-[#b88f14] text-[#2F4858] font-bold py-4 rounded-lg transition-colors shadow-md">
                Submit Message
              </button>
            </form>
          </div>
        </div>

        {/* FAQs & Info */}
        <div className="flex flex-col gap-12">
          <div>
            <h2 className="text-2xl font-bold text-[#2F4858] mb-6">Contact Information</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div className="p-6 bg-white rounded-2xl shadow-sm border border-gray-100 flex flex-col gap-2">
                <svg className="w-8 h-8 text-[#b88f14]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/></svg>
                <h3 className="font-bold text-[#2F4858]">Email Us</h3>
                <p className="text-sm text-gray-600">info@mintexethiopia.com</p>
              </div>
              <div className="p-6 bg-white rounded-2xl shadow-sm border border-gray-100 flex flex-col gap-2">
                <svg className="w-8 h-8 text-[#b88f14]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"/></svg>
                <h3 className="font-bold text-[#2F4858]">Call Us</h3>
                <p className="text-sm text-gray-600">+251 11 123 4567</p>
              </div>
            </div>
          </div>

          <div>
            <h2 className="text-2xl font-bold text-[#2F4858] mb-6">Frequently Asked Questions</h2>
            <div className="space-y-4">
              {faqs.map((faq, idx) => {
                const isOpen = openFaqIndex === idx;
                return (
                  <div key={idx} className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden transition-all duration-300">
                    <button 
                      onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                      className="w-full text-left p-6 flex justify-between items-center focus:outline-none"
                    >
                      <h3 className={`font-bold transition-colors duration-300 ${isOpen ? 'text-[#b88f14]' : 'text-[#2F4858]'}`}>
                        {faq.q}
                      </h3>
                      <svg 
                        className={`w-5 h-5 shrink-0 transition-transform duration-300 ${isOpen ? 'rotate-180 text-[#b88f14]' : 'text-gray-400'}`} 
                        fill="none" viewBox="0 0 24 24" stroke="currentColor"
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </button>
                    <div 
                      className={`transition-all duration-500 ease-in-out ${isOpen ? 'max-h-40 opacity-100 pb-6 px-6' : 'max-h-0 opacity-0 px-6'}`}
                    >
                      <p className="text-sm text-gray-600 leading-relaxed">{faq.a}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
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
