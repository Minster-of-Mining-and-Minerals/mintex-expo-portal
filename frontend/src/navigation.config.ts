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
    title: "Events",
    url: "/events",
    icon: ListTree,
    anyPermissions: ["EVENTS:READ"],
  },
  {
    title: "Schedules",
    url: "/schedules",
    icon: Calendar,
    anyPermissions: ["EVENTS:READ", "EVENT_SCHEDULES:READ"],
  },
  {
    title: "Attendance",
    url: "/attendance",
    icon: UsersRound,
    anyPermissions: ["EVENTS:READ", "EVENT_PARTICIPANTS:READ", "EVENT_ATTENDANCE:READ"],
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
