import { PermissionKey } from "@/lib/permissions";
import {
  Award,
  BarChart3,
  Bell,
  Building2,
  CalendarClock,
  CalendarDays,
  CalendarRange,
  CircleHelp,
  ClipboardCheck,
  ClipboardList,
  ClipboardPen,
  FileText,
  Globe,
  Handshake,
  History,
  IdCard,
  Images,
  Inbox,
  Key,
  Layers,
  LayoutDashboard,
  LayoutTemplate,
  LineChart,
  Mail,
  MailCheck,
  Megaphone,
  MessageSquare,
  Mic,
  PackageCheck,
  Palette,
  QrCode,
  Radio,
  Shield,
  ShieldCheck,
  Smartphone,
  Store,
  User2,
  Users,
  Zap,
  type LucideIcon,
} from "lucide-react";

export type NavItem = {
  title: string;
  url: string;
  icon: LucideIcon;
  anyPermissions?: PermissionKey[];
  allPermissions?: PermissionKey[];
  onlyPermissions?: PermissionKey[];
  /** A collapsible group: shown when at least one child is visible. Its own url is not a page. */
  children?: NavItem[];
  /** Opens outside the admin (new tab); never matched as the current page. */
  external?: boolean;
  /** A live count shown beside the item. */
  badge?: "contactMessagesNew";
};

/** A part of the sidebar under a heading (Event, Website, System). */
export type NavSection = {
  label: string;
  /** Used in breadcrumbs only; no heading is drawn in the sidebar. */
  hideLabel?: boolean;
  items: NavItem[];
};

/*
 * Sidebar structure. Page URLs and each page's permission rule are unchanged;
 * only grouping, order, titles and icons are organised here.
 * A group is hidden when none of its pages are visible; a part when none of its items are.
 */
export const NAV_SECTIONS: NavSection[] = [
  {
    label: "Overview",
    hideLabel: true,
    items: [
      { title: "Dashboard", url: "/dashboard", icon: LayoutDashboard, anyPermissions: ["DASHBOARD:VIEW"] },
    ],
  },
  {
    label: "Event",
    items: [
      {
        title: "Planning",
        url: "#planning",
        icon: CalendarRange,
        children: [
          { title: "Events", url: "/event-management/events", icon: CalendarDays, anyPermissions: ["EVENTS:READ", "EVENTS:VIEW"] },
          { title: "Daily Programs", url: "/event-management/programs", icon: CalendarClock, anyPermissions: ["EVENTS:READ", "EVENT_PROGRAMS:VIEW"] },
          { title: "Speakers & Participants", url: "/event-management/speakers", icon: Mic, anyPermissions: ["EVENTS:READ", "SPEAKERS:VIEW"] },
        ],
      },
      {
        title: "Exhibition & Business",
        url: "#exhibition",
        icon: Store,
        children: [
          { title: "Booths", url: "/event-management/exhibition", icon: Building2, anyPermissions: ["EVENTS:READ", "EXHIBITION:VIEW"] },
          { title: "Company Showcases", url: "/event-management/companies", icon: Store, anyPermissions: ["EVENTS:READ", "COMPANY_SHOWCASE:VIEW"] },
          { title: "B2B Matchmaking", url: "/event-management/b2b", icon: Handshake, anyPermissions: ["EVENTS:READ", "B2B_MEETINGS:READ"] },
        ],
      },
      {
        title: "Registration",
        url: "#registration",
        icon: ClipboardPen,
        children: [
          { title: "Forms", url: "/registrations/forms", icon: FileText, anyPermissions: ["REGISTRATION_FORMS:VIEW"] },
          { title: "Cards", url: "/registrations/cards", icon: IdCard, anyPermissions: ["REGISTRATION_CARDS:VIEW"] },
          { title: "Submissions", url: "/registrations/submissions", icon: Inbox, anyPermissions: ["REGISTRATIONS:VIEW"] },
        ],
      },
      {
        title: "Sponsorship",
        url: "#sponsorship",
        icon: Award,
        children: [
          { title: "Levels", url: "/sponsorship/levels", icon: Layers, anyPermissions: ["SPONSORSHIP_LEVELS:VIEW"] },
          { title: "Applications", url: "/sponsorship/applications", icon: ClipboardList, anyPermissions: ["SPONSORSHIP_APPLICATIONS:VIEW"] },
          { title: "Fulfillment", url: "/event-management/sponsorship-fulfillment", icon: PackageCheck, anyPermissions: ["EVENTS:READ", "SPONSORSHIP:VIEW"] },
        ],
      },
      {
        title: "Event Day",
        url: "#event-day",
        icon: Zap,
        children: [
          { title: "Operations Center", url: "/event-management/operations", icon: Radio, anyPermissions: ["EVENTS:READ", "ATTENDANCE:ANALYTICS"] },
          {
            title: "Attendance & Check-In",
            url: "/attendance",
            icon: QrCode,
            anyPermissions: ["EVENTS:READ", "ATTENDANCE:SCAN", "ATTENDANCE:CHECK_IN", "EVENT_PARTICIPANTS:READ"],
          },
        ],
      },
      {
        title: "After the Event",
        url: "#after-event",
        icon: LineChart,
        children: [
          { title: "Analytics", url: "/event-management/analytics", icon: BarChart3, anyPermissions: ["EVENTS:READ", "EVENT_ANALYTICS:VIEW"] },
          { title: "Feedback & Evaluations", url: "/event-management/feedback", icon: MessageSquare, anyPermissions: ["EVENTS:READ", "ATTENDANCE:ANALYTICS"] },
          { title: "Post-Event Reports", url: "/event-management/post-event-reports", icon: ClipboardCheck, anyPermissions: ["EVENTS:READ", "ATTENDANCE:ANALYTICS"] },
        ],
      },
    ],
  },
  {
    label: "Website",
    items: [
      {
        title: "Content",
        url: "#content",
        icon: LayoutTemplate,
        children: [
          { title: "Home Page Hero", url: "/settings/branding/hero", icon: Images, anyPermissions: ["SYSTEM_BRANDING:READ", "SYSTEM_BRANDING:UPDATE"] },
          { title: "News Bar", url: "/website/announcements", icon: Megaphone, anyPermissions: ["NEWS_ANNOUNCEMENTS:READ"] },
          { title: "Past Editions", url: "/website/past-editions", icon: History, anyPermissions: ["PAST_EDITIONS:READ"] },
          { title: "FAQs", url: "/website/faqs", icon: CircleHelp, anyPermissions: ["FAQS:READ"] },
        ],
      },
      {
        title: "Inbox",
        url: "#inbox",
        icon: Inbox,
        children: [
          { title: "Contact Messages", url: "/website/messages", icon: Mail, anyPermissions: ["CONTACT_MESSAGES:READ"], badge: "contactMessagesNew" },
          { title: "Newsletter Subscribers", url: "/website/subscribers", icon: MailCheck, anyPermissions: ["NEWSLETTER_SUBSCRIBERS:READ"] },
        ],
      },
      { title: "Branding", url: "/settings/branding", icon: Palette, anyPermissions: ["SYSTEM_BRANDING:READ", "SYSTEM_BRANDING:UPDATE"] },
      {
        title: "View website",
        url: "/",
        icon: Globe,
        external: true,
        // Shown to anyone who can manage at least one website page
        anyPermissions: [
          "SYSTEM_BRANDING:READ",
          "SYSTEM_BRANDING:UPDATE",
          "CONTACT_MESSAGES:READ",
          "NEWSLETTER_SUBSCRIBERS:READ",
          "NEWS_ANNOUNCEMENTS:READ",
          "PAST_EDITIONS:READ",
          "FAQS:READ",
        ],
      },
    ],
  },
  {
    label: "System",
    items: [
      {
        title: "Users & Access",
        url: "#users-access",
        icon: Users,
        children: [
          { title: "Users", url: "/users/list", icon: User2, allPermissions: ["USERS:READ"] },
          { title: "Roles", url: "/users/roles", icon: Shield, allPermissions: ["ROLES:READ"] },
          { title: "Permission Groups", url: "/users/permission-groups", icon: ShieldCheck, allPermissions: ["PERMISSION_GROUPS:READ"] },
          { title: "Permissions", url: "/users/permissions", icon: Key, allPermissions: ["PERMISSIONS:READ"] },
          { title: "Mobile App Roles", url: "/users/apk-roles", icon: Smartphone, allPermissions: ["MOBILE_APK_ROLES:READ"] },
        ],
      },
      {
        title: "Notifications",
        url: "/settings/notifications",
        icon: Bell,
        anyPermissions: ["NOTIFICATION_SETTINGS:READ", "NOTIFICATION_SETTINGS:UPDATE"],
      },
    ],
  },
];

/** All top-level items in order (sections flattened). Used for breadcrumbs. */
export const NAVIGATION: NavItem[] = NAV_SECTIONS.flatMap((section) => section.items);

/** The section a top-level item belongs to (by its url). */
export function sectionOf(item: NavItem): NavSection | undefined {
  return NAV_SECTIONS.find((s) => s.items.includes(item));
}
