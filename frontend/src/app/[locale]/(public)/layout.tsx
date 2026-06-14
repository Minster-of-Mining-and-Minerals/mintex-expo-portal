/**
 * Public pages — no sidebar, no auth gate (middleware allows anonymous access).
 * Used for event invitation cards and public complaint tracking.
 */
export default function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
