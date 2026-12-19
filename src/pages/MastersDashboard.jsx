import React from "react";
import { ArrowRight, FileText, HeartHandshake, PackageSearch, ReceiptText, UsersRound } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const masters = [
  { title: "Farmer ID Master", description: "Manage farmer identity, contact, address, and tax details.", to: "/farmers", icon: UsersRound },
  { title: "Relation Master", description: "Manage the family relation options used for additional contacts.", to: "/masters/relations", icon: HeartHandshake },
  { title: "Product Master", description: "Maintain products, pricing, and usage information.", to: "/products", icon: PackageSearch },
  { title: "Quotation Master", description: "Review and manage farmer quotations and quotation records.", to: "/quotation/master", icon: FileText },
  { title: "Proforma Invoice Master", description: "View combined proforma invoices.", to: "/proforma-invoices", icon: ReceiptText },
];

const MastersDashboard = () => {
  const { auth } = useAuth();
  const isAdmin = auth.user?.role === "admin";
  const canAccessFarmerMaster = isAdmin || auth.user?.canCreateFarmerId || auth.user?.canDeleteFarmerId;
  const canViewProforma = isAdmin || auth.user?.canCreateQuotation || auth.user?.canViewProformaInvoices;
  const visibleMasters = masters.filter((master) => {
    if (master.title === "Farmer ID Master") return canAccessFarmerMaster;
    if (master.title === "Proforma Invoice Master") return canViewProforma;
    return isAdmin;
  });

  return (
  <main className="min-h-[calc(100vh-80px)] bg-[#f7fbf8] px-4 py-10 sm:px-6 lg:px-8">
    <div className="mx-auto w-full max-w-6xl">
      <div className="mb-8">
        <p className="text-sm font-black uppercase tracking-wide text-green-700">Administration</p>
        <h1 className="mt-2 text-3xl font-black text-slate-950 sm:text-4xl">Masters Dashboard</h1>
        <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-600 sm:text-base">{isAdmin ? "Open and manage all master records from one place." : "Open the master records available to your account."}</p>
      </div>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {visibleMasters.map(({ title, description, to, icon: Icon }) => (
          <Link key={title} to={to} className="group rounded-2xl border border-green-900/10 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:border-green-300 hover:shadow-xl">
            <span className="grid h-12 w-12 place-items-center rounded-xl bg-green-50 text-green-700"><Icon size={24} /></span>
            <h2 className="mt-5 text-xl font-black text-slate-900">{title}</h2>
            <p className="mt-2 min-h-[56px] text-sm leading-7 text-slate-600">{description}</p>
            <span className="mt-5 inline-flex items-center gap-2 text-sm font-black text-green-700">Open master <ArrowRight size={16} className="transition group-hover:translate-x-1" /></span>
          </Link>
        ))}
      </div>
    </div>
  </main>
  );
};

export default MastersDashboard;
