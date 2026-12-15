'use client';

import React, { useState } from 'react';
import { Download, Loader2 } from 'lucide-react';

export function ClientDeliverableButton({ fileId }: { fileId: string }) {
  const [loading, setLoading] = useState(false);

  const handleDownload = async () => {
    try {
      setLoading(true);
      const res = await fetch(`/api/workspace/files/${fileId}`);
      const data = await res.json();
      if (data.url) {
        window.open(data.url, '_blank', 'noopener,noreferrer');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleDownload}
      disabled={loading}
      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#062820] text-white text-[11px] font-semibold hover:bg-[#0A352C] shrink-0 disabled:opacity-50"
    >
      {loading ? <Loader2 className="w-3 h-3 animate-spin" /> : <Download className="w-3 h-3" />}
      Download
    </button>
  );
}
