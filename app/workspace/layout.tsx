import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Newsreader } from "next/font/google";
import { PublicHeader } from "@/components/workspace/ui";
import { getCwSession } from "@/lib/workspace/auth";
import "./workspace.css";

export const metadata: Metadata = {
  title: "Argus Workspace · Your Work, Powered by Claude",
  description:
    "Book dedicated working sessions for coursework, books, presentations, research and professional projects.",
};

export const dynamic = "force-dynamic";

// Claude-style typography: Inter (grotesque sans, close to Claude's Styrene)
// for UI/body, Newsreader serif (close to Claude's Tiempos/Copernicus
// headline serif) for headings. Styrene/Tiempos themselves are commercial
// fonts and can't be embedded without a licence.
const serif = Newsreader({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--font-argus-serif",
  display: "swap",
});

export default async function WorkspaceLayout({ children }: { children: ReactNode }) {
  const session = await getCwSession();
  return (
    <div className={`argus-workspace ${serif.variable}`}>
      <PublicHeader signedIn={Boolean(session.user)} isAdmin={session.isAdmin} />
      {children}
      <footer className="mt-4 border-t border-white/10 bg-white/[0.02] py-5">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 px-4 text-[13px] text-slate-400">
          <span>
            <span className="font-semibold uppercase tracking-[0.18em] text-white">Argus Workspace</span> · madebysid.space
          </span>
          <span>
            Questions:{" "}
            <a href="mailto:sgsjawah@gmail.com" className="font-medium text-argus-300 transition hover:text-argus-200 hover:underline">
              sgsjawah@gmail.com
            </a>{" "}
            · All session times IST (Asia/Kolkata)
          </span>
        </div>
      </footer>
    </div>
  );
}
