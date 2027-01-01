import React from "react";
import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";

interface FooterActionsProps {
  isLoading: boolean;
  isEditMode: boolean;
  name: string;
  selectedPermissionsCount: number;
  onSubmit: (e: React.MouseEvent<HTMLButtonElement>) => void;
}

export const FooterActions: React.FC<FooterActionsProps> = ({
  isLoading,
  isEditMode,
  name,
  selectedPermissionsCount,
  onSubmit,
}) => {
  const router = useRouter();

  return (
    <div className="border-t border-slate-200 p-6">
      <div className="flex items-center justify-end">
        <div className="flex items-center space-x-3">
          <Button
            type="button"
            variant="outline"
            className="min-w-[150px] text-primary text-base bg-slate-200 hover:bg-slate-300"
            onClick={() => router.push("/admin/users/permission-groups")}
            disabled={isLoading}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            onClick={onSubmit}
            disabled={
              isLoading || !name.trim() || selectedPermissionsCount === 0
            }
            className="min-w-[150px] text-base bg-primary hover:bg-primary/90"
          >
            {isLoading ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-current mr-2"></div>
                {isEditMode ? "Updating..." : "Creating..."}
              </>
            ) : isEditMode ? (
              "Update"
            ) : (
              "Create"
            )}
          </Button>
        </div>
      </div>
    </div>
  );
};
