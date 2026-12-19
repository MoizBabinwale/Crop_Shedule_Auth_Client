import React from "react";
import { CheckCircle2, Clock3, ShieldCheck, Users, UserX } from "lucide-react";

const SummaryCard = ({ label, value, icon: Icon, tone }) => (
  <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
    <div className="flex items-start justify-between gap-3">
      <div>
        <p className="text-xs font-bold uppercase tracking-wide text-slate-500">{label}</p>
        <p className="mt-2 text-3xl font-black text-slate-950">{value}</p>
      </div>
      <span className={`grid h-10 w-10 place-items-center rounded-xl ${tone}`}><Icon size={20} /></span>
    </div>
  </div>
);

export default function UserAccessSummary({ users }) {
  const active = users.filter((user) => user.approved && user.isActive !== false).length;
  const pending = users.filter((user) => !user.approved && user.isActive !== false).length;
  const disabled = users.filter((user) => user.isActive === false).length;
  const subAdmins = users.filter((user) => user.role === "subadmin").length;

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
      <SummaryCard label="Total users" value={users.length} icon={Users} tone="bg-green-50 text-green-700" />
      <SummaryCard label="Active users" value={active} icon={CheckCircle2} tone="bg-emerald-50 text-emerald-700" />
      <SummaryCard label="Pending users" value={pending} icon={Clock3} tone="bg-amber-50 text-amber-700" />
      <SummaryCard label="Disabled users" value={disabled} icon={UserX} tone="bg-red-50 text-red-700" />
      <SummaryCard label="Total sub admins" value={subAdmins} icon={ShieldCheck} tone="bg-blue-50 text-blue-700" />
    </div>
  );
}

