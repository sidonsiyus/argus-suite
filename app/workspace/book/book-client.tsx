"use client";
import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  CalendarCheck,
  CheckCircle2,
  FileUp,
  Trash2,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { uploadProjectFile, validateUploadFile } from "@/lib/workspace/files";
import {
  addDaysKey,
  estimateUsage,
  fmtDateIST,
  fmtDateTimeIST,
  formatBytes,
  generateSlots,
  istDateKey,
  weekdayOfKey,
} from "@/lib/workspace/format";
import type {
  CwAvailabilityOverride,
  CwBlockedPeriod,
  CwCapacity,
  CwCategory,
  CwSettings,
} from "@/lib/workspace/types";
import { CW_ALLOWED_EXTENSIONS } from "@/lib/workspace/types";
import type { BookedRange } from "@/lib/workspace/format";
import {
  CapacityBar,
  Card,
  StatusBadge,
  btnPrimary,
  btnSecondary,
  inputCls,
  labelCls,
} from "@/components/workspace/ui";

export interface BookProjectOption {
  id: string;
  title: string;
  category_id: string;
  status: string;
  categoryName: string | null;
}

interface Confirmation {
  bookingCode: string;
  projectId: string;
  estimatedUsage: number | null;
  availableAfter: number | null;
  uploadNotes: string[];
}

const WEEKDAY_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const STEPS = ["Category", "Details & files", "Date & time", "Review"];

export default function BookClient({
  settings,
  categories,
  capacity,
  bookedRanges,
  blockedPeriods,
  overrides,
  projects,
  clientId,
  initialCategorySlug,
  initialProjectId,
  initialDate,
}: {
  settings: CwSettings;
  categories: CwCategory[];
  capacity: CwCapacity;
  bookedRanges: BookedRange[];
  blockedPeriods: CwBlockedPeriod[];
  overrides: CwAvailabilityOverride[];
  projects: BookProjectOption[];
  clientId: string;
  initialCategorySlug: string | null;
  initialProjectId: string | null;
  initialDate: string | null;
}) {
  const initialProject = projects.find((p) => p.id === initialProjectId) ?? null;
  const [step, setStep] = useState(0);
  const [projectId, setProjectId] = useState<string>(initialProject?.id ?? "");
  const [categoryId, setCategoryId] = useState<string>(
    initialProject?.category_id ??
      categories.find((c) => c.slug === initialCategorySlug)?.id ??
      categories[0]?.id ??
      ""
  );
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [requirements, setRequirements] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [fileError, setFileError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const todayKey = istDateKey();
  const dateOptions = useMemo(
    () => Array.from({ length: 30 }, (_, i) => addDaysKey(todayKey, i)),
    [todayKey]
  );
  const [dateKey, setDateKey] = useState<string>(
    initialDate && dateOptions.includes(initialDate) ? initialDate : todayKey
  );
  const [duration, setDuration] = useState<number>(settings.default_duration);
  const [slotStart, setSlotStart] = useState<string | null>(null);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);

  const selectedProject = projects.find((p) => p.id === projectId) ?? null;
  const category = categories.find((c) => c.id === categoryId) ?? null;
  const estimate = estimateUsage(category, duration);
  const remainingAfter = capacity.available_capacity - estimate;
  const insufficient = remainingAfter < 0;

  const slots = useMemo(
    () =>
      generateSlots({
        dateKey,
        durationMinutes: duration,
        settings,
        override: overrides.find((o) => o.date === dateKey) ?? null,
        blocked: blockedPeriods,
        booked: bookedRanges,
      }),
    [dateKey, duration, settings, overrides, blockedPeriods, bookedRanges]
  );
  const selectedSlot = slots.find((s) => s.startISO === slotStart && s.status === "available") ?? null;

  function pickProject(id: string) {
    setProjectId(id);
    const proj = projects.find((p) => p.id === id);
    if (proj) setCategoryId(proj.category_id);
  }

  function addFiles(list: FileList | null) {
    if (!list?.length) return;
    setFileError(null);
    const accepted: File[] = [];
    for (const file of Array.from(list)) {
      const invalid = validateUploadFile(file);
      if (invalid) setFileError(`${file.name}: ${invalid}`);
      else accepted.push(file);
    }
    setFiles((prev) => [...prev, ...accepted]);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  const stepError = (s: number): string | null => {
    if (s === 0 && !category) return "Choose a category to continue.";
    if (s === 1 && !selectedProject && title.trim().length < 3)
      return "Give your project a title (at least 3 characters), or continue an existing project.";
    if (s === 2 && !selectedSlot) return "Pick an available time slot to continue.";
    return null;
  };

  function next() {
    const err = stepError(step);
    if (err) {
      setError(err);
      return;
    }
    setError(null);
    setStep((v) => Math.min(STEPS.length - 1, v + 1));
  }

  async function confirm() {
    if (!category || !selectedSlot) return;
    if (insufficient) {
      setError(
        `This session needs an estimated ${estimate} usage units, but only ${capacity.available_capacity} remain in the current weekly allowance. Try a shorter session or wait for the allowance to reset.`
      );
      return;
    }
    setBusy(true);
    setError(null);
    const supabase = createClient();
    const combinedDescription = [
      description.trim(),
      requirements.trim() ? `Requirements:\n${requirements.trim()}` : "",
    ]
      .filter(Boolean)
      .join("\n\n");
    const { data, error: rpcError } = await supabase.rpc("cw_create_booking", {
      p_category_id: category.id,
      p_title: selectedProject ? selectedProject.title : title.trim(),
      p_description: combinedDescription || null,
      p_starts_at: selectedSlot.startISO,
      p_duration_minutes: duration,
      p_project_id: selectedProject?.id ?? null,
    });
    if (rpcError) {
      setBusy(false);
      setError(rpcError.message);
      return;
    }
    const row = Array.isArray(data) ? data[0] : data;
    const newProjectId: string = row?.project_id ?? selectedProject?.id ?? "";
    const bookingId: string | null = row?.booking_id ?? null;

    const uploadNotes: string[] = [];
    if (files.length && newProjectId) {
      for (const file of files) {
        const { error: upErr } = await uploadProjectFile(supabase, {
          clientId,
          projectId: newProjectId,
          bookingId,
          kind: "submission",
          file,
        });
        uploadNotes.push(
          upErr ? `${file.name}: upload failed — ${upErr}` : `${file.name}: uploaded.`
        );
      }
    } else if (files.length) {
      uploadNotes.push("Files could not be attached automatically — upload them from My Projects.");
    }

    setBusy(false);
    setConfirmation({
      bookingCode: row?.booking_code ?? "—",
      projectId: newProjectId,
      estimatedUsage: row?.estimated_usage != null ? Number(row.estimated_usage) : estimate,
      availableAfter: row?.available_after != null ? Number(row.available_after) : remainingAfter,
      uploadNotes,
    });
  }

  if (confirmation) {
    return (
      <Card className="mx-auto max-w-2xl text-center">
        <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
        <h2 className="mt-3 text-2xl font-bold text-aviation-950">Session booked</h2>
        <p className="mt-1 text-sm text-ink-muted">
          Booking code{" "}
          <span className="font-mono font-bold text-aviation-950">{confirmation.bookingCode}</span>
        </p>
        <dl className="mx-auto mt-6 max-w-md space-y-2 text-left text-sm">
          <div className="flex justify-between gap-4">
            <dt className="text-ink-muted">Project</dt>
            <dd className="font-medium text-aviation-950">{selectedProject?.title ?? title.trim()}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-ink-muted">Category</dt>
            <dd className="font-medium text-aviation-950">{category?.name}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-ink-muted">When</dt>
            <dd className="font-medium text-aviation-950">
              {selectedSlot ? fmtDateTimeIST(selectedSlot.startISO) : "—"}
            </dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-ink-muted">Duration</dt>
            <dd className="font-medium text-aviation-950">{duration} minutes</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-ink-muted">Estimated usage reserved</dt>
            <dd className="font-medium text-aviation-950">{confirmation.estimatedUsage} units</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-ink-muted">Capacity remaining after</dt>
            <dd className="font-medium text-aviation-950">{confirmation.availableAfter} units</dd>
          </div>
        </dl>
        {confirmation.uploadNotes.length ? (
          <ul className="mx-auto mt-4 max-w-md space-y-1 text-left text-xs text-ink-muted">
            {confirmation.uploadNotes.map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ul>
        ) : null}
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href="/workspace/bookings" className={btnPrimary}>
            View My Bookings
          </Link>
          {confirmation.projectId ? (
            <Link href={`/workspace/projects/${confirmation.projectId}`} className={btnSecondary}>
              Open Project
            </Link>
          ) : null}
          <Link href="/workspace/dashboard" className={btnSecondary}>
            Dashboard
          </Link>
        </div>
      </Card>
    );
  }

  return (
    <div>
      {/* Step indicator */}
      <ol className="mb-6 flex flex-wrap gap-2">
        {STEPS.map((label, i) => (
          <li key={label}>
            <button
              type="button"
              disabled={i > step}
              onClick={() => i < step && setStep(i)}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                i === step
                  ? "border-aviation bg-aviation text-white"
                  : i < step
                    ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                    : "border-surface-border bg-white text-ink-muted"
              } disabled:cursor-not-allowed`}
            >
              {i + 1}. {label}
            </button>
          </li>
        ))}
      </ol>

      {error ? (
        <p role="alert" className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </p>
      ) : null}

      {step === 0 ? (
        <Card>
          <h2 className="text-lg font-bold text-aviation-950">What kind of work is this?</h2>
          {projects.length ? (
            <div className="mt-4">
              <label htmlFor="existingProject" className={labelCls}>
                Continue an existing project (optional)
              </label>
              <select
                id="existingProject"
                value={projectId}
                onChange={(e) => pickProject(e.target.value)}
                className={inputCls}
              >
                <option value="">Start a new project</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                    {p.categoryName ? ` — ${p.categoryName}` : ""}
                  </option>
                ))}
              </select>
              {selectedProject ? (
                <p className="mt-2 flex items-center gap-2 text-sm text-ink-muted">
                  Continuing <span className="font-medium text-aviation-950">{selectedProject.title}</span>
                  <StatusBadge status={selectedProject.status} />
                </p>
              ) : null}
            </div>
          ) : null}

          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {categories.map((cat) => {
              const active = cat.id === categoryId;
              const locked = Boolean(selectedProject) && !active;
              return (
                <button
                  key={cat.id}
                  type="button"
                  disabled={locked}
                  onClick={() => setCategoryId(cat.id)}
                  className={`rounded-2xl border p-4 text-left transition ${
                    active
                      ? "border-aviation bg-aviation-50 ring-2 ring-aviation-600 ring-offset-1"
                      : "border-surface-border bg-white hover:border-aviation-300"
                  } disabled:cursor-not-allowed disabled:opacity-50`}
                >
                  <span className="font-bold text-aviation-950">{cat.name}</span>
                  <span className="mt-1 block text-sm text-ink-muted">{cat.description}</span>
                  <span className="mt-2 block text-xs font-medium text-ink-muted">
                    ~{cat.usage_per_30min} usage units per 30 minutes
                  </span>
                </button>
              );
            })}
          </div>
          {selectedProject ? (
            <p className="mt-3 text-xs text-ink-muted">
              Category is fixed by your existing project. Choose “Start a new project” to pick a different one.
            </p>
          ) : null}
        </Card>
      ) : null}

      {step === 1 ? (
        <Card>
          <h2 className="text-lg font-bold text-aviation-950">Tell us about the work</h2>
          <div className="mt-4 space-y-4">
            {selectedProject ? (
              <div>
                <span className={labelCls}>Project</span>
                <p className="rounded-lg bg-surface-muted px-3 py-2 text-sm font-medium text-aviation-950">
                  {selectedProject.title}
                </p>
              </div>
            ) : (
              <div>
                <label htmlFor="title" className={labelCls}>Project title *</label>
                <input
                  id="title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className={inputCls}
                  placeholder="e.g. Chapter 4 — Thermodynamics notes"
                  maxLength={200}
                />
              </div>
            )}
            <div>
              <label htmlFor="description" className={labelCls}>Description</label>
              <textarea
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className={inputCls}
                rows={4}
                placeholder="What needs to be done? Include subject, deadline and any context."
              />
            </div>
            <div>
              <label htmlFor="requirements" className={labelCls}>Requirements</label>
              <textarea
                id="requirements"
                value={requirements}
                onChange={(e) => setRequirements(e.target.value)}
                className={inputCls}
                rows={3}
                placeholder="Format, page/slide count, referencing style, must-include points…"
              />
            </div>
            <div>
              <span className={labelCls}>Attach files (optional)</span>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept={CW_ALLOWED_EXTENSIONS.map((e) => `.${e}`).join(",")}
                className="hidden"
                onChange={(e) => addFiles(e.target.files)}
              />
              <button type="button" onClick={() => fileInputRef.current?.click()} className={btnSecondary}>
                <FileUp className="h-4 w-4" /> Choose files
              </button>
              <p className="mt-1.5 text-xs text-ink-muted">
                PDF, Word, PowerPoint, Excel, CSV, text or images · max 25 MB each. Files upload to your
                project after the booking is confirmed.
              </p>
              {fileError ? <p className="mt-1 text-xs font-medium text-rose-600">{fileError}</p> : null}
              {files.length ? (
                <ul className="mt-3 space-y-1.5">
                  {files.map((file, i) => (
                    <li
                      key={`${file.name}-${i}`}
                      className="flex items-center justify-between gap-3 rounded-lg border border-surface-border px-3 py-2 text-sm"
                    >
                      <span className="min-w-0 truncate">
                        {file.name} <span className="text-xs text-ink-muted">({formatBytes(file.size)})</span>
                      </span>
                      <button
                        type="button"
                        aria-label={`Remove ${file.name}`}
                        onClick={() => setFiles((prev) => prev.filter((_, j) => j !== i))}
                        className="shrink-0 text-rose-600 hover:text-rose-800"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          </div>
        </Card>
      ) : null}

      {step === 2 ? (
        <Card>
          <h2 className="text-lg font-bold text-aviation-950">Pick a date, duration and slot</h2>
          <p className="mt-1 text-xs text-ink-muted">
            All times IST. Book at least {settings.min_advance_hours} hours ahead · max{" "}
            {settings.max_bookings_per_day} sessions per day.
          </p>

          <span className={`${labelCls} mt-5`}>Date (next 30 days)</span>
          <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-2">
            {dateOptions.map((key) => {
              const daySlots = generateSlots({
                dateKey: key,
                durationMinutes: duration,
                settings,
                override: overrides.find((o) => o.date === key) ?? null,
                blocked: blockedPeriods,
                booked: bookedRanges,
              });
              const open = daySlots.filter((s) => s.status === "available").length;
              const closed = daySlots.length === 0;
              const [, m, d] = key.split("-").map(Number);
              const active = key === dateKey;
              return (
                <button
                  key={key}
                  type="button"
                  disabled={closed}
                  onClick={() => {
                    setDateKey(key);
                    setSlotStart(null);
                  }}
                  className={`w-[68px] shrink-0 rounded-xl border px-2 py-2.5 text-center transition ${
                    active
                      ? "border-aviation bg-aviation text-white"
                      : closed
                        ? "border-gray-200 bg-gray-50 text-gray-400"
                        : open > 0
                          ? "border-emerald-200 bg-emerald-50 text-emerald-900 hover:border-emerald-400"
                          : "border-rose-200 bg-rose-50 text-rose-800 hover:border-rose-300"
                  } disabled:cursor-not-allowed`}
                >
                  <span className="block text-[11px] font-semibold uppercase">
                    {WEEKDAY_SHORT[weekdayOfKey(key)]}
                  </span>
                  <span className="block text-lg font-bold leading-tight">{d}</span>
                  <span className="block text-[11px]">
                    {new Date(Date.UTC(2000, m - 1, 1)).toLocaleDateString("en-IN", { month: "short", timeZone: "UTC" })}
                  </span>
                  <span className="mt-0.5 block text-[10px] font-medium">
                    {closed ? "Closed" : open > 0 ? `${open} open` : "Full"}
                  </span>
                </button>
              );
            })}
          </div>

          <span className={`${labelCls} mt-4`}>Duration</span>
          <div className="flex flex-wrap gap-2">
            {settings.durations.map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => {
                  setDuration(d);
                  setSlotStart(null);
                }}
                className={`rounded-full border px-4 py-1.5 text-sm font-semibold transition ${
                  duration === d
                    ? "border-aviation bg-aviation text-white"
                    : "border-surface-border bg-white text-aviation-900 hover:bg-surface-muted"
                }`}
              >
                {d} minutes
              </button>
            ))}
          </div>

          <span className={`${labelCls} mt-5`}>
            Slots — {fmtDateIST(`${dateKey}T12:00:00+05:30`)}
          </span>
          {slots.length === 0 ? (
            <p className="rounded-xl bg-surface-muted p-4 text-sm text-ink-muted">
              Closed on this day. Please pick another date.
            </p>
          ) : (
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {slots.map((slot) => {
                const available = slot.status === "available";
                const active = slot.startISO === slotStart;
                return (
                  <button
                    key={slot.startISO}
                    type="button"
                    disabled={!available}
                    onClick={() => setSlotStart(slot.startISO)}
                    className={`rounded-xl border px-3 py-2.5 text-left text-sm transition ${
                      active
                        ? "border-aviation bg-aviation text-white"
                        : available
                          ? "border-emerald-200 bg-emerald-50 hover:border-emerald-400"
                          : "border-gray-200 bg-gray-50 text-gray-400"
                    } disabled:cursor-not-allowed`}
                  >
                    <span className="block font-semibold">{slot.label} IST</span>
                    <span className={`block text-xs ${active ? "text-aviation-100" : ""}`}>
                      {slot.status === "available"
                        ? "Available"
                        : slot.status === "booked"
                          ? "Booked"
                          : slot.status === "blocked"
                            ? "Unavailable"
                            : "Too soon to book"}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          <div className="mt-6 rounded-xl border border-surface-border bg-surface-muted/60 p-4">
            <CapacityBar capacity={capacity} compact />
            <p className="mt-3 text-sm text-ink-secondary">
              Estimated usage for this {duration}-minute {category?.name ?? ""} session:{" "}
              <span className="font-bold text-aviation-950">~{estimate} units</span> · remaining after
              booking:{" "}
              <span className={`font-bold ${insufficient ? "text-rose-700" : "text-aviation-950"}`}>
                {remainingAfter} units
              </span>
            </p>
            {insufficient ? (
              <p className="mt-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
                Not enough Claude capacity left in the current weekly allowance for this session. Try a
                shorter duration, or book after the allowance resets
                {capacity.next_reset_at ? ` (${fmtDateIST(capacity.next_reset_at)})` : ""}.
              </p>
            ) : null}
          </div>
        </Card>
      ) : null}

      {step === 3 ? (
        <Card>
          <h2 className="text-lg font-bold text-aviation-950">Review your booking</h2>
          <dl className="mt-4 space-y-2.5 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-ink-muted">Category</dt>
              <dd className="font-medium text-aviation-950">{category?.name ?? "—"}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-ink-muted">Project</dt>
              <dd className="font-medium text-aviation-950">
                {selectedProject ? `${selectedProject.title} (existing)` : title.trim() || "—"}
              </dd>
            </div>
            {description.trim() ? (
              <div>
                <dt className="text-ink-muted">Description</dt>
                <dd className="mt-0.5 whitespace-pre-wrap text-ink-secondary">{description.trim()}</dd>
              </div>
            ) : null}
            {requirements.trim() ? (
              <div>
                <dt className="text-ink-muted">Requirements</dt>
                <dd className="mt-0.5 whitespace-pre-wrap text-ink-secondary">{requirements.trim()}</dd>
              </div>
            ) : null}
            <div className="flex justify-between gap-4">
              <dt className="text-ink-muted">Files to upload</dt>
              <dd className="font-medium text-aviation-950">
                {files.length ? files.map((f) => f.name).join(", ") : "None"}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-ink-muted">When</dt>
              <dd className="font-medium text-aviation-950">
                {selectedSlot ? fmtDateTimeIST(selectedSlot.startISO) : "No slot selected"}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-ink-muted">Duration</dt>
              <dd className="font-medium text-aviation-950">{duration} minutes</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-ink-muted">Estimated usage</dt>
              <dd className="font-medium text-aviation-950">~{estimate} units</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-ink-muted">Capacity remaining after</dt>
              <dd className={`font-medium ${insufficient ? "text-rose-700" : "text-aviation-950"}`}>
                {remainingAfter} of {capacity.total_capacity} units
              </dd>
            </div>
          </dl>
          {insufficient ? (
            <p className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
              This session needs ~{estimate} units but only {capacity.available_capacity} remain in the
              current weekly Claude allowance, so it cannot be confirmed yet. Go back and choose a shorter
              duration, or wait for the allowance to reset.
            </p>
          ) : null}
          <p className="mt-4 text-xs text-ink-muted">
            Cancellation and rescheduling are available from My Bookings, subject to the{" "}
            {settings.cancel_cutoff_hours}-hour cutoff policy.
          </p>
        </Card>
      ) : null}

      <div className="mt-5 flex items-center justify-between gap-3">
        <button
          type="button"
          disabled={step === 0 || busy}
          onClick={() => {
            setError(null);
            setStep((v) => Math.max(0, v - 1));
          }}
          className={btnSecondary}
        >
          <ArrowLeft className="h-4 w-4" /> Back
        </button>
        {step < STEPS.length - 1 ? (
          <button type="button" onClick={next} className={btnPrimary}>
            Continue <ArrowRight className="h-4 w-4" />
          </button>
        ) : (
          <button
            type="button"
            disabled={busy || insufficient || !selectedSlot}
            onClick={confirm}
            className={btnPrimary}
          >
            <CalendarCheck className="h-4 w-4" />
            {busy ? "Confirming…" : "Confirm Booking"}
          </button>
        )}
      </div>
      <p className="mt-3 text-right text-xs text-ink-muted">
        Need a different time?{" "}
        <Link href="/workspace/availability" className="font-semibold text-aviation-800 hover:underline">
          Check availability
        </Link>
      </p>
    </div>
  );
}
