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
      <footer className="mt-4 border-t border-slate-200 bg-white/70 py-5">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 px-4 text-[13px] text-slate-500">
          <span>
            <span className="font-semibold text-argus-900">Argus Workspace</span> · madebysid.space
          </span>
          <span>
            Questions:{" "}
            <a href="mailto:sgsjawah@gmail.com" className="font-medium text-argus-600 hover:underline">
              sgsjawah@gmail.com
            </a>{" "}
            · All session times IST (Asia/Kolkata)
          </span>
        </div>
      </footer>
    </div>
  );
}
