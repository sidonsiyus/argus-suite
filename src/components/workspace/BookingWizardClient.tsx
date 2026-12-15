'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  Cpu,
  FileUp,
  FolderPlus,
  Layers,
  Loader2,
  Trash2,
} from 'lucide-react';
import {
  AvailabilitySettings,
  CapacitySummary,
  ComputedSlot,
  DayAvailabilitySummary,
  WorkCategory,
  WorkspaceProject,
} from '@/lib/workspace/types';
import { calculateEstimatedUsage } from '@/lib/workspace/constants';
import { formatISTDate, formatTime12h } from '@/lib/workspace/time';
import { InteractiveCalendar } from './InteractiveCalendar';
import { CategoryIcon } from './StatusBadge';

interface BookingWizardClientProps {
  categories: WorkCategory[];
  existingProjects: WorkspaceProject[];
  settings: AvailabilitySettings;
  initialDays: DayAvailabilitySummary[];
  initialCapacity: CapacitySummary;
  initialDate: string;
  initialCategoryId?: string;
  initialProjectId?: string;
  initialTime?: string;
  emailVerified: boolean;
}

export function BookingWizardClient({
  categories,
  existingProjects,
  settings,
  initialDays,
  initialCapacity,
  initialDate,
  initialCategoryId,
  initialProjectId,
  initialTime,
  emailVerified,
}: BookingWizardClientProps) {
  const preselectedProject = existingProjects.find((p) => p.id === initialProjectId) || null;

  const [projectMode, setProjectMode] = useState<'new' | 'existing'>(
    preselectedProject ? 'existing' : 'new'
  );
  const [selectedProjectId, setSelectedProjectId] = useState<string>(preselectedProject?.id || '');
  const [categoryId, setCategoryId] = useState<string>(
    preselectedProject?.category_id || initialCategoryId || categories[0]?.id || ''
  );
  const [projectTitle, setProjectTitle] = useState<string>(preselectedProject?.title || '');
  const [projectDescription, setProjectDescription] = useState<string>(
    preselectedProject?.description || ''
  );
  const [clientNotes, setClientNotes] = useState<string>('');
  const [pendingFiles, setPendingFiles] = useState<File[]>([]);

  const [days, setDays] = useState<DayAvailabilitySummary[]>(initialDays);
  const [capacity, setCapacity] = useState<CapacitySummary>(initialCapacity);
  const [selectedDate, setSelectedDate] = useState<string>(initialDate);
  const [durationMinutes, setDurationMinutes] = useState<number>(
    settings.default_duration_minutes || 60
  );
  const [selectedSlot, setSelectedSlot] = useState<ComputedSlot | null>(() => {
    if (!initialTime) return null;
    const d = initialDays.find((x) => x.date === initialDate);
    return d?.slots.find((s) => s.start_time === initialTime && s.status === 'AVAILABLE') || null;
  });

  const [step, setStep] = useState<number>(1);
  const [submitting, setSubmitting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<{
    booking_code: string;
    project_code: string;
    estimated_usage: number;
    remaining_capacity: number;
  } | null>(null);

  const selectedCategory = useMemo(
    () => categories.find((c) => c.id === categoryId) || null,
    [categories, categoryId]
  );

  const estimatedUsage = useMemo(() => {
    return calculateEstimatedUsage(
      durationMinutes,
      Number(selectedCategory?.default_estimated_usage || 10),
      capacity.default_allocation_per_hour
    );
  }, [durationMinutes, selectedCategory, capacity.default_allocation_per_hour]);

  const remainingAfterBooking = Math.round((capacity.available_capacity - estimatedUsage) * 10) / 10;
  const hasSufficientCapacity = remainingAfterBooking >= 0;

  const nextAvailableDay = useMemo(() => {
    return days.find((d) => d.date >= selectedDate && d.available_count > 0) || null;
  }, [days, selectedDate]);

  const refreshAvailability = async (start: string, end: string, dur: number) => {
    try {
      const res = await fetch(
        `/api/workspace/availability?start=${start}&end=${end}&duration=${dur}`
      );
      const data = await res.json();
      if (data.days) setDays(data.days);
      if (data.capacity) setCapacity(data.capacity);
    } catch {}
  };

  const handleDurationChange = async (dur: number) => {
    setDurationMinutes(dur);
    setSelectedSlot(null);
    const start = days[0]?.date || selectedDate;
    const end = days[days.length - 1]?.date || selectedDate;
    await refreshAvailability(start, end, dur);
  };

  const handleSelectExistingProject = (projId: string) => {
    setSelectedProjectId(projId);
    const proj = existingProjects.find((p) => p.id === projId);
    if (proj) {
      setCategoryId(proj.category_id);
      setProjectTitle(proj.title);
      setProjectDescription(proj.description);
    }
  };

  const handleConfirmBooking = async () => {
    setErrorMsg(null);
    if (!emailVerified) {
      setErrorMsg('Email verification is mandatory before confirming a booking.');
      return;
    }
    if (!selectedSlot) {
      setErrorMsg('Please select an available time slot.');
      return;
    }
    if (!hasSufficientCapacity) {
      setErrorMsg('Insufficient Claude capacity for this session.');
      return;
    }

    try {
      setSubmitting(true);
      const res = await fetch('/api/workspace/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category_id: categoryId,
          project_id: projectMode === 'existing' && selectedProjectId ? selectedProjectId : null,
          project_title: projectTitle,
          project_description: projectDescription,
          booking_date: selectedDate,
          start_time: selectedSlot.start_time,
          duration_minutes: durationMinutes,
          requirements_summary: projectDescription,
          client_notes: clientNotes || null,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Unable to confirm booking.');
        setSubmitting(false);
        return;
      }

      // Upload attached files to private storage linked to the new/existing project & booking
      if (pendingFiles.length > 0 && data.project_id) {
        for (let i = 0; i < pendingFiles.length; i++) {
          const f = pendingFiles[i];
          setUploadProgress(`Uploading file ${i + 1} of ${pendingFiles.length}: ${f.name}...`);
          const fd = new FormData();
          fd.append('file', f);
          fd.append('project_id', data.project_id);
          fd.append('booking_id', data.booking_id);
          fd.append('file_kind', 'SUBMISSION');
          await fetch('/api/workspace/files', { method: 'POST', body: fd });
        }
      }

      setUploadProgress(null);
      setConfirmation({
        booking_code: data.booking_code,
        project_code: data.project_code,
        estimated_usage: data.estimated_usage,
        remaining_capacity: data.remaining_capacity,
      });
    } catch (err: any) {
      setErrorMsg(err?.message || 'Booking submission failed.');
    } finally {
      setSubmitting(false);
      setUploadProgress(null);
    }
  };

  if (confirmation) {
    return (
      <div className="max-w-2xl mx-auto bg-white border border-[#EAE9E4] rounded-2xl p-8 text-center space-y-5 shadow-xs">
        <div className="w-14 h-14 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-7 h-7" />
        </div>
        <div>
          <div className="text-xs font-mono font-bold uppercase tracking-wider text-emerald-800">
            Session Confirmed
          </div>
          <h1 className="text-2xl font-bold text-[#062820] mt-1">
            Booking {confirmation.booking_code}
          </h1>
          <p className="text-xs text-stone-600 mt-1">
            Linked to Project <strong>{confirmation.project_code}</strong> ({projectTitle})
          </p>
        </div>

        <div className="p-4 rounded-xl bg-[#FBFBFA] border border-[#EAE9E4] text-left text-xs space-y-2">
          <div className="flex justify-between">
            <span className="text-stone-500">Date &amp; Time (IST)</span>
            <strong className="text-[#062820]">
              {formatISTDate(selectedDate)} · {selectedSlot && formatTime12h(selectedSlot.start_time)} –{' '}
              {selectedSlot && formatTime12h(selectedSlot.end_time)}
            </strong>
          </div>
          <div className="flex justify-between">
            <span className="text-stone-500">Duration</span>
            <strong>{durationMinutes} minutes</strong>
          </div>
          <div className="flex justify-between">
            <span className="text-stone-500">Reserved Claude Allocation</span>
            <strong>
              {confirmation.estimated_usage} {capacity.unit_label}
            </strong>
          </div>
          <div className="flex justify-between">
            <span className="text-stone-500">Remaining Global Capacity</span>
            <strong>
              {confirmation.remaining_capacity} {capacity.unit_label}
            </strong>
          </div>
        </div>

        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <Link
            href="/workspace/portal/bookings"
            className="px-4 py-2.5 rounded-xl bg-[#062820] text-white text-xs font-semibold hover:bg-[#0A352C]"
          >
            View My Bookings
          </Link>
          <Link
            href="/workspace/portal/projects"
            className="px-4 py-2.5 rounded-xl border border-[#EAE9E4] bg-white text-[#062820] text-xs font-semibold hover:bg-[#F4F3EF]"
          >
            Track Project Progress
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Progress Header */}
      <div className="bg-white border border-[#EAE9E4] rounded-2xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-[#062820]">Book a Working Session</h1>
            <p className="text-xs text-stone-500 mt-0.5">
              Complete the structured workflow below. Calendar slot and Claude capacity are reserved atomically.
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs font-semibold">
            {[
              { n: 1, label: '1. Project & Files' },
              { n: 2, label: '2. Schedule & Usage' },
              { n: 3, label: '3. Review & Confirm' },
            ].map((s) => (
              <button
                key={s.n}
                type="button"
                onClick={() => setStep(s.n)}
                className={`px-3 py-1.5 rounded-xl border transition-colors ${
                  step === s.n
                    ? 'bg-[#062820] text-white border-[#062820]'
                    : 'bg-[#FBFBFA] text-stone-600 border-[#EAE9E4]'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {!emailVerified && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
          <strong>Verification required:</strong> Please verify your email address before confirming a booking.
        </div>
      )}

      {errorMsg && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* STEP 1–4: Category, Project Mode (New or Continue Existing), Title, Requirements, File Upload */}
      {step === 1 && (
        <div className="bg-white border border-[#EAE9E4] rounded-2xl p-6 space-y-6">
          {/* Continue Existing Project vs New Project */}
          {existingProjects.length > 0 && (
            <div className="p-4 rounded-xl bg-[#FBFBFA] border border-[#EAE9E4] space-y-3">
              <div className="text-xs font-bold text-[#062820]">Project Selection</div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setProjectMode('new');
                    setSelectedProjectId('');
                  }}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border ${
                    projectMode === 'new'
                      ? 'bg-[#062820] text-white border-[#062820]'
                      : 'bg-white text-stone-700 border-[#EAE9E4]'
                  }`}
                >
                  <FolderPlus className="w-3.5 h-3.5" />
                  Start New Project
                </button>
                <button
                  type="button"
                  onClick={() => setProjectMode('existing')}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border ${
                    projectMode === 'existing'
                      ? 'bg-[#062820] text-white border-[#062820]'
                      : 'bg-white text-stone-700 border-[#EAE9E4]'
                  }`}
                >
                  <Layers className="w-3.5 h-3.5" />
                  Continue Existing Project
                </button>
              </div>

              {projectMode === 'existing' && (
                <div>
                  <label className="block text-xs font-semibold text-[#062820] mb-1.5">
                    Select Existing Project
                  </label>
                  <select
                    value={selectedProjectId}
                    onChange={(e) => handleSelectExistingProject(e.target.value)}
                    className="w-full px-3 py-2.5 text-xs bg-white border border-[#EAE9E4] rounded-xl"
                  >
                    <option value="">Choose a project...</option>
                    {existingProjects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.project_code} — {p.title} ({p.status})
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          )}

          {/* Step 1: Work Category */}
          <div>
            <label className="block text-xs font-bold text-[#062820] mb-2">
              Step 1 · Select Work Category
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {categories.map((cat) => {
                const active = categoryId === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    disabled={projectMode === 'existing' && Boolean(selectedProjectId)}
                    onClick={() => setCategoryId(cat.id)}
                    className={`p-3.5 rounded-xl border text-left transition-all ${
                      active
                        ? 'border-[#062820] bg-[#F0F5F3] ring-1 ring-[#062820]'
                        : 'border-[#EAE9E4] bg-[#FBFBFA] hover:border-[#062820]/40'
                    }`}
                  >
                    <div className="flex items-center gap-2 mb-1.5">
                      <div
                        className="w-7 h-7 rounded-lg flex items-center justify-center text-white"
                        style={{ backgroundColor: cat.color || '#062820' }}
                      >
                        <CategoryIcon name={cat.icon} className="w-3.5 h-3.5" />
                      </div>
                      <span className="text-xs font-bold text-[#062820]">{cat.name}</span>
                    </div>
                    <p className="text-[11px] text-stone-500 line-clamp-2">{cat.description}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step 2 & 3: Project Title & Requirements */}
          <div className="grid grid-cols-1 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#062820] mb-1.5">
                Step 2 · Project Title
              </label>
              <input
                type="text"
                required
                disabled={projectMode === 'existing' && Boolean(selectedProjectId)}
                value={projectTitle}
                onChange={(e) => setProjectTitle(e.target.value)}
                placeholder="e.g., Aerospace Propulsion Lab Report / Chapter 4 Manuscript Review"
                className="w-full px-3.5 py-2.5 text-xs bg-[#FBFBFA] border border-[#EAE9E4] rounded-xl focus:outline-none focus:border-[#062820]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#062820] mb-1.5">
                Step 3 · Describe Work Requirements
              </label>
              <textarea
                rows={4}
                required
                value={projectDescription}
                onChange={(e) => setProjectDescription(e.target.value)}
                placeholder="Describe deliverables, formatting guidelines, target deadlines, and specific outcomes for this session..."
                className="w-full px-3.5 py-2.5 text-xs bg-[#FBFBFA] border border-[#EAE9E4] rounded-xl focus:outline-none focus:border-[#062820]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#062820] mb-1.5">
                Session Notes <span className="font-normal text-stone-400">(optional)</span>
              </label>
              <input
                type="text"
                value={clientNotes}
                onChange={(e) => setClientNotes(e.target.value)}
                placeholder="Any specific priorities for this session"
                className="w-full px-3.5 py-2.5 text-xs bg-[#FBFBFA] border border-[#EAE9E4] rounded-xl focus:outline-none focus:border-[#062820]"
              />
            </div>
          </div>

          {/* Step 4: Upload Relevant Files */}
          <div>
            <label className="block text-xs font-bold text-[#062820] mb-1.5">
              Step 4 · Upload Relevant Files <span className="font-normal text-stone-400">(PDF, DOCX, PPTX, XLSX, CSV, TXT, Images · max 25 MB)</span>
            </label>
            <label className="flex flex-col items-center justify-center p-6 rounded-xl border-2 border-dashed border-[#EAE9E4] bg-[#FBFBFA] hover:border-[#062820]/40 cursor-pointer transition-colors">
              <FileUp className="w-6 h-6 text-[#062820] mb-2" />
              <span className="text-xs font-semibold text-[#062820]">Click to attach reference files</span>
              <span className="text-[11px] text-stone-500 mt-0.5">Stored securely in private project storage</span>
              <input
                type="file"
                multiple
                accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.csv,.txt,.png,.jpg,.jpeg,.webp,.gif"
                className="hidden"
                onChange={(e) => {
                  const files = Array.from(e.target.files || []);
                  setPendingFiles((prev) => [...prev, ...files]);
                }}
              />
            </label>

            {pendingFiles.length > 0 && (
              <div className="mt-3 space-y-1.5">
                {pendingFiles.map((f, idx) => (
                  <div
                    key={`${f.name}-${idx}`}
                    className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#FBFBFA] border border-[#EAE9E4] text-xs"
                  >
                    <span className="truncate font-medium text-[#062820]">
                      {f.name} <span className="text-stone-400">({(f.size / 1024).toFixed(1)} KB)</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setPendingFiles((prev) => prev.filter((_, i) => i !== idx))}
                      className="text-rose-600 hover:text-rose-800 p-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => {
                if (!categoryId || projectTitle.trim().length < 3 || projectDescription.trim().length < 5) {
                  setErrorMsg('Please select a category, enter a project title, and describe your requirements.');
                  return;
                }
                setErrorMsg(null);
                setStep(2);
              }}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#062820] text-white text-xs font-semibold hover:bg-[#0A352C]"
            >
              Continue to Date &amp; Slots
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 5–9: Date, Time Slots, Duration, Estimated Claude Usage & Remaining Capacity */}
      {step === 2 && (
        <div className="space-y-5">
          {/* Step 7: Duration Selector */}
          <div className="bg-white border border-[#EAE9E4] rounded-2xl p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold text-[#062820]">
                <Clock className="w-4 h-4 text-emerald-700" />
                Step 7 · Select Session Duration
              </div>
              <span className="text-[11px] text-stone-500">
                Estimated Claude allocation updates automatically with duration
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {(settings.allowed_durations || [30, 45, 60, 90, 120]).map((dur) => (
                <button
                  key={dur}
                  type="button"
                  onClick={() => handleDurationChange(dur)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                    durationMinutes === dur
                      ? 'bg-[#062820] text-white border-[#062820]'
                      : 'bg-[#FBFBFA] text-stone-700 border-[#EAE9E4] hover:border-[#062820]/40'
                  }`}
                >
                  {dur} minutes
                </button>
              ))}
              {settings.allow_custom_duration && (
                <div className="inline-flex items-center gap-1.5 ml-2">
                  <span className="text-xs text-stone-500">Custom (min):</span>
                  <input
                    type="number"
                    min={15}
                    max={480}
                    step={15}
                    value={durationMinutes}
                    onChange={(e) => handleDurationChange(Math.max(15, Math.min(480, Number(e.target.value) || 60)))}
                    className="w-20 px-2.5 py-1.5 text-xs bg-[#FBFBFA] border border-[#EAE9E4] rounded-xl"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Step 5 & 6: Interactive Calendar + Available Time Slots */}
          <InteractiveCalendar
            days={days}
            capacity={capacity}
            selectedDate={selectedDate}
            onSelectDate={(d) => {
              setSelectedDate(d);
              setSelectedSlot(null);
            }}
            selectedSlot={selectedSlot?.start_time || null}
            onSelectSlot={(d, slot) => {
              setSelectedDate(d);
              setSelectedSlot(slot);
            }}
            onMonthChange={(s, e) => refreshAvailability(s, e, durationMinutes)}
          />

          {/* Step 8 & 9: Estimated Claude Usage & Remaining Capacity Check */}
          <div className="bg-white border border-[#EAE9E4] rounded-2xl p-5">
            <div className="flex items-center gap-2 text-xs font-bold text-[#062820] mb-3">
              <Cpu className="w-4 h-4 text-emerald-700" />
              Steps 8 &amp; 9 · Claude Usage Estimate &amp; Capacity Check
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-[#FBFBFA] border border-[#EAE9E4]">
                <div className="text-stone-500">Current Available Capacity</div>
                <div className="text-lg font-bold text-[#062820] mt-0.5">
                  {capacity.available_capacity} {capacity.unit_label}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-[#FBFBFA] border border-[#EAE9E4]">
                <div className="text-stone-500">Estimated Session Requirement</div>
                <div className="text-lg font-bold text-amber-700 mt-0.5">
                  {estimatedUsage} {capacity.unit_label}
                </div>
              </div>
              <div
                className={`p-3 rounded-xl border ${
                  hasSufficientCapacity
                    ? 'bg-emerald-50 border-emerald-200'
                    : 'bg-rose-50 border-rose-200'
                }`}
              >
                <div className="text-stone-600">Remaining After Reservation</div>
                <div
                  className={`text-lg font-bold mt-0.5 ${
                    hasSufficientCapacity ? 'text-[#062820]' : 'text-rose-700'
                  }`}
                >
                  {remainingAfterBooking} {capacity.unit_label}
                </div>
              </div>
            </div>

            {!hasSufficientCapacity && (
              <div className="mt-3 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 space-y-1">
                <div className="font-bold">Insufficient Claude Capacity</div>
                <p>
                  This session requires {estimatedUsage} {capacity.unit_label}, which exceeds the remaining{' '}
                  {capacity.available_capacity} {capacity.unit_label}. Try selecting a shorter duration, or wait until the next cycle reset ({formatISTDate(capacity.reset_at.slice(0, 10))}).
                </p>
                {nextAvailableDay && (
                  <p className="font-medium">
                    Next open calendar day: {formatISTDate(nextAvailableDay.date)} ({nextAvailableDay.available_count} slots).
                  </p>
                )}
              </div>
            )}
          </div>

          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#EAE9E4] bg-white text-xs font-semibold text-[#062820]"
            >
              <ArrowLeft className="w-4 h-4" />
              Back
            </button>
            <button
              type="button"
              disabled={!selectedSlot || !hasSufficientCapacity}
              onClick={() => {
                setErrorMsg(null);
                setStep(3);
              }}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#062820] text-white text-xs font-semibold hover:bg-[#0A352C] disabled:opacity-45"
            >
              Review Booking
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 10 & 11: Review & Confirm */}
      {step === 3 && (
        <div className="bg-white border border-[#EAE9E4] rounded-2xl p-6 space-y-5">
          <div>
            <h2 className="text-base font-bold text-[#062820]">Step 10 &amp; 11 · Review &amp; Confirm Booking</h2>
            <p className="text-xs text-stone-500 mt-0.5">
              Confirming will reserve both the IST calendar slot and {estimatedUsage} {capacity.unit_label}.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="p-4 rounded-xl bg-[#FBFBFA] border border-[#EAE9E4] space-y-2">
              <div className="text-[11px] font-bold uppercase tracking-wider text-stone-500">Project Summary</div>
              <div><span className="text-stone-500">Mode:</span> <strong>{projectMode === 'existing' ? 'Continue Existing Project' : 'New Project'}</strong></div>
              <div><span className="text-stone-500">Category:</span> <strong>{selectedCategory?.name}</strong></div>
              <div><span className="text-stone-500">Title:</span> <strong>{projectTitle}</strong></div>
              <div><span className="text-stone-500">Requirements:</span> <p className="mt-1 text-stone-700">{projectDescription}</p></div>
              <div><span className="text-stone-500">Files attached:</span> <strong>{pendingFiles.length}</strong></div>
            </div>

            <div className="p-4 rounded-xl bg-[#FBFBFA] border border-[#EAE9E4] space-y-2">
              <div className="text-[11px] font-bold uppercase tracking-wider text-stone-500">Session &amp; Capacity</div>
              <div className="flex items-center gap-2"><Calendar className="w-3.5 h-3.5 text-[#062820]" /><strong>{formatISTDate(selectedDate)}</strong></div>
              <div className="flex items-center gap-2">
                <Clock className="w-3.5 h-3.5 text-[#062820]" />
                <strong>
                  {selectedSlot ? `${formatTime12h(selectedSlot.start_time)} – ${formatTime12h(selectedSlot.end_time)} IST` : 'Not selected'}
                </strong> ({durationMinutes} min)
              </div>
              <div className="flex items-center gap-2">
                <Cpu className="w-3.5 h-3.5 text-[#062820]" />
                <span>Estimated usage: <strong>{estimatedUsage} {capacity.unit_label}</strong></span>
              </div>
              <div>
                <span className="text-stone-500">Remaining after confirmation:</span>{' '}
                <strong className="text-emerald-800">{remainingAfterBooking} {capacity.unit_label}</strong>
              </div>
            </div>
          </div>

          {uploadProgress && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin" />
              {uploadProgress}
            </div>
          )}

          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              onClick={() => setStep(2)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#EAE9E4] bg-white text-xs font-semibold text-[#062820]"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Schedule
            </button>
            <button
              type="button"
              disabled={submitting || !emailVerified || !selectedSlot || !hasSufficientCapacity}
              onClick={handleConfirmBooking}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#062820] hover:bg-[#0A352C] text-white text-xs font-semibold disabled:opacity-50"
            >
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
              Confirm Booking
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
