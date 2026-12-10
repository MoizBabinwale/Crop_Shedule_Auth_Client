import React, { useEffect, useMemo, useState } from "react";
import { FilePlus2, LoaderCircle, Search } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { createCombinedProformaInvoice, createQuotationBill, getFarmerOptions, getFarmerQuotations } from "../api/api";
import Loading from "../components/Loading";

const today = () => {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
};
const money = (value) => `₹${(Number(value) || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

const CombinedProformaCreate = () => {
  const navigate = useNavigate();
  const [farmers, setFarmers] = useState([]);
  const [farmerId, setFarmerId] = useState("");
  const [quotations, setQuotations] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);
  const [bills, setBills] = useState({});
  const [yields, setYields] = useState({});
  const [demoMaterials, setDemoMaterials] = useState({});
  const [firstInstallmentPaid, setFirstInstallmentPaid] = useState(false);
  const [loadingFarmers, setLoadingFarmers] = useState(true);
  const [loadingQuotes, setLoadingQuotes] = useState(false);
  const [loadingBills, setLoadingBills] = useState(false);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [customInterval, setCustomInterval] = useState("");
  const [paymentCycle, setPaymentCycle] = useState("");
  const [form, setForm] = useState({
    invoiceDate: today(),
    paymentPlace: "",
    discountPercent: "",
    gstPercent: "",
    advancePercent: "",
    balancePaymentDate: "",
    paymentIntervalDays: "",
    installmentCount: "",
  });

  useEffect(() => {
    getFarmerOptions()
      .then(setFarmers)
      .catch((error) => toast.error(error.response?.data?.message || "Could not load Farmer Master records"))
      .finally(() => setLoadingFarmers(false));
  }, []);

  useEffect(() => {
    if (!farmerId) {
      setQuotations([]);
      setSelectedIds([]);
      setBills({});
      setYields({});
      return undefined;
    }

    let active = true;
    setLoadingQuotes(true);
    setQuotations([]);
    setSelectedIds([]);
    setBills({});
    setYields({});
    getFarmerQuotations(farmerId)
      .then((items) => { if (active) setQuotations(items); })
      .catch((error) => { if (active) toast.error(error.response?.data?.message || "Could not load this farmer's quotations"); })
      .finally(() => { if (active) setLoadingQuotes(false); });
    return () => { active = false; };
  }, [farmerId]);

  useEffect(() => {
    const pending = quotations.filter((quotation) => selectedIds.includes(quotation._id) && !bills[quotation._id]);
    if (!pending.length) return undefined;

    let active = true;
    setLoadingBills(true);
    Promise.all(pending.map(async (quotation) => {
      const result = await createQuotationBill(quotation._id, quotation.acres);
      if (!result?.bill?._id) throw new Error(`Could not load product amounts for ${quotation.cropName}`);
      return [quotation._id, result.bill];
    }))
      .then((entries) => { if (active) setBills((current) => ({ ...current, ...Object.fromEntries(entries) })); })
      .catch((error) => { if (active) toast.error(error.response?.data?.message || error.message || "Could not load quotation costs"); })
      .finally(() => { if (active) setLoadingBills(false); });
    return () => { active = false; };
  }, [quotations, selectedIds, bills]);

  const selectedQuotations = quotations.filter((quotation) => selectedIds.includes(quotation._id));
  const visibleQuotations = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return quotations;
    return quotations.filter((quotation) => `${quotation.cropName} ${quotation.acres} ${quotation._id}`.toLowerCase().includes(query));
  }, [quotations, search]);
  const totalAcres = quotations.reduce((sum, quotation) => sum + (Number(quotation.acres) || 0), 0);
  const actualAcres = selectedQuotations.reduce((sum, quotation) => sum + (Number(quotation.acres) || 0), 0);
  const totalYieldMt = selectedQuotations.reduce((sum, quotation) => {
    const entry = yields[quotation._id] || {};
    const amount = Number(entry.amount) || 0;
    return sum + (entry.unit === "quintal" ? amount / 10 : amount);
  }, 0);
  const productRows = useMemo(() => {
    const rows = new Map();
    for (const quotation of selectedQuotations) {
      for (const item of bills[quotation._id]?.items || []) {
        const name = item.name || "Product";
        const rate = Number(item.rate) || 0;
        const key = `${name}|${rate}`;
        const bottlePerml = Number(item.bottlePerml) || 0;
        const requiredBottles = bottlePerml > 0 ? Math.ceil((Number(item.totalMl) || 0) / bottlePerml) : 0;
        const row = rows.get(key) || { key, name, rate, requiredBottles: 0, originalAmount: 0, demoEligible: bottlePerml > 0 };
        row.requiredBottles += requiredBottles;
        row.originalAmount += Number(item.totalAmt) || 0;
        rows.set(key, row);
      }
    }
    return [...rows.values()].map((row) => {
      const demoMaterial = Math.min(row.requiredBottles, Math.max(0, Number(demoMaterials[row.key]) || 0));
      const billedBottles = Math.max(0, row.requiredBottles - demoMaterial);
      const totalAmount = row.demoEligible ? Math.max(0, row.originalAmount - demoMaterial * row.rate) : row.originalAmount;
      return { ...row, demoMaterial, billedBottles, totalAmount };
    });
  }, [selectedQuotations, bills, demoMaterials]);
  const subtotal = productRows.reduce((sum, item) => sum + item.totalAmount, 0);
  const discount = subtotal * Number(form.discountPercent || 0) / 100;
  const taxable = subtotal - discount;
  const gst = taxable * Number(form.gstPercent || 0) / 100;
  const total = taxable + gst;
  const advance = total * Number(form.advancePercent || 0) / 100;
  const balanceBeforeInstallments = total - advance;
  const installmentAmount = Math.round((balanceBeforeInstallments / Math.max(Number(form.installmentCount) || 1, 1) + Number.EPSILON) * 100) / 100;
  const balance = Math.max(0, balanceBeforeInstallments - (firstInstallmentPaid ? installmentAmount : 0));

  const updateForm = (field, value) => setForm((current) => ({ ...current, [field]: value }));
  const toggleQuotation = (quotation) => {
    setSelectedIds((current) => {
      if (current.includes(quotation._id)) return current.filter((id) => id !== quotation._id);
      setYields((entries) => ({ ...entries, [quotation._id]: entries[quotation._id] || { amount: "", unit: "MT" } }));
      return [...current, quotation._id];
    });
  };
  const updateYield = (id, field, value) => setYields((current) => ({ ...current, [id]: { ...current[id], [field]: value } }));

  const handleGenerate = async (event) => {
    event.preventDefault();
    if (!farmerId || !selectedIds.length) return toast.error("Select one farmer and at least one plot");
    if (selectedQuotations.some((quotation) => !bills[quotation._id] || yields[quotation._id]?.amount === "")) return toast.error("Load each quotation bill and enter its estimated yield");

    setSaving(true);
    try {
      const invoice = await createCombinedProformaInvoice({
        farmerId,
        quotationIds: selectedIds,
        plots: selectedQuotations.map((quotation) => ({
          quotationId: quotation._id,
          estimatedYield: Number(yields[quotation._id].amount),
          yieldUnit: yields[quotation._id].unit,
        })),
        demoMaterials: productRows.filter((item) => item.demoMaterial > 0).map((item) => ({ name: item.name, rate: item.rate, quantity: item.demoMaterial })),
        firstInstallmentPaid,
        ...form,
        paymentIntervalDays: Number(form.paymentIntervalDays),
        installmentCount: Number(form.installmentCount),
      });
      toast.success("Combined proforma invoice created");
      navigate(`/proforma-invoice/${invoice._id}`);
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not create combined proforma invoice");
    } finally {
      setSaving(false);
    }
  };

  if (loadingFarmers) return <div className="p-8"><Loading /></div>;

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="mb-6">
        {/* <button type="button" onClick={() => navigate(-1)} className="mb-3 inline-flex items-center gap-2 text-sm font-semibold text-green-800"><ArrowLeft size={17} /> Back</button> */}
        <h1 className="text-3xl font-black text-slate-950">Combined Proforma Invoice</h1>
      </div>
      <form onSubmit={handleGenerate} className="space-y-6">
        <section className="grid gap-4 rounded-lg border border-slate-200 bg-white p-5 sm:grid-cols-2">
          <label className="text-sm font-semibold text-slate-700">Farmer ID Master
            <select required value={farmerId} onChange={(event) => setFarmerId(event.target.value)} className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2.5 font-normal">
              <option value="">Select farmer</option>
              {farmers.map((farmer) => <option key={farmer._id} value={farmer._id}>{farmer.name}</option>)}
            </select>
          </label>
          <p className="self-end pb-2 text-sm text-slate-600">Select quotations linked to this farmer to combine their plots into one invoice.</p>
        </section>

        {farmerId && <section className="overflow-hidden rounded-lg border border-slate-200 bg-white">
          <div className="flex flex-col gap-3 border-b p-4 sm:flex-row sm:items-center sm:justify-between">
            <div><h2 className="font-bold text-slate-900">Select plots / quotations</h2><p className="text-sm text-slate-600">Product rates are taken from the saved quotation bills.</p></div>
            <label className="relative block w-full sm:max-w-xs"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search crop or quotation" className="w-full rounded-md border border-slate-300 py-2 pl-9 pr-3 text-sm" /></label>
          </div>
          {loadingQuotes ? <div className="p-6"><Loading /></div> : quotations.length === 0 ? <p className="p-6 text-sm text-slate-500">No quotations linked to this Farmer Master record yet.</p> : <div className="divide-y divide-slate-100">
            {visibleQuotations.map((quotation) => {
              const selected = selectedIds.includes(quotation._id);
              const bill = bills[quotation._id];
              const yieldEntry = yields[quotation._id] || { amount: "", unit: "MT" };
              return <div key={quotation._id} className="p-4">
                <div className="flex flex-wrap items-start gap-3">
                  <input type="checkbox" checked={selected} onChange={() => toggleQuotation(quotation)} aria-label={`Select ${quotation.cropName}`} className="mt-1 h-4 w-4 accent-green-700" />
                  <div className="min-w-[170px] flex-1"><h3 className="font-semibold text-slate-900">{quotation.cropName}</h3><p className="mt-1 text-sm text-slate-600">Actual acres: {Number(quotation.acres || 0).toLocaleString("en-IN")} · {new Date(quotation.quotationDate || quotation.createdAt).toLocaleDateString()}</p></div>
                  {selected && <div className="grid w-full gap-3 sm:w-auto sm:grid-cols-[150px_150px]">
                    <label className="text-xs font-semibold text-slate-600">Estimated yield<input required type="number" min="0" step="0.01" value={yieldEntry.amount} onChange={(event) => updateYield(quotation._id, "amount", event.target.value)} className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm font-normal" /></label>
                    <label className="text-xs font-semibold text-slate-600">Yield unit<select value={yieldEntry.unit} onChange={(event) => updateYield(quotation._id, "unit", event.target.value)} className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm font-normal"><option value="MT">Metric ton (MT)</option><option value="quintal">Quintal</option></select></label>
                  </div>}
                </div>
                {selected && <div className="ml-7 mt-3">
                  {!bill ? <p className="inline-flex items-center gap-2 text-sm text-slate-500"><LoaderCircle size={15} className="animate-spin" /> Loading product costs…</p> : <div className="overflow-x-auto rounded-md border border-slate-200"><table className="w-full min-w-[600px] text-left text-xs"><thead className="bg-slate-50 text-slate-600"><tr><th className="px-3 py-2">Product</th><th className="px-3 py-2 text-right">Rate</th><th className="px-3 py-2 text-right">Required bottles</th><th className="px-3 py-2 text-right">Amount</th></tr></thead><tbody className="divide-y divide-slate-100">{(bill.items || []).map((item, index) => <tr key={`${item.name}-${index}`}><td className="px-3 py-2">{item.name}</td><td className="px-3 py-2 text-right">{Number(item.rate || 0).toLocaleString("en-IN")}</td><td className="px-3 py-2 text-right">{Number(item.bottlePerml) > 0 ? Math.ceil((Number(item.totalMl) || 0) / Number(item.bottlePerml)).toLocaleString("en-IN") : `${item.ltrKg || 0} L/Kg`}</td><td className="px-3 py-2 text-right">{money(item.totalAmt)}</td></tr>)}</tbody></table></div>}
                </div>}
              </div>;
            })}
          </div>}
        </section>}

        {selectedIds.length > 0 && (
          <section className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
            <div className="border-b p-4">
              <h2 className="font-bold text-slate-900">Product billing summary</h2>
              <p className="text-sm text-slate-600">Required bottles are calculated from the selected plots. Demo material is deducted from the billed quantity.</p>
            </div>
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-600"><tr><th className="px-4 py-3">Product</th><th className="px-4 py-3 text-right">Rate</th><th className="px-4 py-3 text-right">Total bottles</th><th className="px-4 py-3 text-right">Demo material</th><th className="px-4 py-3 text-right">Bottles to be billed</th><th className="px-4 py-3 text-right">Amount</th></tr></thead>
              <tbody className="divide-y divide-slate-100">{productRows.map((item) => <tr key={item.key}><td className="px-4 py-3 font-medium">{item.name}</td><td className="px-4 py-3 text-right">{item.rate.toLocaleString("en-IN")}</td><td className="px-4 py-3 text-right">{item.demoEligible ? item.requiredBottles.toLocaleString("en-IN", { maximumFractionDigits: 2 }) : "—"}</td><td className="px-4 py-3 text-right">{item.demoEligible ? <input type="number" min="0" max={item.requiredBottles} step="1" value={demoMaterials[item.key] || ""} onChange={(event) => setDemoMaterials((current) => ({ ...current, [item.key]: event.target.value }))} aria-label={`Demo material bottles for ${item.name}`} className="w-24 rounded border border-slate-300 px-2 py-1 text-right" /> : "—"}</td><td className="px-4 py-3 text-right">{item.demoEligible ? item.billedBottles.toLocaleString("en-IN", { maximumFractionDigits: 2 }) : "—"}</td><td className="px-4 py-3 text-right">{money(item.totalAmount)}</td></tr>)}</tbody>
            </table>
          </section>
        )}

        <section className="grid gap-6 lg:grid-cols-[1fr_320px]">
          <div className="grid content-start gap-4 rounded-lg border border-slate-200 bg-white p-5 sm:grid-cols-2">
            <label className="text-sm font-semibold text-slate-700">Invoice date<input required type="date" value={form.invoiceDate} onChange={(event) => updateForm("invoiceDate", event.target.value)} className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 font-normal" /></label>
            <label className="text-sm font-semibold text-slate-700">Payment place<input required placeholder="Insert Location" value={form.paymentPlace} onChange={(event) => updateForm("paymentPlace", event.target.value)} className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 font-normal" /></label>
            <label className="text-sm font-semibold text-slate-700">Balance due date<input required={!firstInstallmentPaid} disabled={firstInstallmentPaid} type="date" value={firstInstallmentPaid ? "" : form.balancePaymentDate} onChange={(event) => updateForm("balancePaymentDate", event.target.value)} className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 font-normal disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400" /></label>
            <label className="text-sm font-semibold text-slate-700">Installment cycle<select required value={paymentCycle} onChange={(event) => { const cycle = event.target.value; setPaymentCycle(cycle); updateForm("paymentIntervalDays", cycle === "custom" ? customInterval : cycle === "" ? "" : Number(cycle)); }} className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 font-normal"><option value="">Select interval</option><option value="15">Every 15 days</option><option value="30">Every 30 days</option><option value="custom">Custom days</option></select>{paymentCycle === "custom" && <input required type="number" placeholder="Installment cycle of..." min="1" max="365" value={customInterval} onChange={(event) => { setCustomInterval(event.target.value); updateForm("paymentIntervalDays", event.target.value); }} aria-label="Custom installment interval in days" className="mt-2 w-full rounded-md border border-slate-300 px-3 py-2 font-normal" />}</label>
            <label className="text-sm font-semibold text-slate-700">Number of installments<input required type="number" min="1" max="24" value={form.installmentCount} onChange={(event) => updateForm("installmentCount", event.target.value)} className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 font-normal" /></label>
            <label className="flex items-center gap-3 rounded-md border border-slate-200 p-3 text-sm font-semibold text-slate-700"><input type="checkbox" checked={firstInstallmentPaid} onChange={(event) => { const paid = event.target.checked; setFirstInstallmentPaid(paid); if (paid) updateForm("balancePaymentDate", ""); }} className="h-4 w-4 accent-green-700" />First installment paid now</label>
            <label className="text-sm font-semibold text-slate-700">Discount (%)<input required type="number" min="0" max="100" step="0.01" value={form.discountPercent} onChange={(event) => updateForm("discountPercent", event.target.value)} className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 font-normal" /></label>
            <label className="text-sm font-semibold text-slate-700">GST (%)<input required type="number" min="0" max="100" step="0.01" value={form.gstPercent} onChange={(event) => updateForm("gstPercent", event.target.value)} className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 font-normal" /></label>
            <label className="text-sm font-semibold text-slate-700">Advance (%)<input required type="number" min="0" max="100" step="0.01" value={form.advancePercent} onChange={(event) => updateForm("advancePercent", event.target.value)} className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 font-normal" /></label>
          </div>
          <aside className="h-fit rounded-lg border border-green-900/10 bg-green-50 p-5">
            <h2 className="font-bold text-green-950">Invoice summary</h2>
            <dl className="mt-4 space-y-3 text-sm">
              <div className="flex justify-between gap-3"><dt>Total acres</dt><dd className="font-semibold">{totalAcres.toLocaleString("en-IN", { maximumFractionDigits: 2 })}</dd></div>
              <div className="flex justify-between gap-3"><dt>Actual acres</dt><dd className="font-semibold">{actualAcres.toLocaleString("en-IN", { maximumFractionDigits: 2 })}</dd></div>
              <div className="flex justify-between gap-3"><dt>Total estimated yield</dt><dd className="font-semibold">{totalYieldMt.toLocaleString("en-IN", { maximumFractionDigits: 2 })} MT</dd></div>
              <div className="flex justify-between gap-3"><dt>Product amount</dt><dd className="font-semibold">{money(subtotal)}</dd></div>
              <div className="flex justify-between gap-3"><dt>Discount</dt><dd>- {money(discount)}</dd></div>
              <div className="flex justify-between gap-3"><dt>GST</dt><dd>{money(gst)}</dd></div>
              <div className="flex justify-between gap-3 border-t border-green-900/15 pt-3 font-bold"><dt>Invoice amount</dt><dd>{money(total)}</dd></div>
              <div className="flex justify-between gap-3"><dt>Advance</dt><dd>- {money(advance)}</dd></div>
              <div className="flex justify-between gap-3 font-bold text-green-950"><dt>Balance due</dt><dd>{money(balance)}</dd></div>
              <div className="flex justify-between gap-3 text-slate-600"><dt>Installment amount</dt><dd>{money(installmentAmount)}</dd></div>
              {firstInstallmentPaid && <div className="flex justify-between gap-3 font-semibold text-green-800"><dt>First installment paid</dt><dd>- {money(installmentAmount)}</dd></div>}
            </dl>
            <button type="submit" disabled={saving || loadingBills || selectedIds.length === 0} className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-green-800 px-4 py-3 font-bold text-white hover:bg-green-900 disabled:cursor-not-allowed disabled:opacity-50"><FilePlus2 size={18} /> {saving ? "Creating invoice…" : "Generate combined invoice"}</button>
          </aside>
        </section>
      </form>
    </main>
  );
};

export default CombinedProformaCreate;
