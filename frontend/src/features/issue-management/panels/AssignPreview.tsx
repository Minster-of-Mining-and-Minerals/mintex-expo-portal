"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Building2, Loader2, Search, Users } from "lucide-react";
import { toast } from "sonner";
import {
  useAssignIssueMutation,
  useGetIssueAssignmentOptionsQuery,
  useUnassignIssueDepartmentMutation,
  useUnassignIssueUserMutation,
} from "@/redux/api/issueApi";
import { IssueSidePanelShell } from "../components/IssueSidePanelShell";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
const panelTextareaClass =
  "w-full min-h-[4.5rem] rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs transition-[color,box-shadow] outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]";

type AssignTab = "department" | "users";

interface AssignPreviewProps {
  issueId: string;
  structureId: string;
  currentDepartmentId: string;
  currentDepartmentName?: string;
  onClose?: () => void;
}

function userInitials(name: string) {
  return (name || "?")
    .split(" ")
    .filter(Boolean)
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

export function AssignPreview({
  issueId,
  currentDepartmentName,
  onClose,
}: AssignPreviewProps) {
  const [activeTab, setActiveTab] = useState<AssignTab>("department");
  const [note, setNote] = useState("");
  const [deptSearch, setDeptSearch] = useState("");
  const [userSearch, setUserSearch] = useState("");
  const [pendingDeptId, setPendingDeptId] = useState<string | null>(null);
  const [pendingUserId, setPendingUserId] = useState<string | null>(null);

  const { data: options, isLoading, isFetching, refetch } =
    useGetIssueAssignmentOptionsQuery(issueId);
  const [assign, { isLoading: assigning }] = useAssignIssueMutation();
  const [unassignUser, { isLoading: unassigningUser }] =
    useUnassignIssueUserMutation();
  const [unassignDept, { isLoading: unassigningDept }] =
    useUnassignIssueDepartmentMutation();

  const busy = assigning || unassigningUser || unassigningDept;

  const filteredDepartments = useMemo(() => {
    const q = deptSearch.trim().toLowerCase();
    const list = options?.departments ?? [];
    if (!q) return list;
    return list.filter(
      (d) =>
        d.name.toLowerCase().includes(q) || d.path.toLowerCase().includes(q)
    );
  }, [options?.departments, deptSearch]);

  const filteredUserGroups = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    const groups = options?.users_by_department ?? [];
    if (!q) return groups;
    return groups
      .map((g) => ({
        ...g,
        users: g.users.filter(
          (u) =>
            u.full_name.toLowerCase().includes(q) ||
            (u.email || "").toLowerCase().includes(q) ||
            (u.department_name || "").toLowerCase().includes(q)
        ),
      }))
      .filter((g) => g.users.length > 0);
  }, [options?.users_by_department, userSearch]);

  const handleAssignDepartment = async (departmentId: string) => {
    setPendingDeptId(departmentId);
    try {
      await assign({
        id: issueId,
        assignment_type: "department",
        to_department_id: departmentId,
        note: note || undefined,
      }).unwrap();
      toast.success("Complaint assigned to department");
      setPendingDeptId(null);
      await refetch();
    } catch (e: unknown) {
      setPendingDeptId(null);
      toast.error(
        (e as { data?: { message?: string } })?.data?.message ||
        "Department assignment failed"
      );
    }
  };

  const handleAssignUser = async (userId: string) => {
    setPendingUserId(userId);
    try {
      await assign({
        id: issueId,
        assignment_type: "user",
        to_user_id: userId,
        note: note || undefined,
      }).unwrap();
      toast.success("User added to this complaint");
      setPendingUserId(null);
      await refetch();
    } catch (e: unknown) {
      setPendingUserId(null);
      toast.error(
        (e as { data?: { message?: string } })?.data?.message ||
        "User assignment failed"
      );
    }
  };

  const handleRemoveUser = async (userId: string, userName?: string) => {
    if (
      !window.confirm(
        `Remove ${userName || "this user"} from this complaint? They will no longer see it in their tasks.`
      )
    ) {
      return;
    }
    try {
      await unassignUser({
        id: issueId,
        to_user_id: userId,
        note: note || undefined,
      }).unwrap();
      toast.success("User assignment removed");
      await refetch();
    } catch (e: unknown) {
      toast.error(
        (e as { data?: { message?: string } })?.data?.message ||
        "Failed to remove user assignment"
      );
    }
  };

  const handleRemoveDepartment = async () => {
    if (
      !window.confirm(
        "Move this complaint back to the parent department? Current department assignment will be removed."
      )
    ) {
      return;
    }
    try {
      await unassignDept({ id: issueId, note: note || undefined }).unwrap();
      toast.success("Department assignment updated");
      await refetch();
      onClose?.();
    } catch (e: unknown) {
      toast.error(
        (e as { data?: { message?: string } })?.data?.message ||
        "Failed to update department assignment"
      );
    }
  };

  const tabButtonClass = (tab: AssignTab) =>
    cn(
      "flex-1 rounded-lg px-3 py-2 text-sm font-medium transition-all duration-200",
      activeTab === tab
        ? "bg-[#094C81] text-white shadow-md"
        : "text-muted-foreground hover:bg-muted/80"
    );

  return (
    <IssueSidePanelShell
      title="Assign complaint"
      subtitle={
        currentDepartmentName
          ? `From ${currentDepartmentName} — assign department and users together`
          : "Assign department and users (can combine both)"
      }
      onClose={onClose}
    >
      <div className="flex gap-1 rounded-xl border border-border bg-muted/40 p-1">
        <button
          type="button"
          className={tabButtonClass("department")}
          onClick={() => setActiveTab("department")}
        >
          <span className="inline-flex items-center justify-center gap-1.5">
            <Building2 className="h-4 w-4" />
            Department
          </span>
        </button>
        <button
          type="button"
          className={tabButtonClass("users")}
          onClick={() => setActiveTab("users")}
        >
          <span className="inline-flex items-center justify-center gap-1.5">
            <Users className="h-4 w-4" />
            Users
          </span>
        </button>
      </div>

      {isLoading || isFetching ? (
        <div className="flex items-center justify-center gap-2 py-12 text-sm text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin" />
          Loading assignment options…
        </div>
      ) : (
        <AnimatePresence mode="wait">
          {activeTab === "department" ? (
            <motion.div
              key="department"
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 8 }}
              transition={{ duration: 0.2 }}
              className="space-y-3"
            >

              <div className="relative">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  className="pl-8"
                  placeholder="Search departments…"
                  value={deptSearch}
                  onChange={(e) => setDeptSearch(e.target.value)}
                />
              </div>

              {filteredDepartments.length === 0 ? (
                <p className="text-sm text-muted-foreground py-6 text-center rounded-lg border border-dashed">
                  No child departments available for assignment.
                </p>
              ) : (
                <ul className="space-y-2 max-h-[280px] overflow-y-auto pr-1">
                  {filteredDepartments.map((dept) => {
                    const isAssigned = dept.is_current_assignment;
                    const isPending = pendingDeptId === dept.department_id;
                    return (
                      <li
                        key={dept.department_id}
                        className={cn(
                          "rounded-xl border p-3 shadow-sm transition-all duration-200 hover:shadow-md",
                          isAssigned
                            ? "border-[#094C81]/40 bg-[#094C81]/5"
                            : "border-border bg-card hover:border-[#094C81]/30"
                        )}
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-semibold text-foreground">
                              {dept.name}
                            </p>
                            <p className="text-xs text-muted-foreground mt-0.5 truncate">
                              {dept.path}
                            </p>
                            {isAssigned && (
                              <Badge className="mt-2 bg-[#094C81] text-white">
                                Assigned
                              </Badge>
                            )}
                          </div>
                          {isAssigned ? (
                            <Button
                              type="button"
                              variant="destructive"
                              size="sm"
                              disabled={busy}
                              onClick={handleRemoveDepartment}
                            >
                              Remove
                            </Button>
                          ) : (
                            <Button
                              type="button"
                              size="sm"
                              disabled={busy}
                              onClick={() =>
                                handleAssignDepartment(dept.department_id)
                              }
                            >
                              {isPending && assigning ? "Assigning…" : "Assign"}
                            </Button>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </motion.div>
          ) : (
            <motion.div
              key="users"
              initial={{ opacity: 0, x: 8 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -8 }}
              transition={{ duration: 0.2 }}
              className="space-y-3"
            >

              <div className="relative">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  className="pl-8"
                  placeholder="Search users…"
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                />
              </div>

              {filteredUserGroups.length === 0 ? (
                <p className="text-sm text-muted-foreground py-6 text-center rounded-lg border border-dashed">
                  No users found in this department tree.
                </p>
              ) : (
                <div className="space-y-4 max-h-[300px] overflow-y-auto pr-1">
                  {filteredUserGroups.map((group) => (
                    <div key={group.department_id}>
                      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2">
                        {group.department_name}
                        <span className="font-normal normal-case ml-1">
                          · {group.path}
                        </span>
                      </p>
                      <ul className="space-y-2">
                        {group.users.map((u) => {
                          const isPending = pendingUserId === u.user_id;
                          return (
                            <li
                              key={u.user_id}
                              className={cn(
                                "rounded-xl border p-3 shadow-sm transition-all duration-200 hover:shadow-md",
                                u.is_assigned
                                  ? "border-emerald-500/40 bg-emerald-50/40 dark:bg-emerald-950/20"
                                  : "border-border bg-card hover:border-[#094C81]/30"
                              )}
                            >
                              <div className="flex gap-3">
                                <Avatar className="h-10 w-10 rounded-lg shrink-0">
                                  <AvatarFallback className="rounded-lg text-xs">
                                    {userInitials(u.full_name)}
                                  </AvatarFallback>
                                </Avatar>
                                <div className="min-w-0 flex-1">
                                  <p className="text-sm font-semibold truncate">
                                    {u.full_name}
                                  </p>
                                  <p className="text-xs text-muted-foreground truncate">
                                    {u.department_name || "—"}
                                  </p>
                                  <div className="flex flex-wrap gap-1.5 mt-1.5">
                                    {u.is_assigned ? (
                                      <Badge className="bg-emerald-600 text-white text-[10px]">
                                        Assigned
                                      </Badge>
                                    ) : (
                                      <Badge variant="outline" className="text-[10px]">
                                        Available
                                      </Badge>
                                    )}
                                    <Badge variant="secondary" className="text-[10px]">
                                      {u.open_task_count} open task
                                      {u.open_task_count === 1 ? "" : "s"}
                                    </Badge>
                                  </div>
                                </div>
                                {u.is_assigned ? (
                                  <Button
                                    type="button"
                                    variant="destructive"
                                    size="sm"
                                    className="shrink-0"
                                    disabled={busy}
                                    onClick={() =>
                                      handleRemoveUser(u.user_id, u.full_name)
                                    }
                                  >
                                    Remove
                                  </Button>
                                ) : (
                                  <Button
                                    type="button"
                                    size="sm"
                                    className="shrink-0"
                                    disabled={busy}
                                    onClick={() => handleAssignUser(u.user_id)}
                                  >
                                    {isPending && assigning ? "…" : "Assign"}
                                  </Button>
                                )}
                              </div>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      )}

      <div className="space-y-2 pt-1">
        <Label>Note (optional)</Label>
        <textarea
          className={panelTextareaClass}
          placeholder="Add a note for the assignee"
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
      </div>
    </IssueSidePanelShell>
  );
}
