import React, { useCallback, useEffect, useState } from "react";
import { Info, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import { toast } from "react-toastify";
import { addFarmer, deleteFarmer, getFarmers, getRelations, updateFarmer } from "../api/api";
import Loading from "../components/Loading";
import ConfirmDialog from "../components/ConfirmDialog";
import { useAuth } from "../context/AuthContext";

const emptyFarmer = {
  name: "",
  number: "",
  email: "",
  village: "",
  tahsil: "",
  district: "",
  state: "",
  aadhaarCardNumber: "",
  additionalContactNumber: "",
  additionalContactName: "",
  additionalContactRelation: "",
  pincode: "",
  panNumber: "",
};

const FarmerMaster = () => {
  const { auth } = useAuth();
  const isAdmin = auth.user?.role === "admin";
  const canCreateFarmerId = isAdmin || auth.user?.canCreateFarmerId;
  const canDeleteFarmerId = isAdmin || auth.user?.canDeleteFarmerId;
  const showActionsColumn = isAdmin || canDeleteFarmerId;
  const [farmers, setFarmers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyFarmer);
  const [relations, setRelations] = useState([]);
  const [farmerToDelete, setFarmerToDelete] = useState(null);
  const [farmerDetails, setFarmerDetails] = useState(null);

  const loadFarmers = useCallback(async () => {
    try {
      setLoading(true);
      const data = await getFarmers({ page, pageSize: 25, search });
      setFarmers(data.farmers || data);
      setTotal(data.total || data.length || 0);
      setTotalPages(data.totalPages || 1);
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not load farmer records");
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => {
    const timeout = window.setTimeout(loadFarmers, 250);
    return () => window.clearTimeout(timeout);
  }, [loadFarmers]);

  useEffect(() => {
    getRelations().then(setRelations).catch((error) => toast.error(error.response?.data?.message || "Could not load relation options"));
  }, []);

  const openNewFarmer = () => {
    setEditingId(null);
    setForm(emptyFarmer);
    setModalOpen(true);
  };

  const openEditFarmer = (farmer) => {
    setEditingId(farmer._id);
    setForm({
      name: farmer.name || "",
      number: farmer.number || "",
      email: farmer.email || "",
      village: farmer.village || "",
      tahsil: farmer.tahsil || "",
      district: farmer.district || "",
      state: farmer.state || "",
      aadhaarCardNumber: farmer.aadhaarCardNumber || "",
      additionalContactNumber: farmer.additionalContactNumber || "",
      additionalContactName: farmer.additionalContactName || "",
      additionalContactRelation: farmer.additionalContactRelation || "",
      pincode: farmer.pincode || "",
      panNumber: farmer.panNumber || "",
    });
    setModalOpen(true);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      if (editingId) {
        await updateFarmer(editingId, form);
        toast.success("Farmer details updated");
      } else {
        await addFarmer(form);
        toast.success("Farmer added to master");
      }
      setModalOpen(false);
      await loadFarmers();
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not save farmer details");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (farmer) => {
    setFarmerToDelete(farmer);
  };

  const openFarmerDetails = (farmer) => {
    setFarmerDetails(farmer);
  };

  const confirmDelete = async () => {
    if (!farmerToDelete) return;
    try {
      await deleteFarmer(farmerToDelete._id);
      setFarmers((current) => current.filter((entry) => entry._id !== farmerToDelete._id));
      toast.success("Farmer removed from master");
      setFarmerToDelete(null);
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not delete farmer");
    }
  };

  return (
    <main className="mx-auto w-full max-w-screen-2xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-bold text-green-700">शेतकरी नोंदी / FARMER RECORDS</p>
          <h1 className="mt-1 text-3xl font-black text-slate-950">Farmer ID Master</h1>
        </div>
        {canCreateFarmerId && (
          <button onClick={openNewFarmer} className="inline-flex items-center justify-center gap-2 rounded-lg bg-green-700 px-4 py-2.5 font-semibold text-white hover:bg-green-800">
            <Plus size={18} /> Add Farmer
          </button>
        )}
      </div>

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-slate-600">{total} farmer{total === 1 ? "" : "s"}</p>
        <label className="relative block w-full sm:max-w-sm">
          <Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            placeholder="Search name, mobile, village, or ID"
            className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-green-600 focus:outline-none focus:ring-2 focus:ring-green-100"
          />
        </label>
      </div>

      {loading ? (
        <Loading />
      ) : (
        <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
          <style>{`.farmer-master-table > thead > tr > *:nth-child(n+6):nth-child(-n+13), .farmer-master-table > tbody > tr > *:nth-child(n+6):nth-child(-n+13) { display: none; }`}</style>
          <table className="farmer-master-table w-full table-fixed break-words border-collapse text-left text-xs sm:text-sm">
            <thead className="break-words bg-slate-50 text-[10px] uppercase text-slate-600 sm:text-xs">
              <tr>
                <th className="px-4 py-3">शेतकरी नाव</th>
                <th className="px-4 py-3">मोबाईल नंबर</th>
                <th className="px-4 py-3">ईमेल</th>
                <th className="px-4 py-3">गाव / Village</th>
                <th className="px-4 py-3">तालुका</th>
                <th className="px-4 py-3">जिल्हा</th>
                <th className="px-4 py-3">राज्य</th>
                <th className="px-4 py-3">PIN code</th>
                <th className="px-4 py-3">Aadhaar</th>
                <th className="px-4 py-3">Additional contact</th>
                <th className="px-4 py-3">Relative name</th>
                <th className="px-4 py-3">Relation</th>
                <th className="px-4 py-3">PAN</th>
                {/* <th className="px-4 py-3">Farmer ID</th> */}
                <th className="px-4 py-3">Created By</th>
                <th className="px-4 py-3">Details</th>
                {showActionsColumn && <th className="px-4 py-3 text-right">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {farmers.map((farmer) => (
                <tr key={farmer._id} className="align-top hover:bg-green-50/40">
                  <td className="px-4 py-3 font-semibold text-slate-900">{farmer.name}</td>
                  <td className="break-all px-2 py-3 sm:px-3">{farmer.number}</td>
                  <td className="px-4 py-3">{farmer.email || "—"}</td>
                  <td className="px-4 py-3">{farmer.village || "—"}</td>
                  <td className="px-4 py-3">{farmer.tahsil || "—"}</td>
                  <td className="px-4 py-3">{farmer.district || "—"}</td>
                  <td className="px-4 py-3">{farmer.state || "—"}</td>
                  {/* <td className="break-all px-2 py-3 sm:px-3">{farmer.aadhaarCardNumber || "—"}</td> */}
                  {/* <td className="break-all px-2 py-3 sm:px-3">{farmer.additionalContactNumber || "—"}</td> */}
                  {/* <td className="px-4 py-3">{farmer.additionalContactRelation || "—"}</td> */}
                  <td className="px-4 py-3">{farmer.pincode || "—"}</td>
                  {/* <td className="px-4 py-3">{farmer.panNumber || "—"}</td> */}
                  <td className="break-all px-2 py-3 sm:px-3">{farmer.aadhaarCardNumber || "-"}</td>
                  <td className="break-all px-2 py-3 sm:px-3">{farmer.additionalContactNumber || "-"}</td>
                  <td className="px-2 py-3 sm:px-3">{farmer.additionalContactName || "-"}</td>
                  <td className="px-2 py-3 sm:px-3">{farmer.additionalContactRelation || "-"}</td>
                  <td className="px-2 py-3 sm:px-3">{farmer.panNumber || "-"}</td>
                  {/* <td className="max-w-[180px] break-all px-4 py-3 font-mono text-xs text-slate-600">{farmer._id}</td> */}
                  <td className="max-w-[180px] break-all px-4 py-3 text-xs text-slate-600">{farmer.createdByName || farmer.createdBy?.name || "—"}</td>
                  <td className="px-4 py-3">
                    <button onClick={() => openFarmerDetails(farmer)} title="View farmer details" className="inline-flex items-center gap-1.5 rounded-md border border-green-200 px-3 py-2 text-xs font-bold text-green-800 hover:bg-green-50">
                      <Info size={15} /> Details
                    </button>
                  </td>
                  {showActionsColumn && (
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-2">
                        {isAdmin && (
                          <button onClick={() => openEditFarmer(farmer)} title="Edit farmer" aria-label={`Edit ${farmer.name}`} className="rounded-md p-2 text-slate-600 hover:bg-green-100 hover:text-green-800">
                            <Pencil size={16} />
                          </button>
                        )}
                        {canDeleteFarmerId && (
                          <button onClick={() => handleDelete(farmer)} title="Delete farmer" aria-label={`Delete ${farmer.name}`} className="rounded-md p-2 text-red-600 hover:bg-red-50">
                            <Trash2 size={16} />
                          </button>
                        )}
                      </div>
                    </td>
                  )}
                </tr>
              ))}
              {farmers.length === 0 && (
                <tr>
                  <td colSpan={showActionsColumn ? 8 : 7} className="px-4 py-12 text-center text-slate-500">
                    {search ? "No matching farmers" : "No farmer records yet"}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {!loading && totalPages > 1 && (
        <div className="mt-5 flex items-center justify-end gap-3 text-sm">
          <button type="button" disabled={page <= 1} onClick={() => setPage((current) => Math.max(1, current - 1))} className="rounded-md border border-slate-300 px-3 py-2 disabled:cursor-not-allowed disabled:opacity-40">
            Previous
          </button>
          <span className="text-slate-600">Page {page} of {totalPages}</span>
          <button type="button" disabled={page >= totalPages} onClick={() => setPage((current) => Math.min(totalPages, current + 1))} className="rounded-md border border-slate-300 px-3 py-2 disabled:cursor-not-allowed disabled:opacity-40">
            Next
          </button>
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4" onMouseDown={(event) => event.target === event.currentTarget && setModalOpen(false)}>
          <section role="dialog" aria-modal="true" aria-labelledby="farmer-modal-title" className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-white p-5 shadow-2xl sm:p-7">
            <div className="mb-5 flex items-center justify-between gap-4">
              <h2 id="farmer-modal-title" className="text-xl font-bold text-slate-900">{editingId ? "Edit Farmer Details" : "Add Farmer"}</h2>
              <button onClick={() => setModalOpen(false)} aria-label="Close dialog" className="rounded-md p-2 text-slate-500 hover:bg-slate-100"><X size={18} /></button>
            </div>
            <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2">
              <label className="text-sm font-semibold text-slate-700">शेतकरी नाव / Farmer name
                <span className="text-red-600">*</span><input required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 font-normal" />
              </label>
              <label className="text-sm font-semibold text-slate-700">मोबाईल नंबर / Mobile number
                <span className="text-red-600">*</span><input required type="tel" inputMode="numeric" pattern="[0-9+() -]{10,16}" value={form.number} onChange={(event) => setForm({ ...form, number: event.target.value })} className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 font-normal" />
              </label>
              <label className="text-sm font-semibold text-slate-700">ईमेल / Email
                <input type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 font-normal" />
              </label>
              <label className="text-sm font-semibold text-slate-700">गाव / Village
                <input value={form.village} onChange={(event) => setForm({ ...form, village: event.target.value })} className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 font-normal" />
              </label>
              <label className="text-sm font-semibold text-slate-700">तालुका / Tahsil
                <input value={form.tahsil} onChange={(event) => setForm({ ...form, tahsil: event.target.value })} className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 font-normal" />
              </label>
              <label className="text-sm font-semibold text-slate-700">जिल्हा / District
                <input value={form.district} onChange={(event) => setForm({ ...form, district: event.target.value })} className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 font-normal" />
              </label>
              <label className="text-sm font-semibold text-slate-700">राज्य / State
                <input value={form.state} onChange={(event) => setForm({ ...form, state: event.target.value })} className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 font-normal" />
              </label>
              <label className="text-sm font-semibold text-slate-700">Aadhaar card number (optional)
                <input type="text" inputMode="numeric" pattern="[0-9]{12}" maxLength={12} title="Aadhaar number must contain exactly 12 digits" value={form.aadhaarCardNumber} onChange={(event) => setForm({ ...form, aadhaarCardNumber: event.target.value.replace(/\D/g, "").slice(0, 12) })} className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 font-normal" />
              </label>
              <label className="text-sm font-semibold text-slate-700">Additional contact number
                <input type="text" inputMode="numeric" pattern="[0-9]{10}" maxLength={10} title="Additional contact number must contain exactly 10 digits" value={form.additionalContactNumber} onChange={(event) => setForm({ ...form, additionalContactNumber: event.target.value.replace(/\D/g, "").slice(0, 10) })} className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 font-normal" />
              </label>
              <label className="text-sm font-semibold text-slate-700">Name of relative
                <input value={form.additionalContactName} onChange={(event) => setForm({ ...form, additionalContactName: event.target.value })} className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 font-normal" />
              </label>
              <label className="text-sm font-semibold text-slate-700">Relation with additional contact
                <select value={form.additionalContactRelation} onChange={(event) => setForm({ ...form, additionalContactRelation: event.target.value })} className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 font-normal"><option value="">Select relation</option>{relations.map((relation) => <option key={relation._id} value={relation.name}>{relation.name}</option>)}</select>
              </label>
              <label className="text-sm font-semibold text-slate-700">PIN code <span className="text-red-600">*</span>
                <input required inputMode="numeric" pattern="[0-9]{6}" maxLength={6} value={form.pincode} onChange={(event) => setForm({ ...form, pincode: event.target.value.replace(/\D/g, "").slice(0, 6) })} className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 font-normal" />
              </label>
              <label className="text-sm font-semibold text-slate-700">PAN (optional)
                <input value={form.panNumber} onChange={(event) => setForm({ ...form, panNumber: event.target.value.toUpperCase() })} className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 font-normal" />
              </label>
              <div className="flex justify-end gap-2 pt-2 sm:col-span-2">
                <button type="button" onClick={() => setModalOpen(false)} className="rounded-md border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">Cancel</button>
                <button type="submit" disabled={saving} className="rounded-md bg-green-700 px-4 py-2 text-sm font-semibold text-white hover:bg-green-800 disabled:opacity-60">{saving ? "Saving…" : editingId ? "Save changes" : "Add farmer"}</button>
              </div>
            </form>
          </section>
        </div>
      )}

      {farmerDetails && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4" onMouseDown={(event) => event.target === event.currentTarget && setFarmerDetails(null)}>
          <section role="dialog" aria-modal="true" aria-labelledby="farmer-details-title" className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-xl bg-white p-5 shadow-2xl sm:p-7">
            <div className="mb-5 flex items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <p className="text-xs font-black uppercase tracking-wide text-green-700">Farmer record</p>
                <h2 id="farmer-details-title" className="mt-1 text-xl font-bold text-slate-900">{farmerDetails.name}</h2>
              </div>
              <button onClick={() => setFarmerDetails(null)} aria-label="Close farmer details" className="rounded-md p-2 text-slate-500 hover:bg-slate-100"><X size={18} /></button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {[
                ["District", farmerDetails.district],
                ["State", farmerDetails.state],
                ["PIN code", farmerDetails.pincode],
                ["Aadhaar", farmerDetails.aadhaarCardNumber],
                ["Additional contact", farmerDetails.additionalContactNumber],
                ["Relative name", farmerDetails.additionalContactName],
                ["Relation", farmerDetails.additionalContactRelation],
                ["PAN", farmerDetails.panNumber],
              ].map(([label, value]) => (
                <div key={label} className="rounded-lg bg-slate-50 px-3 py-3">
                  <p className="text-xs font-bold uppercase tracking-wide text-slate-500">{label}</p>
                  <p className="mt-1 break-words text-sm font-semibold text-slate-900">{value || "—"}</p>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      <ConfirmDialog
        isOpen={Boolean(farmerToDelete)}
        title="Delete Farmer Record"
        message={farmerToDelete ? `Do you want to delete farmer record for ${farmerToDelete.name}?` : ""}
        confirmText="Delete"
        cancelText="Cancel"
        onConfirm={confirmDelete}
        onCancel={() => setFarmerToDelete(null)}
      />
    </main>
  );
};

export default FarmerMaster;
