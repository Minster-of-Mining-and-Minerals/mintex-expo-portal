import { PermissionKey } from "@/lib/permissions";
import {
  BarChart3,
  Bell,
  Building2,
  CalendarClock,
  CalendarDays,
  ClipboardCheck,
  ClipboardList,
  FileText,
  Globe,
  Handshake,
  IdCard,
  Images,
  Inbox,
  Key,
  Layers,
  LayoutDashboard,
  MessageSquare,
  Mic,
  PackageCheck,
  Palette,
  QrCode,
  Radio,
  Shield,
  ShieldCheck,
  SlidersHorizontal,
  Smartphone,
  Store,
  User2,
  Users,
  type LucideIcon,
} from "lucide-react";

export type NavItem = {
  title: string;
  url: string;
  icon: LucideIcon;
  anyPermissions?: PermissionKey[];
  allPermissions?: PermissionKey[];
  onlyPermissions?: PermissionKey[];
  /** A collapsible group: shown when at least one child is visible. */
  children?: NavItem[];
};

/** A labelled block of the sidebar, ordered by the event lifecycle. */
export type NavSection = {
  label: string;
  items: NavItem[];
};

/*
 * Sidebar structure. Page URLs and each item's permission rule are unchanged;
 * only grouping, order, titles and icons are organised here.
 * A section (or a collapsible group) is hidden when none of its items are visible.
 */
export const NAV_SECTIONS: NavSection[] = [
  {
    label: "Overview",
    items: [
      {
        title: "Dashboard",
        url: "/dashboard",
        icon: LayoutDashboard,
        anyPermissions: ["DASHBOARD:VIEW"],
      },
    ],
  },
  {
    label: "Event Planning",
    items: [
      {
        title: "Events",
        url: "/event-management/events",
        icon: CalendarDays,
        anyPermissions: ["EVENTS:READ", "EVENTS:VIEW"],
      },
      {
        title: "Daily Programs",
        url: "/event-management/programs",
        icon: CalendarClock,
        anyPermissions: ["EVENTS:READ", "EVENT_PROGRAMS:VIEW"],
      },
      {
        title: "Speakers & Participants",
        url: "/event-management/speakers",
        icon: Mic,
        anyPermissions: ["EVENTS:READ", "SPEAKERS:VIEW"],
      },
    ],
  },
  {
    label: "Exhibition & Business",
    items: [
      {
        title: "Exhibition Spaces",
        url: "/event-management/exhibition",
        icon: Building2,
        anyPermissions: ["EVENTS:READ", "EXHIBITION:VIEW"],
      },
      {
        title: "Company Showcases",
        url: "/event-management/companies",
        icon: Store,
        anyPermissions: ["EVENTS:READ", "COMPANY_SHOWCASE:VIEW"],
      },
      {
        title: "B2B Matchmaking",
        url: "/event-management/b2b",
        icon: Handshake,
        anyPermissions: ["EVENTS:READ", "B2B_MEETINGS:READ"],
      },
    ],
  },
  {
    label: "Registration",
    items: [
      {
        title: "Forms",
        url: "/registrations/forms",
        icon: FileText,
        anyPermissions: ["REGISTRATION_FORMS:VIEW"],
      },
      {
        title: "Cards",
        url: "/registrations/cards",
        icon: IdCard,
        anyPermissions: ["REGISTRATION_CARDS:VIEW"],
      },
      {
        title: "Submissions",
        url: "/registrations/submissions",
        icon: Inbox,
        anyPermissions: ["REGISTRATIONS:VIEW"],
      },
    ],
  },
  {
    label: "Sponsorship",
    items: [
      {
        title: "Levels",
        url: "/sponsorship/levels",
        icon: Layers,
        anyPermissions: ["SPONSORSHIP_LEVELS:VIEW"],
      },
      {
        title: "Applications",
        url: "/sponsorship/applications",
        icon: ClipboardList,
        anyPermissions: ["SPONSORSHIP_APPLICATIONS:VIEW"],
      },
      {
        title: "Fulfillment",
        url: "/event-management/sponsorship-fulfillment",
        icon: PackageCheck,
        anyPermissions: ["EVENTS:READ", "SPONSORSHIP:VIEW"],
      },
    ],
  },
  {
    label: "Event Day",
    items: [
      {
        title: "Operations Center",
        url: "/event-management/operations",
        icon: Radio,
        anyPermissions: ["EVENTS:READ", "ATTENDANCE:ANALYTICS"],
      },
      {
        title: "Attendance & Check-In",
        url: "/attendance",
        icon: QrCode,
        anyPermissions: ["EVENTS:READ", "ATTENDANCE:SCAN", "ATTENDANCE:CHECK_IN", "EVENT_PARTICIPANTS:READ"],
      },
    ],
  },
  {
    label: "After the Event",
    items: [
      {
        title: "Analytics",
        url: "/event-management/analytics",
        icon: BarChart3,
        anyPermissions: ["EVENTS:READ", "EVENT_ANALYTICS:VIEW"],
      },
      {
        title: "Feedback & Evaluations",
        url: "/event-management/feedback",
        icon: MessageSquare,
        anyPermissions: ["EVENTS:READ", "ATTENDANCE:ANALYTICS"],
      },
      {
        title: "Post-Event Reports",
        url: "/event-management/post-event-reports",
        icon: ClipboardCheck,
        anyPermissions: ["EVENTS:READ", "ATTENDANCE:ANALYTICS"],
      },
    ],
  },
  {
    label: "Administration",
    items: [
      {
        title: "Users & Access",
        url: "/users/list",
        icon: Users,
        anyPermissions: ["USERS:READ", "ROLES:READ", "PERMISSIONS:READ", "PERMISSION_GROUPS:READ", "MOBILE_APK_ROLES:READ"],
        children: [
          {
            title: "Users",
            url: "/users/list",
            icon: User2,
            allPermissions: ["USERS:READ"],
          },
          {
            title: "Roles",
            url: "/users/roles",
            icon: Shield,
            allPermissions: ["ROLES:READ"],
          },
          {
            title: "Permission Groups",
            url: "/users/permission-groups",
            icon: ShieldCheck,
            allPermissions: ["PERMISSION_GROUPS:READ"],
          },
          {
            title: "Permissions",
            url: "/users/permissions",
            icon: Key,
            allPermissions: ["PERMISSIONS:READ"],
          },
          {
            title: "Mobile App Roles",
            url: "/users/apk-roles",
            icon: Smartphone,
            allPermissions: ["MOBILE_APK_ROLES:READ"],
          },
        ],
      },
      {
        title: "Website",
        url: "/settings/branding",
        icon: Globe,
        anyPermissions: [
          "SYSTEM_BRANDING:READ",
          "SYSTEM_BRANDING:UPDATE",
          "PORTAL_SETTINGS:READ",
          "PORTAL_SETTINGS:UPDATE",
        ],
        children: [
          {
            title: "Branding",
            url: "/settings/branding",
            icon: Palette,
            anyPermissions: ["SYSTEM_BRANDING:READ", "SYSTEM_BRANDING:UPDATE"],
          },
          {
            title: "Home Page Hero",
            url: "/settings/branding/hero",
            icon: Images,
            anyPermissions: ["SYSTEM_BRANDING:READ", "SYSTEM_BRANDING:UPDATE"],
          },
          {
            title: "Portal",
            url: "/settings/portal",
            icon: SlidersHorizontal,
            anyPermissions: ["PORTAL_SETTINGS:READ", "PORTAL_SETTINGS:UPDATE"],
          },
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
