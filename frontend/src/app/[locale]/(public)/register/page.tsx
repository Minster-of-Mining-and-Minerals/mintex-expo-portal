"use client";

import PublicHeader from "@/components/layout/public-header";

export default function RegisterPage() {
  return (
    <div className="min-h-screen bg-gray-50 font-sans relative" style={{ fontFamily: "Poppins, sans-serif" }}>
      <PublicHeader />
      <div className="pt-[72px]" />
      
      {/* Hero */}
      <div className="relative h-[35vh] min-h-[250px] flex items-center justify-center bg-cover bg-center" style={{ backgroundImage: "url('/mintex/constract.png')" }}>
        <div className="absolute inset-0 bg-gradient-to-r from-black/80 to-black/40 z-10" />
        <div className="relative z-20 text-center px-4 w-full max-w-[1200px] flex flex-col items-center mt-10">
          <h1 className="text-4xl md:text-5xl font-bold text-white mb-4 tracking-tight drop-shadow-sm">Register</h1>
          <p className="text-[#b88f14] text-lg md:text-xl font-medium max-w-2xl mx-auto drop-shadow-sm">
            Be part of Mintex Ethiopia 2025 — Ethiopia’s premier mining, oil, and energy exhibition.
          </p>
        </div>
      </div>

      <main className="max-w-[800px] mx-auto px-4 py-16">
        <div className="bg-white p-8 md:p-12 rounded-3xl shadow-xl border border-gray-100 relative overflow-hidden">
          {/* Golden accent bar */}
          <div className="absolute top-0 left-0 w-full h-2 bg-[#b88f14]" />
          
          <h2 className="text-2xl font-bold text-[#2F4858] mb-8 text-center">Delegate Registration</h2>
          
          <form className="space-y-6" onSubmit={(e) => e.preventDefault()}>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">First Name *</label>
                <input type="text" className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-[#b88f14] focus:ring-2 focus:ring-[#b88f14]/20 outline-none transition-all bg-gray-50 focus:bg-white" placeholder="John" required />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Last Name *</label>
                <input type="text" className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-[#b88f14] focus:ring-2 focus:ring-[#b88f14]/20 outline-none transition-all bg-gray-50 focus:bg-white" placeholder="Doe" required />
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Email Address *</label>
              <input type="email" className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-[#b88f14] focus:ring-2 focus:ring-[#b88f14]/20 outline-none transition-all bg-gray-50 focus:bg-white" placeholder="john@example.com" required />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Company / Organization *</label>
                <input type="text" className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-[#b88f14] focus:ring-2 focus:ring-[#b88f14]/20 outline-none transition-all bg-gray-50 focus:bg-white" placeholder="Company Ltd." required />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Job Title *</label>
                <input type="text" className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-[#b88f14] focus:ring-2 focus:ring-[#b88f14]/20 outline-none transition-all bg-gray-50 focus:bg-white" placeholder="Director" required />
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Phone Number</label>
              <input type="tel" className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-[#b88f14] focus:ring-2 focus:ring-[#b88f14]/20 outline-none transition-all bg-gray-50 focus:bg-white" placeholder="+251 911 234 567" />
            </div>

            <div className="pt-4">
              <button type="submit" className="w-full bg-[#b88f14] hover:bg-[#a07b0f] text-white font-bold py-4 rounded-xl transition-all shadow-lg hover:shadow-xl hover:-translate-y-1">
                Complete Registration
              </button>
            </div>
            <p className="text-xs text-center text-gray-500 mt-4">
              By registering, you agree to our terms and conditions for MINTEX Ethiopia 2025.
            </p>
          </form>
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
