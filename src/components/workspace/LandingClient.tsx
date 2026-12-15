'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  FileCheck2,
  FolderKanban,
  ShieldCheck,
  Sparkles,
  UploadCloud,
} from 'lucide-react';
import {
  CapacitySummary,
  ComputedSlot,
  DayAvailabilitySummary,
  WorkCategory,
} from '@/lib/workspace/types';
import { formatISTDate, formatTime12h } from '@/lib/workspace/time';
import { CapacityIndicator } from './CapacityIndicator';
import { InteractiveCalendar } from './InteractiveCalendar';
import { CategoryIcon } from './StatusBadge';
import { PublicHeader } from './PublicHeader';

interface LandingClientProps {
  categories: WorkCategory[];
  initialDays: DayAvailabilitySummary[];
  initialCapacity: CapacitySummary;
  initialDate: string;
  isLoggedIn: boolean;
  isAdmin: boolean;
}

const HOW_IT_WORKS = [
  {
    step: '01',
    title: 'Register & Verify',
    desc: 'Create a free client account in seconds and verify your email address before booking.',
    icon: ShieldCheck,
  },
  {
    step: '02',
    title: 'Pick Service & Upload Brief',
    desc: 'Select Coursework, Book Work, PowerPoint Presentations, or Other Work and upload reference files.',
    icon: UploadCloud,
  },
  {
    step: '03',
    title: 'Reserve Time & Capacity',
    desc: 'Choose an open IST slot and confirm live Claude capacity availability with atomic conflict protection.',
    icon: Clock,
  },
  {
    step: '04',
    title: 'Track Progress & Download',
    desc: 'Follow your project timeline, request revisions or continuation sessions, and download deliverables.',
    icon: FileCheck2,
  },
];

export function LandingClient({
  categories,
  initialDays,
  initialCapacity,
  initialDate,
  isLoggedIn,
  isAdmin,
}: LandingClientProps) {
  const [days, setDays] = useState<DayAvailabilitySummary[]>(initialDays);
  const [capacity, setCapacity] = useState<CapacitySummary>(initialCapacity);
  const [selectedDate, setSelectedDate] = useState<string>(initialDate);
  const [selectedSlot, setSelectedSlot] = useState<ComputedSlot | null>(null);

  const handleMonthChange = async (start: string, end: string) => {
    try {
      const res = await fetch(`/api/workspace/availability?start=${start}&end=${end}`);
      const data = await res.json();
      if (data.days) setDays(data.days);
      if (data.capacity) setCapacity(data.capacity);
    } catch {}
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FBFBFA]">
      <PublicHeader isLoggedIn={isLoggedIn} isAdmin={isAdmin} />

      <main className="flex-1">
        {/* Hero */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-12 pb-14 lg:pt-20 lg:pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-[#062820] text-xs font-semibold">
                <Sparkles className="w-3.5 h-3.5 text-emerald-700" />
                Dedicated Claude-Assisted Working Sessions · IST (Asia/Kolkata)
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-[#062820] leading-[1.06]">
                Your Work, Powered by Claude.
              </h1>

              <p className="text-base sm:text-lg text-stone-600 max-w-2xl leading-relaxed">
                Book dedicated working sessions for coursework, books, presentations, research and
                professional projects.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  href={isLoggedIn ? '/workspace/portal/book' : '/workspace/register'}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#062820] text-white text-sm font-semibold hover:bg-[#0A352C] transition-colors shadow-xs"
                >
                  Book a Session
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href="/workspace/availability"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-[#EAE9E4] bg-white text-[#062820] text-sm font-semibold hover:bg-[#F4F3EF] transition-colors"
                >
                  <Calendar className="w-4 h-4" />
                  View Availability
                </Link>
                <Link
                  href="#services"
                  className="inline-flex items-center gap-1.5 px-4 py-3 rounded-xl text-sm font-semibold text-stone-600 hover:text-[#062820]"
                >
                  Explore Services
                </Link>
              </div>

              {!isLoggedIn && (
                <div className="flex flex-wrap items-center gap-4 text-xs text-stone-500 pt-1">
                  <span>Already have an account?</span>
                  <Link href="/workspace/login" className="font-semibold text-[#062820] underline underline-offset-4">
                    Client Login
                  </Link>
                  <span>·</span>
                  <Link href="/workspace/register" className="font-semibold text-[#062820] underline underline-offset-4">
                    Create Free Account
                  </Link>
                </div>
              )}
            </div>

            {/* Public-safe Capacity & Quick Stats Panel */}
            <div className="lg:col-span-5 space-y-4">
              <CapacityIndicator capacity={capacity} publicSafe />

              <div className="grid grid-cols-2 gap-3">
                <div className="bg-white border border-[#EAE9E4] rounded-2xl p-4">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                    Open Slots (30d)
                  </div>
                  <div className="text-2xl font-bold text-[#062820] mt-1">
                    {days.reduce((sum, d) => sum + d.available_count, 0)}
                  </div>
                  <div className="text-[11px] text-stone-500 mt-0.5">Updated live in IST</div>
                </div>
                <div className="bg-white border border-[#EAE9E4] rounded-2xl p-4">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                    Service Tracks
                  </div>
                  <div className="text-2xl font-bold text-[#062820] mt-1">{categories.length}</div>
                  <div className="text-[11px] text-stone-500 mt-0.5">End-to-end deliverables</div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Four Primary Work Categories */}
        <section id="services" className="border-t border-[#EAE9E4] bg-white py-14">
          <div className="max-w-7xl mx-auto px-4 sm:px-6">
            <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-emerald-800">
                  Service Categories
                </div>
                <h2 className="text-2xl sm:text-3xl font-bold text-[#062820] mt-1">
                  Focused work sessions tailored to your deliverable
                </h2>
              </div>
              <Link
                href={isLoggedIn ? '/workspace/portal/book' : '/workspace/register'}
                className="text-xs font-semibold text-[#062820] inline-flex items-center gap-1 hover:underline"
              >
                Start a project <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
              {categories.map((cat) => (
                <div
                  key={cat.id}
                  className="bg-[#FBFBFA] border border-[#EAE9E4] rounded-2xl p-5 flex flex-col justify-between hover:border-[#062820]/40 transition-all"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-4">
                      <div
                        className="w-10 h-10 rounded-xl flex items-center justify-center text-white"
                        style={{ backgroundColor: cat.color || '#062820' }}
                      >
                        <CategoryIcon name={cat.icon} className="w-5 h-5" />
                      </div>
                      <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-white border border-[#EAE9E4] text-stone-600">
                        ~{cat.default_estimated_usage} units/hr
                      </span>
                    </div>

                    <h3 className="text-base font-bold text-[#062820]">{cat.name}</h3>
                    <p className="text-xs text-stone-600 mt-1.5 leading-relaxed">{cat.description}</p>

                    <ul className="mt-4 space-y-1.5">
                      {(cat.examples || []).map((ex) => (
                        <li key={ex} className="flex items-start gap-2 text-xs text-stone-700">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0 mt-0.5" />
                          <span>{ex}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <Link
                    href={
                      isLoggedIn
                        ? cat.id.startsWith('default-')
                          ? '/workspace/portal/book'
                          : `/workspace/portal/book?category=${cat.id}`
                        : '/workspace/register'
                    }
                    className="mt-5 w-full py-2.5 px-3 rounded-xl border border-[#EAE9E4] bg-white hover:bg-[#062820] hover:text-white text-xs font-semibold text-[#062820] text-center transition-colors"
                  >
                    Book {cat.name}
                  </Link>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section className="border-t border-[#EAE9E4] bg-[#FBFBFA] py-14">
          <div className="max-w-7xl mx-auto px-4 sm:px-6">
            <div className="max-w-2xl mb-8">
              <div className="text-xs font-semibold uppercase tracking-wider text-emerald-800">
                Workflow
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#062820] mt-1">
                How Claude Workspace works
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {HOW_IT_WORKS.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.step}
                    className="bg-white border border-[#EAE9E4] rounded-2xl p-5 flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-4">
                        <span className="text-xs font-mono font-bold text-stone-400">STEP {item.step}</span>
                        <div className="w-8 h-8 rounded-xl bg-[#F4F3EF] text-[#062820] flex items-center justify-center">
                          <Icon className="w-4 h-4" />
                        </div>
                      </div>
                      <h3 className="text-sm font-bold text-[#062820]">{item.title}</h3>
                      <p className="text-xs text-stone-600 mt-1.5 leading-relaxed">{item.desc}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Public Calendar Availability Preview */}
        <section className="border-t border-[#EAE9E4] bg-white py-14">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-emerald-800">
                  Live Schedule Preview
                </div>
                <h2 className="text-2xl sm:text-3xl font-bold text-[#062820] mt-1">
                  Browse availability before registering
                </h2>
                <p className="text-xs text-stone-500 mt-1">
                  Booked slots appear as &ldquo;Unavailable&rdquo; to protect client confidentiality. Sign in to confirm your reservation.
                </p>
              </div>
              <Link
                href={isLoggedIn ? '/workspace/portal/book' : '/workspace/register'}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#062820] text-white text-xs font-semibold hover:bg-[#0A352C]"
              >
                <FolderKanban className="w-4 h-4" />
                {isLoggedIn ? 'Proceed to Booking' : 'Register to Book'}
              </Link>
            </div>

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
              onMonthChange={handleMonthChange}
            />

            {selectedSlot && (
              <div className="p-4 rounded-2xl bg-[#F0F5F3] border border-[#062820]/20 flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs text-[#062820]">
                  Selected slot:{' '}
                  <strong>
                    {formatISTDate(selectedDate)} · {formatTime12h(selectedSlot.start_time)} –{' '}
                    {formatTime12h(selectedSlot.end_time)} IST
                  </strong>
                </div>
                <Link
                  href={
                    isLoggedIn
                      ? `/workspace/portal/book?date=${selectedDate}&time=${selectedSlot.start_time}`
                      : `/workspace/register`
                  }
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#062820] text-white text-xs font-semibold hover:bg-[#0A352C]"
                >
                  {isLoggedIn ? 'Book This Slot' : 'Register & Book This Slot'}
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            )}
          </div>
        </section>
      </main>

      <footer className="border-t border-[#EAE9E4] bg-[#FBFBFA] py-6 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-stone-500">
          <span>
            <strong className="text-[#062820]">Claude Workspace</strong> · Personal AI-Assisted Work &amp; Session Portal
          </span>
          <div className="flex items-center gap-4">
            <Link href="/workspace/availability" className="hover:text-[#062820]">
              Availability
            </Link>
            <Link href="/workspace/login" className="hover:text-[#062820]">
              Login
            </Link>
            <Link href="/workspace/register" className="hover:text-[#062820]">
              Register
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
