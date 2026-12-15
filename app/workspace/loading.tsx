import { Loader2 } from 'lucide-react';

export default function WorkspaceLoading() {
  return (
    <div className="min-h-screen bg-[#FBFBFA] flex items-center justify-center p-6">
      <div className="inline-flex items-center gap-2.5 px-4 py-2.5 rounded-2xl bg-white border border-[#EAE9E4] text-xs font-semibold text-[#062820] shadow-xs">
        <Loader2 className="w-4 h-4 animate-spin" />
        Loading Claude Workspace...
      </div>
    </div>
  );
}
