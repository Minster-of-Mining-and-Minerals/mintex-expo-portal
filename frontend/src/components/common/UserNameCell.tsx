"use client";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { getFileUrl } from "@/utils/fileUrl";
import { cn } from "@/lib/utils";

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ""}${parts[parts.length - 1][0] ?? ""}`.toUpperCase();
}

export interface UserNameCellProps {
  fullName: string;
  profileImage?: string | null;
  className?: string;
  nameClassName?: string;
  /** sm: 32px, md: 36px, lg: 40px */
  size?: "sm" | "md" | "lg";
  showName?: boolean;
}

const avatarSize: Record<NonNullable<UserNameCellProps["size"]>, string> = {
  sm: "h-8 w-8",
  md: "h-9 w-9",
  lg: "h-10 w-10",
};

const fallbackText: Record<NonNullable<UserNameCellProps["size"]>, string> = {
  sm: "text-xs",
  md: "text-sm",
  lg: "text-sm",
};

export function UserNameCell({
  fullName,
  profileImage,
  className,
  nameClassName,
  size = "md",
  showName = true,
}: UserNameCellProps) {
  const initials = getInitials(fullName);
  const imageSrc = profileImage ? getFileUrl(profileImage) : undefined;

  return (
    <div className={cn("flex items-center gap-3 min-w-0", className)}>
      <Avatar className={avatarSize[size]}>
        {imageSrc ? (
          <AvatarImage src={imageSrc} alt={fullName} />
        ) : null}
        <AvatarFallback
          className={cn(
            "bg-[rgba(212,175,55,0.2)] text-[#F0D77A] border border-[rgba(212,175,55,0.3)] font-semibold",
            fallbackText[size]
          )}
        >
          {initials}
        </AvatarFallback>
      </Avatar>
      {showName ? (
        <span className={cn("font-medium text-white truncate", nameClassName)}>
          {fullName}
        </span>
      ) : null}
    </div>
  );
}
