import type { Metadata } from "next";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  return { title: /^\d{4}$/.test(id) ? `MINTEX ${id} gallery` : "Gallery" };
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
