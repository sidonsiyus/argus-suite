"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export function LogoutButton({ className = "" }: { className?: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function onLogout() {
    setBusy(true);
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
    } finally {
      router.push("/workspace");
      router.refresh();
    }
  }

  return (
    <button
      type="button"
      onClick={onLogout}
      disabled={busy}
      className={
        className ||
        "rounded-lg border border-white/15 bg-white/[0.04] px-3.5 py-1.5 text-sm font-semibold text-white transition duration-200 hover:border-rose-400/60 active:scale-[0.98] hover:bg-rose-400/10 hover:text-rose-300 disabled:cursor-not-allowed disabled:opacity-50"
      }
    >
      {busy ? "Logging out…" : "Log out"}
    </button>
  );
}
