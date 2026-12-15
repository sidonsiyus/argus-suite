import type { Metadata } from "next";
import type { ReactNode } from "react";
import { PublicHeader } from "@/components/workspace/ui";
import { getCwSession } from "@/lib/workspace/auth";
import "./workspace.css";

export const metadata: Metadata = {
  title: "Argus Workspace · Your Work, Powered by Claude",
  description:
    "Book dedicated working sessions for coursework, books, presentations, research and professional projects.",
};

export const dynamic = "force-dynamic";

export default async function WorkspaceLayout({ children }: { children: ReactNode }) {
  const session = await getCwSession();
  return (
    <div className="argus-workspace">
      <PublicHeader signedIn={Boolean(session.user)} isAdmin={session.isAdmin} />
      {children}
      <footer className="border-t border-surface-border py-3">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-2 px-4 text-xs text-ink-muted">
          <span>Argus Workspace · madebysid.space</span>
          <span>All session times shown in IST (Asia/Kolkata).</span>
        </div>
      </footer>
    </div>
  );
}
