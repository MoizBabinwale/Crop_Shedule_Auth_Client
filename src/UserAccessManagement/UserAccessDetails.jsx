import React, { useEffect, useMemo, useState } from "react";
import { ArrowLeft, Save, UserRound } from "lucide-react";
import UserPermissionGroups from "./UserPermissionGroups";

const permissionKeys = ["canSeeSchedule", "canCreateCrop", "canCreateFarmerId", "canDeleteFarmerId", "canEditSchedule", "canRemoveSchedule", "canAccessQuotationCalendar", "canCreateQuotation", "canActiveQuotation", "canDeleteQuotation", "canViewProformaInvoices"];

const toDraft = (user) => ({
  role: user.role || "user",
  status: user.isActive === false ? "disabled" : user.approved ? "approved" : "pending",
  viewAccess: user.viewAccess || "none",
  ...Object.fromEntries(permissionKeys.map((key) => [key, Boolean(user[key])])),
});

export default function UserAccessDetails({ user, saving, onBack, onSave }) {
  const [draft, setDraft] = useState(() => toDraft(user));
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    setDraft(toDraft(user));
    setDirty(false);
  }, [user]);

  const enabledCount = useMemo(() => permissionKeys.filter((key) => draft[key]).length, [draft]);
  const change = (key, value) => {
    setDraft((current) => ({ ...current, [key]: value }));
    setDirty(true);
  };

  const handleBack = () => {
    if (dirty && !window.confirm("You have unsaved access changes. Leave without saving?")) return;
    onBack();
  };

  const handleSave = () => {
    if (!window.confirm(`Save access changes for ${user.name}?`)) return;
    onSave({
      role: draft.role,
      viewAccess: draft.viewAccess,
      status: draft.status === "disabled" ? undefined : draft.status,
      approved: draft.status === "approved",
      isActive: draft.status !== "disabled",
      ...Object.fromEntries(permissionKeys.map((key) => [key, draft[key]])),
    });
  };

  return (
    <main className="min-h-[calc(100vh-80px)] bg-[#f7fbf8] px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <button type="button" onClick={handleBack} className="mb-5 inline-flex items-center gap-2 text-sm font-bold text-green-700 hover:text-green-900"><ArrowLeft size={17} /> Back to users</button>
        <div className="mb-6 rounded-2xl border border-green-900/10 bg-white p-5 shadow-sm sm:p-7">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-green-100 text-xl font-black text-green-800"><UserRound size={25} /></span>
              <div><p className="text-xs font-black uppercase tracking-wide text-green-700">Manage access</p><h1 className="mt-1 text-2xl font-black text-slate-950">{user.name}</h1><p className="mt-1 text-sm text-slate-500">{user.email} · {user.number || "No mobile number"}</p></div>
            </div>
            <div className="rounded-xl bg-green-50 px-4 py-3 text-sm font-bold text-green-800">{enabledCount} permissions enabled</div>
          </div>
          <div className="mt-6 grid gap-4 border-t border-slate-100 pt-5 sm:grid-cols-3">
            <label className="text-xs font-black uppercase tracking-wide text-slate-500">Role<select value={draft.role} onChange={(event) => change("role", event.target.value)} className="mt-2 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-bold normal-case text-slate-800"><option value="user">User</option><option value="subadmin">Sub Admin</option><option value="admin">Admin</option></select></label>
            <label className="text-xs font-black uppercase tracking-wide text-slate-500">Account status<select value={draft.status} onChange={(event) => change("status", event.target.value)} className="mt-2 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-bold normal-case text-slate-800"><option value="approved">Approved &amp; Active</option><option value="pending">Pending</option><option value="disabled">Disabled</option></select></label>
            <div className="text-xs font-black uppercase tracking-wide text-slate-500">Location<p className="mt-2 text-sm font-bold normal-case text-slate-700">{[user.place, user.tahsil, user.district, user.state].filter(Boolean).join(", ") || "Not provided"}</p></div>
          </div>
        </div>
        <UserPermissionGroups values={draft} onChange={change} />
        <div className="sticky bottom-4 mt-6 flex justify-end rounded-2xl border border-slate-200 bg-white/95 p-3 shadow-xl backdrop-blur">
          <button type="button" disabled={saving || !dirty} onClick={handleSave} className="inline-flex items-center gap-2 rounded-lg bg-green-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-50"><Save size={17} />{saving ? "Saving..." : "Save access changes"}</button>
        </div>
      </div>
    </main>
  );
}

