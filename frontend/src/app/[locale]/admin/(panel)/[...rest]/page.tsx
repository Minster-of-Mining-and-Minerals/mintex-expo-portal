import { notFound } from "next/navigation";

/** Unknown admin addresses show the 404 inside the admin layout (see ../not-found.tsx). */
export default function AdminCatchAllNotFound() {
  notFound();
}
