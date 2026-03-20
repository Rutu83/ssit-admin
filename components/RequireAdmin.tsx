"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { supabase } from "@/lib/supabase/client";

export function RequireAdmin({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<"loading" | "allowed" | "denied">("loading");

  useEffect(() => {
    async function checkAdmin() {
      const { data: sessionData } = await supabase.auth.getSession();
      if (!sessionData.session) {
        window.location.href = "/login";
        return;
      }

      const { data, error } = await supabase.rpc("is_admin");
      if (error || !data) {
        setStatus("denied");
        return;
      }
      setStatus("allowed");
    }

    checkAdmin();
  }, []);

  if (status === "loading") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="flex items-center gap-3 rounded-2xl bg-white px-5 py-4 shadow-soft">
          <Loader2 className="h-5 w-5 animate-spin text-brand-600" />
          <span className="text-sm text-slate-600">Checking admin access...</span>
        </div>
      </div>
    );
  }

  if (status === "denied") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
        <div className="card max-w-md p-8 text-center">
          <h2 className="text-xl font-semibold text-slate-900">Access denied</h2>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            Your account is not marked as admin in the <code>profiles</code> table.
          </p>
          <button className="btn-primary mt-6" onClick={() => (window.location.href = "/login")}>Go to Login</button>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
