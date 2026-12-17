import React, { useEffect, useMemo, useState } from "react";
import { FilePlus2, Search } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { createCombinedProformaInvoice, createQuotationBill, getFarmerOptions, getFarmerQuotations } from "../api/api";
import Loading from "../components/Loading";

const today = () => {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
};
const PROFORMA_PRODUCT_CATEGORY = "पर्णनेत्र आयुर्वेदिक एग्रो इनपुट्स";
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
    discountPercent: "20",
    gstPercent: "5",
    advancePercent: "30",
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
      .then((items) => {
        if (active) setQuotations(items);
      })
      .catch((error) => {
        if (active) toast.error(error.response?.data?.message || "Could not load this farmer's quotations");
      })
      .finally(() => {
        if (active) setLoadingQuotes(false);
      });
    return () => {
      active = false;
    };
  }, [farmerId]);

  useEffect(() => {
    const pending = quotations.filter((quotation) => selectedIds.includes(quotation._id) && !bills[quotation._id]);
    if (!pending.length) return undefined;

    let active = true;
    setLoadingBills(true);
    Promise.all(
      pending.map(async (quotation) => {
        const result = await createQuotationBill(quotation._id, quotation.acres);
        if (!result?.bill?._id) throw new Error(`Could not load product amounts for ${quotation.cropName}`);
        return [quotation._id, result.bill];
      }),
    )
      .then((entries) => {
        if (active) setBills((current) => ({ ...current, ...Object.fromEntries(entries) }));
      })
      .catch((error) => {
        if (active) toast.error(error.response?.data?.message || error.message || "Could not load quotation costs");
      })
      .finally(() => {
        if (active) setLoadingBills(false);
      });
    return () => {
      active = false;
    };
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
        if (item.category !== PROFORMA_PRODUCT_CATEGORY) continue;

        const name = item.name || "Product";
        const rate = Number(item.rate) || 0;
        const key = `${name}|${rate}`;
        const bottlePerml = Number(item.bottlePerml) || 0;
        const row = rows.get(key) || { key, name, rate, bottlePerml, requiredQuantityMl: 0, requiredBottles: 0, originalAmount: 0, demoEligible: bottlePerml > 0 };
        row.requiredQuantityMl += Number(item.totalMl) || 0;
        row.bottlePerml = row.bottlePerml || bottlePerml;
        row.demoEligible = row.bottlePerml > 0;
        row.originalAmount += Number(item.totalAmt) || 0;
        rows.set(key, row);
      }
    }
    return [...rows.values()].map((row) => {
      const requiredBottles = row.bottlePerml > 0 ? Math.ceil(row.requiredQuantityMl / row.bottlePerml) : 0;
      const demoMaterial = Math.min(requiredBottles, Math.max(0, Math.floor(Number(demoMaterials[row.key]) || 0)));
      const billedBottles = Math.max(0, requiredBottles - demoMaterial);
      const totalAmount = row.demoEligible ? billedBottles * row.bottlePerml * row.rate : row.originalAmount;
      return { ...row, requiredBottles, demoMaterial, billedBottles, totalAmount };
    });
  }, [selectedQuotations, bills, demoMaterials]);
  const totalRequiredBottles = productRows.reduce((sum, item) => sum + item.requiredBottles, 0);
  const totalRequiredQuantityMl = productRows.reduce((sum, item) => sum + item.requiredQuantityMl, 0);
  const totalDemoBottles = productRows.reduce((sum, item) => sum + item.demoMaterial, 0);
  const totalBilledBottles = productRows.reduce((sum, item) => sum + item.billedBottles, 0);
  const subtotal = productRows.reduce((sum, item) => sum + item.totalAmount, 0);
  const discount = (subtotal * Number(form.discountPercent || 0)) / 100;
  const taxable = subtotal - discount;
  const gst = (taxable * Number(form.gstPercent || 0)) / 100;
  const total = taxable + gst;
  const advance = (total * Number(form.advancePercent || 0)) / 100;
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
    if (!productRows.length) return toast.error("Selected quotations do not contain products in the required category");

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

  if (loadingFarmers)
    return (
      <div className="p-8">
        <Loading />
      </div>
    );

  return (
    <main className="min-h-[calc(100vh-80px)] bg-[#f4f6f3] px-4 py-8 sm:px-6 lg:px-8">
      <form onSubmit={handleGenerate} className="mx-auto max-w-[1180px]">
        <header className="mb-5 border-b-2 border-[#174d35] pb-4">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#174d35]">Accounting Entry</p>
          <h1 className="mt-1 text-2xl font-bold text-[#173b2a] sm:text-3xl">Combined Proforma Invoice</h1>
        </header>

        <section className="border border-slate-300 bg-white">
          <h2 className="border-b border-slate-300 bg-[#edf4ef] px-5 py-3 text-sm font-bold uppercase tracking-wide text-[#174d35]">1. Farmer and Quotation Selection</h2>
          <div className="grid gap-5 p-5 lg:grid-cols-[320px_1fr]">
            <label className="text-sm font-bold text-slate-700">
              Select Farmer
              <select required value={farmerId} onChange={(event) => setFarmerId(event.target.value)} className="mt-2 w-full rounded-none border-slate-400 px-3 py-2.5">
                <option value="">Select farmer</option>
                {farmers.map((farmer) => (
                  <option key={farmer._id} value={farmer._id}>
                    {farmer.name}
                  </option>
                ))}
              </select>
            </label>
            <div className="border-l border-slate-200 pl-5 text-sm leading-6 text-slate-600">
              <p className="font-bold text-slate-800">Selection Instructions</p>
              <p>Select one farmer and all quotations or plots to include in the combined invoice. Quotation bill rates are loaded automatically.</p>
            </div>
          </div>
        </section>

        {farmerId && (
          <section className="mt-5 border border-slate-300 bg-white">
            <div className="flex flex-col gap-3 border-b border-slate-300 px-5 py-3 sm:flex-row sm:items-center sm:justify-between">
              <h2 className="text-sm font-bold uppercase tracking-wide text-[#174d35]">2. Plot / Quotation Register</h2>
              <label className="relative block w-full sm:max-w-xs">
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search crop or quotation" className="w-full rounded-none py-2 pl-9 pr-3 text-sm" />
              </label>
            </div>
            {loadingQuotes ? (
              <div className="p-6">
                <Loading />
              </div>
            ) : quotations.length === 0 ? (
              <p className="p-6 text-sm text-slate-500">No quotations linked to this Farmer Master record.</p>
            ) : (
              <div>
                {visibleQuotations.map((quotation) => {
                  const selected = selectedIds.includes(quotation._id);
                  const yieldEntry = yields[quotation._id] || { amount: "", unit: "MT" };
                  return (
                    <div key={quotation._id} className={`grid gap-4 border-b border-slate-200 p-4 last:border-b-0 sm:grid-cols-[28px_1fr_330px] ${selected ? "bg-[#f7faf8]" : "bg-white"}`}>
                      <input
                        type="checkbox"
                        checked={selected}
                        onChange={() => toggleQuotation(quotation)}
                        aria-label={`Select ${quotation.cropName}`}
                        className="mt-1 h-4 w-4 rounded-none accent-[#174d35]"
                      />
                      <div>
                        <h3 className="font-bold text-slate-900">{quotation.cropName}</h3>
                        <p className="mt-1 text-sm text-slate-600">
                          Actual acres: {Number(quotation.acres || 0).toLocaleString("en-IN")} · {new Date(quotation.quotationDate || quotation.createdAt).toLocaleDateString("en-GB")}
                        </p>
                      </div>
                      {selected && (
                        <div className="grid grid-cols-2 gap-3">
                          <label className="text-xs font-bold text-slate-600">
                            Estimated yield
                            <input
                              required
                              type="number"
                              min="0"
                              step="0.01"
                              value={yieldEntry.amount}
                              onChange={(event) => updateYield(quotation._id, "amount", event.target.value)}
                              className="mt-1 w-full rounded-none border-slate-400 px-3 py-2 text-sm"
                            />
                          </label>
                          <label className="text-xs font-bold text-slate-600">
                            Yield unit
                            <select
                              value={yieldEntry.unit}
                              onChange={(event) => updateYield(quotation._id, "unit", event.target.value)}
                              className="mt-1 w-full rounded-none border-slate-400 px-3 py-2 text-sm"
                            >
                              <option value="MT">Metric ton (MT)</option>
                              <option value="quintal">Quintal</option>
                            </select>
                          </label>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {selectedIds.length > 0 && (
          <section className="mt-5 border border-slate-300 bg-white">
            <div className="border-b border-slate-300 px-5 py-3">
              <h2 className="text-sm font-bold uppercase tracking-wide text-[#174d35]">3. Product Billing Register</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] border-collapse text-sm">
                <thead className="bg-[#edf4ef] text-slate-700">
                  <tr>
                    <th className="border-b border-slate-300 px-4 py-3 text-left">Product</th>
                    <th className="border-b border-slate-300 px-4 py-3 text-right">Required quantity (ml)</th>
                    <th className="border-b border-slate-300 px-4 py-3 text-right">Rate (₹ / ml)</th>
                    <th className="border-b border-slate-300 px-4 py-3 text-right">Total bottles</th>
                    <th className="border-b border-slate-300 px-4 py-3 text-right">Demo material</th>
                    <th className="border-b border-slate-300 px-4 py-3 text-right">Billed bottles</th>
                    <th className="border-b border-slate-300 px-4 py-3 text-right">Amount (₹)</th>
                  </tr>
                </thead>
                <tbody>
                  {productRows.length ? (
                    productRows.map((item) => (
                      <tr key={item.key} className="border-b border-slate-200">
                        <td className="px-4 py-3 font-semibold">{item.name}</td>
                        <td className="px-4 py-3 text-right tabular-nums">{item.requiredQuantityMl.toLocaleString("en-IN", { maximumFractionDigits: 2 })}</td>
                        <td className="px-4 py-3 text-right tabular-nums">{item.rate.toLocaleString("en-IN")}</td>
                        <td className="px-4 py-3 text-right tabular-nums">{item.demoEligible ? item.requiredBottles.toLocaleString("en-IN", { maximumFractionDigits: 2 }) : "—"}</td>
                        <td className="px-4 py-3 text-right">
                          {item.demoEligible ? (
                            <input
                              type="number"
                              min="0"
                              max={item.requiredBottles}
                              step="1"
                              value={demoMaterials[item.key] || ""}
                              onChange={(event) => setDemoMaterials((current) => ({ ...current, [item.key]: event.target.value }))}
                              aria-label={`Demo material bottles for ${item.name}`}
                              className="ml-auto w-24 rounded-none border-slate-400 px-2 py-1 text-right"
                            />
                          ) : (
                            "—"
                          )}
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums">{item.demoEligible ? item.billedBottles.toLocaleString("en-IN", { maximumFractionDigits: 2 }) : "—"}</td>
                        <td className="px-4 py-3 text-right font-semibold tabular-nums">{money(item.totalAmount)}</td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="7" className="px-4 py-6 text-center text-slate-500">
                        No products from the Parnanetra Ayurvedic Agro category were found in the selected quotations.
                      </td>
                    </tr>
                  )}
                </tbody>
                <tfoot className="border-t-2 border-[#174d35] bg-[#edf4ef] font-bold text-[#174d35]">
                  <tr>
                    <td className="px-4 py-3 text-left">
                      Totals
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">{totalRequiredQuantityMl.toLocaleString("en-IN", { maximumFractionDigits: 2 })}</td>
                    <td></td>
                    <td className="px-4 py-3 text-right tabular-nums">{totalRequiredBottles.toLocaleString("en-IN", { maximumFractionDigits: 2 })}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{totalDemoBottles.toLocaleString("en-IN", { maximumFractionDigits: 2 })}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{totalBilledBottles.toLocaleString("en-IN", { maximumFractionDigits: 2 })}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{money(subtotal)}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </section>
        )}

        <section className="mt-5 grid gap-5 lg:grid-cols-[1fr_340px]">
          <div className="border border-slate-300 bg-white">
            <h2 className="border-b border-slate-300 bg-[#edf4ef] px-5 py-3 text-sm font-bold uppercase tracking-wide text-[#174d35]">4. Invoice Terms</h2>
            <div className="grid content-start gap-4 p-5 sm:grid-cols-2">
              <label className="text-sm font-bold text-slate-700">
                Invoice date
                <input
                  required
                  type="date"
                  value={form.invoiceDate}
                  onChange={(event) => updateForm("invoiceDate", event.target.value)}
                  className="mt-1 w-full rounded-none border-slate-400 px-3 py-2"
                />
              </label>
              <label className="text-sm font-bold text-slate-700">
                Payment place
                <input
                  required
                  placeholder="Insert location"
                  value={form.paymentPlace}
                  onChange={(event) => updateForm("paymentPlace", event.target.value)}
                  className="mt-1 w-full rounded-none border-slate-400 px-3 py-2"
                />
              </label>
              <label className="text-sm font-bold text-slate-700">
                Balance due date
                <input
                  required={!firstInstallmentPaid}
                  disabled={firstInstallmentPaid}
                  type="date"
                  value={firstInstallmentPaid ? "" : form.balancePaymentDate}
                  onChange={(event) => updateForm("balancePaymentDate", event.target.value)}
                  className="mt-1 w-full rounded-none border-slate-400 px-3 py-2 disabled:bg-slate-100 disabled:text-slate-400"
                />
              </label>
              <label className="text-sm font-bold text-slate-700">
                Installment cycle
                <select
                  required
                  value={paymentCycle}
                  onChange={(event) => {
                    const cycle = event.target.value;
                    setPaymentCycle(cycle);
                    updateForm("paymentIntervalDays", cycle === "custom" ? customInterval : cycle === "" ? "" : Number(cycle));
                  }}
                  className="mt-1 w-full rounded-none border-slate-400 px-3 py-2"
                >
                  <option value="">Select interval</option>
                  <option value="15">Every 15 days</option>
                  <option value="30">Every 30 days</option>
                  <option value="custom">Custom days</option>
                </select>
                {paymentCycle === "custom" && (
                  <input
                    required
                    type="number"
                    placeholder="Custom interval"
                    min="1"
                    max="365"
                    value={customInterval}
                    onChange={(event) => {
                      setCustomInterval(event.target.value);
                      updateForm("paymentIntervalDays", event.target.value);
                    }}
                    className="mt-2 w-full rounded-none border-slate-400 px-3 py-2"
                  />
                )}
              </label>
              <label className="text-sm font-bold text-slate-700">
                Number of installments
                <input
                  required
                  type="number"
                  min="1"
                  max="24"
                  value={form.installmentCount}
                  onChange={(event) => updateForm("installmentCount", event.target.value)}
                  className="mt-1 w-full rounded-none border-slate-400 px-3 py-2"
                />
              </label>
              <label className="mt-6 flex min-h-[44px] items-center gap-3 border border-slate-300 px-3 text-sm font-bold text-slate-700">
                <input
                  type="checkbox"
                  checked={firstInstallmentPaid}
                  onChange={(event) => {
                    const paid = event.target.checked;
                    setFirstInstallmentPaid(paid);
                    if (paid) updateForm("balancePaymentDate", "");
                  }}
                  className="h-4 w-4 rounded-none accent-[#174d35]"
                />
                First installment paid now
              </label>
              <label className="text-sm font-bold text-slate-700">
                Discount (%)
                <input
                  required
                  type="number"
                  min="0"
                  max="100"
                  step="0.01"
                  value={form.discountPercent}
                  onChange={(event) => updateForm("discountPercent", event.target.value)}
                  className="mt-1 w-full rounded-none border-slate-400 px-3 py-2 text-right"
                />
              </label>
              <label className="text-sm font-bold text-slate-700">
                GST (%)
                <input required readOnly type="number" value="5" className="mt-1 w-full rounded-none border-slate-400 bg-slate-100 px-3 py-2 text-right text-slate-600" />
              </label>
              <label className="text-sm font-bold text-slate-700">
                Advance (%)
                <input
                  required
                  type="number"
                  min="0"
                  max="100"
                  step="0.01"
                  value={form.advancePercent}
                  onChange={(event) => updateForm("advancePercent", event.target.value)}
                  className="mt-1 w-full rounded-none border-slate-400 px-3 py-2 text-right"
                />
              </label>
            </div>
          </div>
          <aside className="h-fit border border-slate-300 bg-white">
            <h2 className="border-b border-slate-300 bg-[#174d35] px-5 py-3 text-sm font-bold uppercase tracking-wide text-white">5. Invoice Summary</h2>
            <dl className="divide-y divide-slate-200 text-sm">
              <div className="flex justify-between px-5 py-2.5">
                <dt>Total acres</dt>
                <dd className="font-bold tabular-nums">{totalAcres.toLocaleString("en-IN", { maximumFractionDigits: 2 })}</dd>
              </div>
              <div className="flex justify-between px-5 py-2.5">
                <dt>Actual acres</dt>
                <dd className="font-bold tabular-nums">{actualAcres.toLocaleString("en-IN", { maximumFractionDigits: 2 })}</dd>
              </div>
              <div className="flex justify-between px-5 py-2.5">
                <dt>Estimated yield</dt>
                <dd className="font-bold tabular-nums">{totalYieldMt.toLocaleString("en-IN", { maximumFractionDigits: 2 })} MT</dd>
              </div>
              <div className="flex justify-between px-5 py-2.5">
                <dt>Product amount</dt>
                <dd className="font-bold tabular-nums">{money(subtotal)}</dd>
              </div>
              <div className="flex justify-between px-5 py-2.5">
                <dt>Discount</dt>
                <dd className="tabular-nums">- {money(discount)}</dd>
              </div>
              <div className="flex justify-between px-5 py-2.5">
                <dt>GST</dt>
                <dd className="tabular-nums">{money(gst)}</dd>
              </div>
              <div className="flex justify-between border-t-2 border-[#174d35] bg-[#edf4ef] px-5 py-3 text-base font-bold">
                <dt>Invoice amount</dt>
                <dd className="tabular-nums">{money(total)}</dd>
              </div>
              <div className="flex justify-between px-5 py-2.5">
                <dt>Advance</dt>
                <dd className="tabular-nums">- {money(advance)}</dd>
              </div>
              <div className="flex justify-between bg-[#e7efe9] px-5 py-3 font-bold text-[#174d35]">
                <dt>Balance due</dt>
                <dd className="tabular-nums">{money(balance)}</dd>
              </div>
              <div className="flex justify-between px-5 py-2.5 text-slate-600">
                <dt>Installment amount</dt>
                <dd className="tabular-nums">{money(installmentAmount)}</dd>
              </div>
              {firstInstallmentPaid && (
                <div className="flex justify-between px-5 py-2.5 font-bold">
                  <dt>First installment paid</dt>
                  <dd className="tabular-nums">- {money(installmentAmount)}</dd>
                </div>
              )}
            </dl>
            <div className="p-4">
              <button
                type="submit"
                disabled={saving || loadingBills || selectedIds.length === 0 || !productRows.length}
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-none bg-[#174d35] px-4 py-3 font-bold text-white hover:bg-[#113a29] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <FilePlus2 size={18} /> {saving ? "Creating invoice…" : "Generate combined invoice"}
              </button>
            </div>
          </aside>
        </section>
      </form>
    </main>
  );
};

export default CombinedProformaCreate;
