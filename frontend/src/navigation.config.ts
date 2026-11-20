import { PermissionKey } from "@/lib/permissions";
import {
  LayoutDashboard,
  User2,
  Shield,
  Key,
  Building2,
  ListTree,
  Bell,
  Palette,
  ClipboardList,
  AlertCircle,
  SlidersHorizontal,
  List,
  GitBranch,
  UserCircle,
  FileText,
  ListChecks,
  UsersRound,
  Smartphone,
  Globe,
  Calendar,
  Award,
  MessageSquare,
} from "lucide-react";

export type NavItem = {
  title: string;
  url: string;
  icon: any;
  anyPermissions?: PermissionKey[];
  allPermissions?: PermissionKey[];
  onlyPermissions?: PermissionKey[];
  children?: NavItem[];
};

export const NAVIGATION: NavItem[] = [
  {
    title: "Overview",
    url: "/dashboard",
    icon: LayoutDashboard,
    anyPermissions: ["DASHBOARD:VIEW"],
  },
  {
    title: "Event Management",
    url: "/event-management/events",
    icon: Calendar,
    anyPermissions: ["EVENTS:READ", "EVENTS:VIEW"],
    children: [
      {
        title: "Events",
        url: "/event-management/events",
        icon: ListTree,
        anyPermissions: ["EVENTS:READ", "EVENTS:VIEW"],
      },
      {
        title: "Daily Programs",
        url: "/event-management/programs",
        icon: Calendar,
        anyPermissions: ["EVENTS:READ", "EVENT_PROGRAMS:VIEW"],
      },
      {
        title: "Speakers & Participants",
        url: "/event-management/speakers",
        icon: UsersRound,
        anyPermissions: ["EVENTS:READ", "SPEAKERS:VIEW"],
      },
      {
        title: "Exhibition Spaces",
        url: "/event-management/exhibition",
        icon: Building2,
        anyPermissions: ["EVENTS:READ", "EXHIBITION:VIEW"],
      },
      {
        title: "Company Showcases",
        url: "/event-management/companies",
        icon: ClipboardList,
        anyPermissions: ["EVENTS:READ", "COMPANY_SHOWCASE:VIEW"],
      },
      {
        title: "B2B Matchmaking",
        url: "/event-management/b2b",
        icon: UsersRound,
        anyPermissions: ["EVENTS:READ", "B2B_MEETINGS:READ"],
      },
      {
        title: "Attendance & Check-In",
        url: "/attendance",
        icon: ListChecks,
        anyPermissions: ["EVENTS:READ", "ATTENDANCE:SCAN", "ATTENDANCE:CHECK_IN", "EVENT_PARTICIPANTS:READ"],
      },
      {
        title: "Event Analytics",
        url: "/event-management/analytics",
        icon: Award,
        anyPermissions: ["EVENTS:READ", "EVENT_ANALYTICS:VIEW"],
      },
      {
        title: "Operations Center",
        url: "/event-management/operations",
        icon: LayoutDashboard,
        anyPermissions: ["EVENTS:READ", "ATTENDANCE:ANALYTICS"],
      },
      {
        title: "Sponsor Fulfillment",
        url: "/event-management/sponsorship-fulfillment",
        icon: Award,
        anyPermissions: ["EVENTS:READ", "SPONSORSHIP:VIEW"],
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
        icon: FileText,
        anyPermissions: ["EVENTS:READ", "ATTENDANCE:ANALYTICS"],
      },
    ],
  },
  {
    title: "Registration Management",
    url: "/registrations/forms",
    icon: ClipboardList,
    anyPermissions: [
      "REGISTRATION_FORMS:VIEW",
      "REGISTRATION_CARDS:VIEW",
      "REGISTRATIONS:VIEW",
    ],
    children: [
      {
        title: "Registration Forms",
        url: "/registrations/forms",
        icon: FileText,
        anyPermissions: ["REGISTRATION_FORMS:VIEW"],
      },
      {
        title: "Registration Cards",
        url: "/registrations/cards",
        icon: ListChecks,
        anyPermissions: ["REGISTRATION_CARDS:VIEW"],
      },
      {
        title: "Submitted Registrations",
        url: "/registrations/submissions",
        icon: ClipboardList,
        anyPermissions: ["REGISTRATIONS:VIEW"],
      },
    ],
  },
  {
    title: "Sponsorship Management",
    url: "/sponsorship/levels",
    icon: Award,
    anyPermissions: [
      "SPONSORSHIP_LEVELS:VIEW",
      "SPONSORSHIP_APPLICATIONS:VIEW",
    ],
    children: [
      {
        title: "Sponsorship Levels",
        url: "/sponsorship/levels",
        icon: Award,
        anyPermissions: ["SPONSORSHIP_LEVELS:VIEW"],
      },
      {
        title: "Sponsorship Applications",
        url: "/sponsorship/applications",
        icon: ClipboardList,
        anyPermissions: ["SPONSORSHIP_APPLICATIONS:VIEW"],
      },
    ],
  },

  {
    title: "Branding",
    url: "/settings/branding",
    icon: Palette,
    anyPermissions: ["SYSTEM_BRANDING:READ", "SYSTEM_BRANDING:UPDATE"],
  },
  {
    title: "Notifications",
    url: "/settings/notifications",
    icon: Bell,
    anyPermissions: ["NOTIFICATION_SETTINGS:READ", "NOTIFICATION_SETTINGS:UPDATE"],
  },
  {
    title: "Portal",
    url: "/settings/portal",
    icon: Globe,
    anyPermissions: ["PORTAL_SETTINGS:READ", "PORTAL_SETTINGS:UPDATE"],
  },
  {
    title: "Users",
    url: "/users/list",
    icon: User2,
    anyPermissions: ["USERS:READ", "ROLES:READ", "PERMISSIONS:READ"],
    children: [
      {
        title: "Users List",
        url: "/users/list",
        icon: User2,
        allPermissions: ["USERS:READ"],
      },
      {
        title: "Role Management",
        url: "/users/roles",
        icon: Shield,
        allPermissions: ["ROLES:READ"],
      },
      {
        title: "Permission Group Management",
        url: "/users/permission-groups",
        icon: Shield,
        allPermissions: ["PERMISSION_GROUPS:READ"],
      },
      {
        title: "Mobile APK Role Management",
        url: "/users/apk-roles",
        icon: Smartphone,
        allPermissions: ["MOBILE_APK_ROLES:READ"],
      },
      {
        title: "Permission Management",
        url: "/users/permissions",
        icon: Key,
        allPermissions: ["PERMISSIONS:READ"],
      },
    ],
  },

];
