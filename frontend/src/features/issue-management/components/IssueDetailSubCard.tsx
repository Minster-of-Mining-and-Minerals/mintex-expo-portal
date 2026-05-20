"use client";

import type { ReactNode } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface IssueDetailSubCardProps {
  title: string;
  children: ReactNode;
}

export function IssueDetailSubCard({ title, children }: IssueDetailSubCardProps) {
  return (
    <Card className="border shadow-sm">
      <CardHeader className="py-3 px-4">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
      </CardHeader>
      <CardContent className="pt-0 px-4 pb-4">{children}</CardContent>
    </Card>
  );
}
