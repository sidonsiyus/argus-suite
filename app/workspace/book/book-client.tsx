"use client";
// Guest booking form: name + email only, no account. Submits to
// /api/workspace/guest-booking, which reserves the slot and emails a
// confirmation with a private manage link.
import { useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  addDaysKey,
  estimateUsage,
  usagePct,
  fmtDateIST,
  fmtDateTimeIST,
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
import type { BookedRange } from "@/lib/workspace/format";
import { CapacityBar, Card, btnPrimary, btnSecondary, inputCls, labelCls } from "@/components/workspace/ui";

const WEEKDAY_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

interface Confirmation {
  bookingCode: string;
  emailSent: boolean;
  manageUrl: string;
  startsAt: string;
  duration: number;
  categoryName: string;
}

export default function GuestBookClient({
  settings,
  categories,
  capacity,
  bookedRanges,
  blockedPeriods,
  overrides,
  initialCategorySlug,
  initialDate,
}: {
  settings: CwSettings;
  categories: CwCategory[];
  capacity: CwCapacity;
  bookedRanges: BookedRange[];
  blockedPeriods: CwBlockedPeriod[];
  overrides: CwAvailabilityOverride[];
  initialCategorySlug: string | null;
  initialDate: string | null;
}) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [categoryId, setCategoryId] = useState<string>(
    categories.find((c) => c.slug === initialCategorySlug)?.id ?? categories[0]?.id ?? ""
  );
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");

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

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (name.trim().length < 2) return setError("Please enter your name.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()))
      return setError("Please enter a valid email address — your confirmation goes there.");
    if (!category) return setError("Choose a work category.");
    if (title.trim().length < 3) return setError("Give your work a short title.");
    if (!selectedSlot) return setError("Pick an available time slot.");
    if (insufficient)
      return setError(
        `This session needs ~${usagePct(estimate, capacity.total_capacity)} of the weekly allowance, but only ${usagePct(capacity.available_capacity, capacity.total_capacity)} remains. Try a shorter session or book after the allowance resets.`
      );
    setBusy(true);
    try {
      const res = await fetch("/api/workspace/guest-booking", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim() || null,
          category_id: category.id,
          title: title.trim(),
          description: description.trim() || null,
          starts_at: selectedSlot.startISO,
          duration_minutes: duration,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) {
        setError(data?.error || "Booking failed. Please try again.");
        return;
      }
      setConfirmation({
        bookingCode: data.booking_code,
        emailSent: Boolean(data.email_sent),
        manageUrl: data.manage_url,
        startsAt: data.starts_at,
        duration: data.duration_minutes,
        categoryName: data.category_name,
      });
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  if (confirmation) {
    return (
      <Card className="mx-auto max-w-2xl text-center">
        <h2 className="mt-2 text-xl font-bold tracking-tight text-white">Session booked</h2>
        <p className="mt-1 text-sm text-slate-400">
          Booking code{" "}
          <span className="font-mono font-semibold text-white">{confirmation.bookingCode}</span>
        </p>
        <dl className="mx-auto mt-4 max-w-md space-y-2 text-left text-sm">
          <div className="flex justify-between gap-3">
            <dt className="text-slate-400">Work</dt>
            <dd className="font-medium text-white">{title.trim()} ({confirmation.categoryName})</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-slate-400">When</dt>
            <dd className="font-medium text-white">{fmtDateTimeIST(confirmation.startsAt)}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-slate-400">Duration</dt>
            <dd className="font-medium text-white">{confirmation.duration} minutes</dd>
          </div>
        </dl>
        <p className="mx-auto mt-4 max-w-md text-sm text-slate-300">
          {confirmation.emailSent ? (
            <>Confirmation email sent to <strong>{email.trim()}</strong> with a link to view or cancel this booking.</>
          ) : (
            <>We could not send the confirmation email just now. Save your booking code and this private manage link:</>
          )}
        </p>
        <p className="mt-2 break-all text-xs">
          <a href={confirmation.manageUrl} className="font-medium text-argus-300 hover:underline">
            {confirmation.manageUrl}
          </a>
        </p>
        <div className="mt-4">
          <Link href="/workspace" className={btnSecondary}>Back to Argus Workspace</Link>
        </div>
      </Card>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate>
      {error ? (
        <p role="alert" className="mb-4 rounded-xl border border-rose-400/30 bg-rose-400/10 px-4 py-3 text-sm text-rose-300">
          {error}
        </p>
      ) : null}

      <Card>
        <h2 className="flex items-center gap-2.5 text-base font-semibold text-white"><span className="flex h-6 w-6 items-center justify-center rounded-full bg-argus-600 text-xs font-bold text-white">1</span>Your details</h2>
        <p className="mt-1.5 text-sm text-slate-400">No account needed. We email your confirmation and a link to manage the booking.</p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="name" className={labelCls}>Name *</label>
            <input id="name" value={name} onChange={(e) => setName(e.target.value)} className={inputCls} autoComplete="name" maxLength={120} />
          </div>
          <div>
            <label htmlFor="email" className={labelCls}>Email *</label>
            <input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls} autoComplete="email" placeholder="you@example.com" />
          </div>
          <div>
            <label htmlFor="phone" className={labelCls}>Phone (optional)</label>
            <input id="phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className={inputCls} autoComplete="tel" maxLength={32} />
          </div>
        </div>
      </Card>

      <Card className="mt-4">
        <h2 className="flex items-center gap-2.5 text-base font-semibold text-white"><span className="flex h-6 w-6 items-center justify-center rounded-full bg-argus-600 text-xs font-bold text-white">2</span>The work</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategoryId(cat.id)}
              className={`block w-full rounded-xl border px-4 py-3 text-left transition ${cat.id === categoryId ? "border-argus-400 bg-argus-500/10 shadow-[0_0_22px_rgba(37,99,235,0.28)] ring-1 ring-argus-400/50" : "border-white/10 bg-white/[0.04] hover:border-argus-400/40 hover:bg-white/[0.05]"}`}
            >
              <span className="text-sm font-semibold text-white">{cat.name}</span>
              {cat.description ? <span className="mt-0.5 block text-[13px] leading-relaxed text-slate-400">{cat.description}</span> : null}
            </button>
          ))}
        </div>
        <div className="mt-4 space-y-4">
          <div>
            <label htmlFor="title" className={labelCls}>Title *</label>
            <input id="title" value={title} onChange={(e) => setTitle(e.target.value)} className={inputCls} placeholder="e.g. Chapter 4 — Thermodynamics notes" maxLength={200} />
          </div>
          <div>
            <label htmlFor="description" className={labelCls}>What needs to be done?</label>
            <textarea id="description" value={description} onChange={(e) => setDescription(e.target.value)} className={inputCls} rows={4} placeholder="Subject, deadline, format, must-include points…" maxLength={5000} />
          </div>
        </div>
      </Card>

      <Card className="mt-4">
        <h2 className="flex items-center gap-2.5 text-base font-semibold text-white"><span className="flex h-6 w-6 items-center justify-center rounded-full bg-argus-600 text-xs font-bold text-white">3</span>Date, duration and slot</h2>
        <p className="mt-1.5 text-sm text-slate-400">
          All times IST. Book at least {settings.min_advance_hours} hours ahead.
        </p>
        <span className={`${labelCls} mt-3`}>Date (next 30 days)</span>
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
                onClick={() => { setDateKey(key); setSlotStart(null); }}
                className={`w-[68px] shrink-0 rounded-xl border px-2 py-2.5 text-center transition ${
                  active
                    ? "border-argus-400 bg-gradient-to-b from-argus-500 to-argus-600 text-white shadow-[0_0_20px_rgba(37,99,235,0.5)]"
                    : closed
                      ? "border-white/10 bg-white/[0.03] text-slate-400"
                      : open > 0
                        ? "border-argus-400/30 bg-argus-500/10 text-white hover:border-argus-400/60"
                        : "border-rose-400/30 bg-rose-400/10 text-rose-200"
                } disabled:cursor-not-allowed`}
              >
                <span className="block text-[11px] font-semibold uppercase">{WEEKDAY_SHORT[weekdayOfKey(key)]}</span>
                <span className="block text-sm font-semibold leading-tight">{d}</span>
                <span className="block text-[11px]">
                  {new Date(Date.UTC(2000, m - 1, 1)).toLocaleDateString("en-IN", { month: "short", timeZone: "UTC" })}
                </span>
                <span className="mt-0.5 block text-[10px] font-medium">{closed ? "Closed" : open > 0 ? `${open} open` : "Full"}</span>
              </button>
            );
          })}
        </div>

        <span className={`${labelCls} mt-3`}>Duration</span>
        <div className="flex flex-wrap gap-2">
          {settings.durations.map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => { setDuration(d); setSlotStart(null); }}
              className={`rounded-full border px-4 py-1.5 text-sm font-medium transition ${
                duration === d ? "border-argus-400 bg-gradient-to-b from-argus-500 to-argus-600 text-white shadow-[0_0_20px_rgba(37,99,235,0.5)]" : "border-white/15 bg-white/[0.04] text-white hover:border-argus-400/50 hover:bg-white/[0.06]"
              }`}
            >
              {d} minutes
            </button>
          ))}
        </div>

        <span className={`${labelCls} mt-3`}>Slots — {fmtDateIST(`${dateKey}T12:00:00+05:30`)}</span>
        {slots.length === 0 ? (
          <p className="rounded-xl bg-white/[0.03] p-4 text-sm text-slate-400">Closed on this day. Please pick another date.</p>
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
                  className={`rounded-xl border px-3.5 py-2.5 text-left text-sm transition ${
                    active
                      ? "border-argus-400 bg-gradient-to-b from-argus-500 to-argus-600 text-white shadow-[0_0_20px_rgba(37,99,235,0.5)]"
                      : available
                        ? "border-argus-400/30 bg-argus-500/10 text-white hover:border-argus-400/60"
                        : "border-white/10 bg-white/[0.03] text-slate-400"
                  } disabled:cursor-not-allowed`}
                >
                  <span className="block font-semibold">{slot.label} IST</span>
                  <span className="block text-xs">
                    {slot.status === "available" ? "Available" : slot.status === "booked" ? "Booked" : slot.status === "blocked" ? "Unavailable" : "Too soon to book"}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        <div className="mt-5 rounded-xl border border-argus-400/20 bg-argus-500/10 p-4">
          <CapacityBar capacity={capacity} compact />
          <p className="mt-2.5 text-sm text-slate-300">
            Estimated usage: <span className="font-semibold text-white">~{usagePct(estimate, capacity.total_capacity)}</span> of weekly allowance · remaining after booking:{" "}
            <span className={`font-semibold ${insufficient ? "text-rose-300" : "text-white"}`}>{usagePct(remainingAfter, capacity.total_capacity)}</span>
          </p>
          {insufficient ? (
            <p className="mt-1 text-[13px] text-rose-300">
              Not enough Claude capacity left for this session. Try a shorter duration, or book after the allowance resets.
            </p>
          ) : null}
        </div>
      </Card>

      <div className="mt-5 flex items-center justify-between gap-3">
        <Link href="/workspace/availability" className="text-sm font-medium text-argus-400 hover:underline">Check availability</Link>
        <button type="submit" disabled={busy || insufficient || !selectedSlot} className={btnPrimary}>
          {busy ? "Booking…" : "Confirm booking"}
        </button>
      </div>
      <p className="mt-2 text-right text-xs text-slate-400">
        Cancellation is free up to {settings.cancel_cutoff_hours} hours before the session, from the link in your confirmation email.
      </p>
    </form>
  );
}
