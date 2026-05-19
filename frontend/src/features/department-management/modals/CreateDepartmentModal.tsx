"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import {
  useCreateDepartmentMutation,
  useUpdateDepartmentMutation,
  useGetDepartmentsQuery,
} from "@/redux/api/departmentApi";
import { LIST_ALL_PARAMS } from "@/redux/utils/paginatedResponse";
import type { Department } from "@/redux/types/department";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CheckCircleIcon,
  GitForkIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { buildDepartmentTree } from "@/utils/buildDepartmentTree";

const formSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  parent_id: z.string().nullable().optional(),
  level: z.coerce.number().min(1).default(1),
  is_active: z.boolean().default(true),
});

type FormValues = z.infer<typeof formSchema>;

export type DepartmentModalMode = "create" | "edit" | "addChild";

interface CreateDepartmentModalProps {
  isOpen: boolean;
  onClose: () => void;
  structureId: string;
  mode: DepartmentModalMode;
  /** Set when mode is "edit" */
  departmentId?: string | null;
  /** Set when mode is "addChild" */
  parentId?: string | null;
}

export function CreateDepartmentModal({
  isOpen,
  onClose,
  structureId,
  mode,
  departmentId,
  parentId,
}: CreateDepartmentModalProps) {
  const isEditMode = mode === "edit";

  const { data: departmentsResponse } = useGetDepartmentsQuery(
    { ...LIST_ALL_PARAMS, structure_id: structureId, is_active: true },
    { skip: !isOpen || !structureId }
  );
  const departments = departmentsResponse?.data ?? [];

  const editDepartment = departmentId
    ? departments.find((d) => d.department_id === departmentId)
    : undefined;

  const [selectedParentId, setSelectedParentId] = useState<string | null>(null);
  const [hasSelectedParent, setHasSelectedParent] = useState(false);
  const [navigationStack, setNavigationStack] = useState<Department[]>([]);

  const initKeyRef = useRef<string | null>(null);

  const [createDepartment, { isLoading: isCreating }] =
    useCreateDepartmentMutation();
  const [updateDepartment, { isLoading: isUpdating }] =
    useUpdateDepartmentMutation();

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      parent_id: null,
      level: 1,
      is_active: true,
    },
  });

  const applyParentSelection = useCallback(
    (nodeId: string | null, deptList: Department[]) => {
      setSelectedParentId(nodeId);
      setHasSelectedParent(true);
      form.setValue("parent_id", nodeId);

      if (nodeId) {
        const selectedNode = deptList.find((d) => d.department_id === nodeId);
        form.setValue("level", selectedNode ? selectedNode.level + 1 : 1);
      } else {
        form.setValue("level", 1);
      }
    },
    [form]
  );

  const handleNodeSelect = useCallback(
    (nodeId: string | null) => {
      applyParentSelection(nodeId, departments);
    },
    [applyParentSelection, departments]
  );

  const resetNavigation = useCallback(() => {
    setNavigationStack([]);
    setSelectedParentId(null);
    setHasSelectedParent(false);
  }, []);

  // Initialize form once per modal open (avoids infinite update loops)
  useEffect(() => {
    if (!isOpen) {
      initKeyRef.current = null;
      return;
    }

    if (mode === "edit" && departmentId && !editDepartment) {
      return;
    }

    const initKey = `${mode}:${departmentId ?? ""}:${parentId ?? ""}`;
    if (initKeyRef.current === initKey) return;
    initKeyRef.current = initKey;

    if (mode === "edit" && editDepartment) {
      form.reset({
        name: editDepartment.name,
        parent_id: editDepartment.parent_id || null,
        level: editDepartment.level,
        is_active: editDepartment.is_active,
      });
      setSelectedParentId(editDepartment.parent_id || null);
      setHasSelectedParent(true);
      setNavigationStack([]);
      return;
    }

    form.reset({
      name: "",
      parent_id: null,
      level: 1,
      is_active: true,
    });
    setNavigationStack([]);

    if (mode === "addChild" && parentId) {
      applyParentSelection(parentId, departments);
    } else if (mode === "create") {
      const rootExists = departments.some((d) => !d.parent_id);
      if (!rootExists) {
        applyParentSelection(null, departments);
      } else {
        setSelectedParentId(null);
        setHasSelectedParent(false);
      }
    } else {
      setSelectedParentId(null);
      setHasSelectedParent(false);
    }
  }, [isOpen, mode, departmentId, parentId, editDepartment, form, applyParentSelection, departments]);

  const treeRoots = buildDepartmentTree(departments);
  const existingRoot = useMemo(
    () => departments.find((d) => !d.parent_id),
    [departments]
  );
  const hasExistingRoot = Boolean(existingRoot);
  const parentDepartment =
    mode === "addChild" && parentId
      ? departments.find((d) => d.department_id === parentId)
      : null;

  const getCurrentLevelNodes = (): Department[] => {
    if (navigationStack.length === 0) {
      return treeRoots;
    }

    let currentNode = treeRoots;
    for (const stackItem of navigationStack) {
      const foundNode = currentNode.find(
        (node) => node.department_id === stackItem.department_id
      );
      if (foundNode?.children) {
        currentNode = foundNode.children;
      } else {
        return [];
      }
    }
    return currentNode;
  };

  const currentLevelNodes = getCurrentLevelNodes();

  const enterDepartment = (node: Department) => {
    if (node.children && node.children.length > 0) {
      setNavigationStack((prev) => [...prev, node]);
      setSelectedParentId(null);
      setHasSelectedParent(false);
    }
  };

  const goBack = () => {
    setNavigationStack((prev) => prev.slice(0, -1));
    setSelectedParentId(null);
    setHasSelectedParent(false);
  };

  const getCurrentPath = () => {
    if (navigationStack.length === 0) return "Root";
    return navigationStack.map((node) => node.name).join(" → ");
  };

  const onSubmit = async (values: FormValues) => {
    try {
      const finalParentId =
        selectedParentId !== null ? selectedParentId : values.parent_id || null;

      if (
        mode === "create" &&
        hasExistingRoot &&
        !finalParentId
      ) {
        toast.error(
          "Select a parent department. Only one root is allowed per structure."
        );
        return;
      }

      if (isEditMode && editDepartment) {
        await updateDepartment({
          id: editDepartment.department_id,
          data: {
            name: values.name,
            parent_id: finalParentId,
            level: values.level,
            is_active: values.is_active,
          },
        }).unwrap();
        toast.success("Department updated successfully");
      } else {
        await createDepartment({
          structure_id: structureId,
          name: values.name,
          parent_id: finalParentId,
          level: values.level,
          is_active: values.is_active,
        }).unwrap();
        toast.success("Department created successfully");
      }
      resetNavigation();
      onClose();
    } catch (error: unknown) {
      const err = error as { data?: { message?: string } };
      toast.error(err?.data?.message || "Something went wrong");
    }
  };

  const handleDialogChange = (open: boolean) => {
    if (!open) {
      resetNavigation();
      initKeyRef.current = null;
      onClose();
    }
  };

  const isSplitCreate =
    mode === "create" && hasExistingRoot && hasSelectedParent;
  const showParentPicker = mode === "create" && hasExistingRoot;
  const showNameField =
    mode === "edit" ||
    mode === "addChild" ||
    (mode === "create" &&
      (!hasExistingRoot || (hasSelectedParent && selectedParentId !== null)));
  const canSubmit =
    mode === "edit"
      ? Boolean(editDepartment)
      : mode === "addChild"
        ? Boolean(parentId)
        : !hasExistingRoot || (hasSelectedParent && selectedParentId !== null);

  const title =
    mode === "edit"
      ? "Edit Department"
      : mode === "addChild"
        ? "Add child department"
        : "Create Department";

  return (
    <Dialog open={isOpen} onOpenChange={handleDialogChange}>
      <DialogContent
        className={cn(
          "max-h-[85vh] overflow-y-auto transition-all duration-300",
          isSplitCreate ? "sm:max-w-lg" : "sm:max-w-md"
        )}
      >
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>

        {mode === "edit" && isOpen && !editDepartment ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            Loading department…
          </p>
        ) : (
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              {mode === "create" && !hasExistingRoot && (
                <p className="rounded-md border border-primary/20 bg-primary/5 px-3 py-2 text-sm text-muted-foreground">
                  Creating the{" "}
                  <span className="font-medium text-foreground">root department</span>
                  . Only one root is allowed per structure.
                </p>
              )}

              {mode === "addChild" && parentDepartment && (
                <div className="rounded-md border bg-muted/40 px-3 py-2 text-sm">
                  <span className="text-muted-foreground">Parent: </span>
                  <span className="font-medium text-foreground">
                    {parentDepartment.name}
                  </span>
                  <span className="ml-2 text-xs text-muted-foreground">
                    (Level {parentDepartment.level})
                  </span>
                </div>
              )}

              <div
                className={cn(
                  "flex min-w-0 flex-col gap-4",
                  isSplitCreate && "sm:flex-row sm:items-start"
                )}
              >
                {showParentPicker && (
                  <div
                    className={cn(
                      "flex min-w-0 flex-col transition-all duration-300",
                      hasSelectedParent ? "sm:flex-1 sm:basis-0" : "w-full"
                    )}
                  >
                    <FormLabel className="mb-2 block text-sm font-medium">
                      Select parent department{" "}
                      <span className="text-red-500">*</span>
                    </FormLabel>
                    <p className="mb-2 text-xs text-muted-foreground">
                      Root &quot;{existingRoot?.name}&quot; already exists. Pick a
                      parent for the new child.
                    </p>

                    <div className="rounded-lg px-1">
                      {navigationStack.length > 0 && (
                        <button
                          type="button"
                          onClick={goBack}
                          className="mb-2 flex items-center rounded-md p-2 text-sm hover:bg-muted"
                        >
                          <ArrowLeftIcon className="mr-2 h-4 w-4" />
                          Back
                        </button>
                      )}

                      {navigationStack.length > 0 && (
                        <div className="mb-2 text-sm font-medium text-muted-foreground">
                          Current: {getCurrentPath()}
                        </div>
                      )}

                      {!hasExistingRoot && navigationStack.length === 0 && (
                        <button
                          type="button"
                          className={cn(
                            "mb-2 block w-full rounded-md border px-3 py-2 text-left text-sm transition-colors",
                            selectedParentId === null
                              ? "border-primary bg-primary/10 text-primary"
                              : "border hover:bg-muted"
                          )}
                          onClick={() => handleNodeSelect(null)}
                        >
                          <div className="flex items-center gap-2">
                            <GitForkIcon className="h-4 w-4" />
                            <div>
                              <div className="font-medium">
                                Root department
                              </div>
                              <div className="text-xs text-muted-foreground">
                                Top level (Level 1)
                              </div>
                            </div>
                          </div>
                        </button>
                      )}

                      <div className="max-h-60 space-y-1 overflow-y-auto">
                        {currentLevelNodes.length === 0 ? (
                          <p className="py-4 text-center text-sm text-muted-foreground">
                            {navigationStack.length === 0
                              ? "Select a department as parent"
                              : "No child departments at this level"}
                          </p>
                        ) : (
                          currentLevelNodes.map((node) => (
                            <div
                              key={node.department_id}
                              className={cn(
                                "mb-2 flex items-center rounded-md border pr-2",
                                selectedParentId === node.department_id
                                  ? "border-primary bg-primary/10"
                                  : "border-gray-300 hover:bg-muted/50"
                              )}
                            >
                              <button
                                type="button"
                                onClick={() =>
                                  handleNodeSelect(node.department_id)
                                }
                                className="block flex-1 px-3 py-2 text-left text-sm"
                              >
                                <div className="flex items-center gap-2">
                                  <GitForkIcon className="h-4 w-4 shrink-0" />
                                  <div>
                                    <div className="font-medium">{node.name}</div>
                                    <div className="text-xs text-muted-foreground">
                                      Level {node.level} •{" "}
                                      {node.children?.length || 0} children
                                    </div>
                                  </div>
                                </div>
                              </button>
                              <div className="flex items-center gap-1">
                                {selectedParentId === node.department_id && (
                                  <CheckCircleIcon className="h-5 w-5 text-green-700" />
                                )}
                                {node.children && node.children.length > 0 && (
                                  <button
                                    type="button"
                                    onClick={() => enterDepartment(node)}
                                    className="rounded p-1 opacity-70 hover:opacity-100"
                                    title={`Browse ${node.name}`}
                                  >
                                    <ArrowRightIcon className="h-5 w-5" />
                                  </button>
                                )}
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {showNameField && (
                  <div
                    className={cn(
                      "w-full min-w-0",
                      isSplitCreate && "sm:flex-1 sm:basis-0"
                    )}
                  >
                    <FormField
                      control={form.control}
                      name="name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>
                            Department name{" "}
                            <span className="text-red-500">*</span>
                          </FormLabel>
                          <FormControl>
                            <Input
                              placeholder="Enter department name"
                              autoFocus={mode === "addChild"}
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                )}

              </div>

              <DialogFooter className="pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => handleDialogChange(false)}
                  disabled={isCreating || isUpdating}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={
                    isCreating ||
                    isUpdating ||
                    !canSubmit ||
                    (mode === "edit" && !editDepartment)
                  }
                >
                  {isCreating || isUpdating ? (
                    <span className="mr-2 inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                  ) : null}
                  {mode === "edit" ? "Save changes" : "Create department"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        )}
      </DialogContent>
    </Dialog>
  );
}
