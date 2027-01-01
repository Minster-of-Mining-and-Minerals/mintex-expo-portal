import { redirect } from "@/i18n/navigation";

/** /contact is kept as a short, shareable address; the real page is Help & Contact. */
export default async function ContactPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  redirect({ href: "/help", locale });
}
