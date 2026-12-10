import React, { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { getProformaInvoiceById } from "../api/api";
import logo from "../assets/logo.jpg";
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
  hsn: "31010099",
};

const money = (amount) => `₹${(Number(amount) || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const invoiceDate = (date) => new Date(date).toLocaleDateString("en-GB");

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
              <h2 className="mb-2 font-bold text-green-900">Plot-wise Estimate</h2>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-sm">
                  <thead>
                    <tr className="bg-green-800 text-white">
                      <th className="border p-2 text-left">Plot / Crop</th>
                      <th className="border p-2">Actual acres</th>
                      <th className="border p-2">Estimated yield</th>
                      <th className="border p-2">Plot-wise amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {invoice.plots.map((plot) => (
                      <tr key={plot.quotationId}>
                        <td className="max-w-[260px] whitespace-normal break-words border p-2">{plot.cropName}</td>
                        <td className="border p-2 text-center">{plot.acres}</td>
                        <td className="border p-2 text-center">{plot.estimatedYield} {plot.yieldUnit}</td>
                        <td className="border p-2 text-right">{money((plot.items || []).reduce((sum, item) => sum + (Number(item.totalAmount) || 0), 0))}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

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
                      </table>
                    </div>
                  </div>
                ))}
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
                <dt className="font-semibold">GSTN</dt><dd>{bankDetails.gstn}</dd>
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

export default ProformaInvoice;
