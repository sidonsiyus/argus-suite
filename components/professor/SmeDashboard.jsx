"use client";
/*
 * SME Dashboard — Propulsion teacher dashboard merged into the instructor
 * console (2026-12-18, Sid: "add propulsion teacher dashboard here, just
 * name it as SME dashboard"). Reuses app/propulsion/teacher/dashboard.js
 * in embedded mode: same prop_dashboard() RPC + analytics, ERP maroon+gold
 * styling that follows console light/dark variables. Standalone
 * /propulsion/teacher route unchanged.
 */
import TeacherDashboard from "@/app/propulsion/teacher/dashboard";

export default function SmeDashboard({ session }) {
  return <TeacherDashboard embedded adminEmail={session?.user?.email || ""} />;
}
