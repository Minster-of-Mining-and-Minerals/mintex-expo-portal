"use client";

import React, { useState } from "react";
import { Link, usePathname } from "@/i18n/navigation";
import LocaleSwitcher from "../LanguageSwitcher/LocaleSwitcher";
import { useBranding } from "@/providers/BrandingProvider";
import { ORG_NAME_AM, ORG_NAME_EN } from "@/lib/organizationBranding";
import { Bell, Check, Sparkles, X } from "lucide-react";
import {
  useGetNotificationsQuery,
  useGetUnreadNotificationCountQuery,
  useMarkNotificationReadMutation,
} from "@/redux/api/eventManagementApi";

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/event", label: "Event" },
  { href: "/speakers", label: "Speakers" },
  { href: "/exhibitors", label: "Exhibitors" },
  { href: "/floor-plan", label: "Floor Plan" },
  { href: "/register", label: "Register" },
  { href: "/sponsor", label: "Sponsor" },
  { href: "/gallery", label: "Gallery" },
  { href: "/about", label: "About" },
  { href: "/help", label: "Help" },
];

const PublicHeader = () => {
  const { logoSrc, systemNameAm, systemNameEn } = useBranding();
  const pathname = usePathname();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const { data: unreadData } = useGetUnreadNotificationCountQuery();
  const unreadCount = unreadData?.count || 0;
  const { data: notifsData } = useGetNotificationsQuery({ limit: 5 }, { skip: !isNotifOpen });
  const notifications = notifsData?.data || [];
  const [markRead] = useMarkNotificationReadMutation();
  const logo = logoSrc || "/mintex/logo.png";
  const lineAm = systemNameAm?.trim() || ORG_NAME_AM;
  const lineEn = systemNameEn?.trim() || ORG_NAME_EN;

  const NavbarLogo = () => (
    <Link href="/" className="relative z-20 mr-4 flex items-center space-x-2 px-2 py-1 text-sm font-normal text-black" onClick={() => setIsMobileMenuOpen(false)}>
      <img src="/logo-only.svg" alt="logo" width={50} height={50} />
      <div className="flex flex-col">
        <span className="text-[#b88f14] font-semibold text-md -mt-[2px]">
          Ministry of Mines
        </span>
        <span className="text-[#b88f14] font-semibold text-md">
          የማዕድን ሚኒስቴር
        </span>
      </div>
    </Link>
  );

  return (
    <nav className="fixed inset-x-0 top-0 z-[1000] mx-auto w-full lg:px-4 lg:py-3">
      {/* ================= DESKTOP ================= */}
      <div className="hidden lg:flex mx-auto w-full max-w-7xl items-center justify-between rounded-full bg-white/70 shadow-[0px_2px_3px_-1px_rgba(0,0,0,0.1),0px_1px_0px_0px_rgba(25,28,33,0.02),0px_0px_0px_1px_rgba(25,28,33,0.08)] backdrop-blur-xl px-4 py-2">
        <NavbarLogo />
        
        <div className="flex items-center gap-2">
          {NAV_LINKS.map((link) => {
            const isActive = pathname === link.href || (link.href !== "/" && pathname.startsWith(link.href));
            return (
              <div key={link.href} className="relative px-4 py-2">
                <Link
                  href={link.href}
                  className={`relative z-10 transition-colors ${
                    isActive
                      ? "text-[#b88f14] font-semibold"
                      : "text-gray-600 hover:text-gray-900"
                  }`}
                >
                  {link.label}
                </Link>
                {isActive && (
                  <div className="absolute inset-0 rounded-full bg-gray-100 -z-10" />
                )}
              </div>
            );
          })}
        </div>

        <div className="flex items-center gap-3">
          {/* Notification Bell */}
          <div className="relative">
            <button
              onClick={() => setIsNotifOpen(!isNotifOpen)}
              className="relative p-2 rounded-full text-gray-700 hover:bg-gray-100 transition-colors"
              aria-label="Event Notifications"
            >
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className="absolute top-1 right-1 w-4 h-4 bg-golden-classic text-black font-extrabold text-[10px] rounded-full flex items-center justify-center shadow">
                  {unreadCount > 9 ? "9+" : unreadCount}
                </span>
              )}
            </button>

            {/* Notification Dropdown */}
            {isNotifOpen && (
              <div className="absolute right-0 mt-2 w-80 bg-white rounded-2xl shadow-2xl border border-gray-100 p-4 z-50 text-left space-y-3">
                <div className="flex items-center justify-between border-b pb-2">
                  <div className="font-bold text-sm text-gray-900 flex items-center gap-1.5">
                    <Bell className="w-4 h-4 text-golden-classic" />
                    Event Announcements
                  </div>
                  <button
                    onClick={() => {
                      markRead("mark-all-read");
                      setIsNotifOpen(false);
                    }}
                    className="text-[11px] text-golden-classic hover:underline font-semibold"
                  >
                    Mark all read
                  </button>
                </div>

                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {notifications.length === 0 ? (
                    <div className="text-center py-6 text-xs text-gray-400">
                      No new announcements at this time.
                    </div>
                  ) : (
                    notifications.map((n) => (
                      <div
                        key={n.id}
                        className={`p-2.5 rounded-xl border text-xs space-y-1 transition ${
                          !n.is_read ? "bg-amber-50/60 border-amber-200" : "bg-gray-50 border-gray-100"
                        }`}
                      >
                        <div className="font-semibold text-gray-900">{n.title}</div>
                        <p className="text-gray-600 line-clamp-2">{n.message}</p>
                        <div className="text-[10px] text-gray-400">
                          {new Date(n.created_at).toLocaleDateString()}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          <LocaleSwitcher />
        </div>
      </div>

      {/* ================= MOBILE ================= */}
      <div className="flex lg:hidden flex-col items-center justify-between bg-white w-full px-4 py-2 shadow-sm">
        <div className="flex w-full items-center justify-between">
          <NavbarLogo />
          <button 
            className="text-black focus:outline-none p-2"
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          >
            {isMobileMenuOpen ? (
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            ) : (
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16m-7 6h7" />
              </svg>
            )}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      <div 
        className={`fixed inset-0 z-[1001] transition-opacity duration-300 lg:hidden ${isMobileMenuOpen ? 'opacity-100 visible' : 'opacity-0 invisible'}`}
      >
        {/* Backdrop */}
        <div 
          className="fixed inset-0 bg-black/50"
          onClick={() => setIsMobileMenuOpen(false)}
        />

        {/* Drawer Content */}
        <div 
          className={`fixed top-0 left-0 w-[100%] max-w-sm h-full bg-white px-6 py-5 shadow-xl transition-transform duration-300 transform flex flex-col gap-6 ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'}`}
        >
          <div className="flex items-center justify-between border-b border-gray-100 pb-4">
            <NavbarLogo />
            <button onClick={() => setIsMobileMenuOpen(false)} className="text-black">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <div className="flex flex-col flex-1 overflow-y-auto">
            {NAV_LINKS.map((item, idx) => {
              const isActive = pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href));
              return (
                <Link
                  key={idx}
                  href={item.href}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className={`flex w-full px-3 py-3 rounded-lg transition-colors text-lg font-medium mb-1 ${
                    isActive
                      ? "text-[#b88f14] font-semibold bg-[#b88f14]/20"
                      : "text-gray-600 hover:text-[#b88f14] hover:bg-[#b88f14]/10"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </div>

          <div className="pt-4 border-t border-gray-100 flex items-center justify-between">
            <span className="text-sm font-semibold text-gray-500">Language</span>
            <LocaleSwitcher />
          </div>
        </div>
      </div>
    </nav>
  );
};

export default PublicHeader;
