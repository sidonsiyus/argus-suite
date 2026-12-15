import type { Metadata } from 'next';
import { ToastProvider } from '@/components/ui/ToastProvider';
import './workspace.css';

export const metadata: Metadata = {
  title: 'Claude Workspace · Session Booking & AI Work Management',
  description:
    'Book dedicated working sessions for coursework, books, presentations, research and professional projects powered by Claude.',
};

export default function WorkspaceLayout({ children }: { children: React.ReactNode }) {
  return (
    <ToastProvider>
      <div className="min-h-screen bg-[#FBFBFA] text-[#191918] font-sans antialiased">
        {children}
      </div>
    </ToastProvider>
  );
}
