import type { Metadata } from "next";
import { galleryEvents } from "../data";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  return { title: galleryEvents.find((e) => e.id === id)?.name ?? "Gallery" };
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
