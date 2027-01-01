"use client";

import { useParams } from "next/navigation";
import { MobileApkRoleDetailPage } from "@/features/mobile-apk-role-management/MobileApkRoleDetailPage";
import type { MobileApkRoleCode } from "@/redux/types/mobileApkRole";

export default function MobileApkRoleDetailRoutePage() {
  const params = useParams<{ code: string }>();
  const code = params.code as MobileApkRoleCode;

  return <MobileApkRoleDetailPage roleCode={code} />;
}
