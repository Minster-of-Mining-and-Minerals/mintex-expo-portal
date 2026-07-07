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
    title: "Dashboard",
    url: "/dashboard",
    icon: LayoutDashboard,
    anyPermissions: ["DASHBOARD:VIEW"],
  },
  {
    title: "Structures",
    url: "/structures",
    icon: Building2,
    anyPermissions: ["STRUCTURES:READ"],
  },
  {
    title: "Events",
    url: "/events",
    icon: ListTree,
    anyPermissions: ["EVENTS:READ"],
  },
  {
    title: "Complaints",
    url: "/complaints",
    icon: AlertCircle,
    anyPermissions: ["ISSUES:READ", "ISSUES:READ_ALL"],
    children: [
      {
        title: "All complaints",
        url: "/complaints/all",
        icon: List,
        allPermissions: ["ISSUES:READ_ALL"],
      },
      {
        title: "Department queue",
        url: "/complaints/department",
        icon: GitBranch,
        anyPermissions: ["ISSUES:READ"],
      },
      {
        title: "My tasks",
        url: "/complaints/tasks",
        icon: ListChecks,
        anyPermissions: ["ISSUES:READ"],
      },
      {
        title: "My complaints",
        url: "/complaints/mine",
        icon: UserCircle,
        anyPermissions: ["ISSUES:READ"],
      },
      {
        title: "Group complaints",
        url: "/complaints/group",
        icon: UsersRound,
        allPermissions: ["GROUP_COMPLAINT:ACCESS"],
      },
    ],
  },
  {
    title: "Complaint priorities",
    url: "/settings/complaint-priorities",
    icon: SlidersHorizontal,
    anyPermissions: ["ISSUE_PRIORITIES:READ"],
  },
  {
    title: "Complaint categories",
    url: "/settings/complaint-categories",
    icon: SlidersHorizontal,
    anyPermissions: ["ISSUE_CATEGORIES:READ"],
  },
  {
    title: "Reporting guidelines",
    url: "/settings/complaint-reporting-guidelines",
    icon: FileText,
    anyPermissions: ["ISSUE_REPORTING_GUIDELINES:READ"],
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
    title: "Absence categories",
    url: "/settings/attendance-permission-categories",
    icon: ClipboardList,
    anyPermissions: ["ATTENDANCE_PERMISSION_CATEGORY:READ"],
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
