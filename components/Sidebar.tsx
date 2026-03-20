"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  CalendarDays,
  Home,
  LogOut,
  MapPin,
  Rows3,
  Sparkles,
  UploadCloud,
  Users,
} from "lucide-react";
import { supabase } from "@/lib/supabase/client";

const items = [
  { href: "/dashboard", label: "Dashboard", icon: Home },
  { href: "/upload/smart", label: "Smart Upload", icon: Sparkles },
  { href: "/upload/students", label: "Upload Students", icon: Users },
  { href: "/upload/timetable", label: "Upload Timetable", icon: CalendarDays },
  { href: "/upload/seating", label: "Upload Seating", icon: UploadCloud },
  { href: "/timetable", label: "Master Timetable", icon: CalendarDays },
  { href: "/seating", label: "Seating Review", icon: MapPin },
  { href: "/students", label: "Student Lookup", icon: Users },
  { href: "/uploads", label: "Upload History", icon: Rows3 },
];

export function Sidebar() {
  const pathname = usePathname();

  async function handleLogout() {
    await supabase.auth.signOut();
    window.location.href = "/login";
  }

  return (
    <aside className="flex h-screen w-full max-w-72 flex-col border-r border-slate-200 bg-white p-5">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-brand-700">Exam Portal</p>
        <h1 className="mt-2 text-xl font-bold text-slate-900">Admin Panel</h1>
      </div>

      <nav className="mt-8 space-y-1 overflow-y-auto">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 rounded-2xl px-4 py-2.5 text-sm font-medium transition ${
                isActive
                  ? "bg-brand-50 text-brand-700"
                  : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
              }`}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto">
        <button onClick={handleLogout} className="btn-secondary w-full gap-2">
          <LogOut className="h-4 w-4" />
          Logout
        </button>
      </div>
    </aside>
  );
}
