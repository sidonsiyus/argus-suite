// Absentee emails — categories, default wording and message-building shared by
// the Attendance tab, Reports → Absentee List and the Day-close flow.
// Pure functions: no network, no React, so all callers behave identically.

export const ABSENTEE_CATS = [
  { k: "auth", label: "Authorized" },
  { k: "unauth", label: "Unauthorized" },
  { k: "groom", label: "Grooming" },
  { k: "susp", label: "Suspended" },
];
export const DEFAULT_ABSENTEE_CATS = { auth: true, unauth: true, groom: false, susp: false };

export const ABSENTEE_STATUS_WORD = { auth: "Authorized (informed)", unauth: "Unauthorized", groom: "Grooming", susp: "Suspended" };
export const ABSENTEE_DEFAULT_SUBJECT = "Attendance Notice — {date}";
export const ABSENTEE_DEFAULT_BODY = `Dear {name},

Our records show that you were marked absent ({status}) on {date}{reasonClause}.{attendanceClause}

If you believe this is an error, please contact your class in-charge at the earliest. Kindly ensure your attendance is regularised.

Regards,
{incharge}
{institution}`;

// Replace {placeholders}; unknown ones are left as-is so typos are visible.
export function fillTemplate(tpl, ctx) {
  return String(tpl).replace(/\{(\w+)\}/g, (_, k) => (k in ctx ? ctx[k] : `{${k}}`));
}

// Students marked with one of the chosen categories.
// recs: { student_id: { cat, reason, parent, emailedAt, emailRecipient } }
// semPct: { student_id: number|null } (optional)
export function absenteeRecipients({ roster, recs, cats, semPct = {} }) {
  const out = [];
  (roster || []).forEach((r) => {
    const cat = recs?.[r.id]?.cat;
    if (!cat || !cats?.[cat]) return;
    out.push({
      id: r.id, name: r.full_name, regNo: r.reg_no || "", sno: r.sno ?? null, cat,
      email: String(r.email || "").trim(),
      parentEmail: String(r.parent_email || "").trim(),
      status: ABSENTEE_STATUS_WORD[cat] || "Absent",
      reason: recs[r.id]?.reason || "",
      semPct: semPct?.[r.id] ?? null,
      emailedAt: recs[r.id]?.emailedAt || null,
      emailRecipient: recs[r.id]?.emailRecipient || "",
    });
  });
  return out;
}

export function buildAbsenteeEmail(r, { subjectTpl = ABSENTEE_DEFAULT_SUBJECT, bodyTpl = ABSENTEE_DEFAULT_BODY, dateLabel = "", form = {}, recipientType = "student" } = {}) {
  const pct = r.semPct == null ? "" : `${r.semPct}%`;
  const ctx = {
    name: r.name, regNo: r.regNo || "", status: r.status, date: dateLabel,
    reason: r.reason || "",
    reasonClause: r.reason ? ` for the reason: ${r.reason}` : "",
    semPct: pct,
    attendanceClause: pct ? ` Your semester attendance currently stands at ${pct}.` : "",
    incharge: form?.incharge || "Class In-charge",
    institution: form?.institution || "",
  };
  return {
    studentId: r.id,
    recipientType,
    cat: r.cat,
    reason: r.reason || "",
    to: recipientType === "parent" ? r.parentEmail : r.email,
    subject: fillTemplate(subjectTpl, ctx).trim() || "Attendance Notice",
    text: fillTemplate(bodyTpl, ctx),
  };
}

// Build send items for the selected recipients.
// recipientMode: "student" | "parent" | "both"
// selectedIds: optional Set/array of student ids to include (default: all).
// Returns items (with address) + missing (selected but no address for mode).
export function buildAbsenteeItems({ roster, recs, cats, dateLabel, form, subjectTpl, bodyTpl, semPct, recipientMode = "student", selectedIds = null }) {
  const recipients = absenteeRecipients({ roster, recs, cats, semPct });
  const sel = selectedIds == null ? null : new Set(selectedIds);
  const chosen = sel ? recipients.filter((r) => sel.has(r.id)) : recipients;
  const types = recipientMode === "both" ? ["student", "parent"] : [recipientMode];
  const items = [];
  const missing = [];
  chosen.forEach((r) => {
    let anyAddress = false;
    types.forEach((t) => {
      const addr = t === "parent" ? r.parentEmail : r.email;
      if (addr) {
        anyAddress = true;
        items.push(buildAbsenteeEmail(r, { subjectTpl, bodyTpl, dateLabel, form, recipientType: t }));
      }
    });
    if (!anyAddress) missing.push(r);
  });
  const withEmail = chosen.filter((r) => !missing.includes(r));
  return { recipients, chosen, withEmail, missing, items };
}
