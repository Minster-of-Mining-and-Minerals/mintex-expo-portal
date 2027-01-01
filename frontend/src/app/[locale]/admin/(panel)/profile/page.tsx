"use client";

import { Skeleton } from "@/components/ui/skeleton";
import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import {
  useGetUserByIdQuery,
} from "@/redux/api/userApi";
import { useGetRolesQuery } from "@/redux/api/roleApi";
import { LIST_ALL_PARAMS } from "@/redux/utils/paginatedResponse";
import { useGetMyParticipationsQuery } from "@/redux/api/eventParticipantApi";
import { DataTable } from "@/features/template/component/tableList/DataTable";
import { TableLayout } from "@/features/template/component/tableList/TableLayout";
import { ColumnDef } from "@tanstack/react-table";
import {
  User2Icon,
  Mail,
  Phone,
  Calendar,
  Shield,
  Users,
  Building2,
  Network,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { toast } from "sonner";
import DetailHeader from "@/components/common/DetailHeader";
import { useParams, useRouter } from "next/navigation";
import { useSession } from "next-auth/react";

const userFormSchema = z.object({
  full_name: z.string().min(2, "Full name must be at least 2 characters"),
  email: z.string().email("Invalid email address"),
  phone_number: z.string().optional().nullable(),
  is_active: z.boolean(),
  role_ids: z.array(z.string()).min(1, "At least one role must be assigned"),
});

type UserFormValues = z.infer<typeof userFormSchema>;

const ProfilePage = () => {
  const params = useParams();
  const router = useRouter();
  const { data: session } = useSession();
  const userId = session?.user?.id as string;


  const { data: user, isLoading, isError } = useGetUserByIdQuery(userId);

  const { data: allRolesResponse } = useGetRolesQuery({ ...LIST_ALL_PARAMS, is_active: true });
  const allRoles = allRolesResponse?.data ?? [];

  const [selectedEventId, setSelectedEventId] = useState<string>("");
  const { data: myParticipations = [], isLoading: isParticipationsLoading } = useGetMyParticipationsQuery();

  const uniqueEvents = myParticipations.reduce((acc: any[], p: any) => {
    if (p.schedule && p.schedule.event) {
      if (!acc.find((e: any) => e.event_id === p.schedule.event.event_id)) {
        acc.push(p.schedule.event);
      }
    }
    return acc;
  }, []);

  const filteredParticipations = myParticipations.filter(
    (p: any) => p.schedule?.event_id === selectedEventId
  );

  const columns: ColumnDef<any>[] = [
    {
      accessorKey: "schedule.title",
      header: "Title",
      cell: ({ row }) => <span className="font-medium text-primary">{row.original.schedule?.title || "N/A"}</span>,
    },
    {
      accessorKey: "schedule.session_link",
      header: "Session Link",
      cell: ({ row }) => {
        const canView = row.original.can_view_session_link;
        const link = row.original.schedule?.session_link;
        if (!canView) return <div>—</div>;
        if (!link) return <div>N/A</div>;
        return (
          <a
            href={link}
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary hover:underline truncate block max-w-[180px]"
          >
            Join session
          </a>
        );
      },
    },
    {
      accessorKey: "schedule.start_date",
      header: "Start Date",
      cell: ({ row }) => <div>{new Date(row.original.schedule?.start_date).toLocaleString("en-US", { year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}</div>,
    },
    {
      accessorKey: "schedule.end_date",
      header: "End Date",
      cell: ({ row }) => <div>{new Date(row.original.schedule?.end_date).toLocaleString("en-US", { year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}</div>,
    },
    {
      accessorKey: "schedule.status",
      header: "Event Status",
      cell: ({ row }) => {
        const status = row.original.schedule?.status;
        return (
          <Badge variant={status === "COMPLETED" ? "default" : status === "UPCOMING" ? "secondary" : "outline"}>
            {status}
          </Badge>
        );
      },
    },
    {
      accessorKey: "attendance_status",
      header: "Presence",
      cell: ({ row }) => {
        const status = row.original.attendance_status;
        return (
          <Badge variant={status === "PRESENT" ? "default" : status === "ABSENT" ? "destructive" : "secondary"}>
            {status}
          </Badge>
        );
      },
    },
  ];

  const form = useForm<UserFormValues>({
    resolver: zodResolver(userFormSchema),
    defaultValues: {
      full_name: "",
      email: "",
      phone_number: "",
      is_active: true,
      role_ids: [],
    },
  });


  useEffect(() => {
    if (user) {
      form.reset({
        full_name: user.full_name,
        email: user.email,
        phone_number: user.phone_number || "",
        is_active: user.is_active,
        role_ids: user.roles?.map((r) => r.role_id) || [],
      });
    }
  }, [user, form]);


  if (isLoading) {
    return (
      <div role="status" aria-label="Loading" className="w-full space-y-6">
        <Skeleton className="h-8 w-56" />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <Skeleton className="h-80 rounded-xl" />
          <Skeleton className="h-80 rounded-xl lg:col-span-2" />
        </div>
      </div>
    );
  }

  if (isError || !user) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 gap-4">
        <XCircle className="h-16 w-16 text-red-500" />
        <h2 className="text-xl font-semibold text-primary">User Not Found</h2>
        <Button variant="outline" onClick={() => router.push("/admin/users/list")}>
          Back to Users List
        </Button>
      </div>
    );
  }


  return (
    <div className="min-h-screen w-full bg-slate-50 p-6 space-y-6">
      {/* Header with Breadcrumbs and Actions */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <DetailHeader
          breadcrumbs={[
            { title: "Profile", link: "/" },
            { title: user.full_name, link: "" },
          ]}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Profile Card */}
        <div className="lg:col-span-1 space-y-6">
          <Card className="overflow-hidden pt-0">
            <CardHeader className="border-b border-border bg-slate-50 text-center py-6">
              <div className="flex justify-center mb-4">
                <div className="relative w-24 h-24 rounded-full bg-slate-100 flex items-center justify-center border-2 border-input">
                  <User2Icon className="h-12 w-12 text-primary" />
                </div>
              </div>
              <CardTitle className="text-xl font-semibold text-slate-900">
                {user.full_name}
              </CardTitle>
              <div className="text-slate-600 text-sm mt-1">
                {user.email}
              </div>
              <div className="mt-4 flex justify-center">
                <Badge variant={user.is_active ? "success" : "danger"} className="px-3 py-1">
                  {user.is_active ? (
                    <><CheckCircle2 className="mr-1 h-3 w-3" /> Active</>
                  ) : (
                    <><XCircle className="mr-1 h-3 w-3" /> Inactive</>
                  )}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="pt-6 space-y-4">
              <div className="flex items-center gap-3 text-sm">
                <Mail className="h-4 w-4 text-slate-500" />
                <span className="text-slate-600 font-medium w-24">Email:</span>
                <span className="text-slate-900">{user.email}</span>
              </div>
              <div className="flex items-center gap-3 text-sm">
                <Phone className="h-4 w-4 text-slate-500" />
                <span className="text-slate-600 font-medium w-24">Phone:</span>
                <span className="text-slate-900">{user.phone_number || "Not provided"}</span>
              </div>
              <div className="flex items-center gap-3 text-sm">
                <Calendar className="h-4 w-4 text-slate-500" />
                <span className="text-slate-600 font-medium w-24">Joined:</span>
                <span className="text-slate-900">
                  {new Date(user.created_at).toLocaleDateString("en-US", {
                    year: "numeric",
                    month: "long",
                    day: "numeric"
                  })}
                </span>
              </div>
            </CardContent>
          </Card>


        </div>

        {/* Right Column: Roles and Permissions */}
        <div className="lg:col-span-2 space-y-6">
          {/* Roles */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2 text-primary">
                <Shield className="h-5 w-5" /> Assigned Roles
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {user.roles && user.roles.length > 0 ? (
                  user.roles.map((role) => (
                    <Badge key={role.role_id} variant="secondary" className="px-3 py-1.5 text-sm">
                      {role.name}
                    </Badge>
                  ))
                ) : (
                  <p className="text-sm text-slate-500 italic">No roles assigned to this user.</p>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Permission Groups */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2 text-primary">
                <Users className="h-5 w-5" /> Permission Groups
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {user.permissionGroups && user.permissionGroups.length > 0 ? (
                  user.permissionGroups.map((group) => (
                    <div key={group.permission_group_id} className="p-4 bg-slate-50 rounded-xl border flex flex-col gap-1">
                      <span className="font-bold text-primary">{group.name}</span>
                      <span className="text-xs text-slate-500">{group.description || "No description provided"}</span>
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-slate-500 italic col-span-2">No permission groups assigned.</p>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Activity Info */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2 text-primary">
                <Calendar className="h-5 w-5" /> System Activity
              </CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-1">
                <p className="text-xs font-medium text-slate-500">
                  Last Login
                </p>
                <p className="text-sm font-medium text-slate-900">
                  {user.last_login_at ? new Date(user.last_login_at).toLocaleString() : "Never logged in"}
                </p>
              </div>
              <div className="space-y-1">
                <p className="text-xs font-medium text-slate-500">
                  Password Last Changed
                </p>
                <p className="text-sm font-medium text-slate-900">
                  {user.password_changed_at ? new Date(user.password_changed_at).toLocaleString() : "Never changed"}
                </p>
              </div>
              <div className="space-y-1">
                <p className="text-xs font-medium text-slate-500">
                  Force Password Reset on Next Login
                </p>
                <Badge variant={user.is_first_logged_in ? "destructive" : "outline"} className="mt-1">
                  {user.is_first_logged_in ? "Yes (Required)" : "No"}
                </Badge>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Events and Schedules Section */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2 text-primary">
            <Calendar className="h-5 w-5" /> Event Schedules
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="w-full md:w-1/3">
            <Label className="mb-2 block text-sm font-medium text-slate-700">Select Event</Label>
            <Select onValueChange={(val) => setSelectedEventId(val)} value={selectedEventId}>
              <SelectTrigger>
                <SelectValue placeholder="-- Select Event --" />
              </SelectTrigger>
              <SelectContent>
                {uniqueEvents.map((evt: any) => (
                  <SelectItem key={evt.event_id} value={evt.event_id}>
                    {evt.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="border rounded-md">
            {!selectedEventId ? (
              <div className="text-center text-slate-500 py-6">
                Please select an event to view its schedules.
              </div>
            ) : isParticipationsLoading ? (
              <div role="status" aria-label="Loading" className="space-y-3 py-2">
                <Skeleton className="h-9 w-full" />
                <Skeleton className="h-9 w-full" />
                <Skeleton className="h-9 w-full" />
              </div>
            ) : (
              <TableLayout actions={[]} filters={[]} filterColumnsPerRow={1}>
                <DataTable
                  columns={columns}
                  data={filteredParticipations}
                  totalPageCount={1}
                  handlePagination={() => {}}
                  tablePageSize={filteredParticipations.length > 0 ? filteredParticipations.length : 10}
                  currentIndex={0}
                />
              </TableLayout>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default ProfilePage;
