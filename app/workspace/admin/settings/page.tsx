'use client';

import React, { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Loader2, Plus, Save, Settings as SettingsIcon } from 'lucide-react';
import { AvailabilitySettings, WeekdayKey, WeeklySchedule, WorkCategory } from '@/lib/workspace/types';
import { DEFAULT_AVAILABILITY_SETTINGS } from '@/lib/workspace/constants';
import { useToast } from '@/components/ui/ToastProvider';

const WEEKDAYS: { key: WeekdayKey; label: string }[] = [
  { key: 'monday', label: 'Monday' },
  { key: 'tuesday', label: 'Tuesday' },
  { key: 'wednesday', label: 'Wednesday' },
  { key: 'thursday', label: 'Thursday' },
  { key: 'friday', label: 'Friday' },
  { key: 'saturday', label: 'Saturday' },
  { key: 'sunday', label: 'Sunday' },
];

export default function AdminSettingsPage() {
  const toast = useToast();
  const [settings, setSettings] = useState<AvailabilitySettings>(DEFAULT_AVAILABILITY_SETTINGS);
  const [categories, setCategories] = useState<WorkCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // New Category
  const [newCatName, setNewCatName] = useState('');
  const [newCatDesc, setNewCatDesc] = useState('');
  const [newCatUsage, setNewCatUsage] = useState(10);
  const [newCatExamples, setNewCatExamples] = useState('');

  const loadAll = async () => {
    try {
      setLoading(true);
      const [availRes, catRes] = await Promise.all([
        fetch('/api/workspace/admin/availability'),
        fetch('/api/workspace/admin/categories'),
      ]);
      const [availData, catData] = await Promise.all([availRes.json(), catRes.json()]);
      if (availData.settings) {
        setSettings({ ...DEFAULT_AVAILABILITY_SETTINGS, ...availData.settings });
      }
      setCategories(catData.categories || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const updateDay = (key: WeekdayKey, patch: Record<string, any>) => {
    setSettings((prev) => ({
      ...prev,
      working_hours: {
        ...prev.working_hours,
        [key]: {
          ...prev.working_hours[key],
          ...patch,
        },
      } as WeeklySchedule,
    }));
  };

  const saveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      const res = await fetch('/api/workspace/admin/availability', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || 'Failed to save settings.');
        return;
      }
      toast.success('Workspace settings saved.');
    } finally {
      setSaving(false);
    }
  };

  const addCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    const res = await fetch('/api/workspace/admin/categories', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: newCatName.trim(),
        description: newCatDesc.trim(),
        default_estimated_usage: Number(newCatUsage),
        examples: newCatExamples
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        sort_order: categories.length + 1,
      }),
    });
    if (res.ok) {
      toast.success('Category added.');
      setNewCatName('');
      setNewCatDesc('');
      setNewCatExamples('');
      await loadAll();
    } else {
      toast.error('Failed to add category.');
    }
  };

  const patchCategory = async (id: string, patch: Record<string, any>) => {
    const res = await fetch('/api/workspace/admin/categories', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, ...patch }),
    });
    if (res.ok) {
      toast.success('Category updated.');
      await loadAll();
    }
  };

  if (loading) {
    return (
      <div className="py-16 flex justify-center text-xs text-stone-500 gap-2">
        <Loader2 className="w-4 h-4 animate-spin" /> Loading settings...
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <h1 className="text-2xl font-bold text-[#062820]">Administrator Settings</h1>
        <p className="text-xs text-stone-500 mt-0.5">
          Configure portal identity, IST working hours, breaks, booking rules, and work categories.
        </p>
      </div>

      <form onSubmit={saveSettings} className="space-y-6 text-xs">
        {/* General Settings */}
        <section className="bg-white border border-[#EAE9E4] rounded-2xl p-5 space-y-4">
          <div className="flex items-center gap-2 text-sm font-bold text-[#062820] border-b border-[#EAE9E4] pb-3">
            <SettingsIcon className="w-4 h-4 text-emerald-700" />
            General Settings
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold mb-1">Portal Name</label>
              <input
                type="text"
                value={settings.portal_name}
                onChange={(e) => setSettings({ ...settings, portal_name: e.target.value })}
                className="w-full px-3 py-2 bg-[#FBFBFA] border border-[#EAE9E4] rounded-xl"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Timezone</label>
              <input
                type="text"
                value={settings.timezone}
                onChange={(e) => setSettings({ ...settings, timezone: e.target.value })}
                className="w-full px-3 py-2 bg-[#FBFBFA] border border-[#EAE9E4] rounded-xl"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Contact Email</label>
              <input
                type="email"
                value={settings.contact_email || ''}
                onChange={(e) => setSettings({ ...settings, contact_email: e.target.value })}
                className="w-full px-3 py-2 bg-[#FBFBFA] border border-[#EAE9E4] rounded-xl"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Contact Phone</label>
              <input
                type="text"
                value={settings.contact_phone || ''}
                onChange={(e) => setSettings({ ...settings, contact_phone: e.target.value })}
                className="w-full px-3 py-2 bg-[#FBFBFA] border border-[#EAE9E4] rounded-xl"
              />
            </div>
          </div>
        </section>

        {/* Recurring Weekly Working Days, Hours & Breaks */}
        <section className="bg-white border border-[#EAE9E4] rounded-2xl p-5 space-y-4">
          <div className="text-sm font-bold text-[#062820] border-b border-[#EAE9E4] pb-3">
            Recurring Weekly Availability &amp; Breaks (IST)
          </div>

          <div className="divide-y divide-[#EAE9E4]">
            {WEEKDAYS.map(({ key, label }) => {
              const day = settings.working_hours[key] || { enabled: false, start: '09:00', end: '18:00', breaks: [] };
              const brk = day.breaks?.[0] || { start: '13:00', end: '14:00', label: 'Break' };
              return (
                <div key={key} className="py-3 flex flex-wrap items-center justify-between gap-3">
                  <div className="w-28 font-bold text-[#062820]">{label}</div>
                  <label className="inline-flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={day.enabled}
                      onChange={(e) => updateDay(key, { enabled: e.target.checked })}
                    />
                    Open
                  </label>
                  {day.enabled && (
                    <div className="flex flex-wrap items-center gap-2">
                      <input type="time" value={day.start} onChange={(e) => updateDay(key, { start: e.target.value })} className="px-2 py-1.5 border border-[#EAE9E4] rounded-lg" />
                      <span>to</span>
                      <input type="time" value={day.end} onChange={(e) => updateDay(key, { end: e.target.value })} className="px-2 py-1.5 border border-[#EAE9E4] rounded-lg" />
                      <span className="text-stone-400 ml-2">Break:</span>
                      <input
                        type="time"
                        value={brk.start}
                        onChange={(e) => updateDay(key, { breaks: [{ ...brk, start: e.target.value }] })}
                        className="px-2 py-1.5 border border-[#EAE9E4] rounded-lg"
                      />
                      <span>–</span>
                      <input
                        type="time"
                        value={brk.end}
                        onChange={(e) => updateDay(key, { breaks: [{ ...brk, end: e.target.value }] })}
                        className="px-2 py-1.5 border border-[#EAE9E4] rounded-lg"
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Booking Rules */}
        <section className="bg-white border border-[#EAE9E4] rounded-2xl p-5 space-y-4">
          <div className="text-sm font-bold text-[#062820] border-b border-[#EAE9E4] pb-3">
            Booking Rules, Durations &amp; Policies
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block font-semibold mb-1">Default Duration (min)</label>
              <input
                type="number"
                value={settings.default_duration_minutes}
                onChange={(e) => setSettings({ ...settings, default_duration_minutes: Number(e.target.value) })}
                className="w-full px-3 py-2 border border-[#EAE9E4] rounded-xl"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Max Bookings / Day</label>
              <input
                type="number"
                value={settings.max_bookings_per_day}
                onChange={(e) => setSettings({ ...settings, max_bookings_per_day: Number(e.target.value) })}
                className="w-full px-3 py-2 border border-[#EAE9E4] rounded-xl"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Min Advance Notice (hrs)</label>
              <input
                type="number"
                value={settings.min_advance_hours}
                onChange={(e) => setSettings({ ...settings, min_advance_hours: Number(e.target.value) })}
                className="w-full px-3 py-2 border border-[#EAE9E4] rounded-xl"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Cancel Deadline (hrs)</label>
              <input
                type="number"
                value={settings.cancellation_deadline_hours}
                onChange={(e) => setSettings({ ...settings, cancellation_deadline_hours: Number(e.target.value) })}
                className="w-full px-3 py-2 border border-[#EAE9E4] rounded-xl"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold mb-1">Cancellation Policy</label>
              <textarea
                rows={2}
                value={settings.cancellation_policy}
                onChange={(e) => setSettings({ ...settings, cancellation_policy: e.target.value })}
                className="w-full px-3 py-2 border border-[#EAE9E4] rounded-xl"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Rescheduling Policy</label>
              <textarea
                rows={2}
                value={settings.rescheduling_policy}
                onChange={(e) => setSettings({ ...settings, rescheduling_policy: e.target.value })}
                className="w-full px-3 py-2 border border-[#EAE9E4] rounded-xl"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#062820] text-white font-semibold"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Saving...' : 'Save Workspace Settings'}
          </button>
        </section>
      </form>

      {/* Work Categories CRUD */}
      <section className="bg-white border border-[#EAE9E4] rounded-2xl p-5 space-y-4 text-xs">
        <div className="text-sm font-bold text-[#062820] border-b border-[#EAE9E4] pb-3">
          Work Categories
        </div>

        <div className="space-y-2">
          {categories.map((cat) => (
            <div key={cat.id} className="p-3 rounded-xl bg-[#FBFBFA] border border-[#EAE9E4] flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="font-bold text-[#062820]">
                  {cat.name}{' '}
                  {!cat.is_active && <span className="text-rose-600 font-normal">(Inactive)</span>}
                </div>
                <div className="text-[11px] text-stone-500">
                  {cat.description} · Default {cat.default_estimated_usage} units/hr
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => patchCategory(cat.id, { sort_order: Math.max(0, cat.sort_order - 1) })}
                  className="p-1.5 rounded-lg border border-[#EAE9E4] bg-white"
                  title="Move up"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => patchCategory(cat.id, { sort_order: cat.sort_order + 1 })}
                  className="p-1.5 rounded-lg border border-[#EAE9E4] bg-white"
                  title="Move down"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => patchCategory(cat.id, { is_active: !cat.is_active })}
                  className={`px-2.5 py-1 rounded-lg border font-semibold ${
                    cat.is_active ? 'border-rose-200 text-rose-700 bg-rose-50' : 'border-emerald-200 text-emerald-700 bg-emerald-50'
                  }`}
                >
                  {cat.is_active ? 'Deactivate' : 'Activate'}
                </button>
              </div>
            </div>
          ))}
        </div>

        <form onSubmit={addCategory} className="pt-3 border-t border-[#EAE9E4] grid grid-cols-1 sm:grid-cols-4 gap-2">
          <input
            type="text"
            required
            value={newCatName}
            onChange={(e) => setNewCatName(e.target.value)}
            placeholder="New category name"
            className="px-3 py-2 border border-[#EAE9E4] rounded-xl"
          />
          <input
            type="text"
            value={newCatDesc}
            onChange={(e) => setNewCatDesc(e.target.value)}
            placeholder="Short description"
            className="px-3 py-2 border border-[#EAE9E4] rounded-xl"
          />
          <input
            type="text"
            value={newCatExamples}
            onChange={(e) => setNewCatExamples(e.target.value)}
            placeholder="Examples (comma separated)"
            className="px-3 py-2 border border-[#EAE9E4] rounded-xl"
          />
          <div className="flex gap-2">
            <input
              type="number"
              min={1}
              value={newCatUsage}
              onChange={(e) => setNewCatUsage(Number(e.target.value))}
              className="w-20 px-2 py-2 border border-[#EAE9E4] rounded-xl"
              title="Est. units"
            />
            <button type="submit" className="flex-1 inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl bg-[#062820] text-white font-semibold">
              <Plus className="w-3.5 h-3.5" /> Add
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
