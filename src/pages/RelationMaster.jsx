import React, { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "react-toastify";
import { addRelation, deleteRelation, getRelations } from "../api/api";
import Loading from "../components/Loading";

const RelationMaster = () => {
  const [relations, setRelations] = useState([]);
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadRelations = async () => {
    try { setRelations(await getRelations()); }
    catch (error) { toast.error(error.response?.data?.message || "Could not load relations"); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadRelations(); }, []);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      const relation = await addRelation(name.trim());
      setRelations((current) => [...current, relation].sort((a, b) => a.name.localeCompare(b.name)));
      setName("");
      toast.success("Relation added");
    } catch (error) { toast.error(error.response?.data?.message || "Could not add relation"); }
    finally { setSaving(false); }
  };

  const handleDelete = async (relation) => {
    if (!window.confirm(`Delete relation “${relation.name}”?`)) return;
    try { await deleteRelation(relation._id); setRelations((current) => current.filter((item) => item._id !== relation._id)); toast.success("Relation deleted"); }
    catch (error) { toast.error(error.response?.data?.message || "Could not delete relation"); }
  };

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6"><p className="text-sm font-bold text-green-700">ADMIN MASTER DATA</p><h1 className="mt-1 text-3xl font-black text-slate-950">Relation Master</h1><p className="mt-2 text-sm text-slate-600">Maintain the relation options used in Farmer ID Master.</p></div>
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <form onSubmit={handleSubmit} className="flex flex-col gap-3 sm:flex-row">
          <input required value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. Uncle, Grandfather" className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-2.5 focus:border-green-600 focus:outline-none focus:ring-2 focus:ring-green-100" />
          <button type="submit" disabled={saving} className="inline-flex items-center justify-center gap-2 rounded-lg bg-green-700 px-5 py-2.5 font-semibold text-white hover:bg-green-800 disabled:opacity-60"><Plus size={18} /> Add relation</button>
        </form>
        {loading ? <Loading /> : <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{relations.map((relation) => <div key={relation._id} className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-4 py-3"><span className="font-medium text-slate-800">{relation.name}</span><button type="button" onClick={() => handleDelete(relation)} title={`Delete ${relation.name}`} className="rounded-md p-2 text-red-600 hover:bg-red-100"><Trash2 size={16} /></button></div>)}</div>}
      </section>
    </main>
  );
};

export default RelationMaster;
