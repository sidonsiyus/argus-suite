'use client';

import React, { useEffect, useState } from 'react';
import { CheckCircle2, Loader2, Save, ShieldCheck } from 'lucide-react';
import { useToast } from '@/components/ui/ToastProvider';

export default function ClientProfilePage() {
  const toast = useToast();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [verified, setVerified] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch('/api/workspace/auth/me')
      .then((r) => r.json())
      .then((d) => {
        if (d.user) {
          setFullName(d.user.full_name || '');
          setEmail(d.user.email || '');
          setPhone(d.user.phone || '');
          setVerified(Boolean(d.user.email_verified));
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      const res = await fetch('/api/workspace/auth/me', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ full_name: fullName, phone }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || 'Update failed.');
        return;
      }
      toast.success('Profile saved.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="py-12 flex justify-center text-xs text-stone-500 gap-2">
        <Loader2 className="w-4 h-4 animate-spin" /> Loading profile...
      </div>
    );
  }

  return (
    <div className="max-w-xl space-y-5">
      <div>
        <h1 className="text-xl font-bold text-[#062820]">Profile</h1>
        <p className="text-xs text-stone-500 mt-0.5">Manage your contact details and account verification status.</p>
      </div>

      <div className="bg-white border border-[#EAE9E4] rounded-2xl p-6 space-y-5">
        <div className="flex items-center justify-between p-3 rounded-xl bg-[#FBFBFA] border border-[#EAE9E4] text-xs">
          <span className="font-semibold text-[#062820]">Email Verification Status</span>
          {verified ? (
            <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
              <CheckCircle2 className="w-4 h-4" /> Verified
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-amber-700 font-semibold">
              <ShieldCheck className="w-4 h-4" /> Pending Verification
            </span>
          )}
        </div>

        <form onSubmit={handleSave} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-[#062820] mb-1">Full Name</label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full px-3 py-2.5 bg-[#FBFBFA] border border-[#EAE9E4] rounded-xl"
            />
          </div>
          <div>
            <label className="block font-semibold text-[#062820] mb-1">Email Address</label>
            <input
              type="email"
              disabled
              value={email}
              className="w-full px-3 py-2.5 bg-stone-100 border border-[#EAE9E4] rounded-xl text-stone-500"
            />
          </div>
          <div>
            <label className="block font-semibold text-[#062820] mb-1">Phone Number</label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-3 py-2.5 bg-[#FBFBFA] border border-[#EAE9E4] rounded-xl"
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#062820] text-white font-semibold"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </form>
      </div>
    </div>
  );
}
