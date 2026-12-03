"use client";

import PublicHeader from "@/components/layout/public-header";
import { SiteFooter } from "@/components/layout/site-footer";

export default function ContactPage() {
  return (
    <div className="min-h-screen bg-gray-50 font-sans">
      <PublicHeader />
      <div className="public-nav-spacer" aria-hidden="true" />
      
      <main className="max-w-[800px] mx-auto px-4 py-16">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-slate-900 mb-4">Contact Us</h1>
          <p className="text-gray-600">
            Have questions about MINTEX Ethiopia 2025? We're here to help. Reach out to our team.
          </p>
        </div>

        <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100">
          <form className="space-y-6" onSubmit={(e) => e.preventDefault()}>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-semibold text-slate-900 mb-2">First Name</label>
                <input type="text" className="w-full px-4 py-3 rounded-lg border border-gray-200 focus:border-ring focus:ring-2 focus:ring-ring/50 outline-none transition-all" placeholder="John" />
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-900 mb-2">Last Name</label>
                <input type="text" className="w-full px-4 py-3 rounded-lg border border-gray-200 focus:border-ring focus:ring-2 focus:ring-ring/50 outline-none transition-all" placeholder="Doe" />
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-900 mb-2">Email Address</label>
              <input type="email" className="w-full px-4 py-3 rounded-lg border border-gray-200 focus:border-ring focus:ring-2 focus:ring-ring/50 outline-none transition-all" placeholder="john@company.com" />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-900 mb-2">Message</label>
              <textarea rows={5} className="w-full px-4 py-3 rounded-lg border border-gray-200 focus:border-ring focus:ring-2 focus:ring-ring/50 outline-none transition-all resize-none" placeholder="How can we help you?"></textarea>
            </div>

            <button type="submit" className="w-full bg-golden-deep hover:bg-golden-deep text-slate-900 font-bold py-4 rounded-lg transition-colors shadow-md">
              Send Message
            </button>
          </form>
        </div>

        <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6 text-center">
          <div className="p-6 bg-white rounded-2xl shadow-sm border border-gray-100">
            <h3 className="font-bold text-slate-900 mb-2">Email</h3>
            <p className="text-sm text-gray-600">info@mintexethiopia.com</p>
          </div>
          <div className="p-6 bg-white rounded-2xl shadow-sm border border-gray-100">
            <h3 className="font-bold text-slate-900 mb-2">Phone</h3>
            <p className="text-sm text-gray-600">+251 11 123 4567</p>
          </div>
          <div className="p-6 bg-white rounded-2xl shadow-sm border border-gray-100">
            <h3 className="font-bold text-slate-900 mb-2">Office</h3>
            <p className="text-sm text-gray-600">Addis Ababa, Ethiopia</p>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
