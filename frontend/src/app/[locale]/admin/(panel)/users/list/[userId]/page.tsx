"use client";

import { Skeleton } from "@/components/ui/skeleton";
import { confirmDialog } from "@/components/common/confirm-dialog";
import { useState, useEffect } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { 
  useGetUserByIdQuery, 
  useDeleteUserMutation,
  useUpdateUserMutation 
} from "@/redux/api/userApi";
import { useGetRolesQuery } from "@/redux/api/roleApi";
import { LIST_ALL_PARAMS } from "@/redux/utils/paginatedResponse";
import { 
  User2Icon, 
  Mail, 
  Phone, 
  Calendar, 
  Shield, 
  Users, 
  Building2, 
  GitBranch, 
  Trash2, 
  Edit, 
  ArrowLeft,
  CheckCircle2,
  XCircle,
  Save,
  X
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
import { toast } from "sonner";
import DetailHeader from "@/components/common/DetailHeader";
import { useBreadcrumbTitleEffect } from "@/hooks/useBreadcrumbTitleEffect";
import { useParams, useRouter } from "next/navigation";
import { FileUploadField } from "@/components/common/FileUploadField";
import { getFileUrl } from "@/utils/fileUrl";
import Image from "next/image";

const userFormSchema = z.object({
  full_name: z.string().min(2, "Full name must be at least 2 characters"),
  gender: z.enum(["MALE", "FEMALE"], { message: "Gender is required" }),
  email: z.string().email("Invalid email address"),
  phone_number: z.string().optional().nullable(),
  is_active: z.boolean(),
  role_ids: z.array(z.string()).min(1, "At least one role must be assigned"),
});

type UserFormValues = z.infer<typeof userFormSchema>;

const UserViewPage = () => {
  const params = useParams();
  const router = useRouter();
  const userId = params.userId as string;

  const { data: user, isLoading, isError } = useGetUserByIdQuery(userId);
  // Show the user's name (not the id) in the header breadcrumb
  useBreadcrumbTitleEffect(user?.full_name, userId);
  const [updateUser, { isLoading: isUpdating }] = useUpdateUserMutation();
  const [deleteUser, { isLoading: isDeleting }] = useDeleteUserMutation();

  const [isEditing, setIsEditing] = useState(false);
  const [profileImageIds, setProfileImageIds] = useState<string[]>([]);

  const { data: allRolesResponse } = useGetRolesQuery({ ...LIST_ALL_PARAMS, is_active: true });
  const allRoles = allRolesResponse?.data ?? [];
  
  const form = useForm<UserFormValues>({
    resolver: zodResolver(userFormSchema),
    defaultValues: {
      full_name: "",
      gender: "MALE" as const,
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
        gender: user.gender,
        email: user.email,
        phone_number: user.phone_number || "",
        is_active: user.is_active,
        role_ids: user.roles?.map((r) => r.role_id) || [],
      });
      setProfileImageIds(
        user.profile_image_attachment_id ? [user.profile_image_attachment_id] : []
      );
    }
  }, [user, form]);

  const handleSave = async (values: UserFormValues) => {
    try {
      await updateUser({
        id: userId,
        data: {
          full_name: values.full_name,
          gender: values.gender,
          email: values.email,
          phone_number: values.phone_number || undefined,
          role_ids: values.role_ids,
          is_active: values.is_active,
          profile_image_attachment_id: profileImageIds[0] ?? null,
        },
      }).unwrap();
      toast.success("User updated successfully");
      setIsEditing(false);
    } catch (error: any) {
      toast.error(error?.data?.message || "Failed to update user");
    }
  };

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

  const handleDelete = async () => {
    if (await confirmDialog({ title: `Delete ${user.full_name}?`, description: "The account is deactivated and they can no longer sign in.", confirmLabel: "Delete user", destructive: true })) {
      try {
        await deleteUser(userId).unwrap();
        toast.success("User deleted successfully");
        router.push("/admin/users/list");
      } catch (error: any) {
        toast.error(error?.data?.message || "Failed to delete user");
      }
    }
  };

  return (
    <div className="w-full bg-transparent p-6 space-y-6 text-slate-900">
      {/* Header with Breadcrumbs and Actions */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <DetailHeader
          breadcrumbs={[
            { title: "Users", link: "/admin/users/list" },
            { title: user.full_name, link: "" },
          ]}
        />
        <div className="flex items-center gap-2">
          {isEditing ? (
            <>
              <Button variant="outline" size="sm" onClick={() => setIsEditing(false)} disabled={isUpdating}>
                <X className="mr-2 h-4 w-4" /> Cancel
              </Button>
              <Button size="sm" onClick={form.handleSubmit(handleSave)} disabled={isUpdating}>
                <Save className="mr-2 h-4 w-4" /> {isUpdating ? "Saving..." : "Save Changes"}
              </Button>
            </>
          ) : (
            <>
              <Button variant="outline" size="sm" onClick={() => setIsEditing(true)}>
                <Edit className="mr-2 h-4 w-4" /> Edit User
              </Button>
              <Button variant="destructive" size="sm" onClick={handleDelete} disabled={isDeleting}>
                <Trash2 className="mr-2 h-4 w-4" /> {isDeleting ? "Deleting..." : "Delete User"}
              </Button>
            </>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Profile Card */}
        <div className="lg:col-span-1 space-y-6">
          <Card className="overflow-hidden pt-0 border border-border bg-card text-slate-900 rounded-xl">
            <CardHeader className="border-b border-border bg-slate-50 text-center py-6">
              <div className="flex justify-center mb-4">
                {isEditing ? (
                  <div className="w-full max-w-xs rounded-lg bg-card border border-border p-3 text-left">
                    <FileUploadField
                      id="user-profile-image"
                      label="Profile photo"
                      value={profileImageIds}
                      onChange={setProfileImageIds}
                      multiple={false}
                      accept="image/png,image/jpeg,image/webp"
                      labelClass="text-slate-900"
                      fieldClass="min-h-[8rem] py-4"
                    />
                  </div>
                ) : user.profile_image ? (
                  <div className="relative w-24 h-24 rounded-full overflow-hidden border-2 border-input bg-slate-100">
                    <Image
                      src={getFileUrl(user.profile_image)}
                      alt={user.full_name}
                      fill
                      className="object-cover"
                      unoptimized
                    />
                  </div>
                ) : (
                  <div className="relative w-24 h-24 rounded-full bg-slate-100 flex items-center justify-center border-2 border-input">
                    <User2Icon className="h-12 w-12 text-primary" />
                  </div>
                )}
              </div>
              <CardTitle className="text-xl font-semibold text-slate-900">
                {isEditing ? (
                  <div className="space-y-1">
                    <Input 
                      {...form.register("full_name")} 
                      className="text-center" 
                    />
                    {form.formState.errors.full_name && (
                      <p role="alert" className="text-xs text-red-700">{form.formState.errors.full_name.message}</p>
                    )}
                  </div>
                ) : (
                  user.full_name
                )}
              </CardTitle>
              <div className="text-slate-600 text-sm mt-1">
                {isEditing ? (
                  <div className="space-y-1">
                    <Input 
                      {...form.register("email")} 
                      className="text-center" 
                    />
                    {form.formState.errors.email && (
                      <p role="alert" className="text-xs text-red-700">{form.formState.errors.email.message}</p>
                    )}
                  </div>
                ) : (
                  user.email
                )}
              </div>
              <div className="mt-4 flex justify-center">
                {isEditing ? (
                  <Controller
                    control={form.control}
                    name="is_active"
                    render={({ field }) => (
                      <Select
                        onValueChange={(val) => field.onChange(val === "active")}
                        value={field.value ? "active" : "inactive"}
                      >
                        <SelectTrigger className="w-[120px]">
                          <SelectValue placeholder="Status" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="active">Active</SelectItem>
                          <SelectItem value="inactive">Inactive</SelectItem>
                        </SelectContent>
                      </Select>
                    )}
                  />
                ) : (
                  <Badge variant={user.is_active ? "default" : "destructive"} className="px-3 py-1">
                    {user.is_active ? (
                      <><CheckCircle2 className="mr-1 h-3 w-3" /> Active</>
                    ) : (
                      <><XCircle className="mr-1 h-3 w-3" /> Inactive</>
                    )}
                  </Badge>
                )}
              </div>
            </CardHeader>
            <CardContent className="pt-6 space-y-4">
              <div className="flex items-center gap-3 text-sm">
                <Mail className="h-4 w-4 text-primary" />
                <span className="text-slate-500 font-medium w-24">Email:</span>
                {isEditing ? (
                  <div className="flex-1 space-y-1">
                    <Input {...form.register("email")} className="h-8" />
                  </div>
                ) : (
                  <span className="text-slate-900 font-medium">{user.email}</span>
                )}
              </div>
              <div className="flex items-center gap-3 text-sm">
                <Users className="h-4 w-4 text-primary" />
                <span className="text-slate-500 font-medium w-24">Gender:</span>
                {isEditing ? (
                  <div className="flex-1 space-y-1">
                    <Controller
                      control={form.control}
                      name="gender"
                      render={({ field }) => (
                        <Select onValueChange={field.onChange} value={field.value}>
                          <SelectTrigger className="h-8">
                            <SelectValue placeholder="Select gender" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="MALE">Male</SelectItem>
                            <SelectItem value="FEMALE">Female</SelectItem>
                          </SelectContent>
                        </Select>
                      )}
                    />
                  </div>
                ) : (
                  <span className="text-slate-900 font-medium">
                    {user.gender === "FEMALE" ? "Female" : "Male"}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-3 text-sm">
                <Phone className="h-4 w-4 text-primary" />
                <span className="text-slate-500 font-medium w-24">Phone:</span>
                {isEditing ? (
                  <div className="flex-1 space-y-1">
                    <Input {...form.register("phone_number")} className="h-8" />
                  </div>
                ) : (
                  <span className="text-slate-900 font-medium">{user.phone_number || "Not provided"}</span>
                )}
              </div>
              <div className="flex items-center gap-3 text-sm">
                <Calendar className="h-4 w-4 text-primary" />
                <span className="text-slate-500 font-medium w-24">Joined:</span>
                <span className="text-slate-900 font-medium">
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
          <Card className="border border-border bg-card text-slate-900 rounded-xl">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2 text-primary">
                <Shield className="h-5 w-5" /> Assigned Roles
              </CardTitle>
            </CardHeader>
            <CardContent>
              {isEditing ? (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                    {allRoles.map((role) => (
                      <div key={role.role_id} className="flex items-center space-x-2 border border-border p-2 rounded-xl bg-card hover:bg-slate-50 cursor-pointer">
                        <input
                          type="checkbox"
                          id={`role-${role.role_id}`}
                          className="h-4 w-4 rounded border-border text-primary focus:ring-ring"
                          checked={form.watch("role_ids").includes(role.role_id)}
                          onChange={(e) => {
                            const currentRoles = form.getValues("role_ids");
                            if (e.target.checked) {
                              form.setValue("role_ids", [...currentRoles, role.role_id], { shouldValidate: true });
                            } else {
                              form.setValue("role_ids", currentRoles.filter(id => id !== role.role_id), { shouldValidate: true });
                            }
                          }}
                        />
                        <Label htmlFor={`role-${role.role_id}`} className="text-sm font-medium text-slate-900 cursor-pointer">
                          {role.name}
                        </Label>
                      </div>
                    ))}
                  </div>
                  {form.formState.errors.role_ids && (
                    <p role="alert" className="text-xs text-red-700 font-medium">{form.formState.errors.role_ids.message}</p>
                  )}
                </div>
              ) : (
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
              )}
            </CardContent>
          </Card>

          {/* Permission Groups */}
          <Card className="border border-border bg-card text-slate-900 rounded-xl">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2 text-primary">
                <Users className="h-5 w-5" /> Permission Groups
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {user.permissionGroups && user.permissionGroups.length > 0 ? (
                  user.permissionGroups.map((group) => (
                    <div key={group.permission_group_id} className="p-4 bg-card rounded-xl border border-border flex flex-col gap-1">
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
          <Card className="border border-border bg-card text-slate-900 rounded-xl">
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
    </div>
  );
};

export default UserViewPage;
