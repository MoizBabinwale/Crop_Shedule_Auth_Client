import React, { useCallback, useEffect, useState } from "react";
import { FilePlus2, Search, Trash2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { deleteProformaInvoice, getCombinedProformaInvoices } from "../api/api";
import Loading from "../components/Loading";
import ConfirmDialog from "../components/ConfirmDialog";
import { useAuth } from "../context/AuthContext";

const money = (value) => `₹${(Number(value) || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export default function CombinedProformaDashboard() {
  const navigate = useNavigate();
  const { auth } = useAuth();
  const canCreateProforma = auth.user?.role === "admin" || !!auth.user?.canCreateQuotation;
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [deletingId, setDeletingId] = useState("");
  const [invoiceToDelete, setInvoiceToDelete] = useState(null);

  const loadInvoices = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getCombinedProformaInvoices({ page, pageSize: 25, search });
      setInvoices(data.invoices || []);
      setTotal(data.total || 0);
      setTotalPages(data.totalPages || 1);
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not load combined proforma invoices");
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => {
    const timeout = window.setTimeout(loadInvoices, 250);
    return () => window.clearTimeout(timeout);
  }, [loadInvoices]);

  const handleDelete = (invoice) => setInvoiceToDelete(invoice);

  const confirmDelete = async () => {
    const invoice = invoiceToDelete;
    if (!invoice) return;
    setInvoiceToDelete(null);
    setDeletingId(invoice._id);
    try {
      await deleteProformaInvoice(invoice._id);
      toast.success("Proforma invoice deleted");
      if (invoices.length === 1 && page > 1) setPage((current) => current - 1);
      else await loadInvoices();
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not delete proforma invoice");
    } finally {
      setDeletingId("");
    }
  };

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-bold text-green-700">Billing dashboard</p>
          <h1 className="mt-1 text-3xl font-black text-slate-950">Proforma Invoices</h1>
        </div>
        {canCreateProforma && (
          <button type="button" onClick={() => navigate("/proforma-invoice/create")} className="inline-flex items-center justify-center gap-2 rounded-lg bg-green-800 px-4 py-2.5 text-sm font-bold text-white hover:bg-green-900">
            <FilePlus2 size={18} /> Create invoice
          </button>
        )}
      </div>

      <section className="mb-5 flex items-center gap-3 rounded-lg border border-slate-200 bg-white p-4">
        <label className="relative block w-full max-w-md">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Search farmer, crop, or plot" className="w-full rounded-md border border-slate-300 py-2 pl-9 pr-3 text-sm" />
        </label>
      </section>

      <section className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
        {loading ? <div className="p-8"><Loading /></div> : invoices.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-500">No proforma invoices found.</p>
        ) : (
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-600">
              <tr>
                <th className="px-4 py-3">Invoice</th>
                <th className="px-4 py-3">Farmer</th>
                <th className="px-4 py-3">Plots</th>
                <th className="px-4 py-3">Invoice date</th>
                <th className="px-4 py-3 text-right">Total amount</th>
                <th className="px-4 py-3 text-right">Balance due</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {invoices.map((invoice) => (
                <tr key={invoice._id}>
                  <td className="px-4 py-3 font-semibold text-slate-900">{invoice.invoiceNumber || String(invoice._id).slice(-8).toUpperCase()}</td>
                  <td className="px-4 py-3"><p className="font-medium">{invoice.farmerInfo?.name || "-"}</p><p className="text-xs text-slate-500">{invoice.farmerInfo?.number || ""}</p></td>
                  <td className="px-4 py-3">{invoice.plots?.length || (invoice.plotName ? 1 : "—")}</td>
                  <td className="px-4 py-3">{invoice.invoiceDate ? new Date(invoice.invoiceDate).toLocaleDateString("en-GB") : "-"}</td>
                  <td className="px-4 py-3 text-right font-semibold">{money(invoice.totals?.grandTotal)}</td>
                  <td className="px-4 py-3 text-right">{money(invoice.totals?.balanceDue)}</td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex justify-end gap-3">
                      <button type="button" onClick={() => navigate(`/proforma-invoice/${invoice._id}`)} className="font-bold text-green-700 hover:text-green-900">View</button>
                      {canCreateProforma && (
                        <button type="button" disabled={deletingId === invoice._id} onClick={() => handleDelete(invoice)} className="inline-flex items-center gap-1 font-bold text-red-600 hover:text-red-800 disabled:cursor-not-allowed disabled:opacity-50" aria-label={`Delete invoice ${invoice._id}`}>
                          <Trash2 size={15} /> {deletingId === invoice._id ? "Deleting…" : "Delete"}
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      {totalPages > 1 && (
        <div className="mt-5 flex items-center justify-end gap-3 text-sm">
          <span className="mr-auto text-slate-500">{total} invoice{total === 1 ? "" : "s"}</span>
          <button type="button" disabled={page <= 1} onClick={() => setPage((current) => Math.max(1, current - 1))} className="rounded-md border px-3 py-2 disabled:opacity-40">Previous</button>
          <span>Page {page} of {totalPages}</span>
          <button type="button" disabled={page >= totalPages} onClick={() => setPage((current) => Math.min(totalPages, current + 1))} className="rounded-md border px-3 py-2 disabled:opacity-40">Next</button>
        </div>
      )}

      <ConfirmDialog
        isOpen={!!invoiceToDelete}
        title="Delete Proforma Invoice"
        message={`Do you really want to delete invoice "${invoiceToDelete?.invoiceNumber || String(invoiceToDelete?._id || "").slice(-8).toUpperCase()}"?`}
        confirmText="Yes, Delete"
        cancelText="Cancel"
        onConfirm={confirmDelete}
        onCancel={() => setInvoiceToDelete(null)}
      />
    </main>
  );
}
