import { notFound } from "next/navigation";

/** Any address that matches no page shows the 404 page (see ../not-found.tsx). */
export default function CatchAllNotFound() {
  notFound();
}
