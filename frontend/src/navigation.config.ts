import { PermissionKey } from "@/lib/permissions";
import {
  LayoutDashboard,
  User2,
  Shield,
  Key,
  Building2,
  ListTree,
  Palette,
  ClipboardList,
  AlertCircle,
  SlidersHorizontal,
  List,
  GitBranch,
  UserCircle,
  FileText,
  ListChecks,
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
    title: "Issues",
    url: "/issues",
    icon: AlertCircle,
    anyPermissions: ["ISSUES:READ", "ISSUES:READ_ALL"],
    children: [
      {
        title: "All issues",
        url: "/issues/all",
        icon: List,
        allPermissions: ["ISSUES:READ_ALL"],
      },
      {
        title: "Department queue",
        url: "/issues/department",
        icon: GitBranch,
        anyPermissions: ["ISSUES:READ"],
      },
      {
        title: "My tasks",
        url: "/issues/tasks",
        icon: ListChecks,
        anyPermissions: ["ISSUES:READ"],
      },
      {
        title: "My issues",
        url: "/issues/mine",
        icon: UserCircle,
        anyPermissions: ["ISSUES:READ"],
      },
    ],
  },
  {
    title: "Issue priorities",
    url: "/settings/issue-priorities",
    icon: SlidersHorizontal,
    anyPermissions: ["ISSUE_PRIORITIES:READ"],
  },
  {
    title: "Issue categories",
    url: "/settings/issue-categories",
    icon: SlidersHorizontal,
    anyPermissions: ["ISSUE_CATEGORIES:READ"],
  },
  {
    title: "Reporting guidelines",
    url: "/settings/issue-reporting-guidelines",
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
        title: "Permission Management",
        url: "/users/permissions",
        icon: Key,
        allPermissions: ["PERMISSIONS:READ"],
      },
    ],
  },

];
