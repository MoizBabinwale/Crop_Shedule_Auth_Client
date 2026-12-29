import React, { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { getProformaInvoiceById } from "../api/api";
import logo from "../assets/logo.jpg";
import qrCodeImage from "../assets/qr code.png";
import Loading from "../components/Loading";

const company = {
  name: "Parnanetra Sanshodhanalay",
  address: "300, Govt. Press Colony, Dabha, Nagpur 440023",
  email: "parnanetra@gmail.com",
  website: "www.parnanetra.org",
  phone: "+91 9226258656",
};
const bankDetails = {
  accountName: "Parnanetra Sanshodhanalay",
  bankName: "Axis Bank Ltd, Nagpur",
  accountNumber: "048010200006064",
  ifsc: "UTIB0000048",
  gstn: "27AAFFP3252N2ZW",
  hsn:"31010099"
};

const money = (amount) => `₹${(Number(amount) || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const invoiceDate = (date) => new Date(date).toLocaleDateString("en-GB");
const getPlotTotals = (items = []) => items.reduce((totals, item) => ({
  required: totals.required + (Number(item.quantity) || 0),
  demo: totals.demo + (Number(item.demoQuantity) || 0),
  billed: totals.billed + (Number(item.billedQuantity ?? item.quantity) || 0),
  amount: totals.amount + (Number(item.totalAmount) || 0),
}), { required: 0, demo: 0, billed: 0, amount: 0 });
// const getInvoiceNumber = (invoice) => String(invoice._id || "").slice(-8).toUpperCase();
const additionalContactDetails = (farmer) => {
  const details = [farmer.additionalContactRelation, farmer.additionalContactName].filter(Boolean).join(": ");
  return details ? ` (${details})` : "";
};

function ProformaInvoice() {
  const { invoiceId } = useParams();
  const [invoice, setInvoice] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    getProformaInvoiceById(invoiceId)
      .then((data) => {
        if (active) setInvoice(data);
      })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.message || requestError.message || "Unable to load invoice.");
      });

    return () => {
      active = false;
    };
  }, [invoiceId]);

  if (!invoice && !error) {
    return (
      <div className="p-8">
        <Loading />
      </div>
    );
  }
  if (error && !invoice) {
    return (
      <div className="p-8 text-red-700" role="alert">
        {error}
      </div>
    );
  }

  const farmer = invoice.farmerInfo || {};
  const totals = invoice.totals || {};
  const combinedInvoice = invoice.plots?.length > 0;

  if (combinedInvoice) {
    return <CombinedCorporateInvoice invoice={invoice} farmer={farmer} totals={totals} />;
  }

  return (
    <main className="min-h-screen bg-gray-100 p-4 sm:p-8 print:min-h-0 print:bg-white print:p-0">
      <style>{`@media print { @page { size: A4; margin: 10mm 3.5mm 3.5mm; } }`}</style>
      <div className="mx-auto max-w-7xl print:max-w-none">
        <div className="mb-4 flex flex-wrap justify-end gap-3 print:hidden">
          <button type="button" onClick={() => window.print()} className="rounded-lg border border-green-800 px-5 py-2.5 font-semibold text-green-900 hover:bg-green-50">
            Print
          </button>
        </div>
        {error && (
          <p role="alert" className="mb-3 text-red-700 print:hidden">
            {error}
          </p>
        )}

        <article className="proforma-paper border border-gray-300 bg-white p-6 shadow-lg sm:p-10 print:border-0 print:p-0 print:shadow-none">
          <header className="flex flex-col items-center gap-4 border-b-2 border-green-800 pb-5 text-center sm:flex-row sm:text-left">
            <img src={logo} alt="Parnanetra logo" className="h-20 w-20 object-contain" />
            <div className="flex-1">
              <h1 className="text-2xl font-bold text-green-900">{company.name}</h1>
              <p>{company.address}</p>
              <p>
                {company.email} · {company.website} · {company.phone}
              </p>
            </div>
            <p className="text-xl font-bold uppercase tracking-wide text-green-800">Proforma Invoice</p>
          </header>

          <div className="mt-4 rounded border border-green-800 bg-green-50 px-4 py-3 text-right text-lg font-bold text-green-900">
            Proforma Invoice No: {invoice.invoiceNumber}
          </div>

          <section className="my-6 grid gap-4 sm:grid-cols-2 print:grid-cols-2">
            <div className="rounded border border-gray-300 p-4">
              <div className="mb-3 flex items-center justify-between border-b border-gray-200 pb-2">
                <h2 className="font-bold uppercase tracking-wide text-green-900">Bill To</h2>
                <span className="text-xs font-bold uppercase text-gray-500"></span>
              </div>
              <p className="text-lg font-bold text-gray-900">{farmer.name || "-"}</p>
              <p className="mt-1 text-sm text-gray-700">{[farmer.place, farmer.tahsil, farmer.district, farmer.state].filter(Boolean).join(", ") || "-"}</p>
              <div className="mt-3 grid gap-1 text-sm text-gray-700">
                {farmer.number && <p><span className="font-semibold">Mobile:</span> {farmer.number}</p>}
                {farmer.email && <p className="break-all"><span className="font-semibold">Email:</span> {farmer.email}</p>}
                {farmer.aadhaarCardNumber && <p><span className="font-semibold">Aadhaar:</span> {farmer.aadhaarCardNumber}</p>}
                {farmer.additionalContactNumber && <p><span className="font-semibold">Additional contact:</span> {farmer.additionalContactNumber}{additionalContactDetails(farmer)}</p>}
                {farmer.pincode && <p><span className="font-semibold">PIN code:</span> {farmer.pincode}</p>}
                {farmer.panNumber && <p><span className="font-semibold">PAN:</span> {farmer.panNumber}</p>}
              </div>
            </div>
            <dl className="grid grid-cols-2 content-start gap-x-3 gap-y-2 rounded border border-gray-300 p-4 text-sm">
              <dt className="font-semibold">Invoice date</dt>
              <dd>{invoiceDate(invoice.invoiceDate)}</dd>
              <dt className="font-semibold">Payment place</dt>
              <dd>{invoice.paymentPlace}</dd>
              {combinedInvoice ? (
                <>
                  <dt className="font-semibold">Selected plots</dt>
                  <dd>{invoice.plots.length}</dd>
                  <dt className="font-semibold">Total acres </dt>
                  <dd>{invoice.totalAcres ?? invoice.acres} acre(s)</dd>
                  <dt className="font-semibold">Actual acres</dt>
                  <dd>{invoice.acres} acre(s)</dd>
                  <dt className="font-semibold">Total estimated yield</dt>
                  <dd>{invoice.estimatedYield || 0} MT</dd>
                </>
              ) : (
                <>
                  <dt className="font-semibold">Crop</dt>
                  <dd>{invoice.cropName}</dd>
                  <dt className="font-semibold">Plot name</dt>
                  <dd>{invoice.plotName || "-"}</dd>
                  <dt className="font-semibold">Area</dt>
                  <dd>{invoice.acres} acre(s)</dd>
                </>
              )}
            </dl>
          </section>

          {!combinedInvoice && invoice.items?.length > 0 && (
            <section className="mb-6">
              <h2 className="mb-2 font-bold text-green-900">Quotation product details</h2>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-sm">
                  <thead>
                    <tr className="bg-green-800 text-white">
                      <th className="border p-2 text-left">Product</th>
                      <th className="border p-2">Quantity</th>
                      <th className="border p-2">Rate</th>
                      <th className="border p-2">Quoted amount (₹)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {invoice.items.map((item, index) => (
                      <tr key={`${item.name}-${index}`}>
                        <td className="border p-2">{item.name}</td>
                        <td className="border p-2 text-center">
                          {item.quantity || 0} {item.unit}
                        </td>
                        <td className="border p-2 text-right">{Number(item.rate || 0).toLocaleString("en-IN")}</td>
                        <td className="border p-2 text-right">{money(item.totalAmount)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {!combinedInvoice && (
            <section>
              <h2 className="mb-2 font-bold text-green-900">Commercial charges</h2>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-sm">
                  <thead>
                    <tr className="bg-green-800 text-white">
                      <th className="border p-2 text-left">Description</th>
                      <th className="border p-2">Quantity</th>
                      <th className="border p-2">Rate</th>
                      <th className="border p-2">Amount (₹)</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td className="border p-2">Cost per acre</td>
                      <td className="border p-2 text-center">{invoice.acres} acre(s)</td>
                      <td className="border p-2 text-right">{Number(invoice.perAcreCost || 0).toLocaleString("en-IN")}</td>
                      <td className="border p-2 text-right">{money(totals.acreAmount)}</td>
                    </tr>
                    <tr>
                      <td className="border p-2">Cost per metric tonne</td>
                      <td className="border p-2 text-center">{invoice.estimatedYield || 0} MT</td>
                      <td className="border p-2 text-right">{Number(invoice.perMetricTonneCost || 0).toLocaleString("en-IN")}</td>
                      <td className="border p-2 text-right">{money(totals.metricTonneAmount)}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {combinedInvoice && (
            <section className="mb-6">

              {invoice.productSummary?.length > 0 && (
                <div className="mt-4 overflow-x-auto">
                  <h3 className="mb-2 font-semibold text-slate-800">Product billing summary</h3>
                  <table className="w-full min-w-[700px] border-collapse text-sm">
                    <thead>
                      <tr className="bg-green-100">
                        <th className="border p-2 text-left">Product</th>
                        <th className="border p-2 text-right">Rate</th>
                        <th className="border p-2 text-right">Total bottles</th>
                        <th className="border p-2 text-right">Demo material</th>
                        <th className="border p-2 text-right">Bottles to be billed</th>
                        <th className="border p-2 text-right">Amount</th>
                      </tr>
                    </thead>
                    <tbody>
                      {invoice.productSummary.map((item, index) => (
                        <tr key={`${item.name}-${index}`}>
                          <td className="max-w-[260px] whitespace-normal break-words border p-2">{item.name}</td>
                          <td className="border p-2 text-right">{Number(item.rate || 0).toLocaleString("en-IN")}</td>
                          <td className="border p-2 text-right">{item.unit === "bottles" ? Number(item.requiredBottles || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 }) : "-"}</td>
                          <td className="border p-2 text-right">{item.unit === "bottles" ? Number(item.demoMaterial || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 }) : "-"}</td>
                          <td className="border p-2 text-right">{item.unit === "bottles" ? Number(item.billedBottles || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 }) : "-"}</td>
                          <td className="border p-2 text-right">{money(item.totalAmount)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              <div className="mt-4 space-y-4">
                {invoice.plots.map((plot) => (
                  <div key={`${plot.quotationId}-products`}>
                    <h3 className="mb-2 font-semibold text-slate-800">{plot.cropName} products</h3>
                    <div className="overflow-x-auto">
                      <table className="w-full border-collapse text-sm">
                        <thead>
                          <tr className="bg-green-100">
                            <th className="border p-2 text-left">Product</th>
                            <th className="border p-2">Required qty</th>
                            <th className="border p-2">Demo</th>
                            <th className="border p-2">Billed qty</th>
                            <th className="border p-2">Rate</th>
                            <th className="border p-2">Amount</th>
                          </tr>
                        </thead>
                        <tbody>
                          {(plot.items || []).map((item, index) => (
                            <tr key={`${plot.quotationId}-${item.name}-${index}`}>
                              <td className="max-w-[260px] whitespace-normal break-words border p-2">{item.name}</td>
                              <td className="border p-2 text-center">{item.quantity} {item.unit}</td>
                              <td className="border p-2 text-center">{item.demoQuantity || 0} {item.unit}</td>
                              <td className="border p-2 text-center">{item.billedQuantity ?? item.quantity} {item.unit}</td>
                              <td className="border p-2 text-right">{Number(item.rate || 0).toLocaleString("en-IN")}</td>
                              <td className="border p-2 text-right">{money(item.totalAmount)}</td>
                            </tr>
                          ))}
                        </tbody>
                        <tfoot className="border-t-2 border-green-800 bg-green-50 font-bold">
                          <tr>
                            <td className="border p-2">Total</td>
                            <td className="border p-2 text-center">{getPlotTotals(plot.items).required}</td>
                            <td className="border p-2 text-center">{getPlotTotals(plot.items).demo}</td>
                            <td className="border p-2 text-center">{getPlotTotals(plot.items).billed}</td>
                            <td className="border p-2"></td>
                            <td className="border p-2 text-right">{money(getPlotTotals(plot.items).amount)}</td>
                          </tr>
                        </tfoot>
                      </table>
                    </div>
                  </div>
                ))}
              </div>
              <h2 className="mb-2 font-bold text-green-900 mt-6">Plot-wise Estimate</h2>
              <div className="overflow-x-auto ">
                <table className="w-full border-collapse text-sm">
                  <thead>
                    <tr className="bg-green-800 text-white">
                      <th className="border p-2 text-left">Plot / Crop</th>
                      <th className="border p-2">Actual acres</th>
                      <th className="border p-2">Estimated yield</th>
                      <th className="border p-2">Plot-wise amount</th>
                      <td>Cost / Acre</td>
                      <td>Cost / Metric Ton</td>
                    </tr>
                  </thead>
                  <tbody>
                    {invoice.plots.map((plot) => (
                      <tr key={plot.quotationId}>
                        <td className="max-w-[260px] whitespace-normal break-words border p-2">{plot.cropName}</td>
                        <td className="border p-2 text-center">{plot.acres}</td>
                        <td className="border p-2 text-center">{plot.estimatedYield} {plot.yieldUnit}</td>
                        <td className="border p-2 text-right">{money((plot.items || []).reduce((sum, item) => sum + (Number(item.totalAmount) || 0), 0))}</td>
                        <td>{money(invoice.perAcreCost)}</td>
                    <td>{money(invoice.perMetricTonneCost)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
            
              </div>
            </section>
          )}

          <div className="mt-5 grid items-start gap-6 sm:grid-cols-2 print:grid-cols-2">
          <section>
            <h2 className="mb-2 font-bold text-green-900">Invoice summary</h2>
            <dl className="divide-y border text-sm">
              <div className="flex justify-between p-2">
                <dt>Subtotal</dt>
                <dd>{money(totals.subtotal)}</dd>
              </div>
              <div className="flex justify-between p-2">
                <dt>Discount ({invoice.discountPercent}%)</dt>
                <dd>- {money(totals.discountAmount)}</dd>
              </div>
              {/* <div className="flex justify-between p-2"><dt>Taxable amount</dt><dd>{money(totals.taxableAmount)}</dd></div> */}
              <div className="flex justify-between p-2">
                <dt>GST ({invoice.gstPercent}%)</dt>
                <dd>{money(totals.gstAmount)}</dd>
              </div>
              {combinedInvoice && (
                <>
                  <div className="flex justify-between p-2">
                    <dt>HSN code</dt>
                    <dd>{bankDetails.hsn}</dd>
                  </div>
                  <div className="flex justify-between p-2">
                    <dt>Per metric tonne cost</dt>
                    <dd>{money(invoice.perMetricTonneCost)}</dd>
                  </div>
                  <div className="flex justify-between p-2">
                    <dt>Per acre cost</dt>
                    <dd>{money(invoice.perAcreCost)}</dd>
                  </div>
                </>
              )}
              <div className="flex justify-between bg-green-50 p-2 font-bold">
                <dt>Invoice total</dt>
                <dd>{money(totals.grandTotal)}</dd>
              </div>
              <div className="flex justify-between p-2">
                <dt>Advance ({invoice.advancePercent}%)</dt>
                <dd>- {money(totals.advanceAmount)}</dd>
              </div>
              <div className="flex justify-between bg-green-100 p-2 font-bold text-green-900">
                <dt>Balance due</dt>
                <dd>{money(totals.balanceDue)}</dd>
              </div>
            </dl>
          </section>
          {combinedInvoice && (
            <section className="rounded border border-gray-300 p-4">
              <h2 className="mb-3 border-b border-gray-200 pb-2 font-bold text-green-900">Bank details</h2>
              <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-2 text-sm">
                <dt className="font-semibold">Account name</dt><dd>{bankDetails.accountName}</dd>
                <dt className="font-semibold">Bank</dt><dd>{bankDetails.bankName}</dd>
                <dt className="font-semibold">A/c</dt><dd>{bankDetails.accountNumber}</dd>
                <dt className="font-semibold">IFSC</dt><dd>{bankDetails.ifsc}</dd>
                <dt className="font-semibold">HSN code</dt><dd>{bankDetails.hsn}</dd>
              </dl>
            </section>
          )}
          </div>

          {combinedInvoice && invoice.installments?.length > 0 && (
            <section className="ml-auto mt-6 max-w-md print:hidden">
              <h2 className="mb-2 font-bold text-green-900">Balance payment schedule</h2>
              <p className="mb-2 text-sm text-gray-600">
                Every {invoice.paymentIntervalDays} days · {invoice.installmentCount} installment(s){invoice.firstInstallmentPaid ? " · First installment paid" : ""}
              </p>
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr className="bg-green-800 text-white">
                    <th className="border p-2 text-left">Installment</th>
                    <th className="border p-2">Due date</th>
                    <th className="border p-2 text-right">Amount</th>
                    <th className="border p-2">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {invoice.installments.map((installment) => (
                    <tr key={installment.installmentNumber}>
                      <td className="border p-2">{installment.installmentNumber}</td>
                      <td className="border p-2 text-center">{invoiceDate(installment.paidDate || installment.dueDate)}</td>
                      <td className="border p-2 text-right">{money(installment.amount)}</td>
                      <td className={`border p-2 text-center font-semibold ${installment.paid ? "text-green-700" : "text-slate-500"}`}>{installment.paid ? "Paid" : "Pending"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          )}

          <footer className="mt-8 border-t pt-4 text-center text-xs text-gray-600">
            <p className="mt-1">
              {company.address} · {company.email} · {company.phone}
            </p>
          </footer>
        </article>
      </div>
    </main>
  );
}

function CombinedCorporateInvoice({ invoice, farmer, totals }) {
  const plots = invoice.plots || [];
  const productSummary = invoice.productSummary || [];

  return (
    <main className="corporate-invoice-screen">
      <style>{`
        .corporate-invoice-screen {
          min-height: 100vh;
          background: #eef1ee;
          padding: 24px 12px;
          color: #1f2933;
          font-family: "Noto Sans Devanagari", "Mangal", "Arial Unicode MS", "Segoe UI", sans-serif;
        }
        .corporate-ledger {
          width: min(210mm, 100%);
          min-height: 297mm;
          margin: 0 auto;
          background: #fff;
          border: 1px solid #9ca9a1;
          padding: 12mm 10mm;
          box-sizing: border-box;
          box-shadow: 0 8px 30px rgba(20, 83, 45, 0.12);
        }
        .ledger-actions { width: min(210mm, 100%); margin: 0 auto 12px; text-align: right; }
        .ledger-actions button { border: 1px solid #174d35; background: #fff; color: #174d35; padding: 9px 18px; font-weight: 700; cursor: pointer; }
        .ledger-header { display: grid; grid-template-columns: 84px 1fr 190px; gap: 14px; align-items: center; border-bottom: 2px solid #174d35; padding-bottom: 10px; }
        .ledger-header img { width: 72px; height: 72px; object-fit: contain; }
        .ledger-company h1 { margin: 0; color: #174d35; font-size: 20px; line-height: 1.25; }
        .ledger-company p { margin: 3px 0 0; color: #4b5563; font-size: 12px; }
        .ledger-title { border-left: 1px solid #cbd5ce; padding-left: 14px; text-align: right; }
        .ledger-title h2 { margin: 0; color: #174d35; font-size: 18px; text-transform: uppercase; letter-spacing: 0.08em; }
        .ledger-title p { margin: 5px 0 0; font-size: 12px; }
        .ledger-title .ledger-invoice-number { color: #174d35; font-size: 14px; font-weight: 800; }
        .ledger-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-top: 12px; }
        .ledger-box { border: 1px solid #cbd5ce; break-inside: avoid; }
        .ledger-box h3, .ledger-section-title { margin: 0; background: #edf4ef; border-bottom: 1px solid #cbd5ce; color: #174d35; font-size: 12px; padding: 7px 9px; text-transform: uppercase; letter-spacing: 0.06em; }
        .ledger-box-body { padding: 8px 9px; font-size: 12px; line-height: 1.55; }
        .ledger-box-body p { margin: 0 0 2px; }
        .ledger-meta { width: 100%; border-collapse: collapse; font-size: 12px; }
        .ledger-meta td { border-bottom: 1px solid #edf0ed; padding: 5px 8px; }
        .ledger-meta td:first-child { width: 48%; color: #647067; }
        .ledger-meta td:last-child { text-align: right; font-weight: 700; }
        .ledger-section { margin-top: 12px; break-inside: avoid; }
        .ledger-table { width: 100%; border-collapse: collapse; font-size: 12px; table-layout: fixed; }
        .ledger-table thead { display: table-header-group; }
        .ledger-table tr { break-inside: avoid; page-break-inside: avoid; }
        .ledger-table th { background: #edf4ef; color: #174d35; border: 1px solid #cbd5ce; padding: 7px 6px; font-weight: 800; line-height: 1.35; }
        .ledger-table td { border: 1px solid #d8ded9; padding: 7px 6px; vertical-align: middle; line-height: 1.45; overflow-wrap: anywhere; word-break: normal; }
        .ledger-table .num { text-align: right; white-space: nowrap; font-variant-numeric: tabular-nums; }
        .ledger-table .center { text-align: center; }
        .ledger-summary-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-top: 12px; align-items: start; }
        .ledger-summary-grid .ledger-summary { grid-column: 1 / -1; }
        .ledger-bank td { font-size: 12px; }
        .ledger-qr-card { --qr-card-min-height: 270px; --qr-image-width: 260px; --qr-image-height: 231px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px; width: 100%; min-height: var(--qr-card-min-height); box-sizing: border-box; margin-top: 0; padding: 16px; border: 1px solid #cbd5ce; background: #fbfdfb; text-align: center; break-inside: avoid; page-break-inside: avoid; }
        .ledger-qr-copy { width: 100%; text-align: center; }
        .ledger-qr-copy h3 { margin: 0; color: #174d35; font-size: 13px; text-align: center; text-transform: uppercase; letter-spacing: 0.06em; }
        .ledger-qr-copy p { margin: 4px 0 0; color: #647067; font-size: 11px; }
        .ledger-qr-frame { width: min(100%, var(--qr-image-width)); height: var(--qr-image-height); flex: 0 0 auto; overflow: hidden; border: 1px solid #d8ded9; background: #fff; }
        .ledger-qr-frame img { display: block; width: 100%; height: 100%; object-fit: contain; }
        .ledger-total { background: #edf4ef; color: #174d35; font-weight: 800; }
        .ledger-due { background: #dde9e1; color: #174d35; font-weight: 800; }
        .ledger-footer { margin-top: 14px; border-top: 1px solid #174d35; padding-top: 7px; display: flex; justify-content: space-between; font-size: 10px; color: #647067; }
        .ledger-signatures { display: grid; grid-template-columns: 1fr 1fr; gap: 40px; margin-top: 54px; padding-top: 8px; font-size: 12px; }
        .ledger-signatures div { border-top: 1px solid #9ca9a1; padding-top: 5px; text-align: center; }
        @media print {
          @page { size: A4 portrait; margin: 8mm 7mm; }
          html, body { background: #fff !important; }
          .corporate-invoice-screen { min-height: 0; background: #fff; padding: 0; }
          .ledger-actions { display: none; }
          .corporate-ledger { width: 196mm; min-height: 281mm; border: 1px solid #9ca9a1; box-shadow: none; padding: 8mm 7mm; }
          .ledger-table { font-size: 12px; }
          .ledger-table thead { display: table-header-group; }
          .ledger-table tr, .ledger-box, .ledger-summary-grid { break-inside: avoid; page-break-inside: avoid; }
          .ledger-qr-card { break-inside: avoid; page-break-inside: avoid; }
          .ledger-section { break-inside: auto; }
        }
        @media screen and (max-width: 520px) {
          .ledger-summary-grid { grid-template-columns: 1fr; }
          .ledger-summary-grid .ledger-summary { grid-column: auto; }
          .ledger-qr-card { --qr-image-width: 260px; }
        }
      `}</style>

      <div className="ledger-actions print:hidden"><button type="button" onClick={() => window.print()}>Print / Save as PDF</button></div>
      <article className="corporate-ledger">
        <header className="ledger-header">
          <img src={logo} alt="Parnanetra logo" />
          <div className="ledger-company">
            <h1>{company.name}</h1>
            <p>{company.address}</p>
            <p>{company.phone} · {company.email}</p>
            <p>{company.website}</p>
          </div>
          <div className="ledger-title">
            <h2>Proforma</h2>
            <p>Combined Invoice</p>
            <p className="ledger-invoice-number">Invoice No: {invoice.invoiceNumber}</p>
            <p>{invoiceDate(invoice.invoiceDate)}</p>
          </div>
        </header>

        <div className="ledger-grid">
          <section className="ledger-box">
            <h3>Bill To / Farmer Details</h3>
            <div className="ledger-box-body">
              <p><strong>{farmer.name || "-"}</strong></p>
              <p>{[farmer.place, farmer.tahsil, farmer.district, farmer.state, farmer.pincode].filter(Boolean).join(", ") || "-"}</p>
              <p>Mobile: {farmer.number || "-"}</p>
              {farmer.additionalContactNumber && <p>Additional: {farmer.additionalContactNumber}{additionalContactDetails(farmer)}</p>}
              {farmer.aadhaarCardNumber && <p>Aadhaar: {farmer.aadhaarCardNumber}</p>}
              {farmer.panNumber && <p>PAN: {farmer.panNumber}</p>}
              {farmer.email && <p>Email: {farmer.email}</p>}
            </div>
          </section>
          <section className="ledger-box">
            <h3>Invoice Information</h3>
            <table className="ledger-meta">
              <tbody>
                <tr><td>Payment Place</td><td>{invoice.paymentPlace || "-"}</td></tr>
                <tr><td>Selected Plots</td><td>{plots.length}</td></tr>
                <tr><td>Total / Actual Acres</td><td>{invoice.totalAcres ?? invoice.acres} / {invoice.acres} acre(s)</td></tr>
                <tr><td>Estimated Yield</td><td>{invoice.estimatedYield || 0} MT</td></tr>
                <tr><td>GSTN</td><td>{bankDetails.gstn}</td></tr>
                <tr><td>HSN Code</td><td>{bankDetails.hsn}</td></tr>
              </tbody>
            </table>
          </section>
        </div>

        {productSummary.length > 0 && (
          <section className="ledger-section">
            <h3 className="ledger-section-title">Product Billing Summary</h3>
            <table className="ledger-table">
              <thead><tr><th style={{ width: "34%", textAlign: "left" }}>Product</th><th style={{ width: "12%" }}>Rate</th><th style={{ width: "13%" }}>Total bottles</th><th style={{ width: "13%" }}>Demo</th><th style={{ width: "13%" }}>Billed bottles</th><th style={{ width: "15%" }}>Amount</th></tr></thead>
              <tbody>{productSummary.map((item, index) => (
                <tr key={`${item.name}-${index}`}><td>{item.name}</td><td className="num">{Number(item.rate || 0).toLocaleString("en-IN")}</td><td className="num">{item.unit === "bottles" ? Number(item.requiredBottles || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 }) : "-"}</td><td className="num">{item.unit === "bottles" ? Number(item.demoMaterial || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 }) : "-"}</td><td className="num">{item.unit === "bottles" ? Number(item.billedBottles || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 }) : "-"}</td><td className="num">{money(item.totalAmount)}</td></tr>
              ))}</tbody>
            </table>
          </section>
        )}

        {plots.length > 0 && (
          <section className="ledger-section">
            <h3 className="ledger-section-title">Plot-wise Quantity and Crop Estimate</h3>
            <table className="ledger-table">
              <thead><tr><th style={{ width: "40%", textAlign: "left" }}>Plot / Crop</th><th style={{ width: "18%" }}>Actual Acres</th><th style={{ width: "20%" }}>Estimated Yield</th><th style={{ width: "22%" }}>Plot Amount</th></tr></thead>
              <tbody>{plots.map((plot) => (
                <tr key={plot.quotationId}><td>{plot.cropName}</td><td className="num">{plot.acres}</td><td className="num">{plot.estimatedYield} {plot.yieldUnit}</td><td className="num">{money((plot.items || []).reduce((sum, item) => sum + (Number(item.totalAmount) || 0), 0))}</td></tr>
              ))}</tbody>
              <tfoot><tr><td colSpan="2"></td><td>Cost / Acre</td><td className="num">{money(invoice.perAcreCost)}</td></tr><tr><td colSpan="2"></td><td>Cost / Metric Ton</td><td className="num">{money(invoice.perMetricTonneCost)}</td></tr></tfoot>
            </table>
          </section>
        )}

        {plots.length > 0 && (
          <section className="ledger-section">
            <h3 className="ledger-section-title">Crop-wise Product Details</h3>
            {plots.map((plot) => (
              <div key={`${plot.quotationId}-ledger-products`} style={{ marginTop: "6px", breakInside: "avoid" }}>
                <table className="ledger-table">
                  <thead><tr><th style={{ width: "34%", textAlign: "left" }}>{plot.cropName} - Product</th><th style={{ width: "14%" }}>Required</th><th style={{ width: "12%" }}>Demo</th><th style={{ width: "14%" }}>Billed Qty</th><th style={{ width: "10%" }}>Rate</th><th style={{ width: "16%" }}>Amount</th></tr></thead>
                  <tbody>{(plot.items || []).map((item, index) => (
                    <tr key={`${plot.quotationId}-${item.name}-${index}`}><td>{item.name}</td><td className="num">{item.quantity} {item.unit}</td><td className="num">{item.demoQuantity || 0} {item.unit}</td><td className="num">{item.billedQuantity ?? item.quantity} {item.unit}</td><td className="num">{Number(item.rate || 0).toLocaleString("en-IN")}</td><td className="num">{money(item.totalAmount)}</td></tr>
                  ))}
                  </tbody>
                   <tfoot><tr className="font-bold"><td>Total</td><td className="num">{getPlotTotals(plot.items).required}</td><td className="num">{getPlotTotals(plot.items).demo}</td><td className="num">{getPlotTotals(plot.items).billed}</td><td></td><td className="num">{money(getPlotTotals(plot.items).amount)}</td></tr></tfoot>
            
                </table>
              </div>
            ))}
          </section>
        )}

        <div className="ledger-summary-grid">
          <section className="ledger-box ledger-summary">
            <h3>Invoice Summary / GST / Payment</h3>
            <table className="ledger-meta">
              <tbody>
                <tr><td>Subtotal</td><td>{money(totals.subtotal)}</td></tr>
                <tr><td>Discount ({invoice.discountPercent || 0}%)</td><td>- {money(totals.discountAmount)}</td></tr>
                <tr><td>Taxable Amount</td><td>{money(totals.taxableAmount)}</td></tr>
                <tr><td>GST ({invoice.gstPercent || 0}%)</td><td>{money(totals.gstAmount)}</td></tr>
                <tr className="ledger-total"><td>Invoice Total</td><td>{money(totals.grandTotal)}</td></tr>
                <tr><td>Advance ({invoice.advancePercent || 0}%)</td><td>- {money(totals.advanceAmount)}</td></tr>
                <tr className="ledger-due"><td>Balance Due</td><td>{money(totals.balanceDue)}</td></tr>
              </tbody>
            </table>
          </section>
          <section className="ledger-box ledger-bank">
            <h3>Bank Details</h3>
            <table className="ledger-meta"><tbody>
              <tr><td>Account Name</td><td>{bankDetails.accountName}</td></tr>
              <tr><td>Bank</td><td>{bankDetails.bankName}</td></tr>
              <tr><td>Account No.</td><td>{bankDetails.accountNumber}</td></tr>
              <tr><td>IFSC</td><td>{bankDetails.ifsc}</td></tr>
              {/* <tr><td>HSN</td><td>{bankDetails.hsn}</td></tr> */}
            </tbody></table>
          </section>
          <section className="ledger-qr-card" aria-label="QR code payment details">
            <div className="ledger-qr-copy">
              <h3>Scan to Pay</h3>
            </div>
            <div className="ledger-qr-frame">
              <img src={qrCodeImage} alt="Scan here to pay QR code" />
            </div>
          </section>
        </div>

        {invoice.installments?.length > 0 && (
          <section className="ledger-section">
            <h3 className="ledger-section-title">Balance Payment Schedule</h3>
            <p style={{ margin: "5px 0", fontSize: "12px", color: "#647067" }}>Every {invoice.paymentIntervalDays} days · {invoice.installmentCount} installment(s){invoice.firstInstallmentPaid ? " · First installment paid" : ""}</p>
            <table className="ledger-table"><thead><tr><th style={{ width: "18%", textAlign: "left" }}>Installment</th><th style={{ width: "32%" }}>Due Date</th><th style={{ width: "28%" }}>Amount</th><th style={{ width: "22%" }}>Status</th></tr></thead><tbody>
              {invoice.installments.map((installment) => <tr key={installment.installmentNumber}><td>{installment.installmentNumber}</td><td className="center">{invoiceDate(installment.paidDate || installment.dueDate)}</td><td className="num">{money(installment.amount)}</td><td className="center">{installment.paid ? "Paid" : "Pending"}</td></tr>)}
            </tbody></table>
          </section>
        )}

        <div className="ledger-signatures"><div>Authorised Signatory</div><div>Receiver / Farmer Signature</div></div>
        <footer className="ledger-footer"><span>{company.address}</span><span>{company.email} · {company.phone}</span></footer>
      </article>
    </main>
  );
}

export default ProformaInvoice;
