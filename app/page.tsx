import { redirect } from "next/navigation";

export default function HomePage() {
  // Redirect the root URL directly to the student portal.
  // This keeps the admin area completely hidden unless navigated to explicitly (e.g., /admin).
  redirect("/student");
}
