import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Exam Admin Upload Panel",
  description: "Simple admin upload panel for students, timetable and seating"
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
