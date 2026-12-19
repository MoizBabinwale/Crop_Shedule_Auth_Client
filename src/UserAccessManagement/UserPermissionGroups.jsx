import React from "react";
import { CalendarDays, FileText, Leaf, ShieldCheck } from "lucide-react";

export const PERMISSION_GROUPS = [
  {
    title: "Account permissions",
    icon: ShieldCheck,
    fields: [
      { key: "viewAccess", label: "User visibility", type: "select", options: [{ value: "none", label: "No user list" }, { value: "all-users", label: "Can view all users" }, { value: "subadmins", label: "Can view sub admins" }] },
    ],
  },
  {
    title: "Farmer and schedule permissions",
    icon: Leaf,
    fields: [
      { key: "canSeeSchedule", label: "Can view farmer schedules" },
      { key: "canCreateCrop", label: "Can create Schedule" },
      { key: "canCreateFarmerId", label: "Can create Farmer IDs" },
      { key: "canDeleteFarmerId", label: "Can delete Farmer IDs" },
      { key: "canEditSchedule", label: "Can generate or update schedules" },
      { key: "canRemoveSchedule", label: "Can remove schedules" },
    ],
  },
  {
    title: "Quotation permissions",
    icon: FileText,
    fields: [
      { key: "canAccessQuotationCalendar", label: "Can access quotation calendar" },
      { key: "canCreateQuotation", label: "Can create quotations" },
      { key: "canActiveQuotation", label: "Can activate / deactivate quotations" },
      { key: "canDeleteQuotation", label: "Can delete quotations" },
    ],
  },
  {
    title: "Invoice permissions",
    icon: CalendarDays,
    fields: [{ key: "canViewProformaInvoices", label: "Can view Proforma Invoices" }],
  },
];

const Toggle = ({ checked, label, onChange, disabled }) => (
  <button type="button" role="switch" aria-checked={checked} aria-label={label} disabled={disabled} onClick={() => onChange(!checked)} className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition ${checked ? "bg-green-700" : "bg-slate-300"} disabled:cursor-not-allowed disabled:opacity-50`}>
    <span className={`h-5 w-5 rounded-full bg-white shadow transition-transform ${checked ? "translate-x-5" : "translate-x-0.5"}`} />
  </button>
);

export default function UserPermissionGroups({ values, onChange, disabled = false }) {
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      {PERMISSION_GROUPS.map(({ title, icon: Icon, fields }) => (
        <section key={title} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center gap-3 border-b border-slate-100 pb-4">
            <span className="grid h-9 w-9 place-items-center rounded-lg bg-green-50 text-green-700"><Icon size={18} /></span>
            <h3 className="font-black text-slate-900">{title}</h3>
          </div>
          <div className="space-y-3">
            {fields.map((field) => (
              <div key={field.key} className="flex items-center justify-between gap-4 rounded-xl bg-slate-50 px-3 py-3">
                <span className="text-sm font-semibold text-slate-700">{field.label}</span>
                {field.type === "select" ? (
                  <select disabled={disabled} value={values[field.key] || "none"} onChange={(event) => onChange(field.key, event.target.value)} className="max-w-[190px] rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs font-bold text-slate-700">
                    {field.options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                  </select>
                ) : (
                  <Toggle checked={Boolean(values[field.key])} label={field.label} onChange={(value) => onChange(field.key, value)} disabled={disabled} />
                )}
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

