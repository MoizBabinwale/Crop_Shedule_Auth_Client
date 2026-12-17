import React, { useEffect, useState, useCallback } from "react";
import { getAllQuotations, deleteQuotation, getUserQuotations, updateQuotation, updateQuotationActiveState, getQuotationById } from "../api/api";
import { useNavigate } from "react-router-dom";
import banner from "../assets/images.jpg";
import Loading from "../components/Loading";
import { FaEye, FaEdit, FaTrash } from "react-icons/fa";
import CommonAlert from "../components/CommonAlert";
import { useAuth } from "../context/AuthContext";
import ConfirmDialog from "../components/ConfirmDialog";

const toDateInputValue = (date) => {
  if (!date) return "";

  if (typeof date === "string") {
    const match = date.match(/^(\d{4}-\d{2}-\d{2})/);
    if (match) return match[1];
  }

  const d = new Date(date);

  if (isNaN(d.getTime())) return "";

  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const toQuotationDate = (value) => {
  if (!value) return null;
  const date = new Date(`${value}T12:00:00.000Z`);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
};

function QuotationMaster() {
  const navigate = useNavigate();

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleteId, setDeleteId] = useState(null);
  const [deleteCropName, setDeleteCropName] = useState("");
  // const user = JSON.parse(sessionStorage.getItem("user"));
  // const role = user?.role;

  const { auth, loading: authLoading } = useAuth();

  const role = auth.user?.role;
  const userId = auth.user?._id;
  const canDeleteQuotations = role === "admin" || (role === "subadmin" && auth.user?.canDeleteQuotation);

  const [quotations, setQuotations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  // Alert
  const [alert, setAlert] = useState({ message: "", type: "success" });

  // Edit Modal
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editId, setEditId] = useState(null);
  const [editData, setEditData] = useState({
    cropName: "",
    acres: "",
    quotationDate: "",
    createdAt: "",
    farmerInfo: { name: "", place: "", number: "", _id: "", entityType: "User", tahsil: "", district: "", state: "" },
  });

  const ITEMS_PER_PAGE = 50;
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  /* ---------------- FETCH QUOTATIONS ---------------- */
  const fetchQuotations = useCallback(async () => {
    if (authLoading || !userId) return;

    try {
      setLoading(true);
      const res = role === "admin" || role === "subadmin"
        ? await getAllQuotations({ page: currentPage, pageSize: ITEMS_PER_PAGE, search })
        : await getUserQuotations({ page: currentPage, pageSize: ITEMS_PER_PAGE });

      setQuotations(res?.quotations || []);
      setTotalPages(res?.totalPages || 1);
    } catch (err) {
      console.error(err);
      setAlert({ message: "Failed to load quotations ❌", type: "error" });
    } finally {
      setLoading(false);
    }
  }, [authLoading, role, userId, currentPage, search]);

  useEffect(() => {
    fetchQuotations();
  }, [fetchQuotations]);

  /* ---------------- DELETE ---------------- */
  const handleDelete = async () => {
    try {
      await deleteQuotation(deleteId);

      setAlert({
        message: `Quotation "${deleteCropName}" deleted successfully ✅`,
        type: "success",
      });

      fetchQuotations();
      if ((currentPage - 1) * ITEMS_PER_PAGE >= filteredQuotations.length - 1) {
        setCurrentPage((p) => Math.max(p - 1, 1));
      }
    } catch (err) {
      console.error(err);
      setAlert({ message: "Failed to delete quotation ❌", type: "error" });
    } finally {
      setConfirmOpen(false);
      setDeleteId(null);
      setDeleteCropName("");
    }
  };

  const openDeleteConfirm = (id, cropName) => {
    setDeleteId(id);
    setDeleteCropName(cropName);
    setConfirmOpen(true);
  };

  /* ---------------- VIEW ---------------- */
  const handleView = (id) => navigate(`/schedule/quotation/${id}`);

  /* ---------------- EDIT ---------------- */
 const handleEdit = async (id) => {
  try {
    const res = await getQuotationById(id);

    console.log("FULL QUOTATION:", res);
    console.log("quotationDate FROM API:", res?.quotationDate);
    console.log("createdAt FROM API:", res?.createdAt);

    setEditId(id);

    const resolvedFarmerId =
      res?.farmerInfo?._id?._id ||
      res?.farmerInfo?._id ||
      "";

    setEditData({
      ...res,

      // ONLY use quotationDate here
      quotationDate: toDateInputValue(res?.quotationDate || res?.createdAt),

      createdAt: res?.createdAt || "",

      farmerInfo: {
        name: res?.farmerInfo?.name || "",
        place: res?.farmerInfo?.place || "",
        number: res?.farmerInfo?.number || "",
        _id: resolvedFarmerId,
        entityType: res?.farmerInfo?.entityType || "User",
        tahsil: res?.farmerInfo?.tahsil || "",
        district: res?.farmerInfo?.district || "",
        state: res?.farmerInfo?.state || "",
      },
    });

    setEditModalOpen(true);
  } catch (err) {
    console.error(err);
  }
};

  const saveEdit = async () => {
    try {
      const mobileDigits = String(editData.farmerInfo?.number || "").replace(/\D/g, "");
      if (!editData.quotationDate) {
        setAlert({ message: "Quotation date is required", type: "error" });
        return;
      }
      if (mobileDigits.length !== 10 && !(mobileDigits.startsWith("91") && mobileDigits.length === 12)) {
        setAlert({ message: "A valid 10-digit mobile number is required ❌", type: "error" });
        return;
      }
      await updateQuotation(editId, {
        ...editData,
        quotationDate: toQuotationDate(editData.quotationDate),
      });
      setEditModalOpen(false);
      fetchQuotations();
      setAlert({ message: "Quotation updated successfully ✅", type: "success" });
    } catch (err) {
      console.error(err);
      setAlert({ message: "Update failed ❌", type: "error" });
    }
  };

  const toggleQuotationActive = async (id, newState) => {
    try {
      await updateQuotationActiveState(id, newState);
      setAlert({ message: `Quotation ${newState ? "activated" : "deactivated"} ✅`, type: "success" });
      fetchQuotations();
    } catch (err) {
      console.error(err);
      setAlert({ message: "Failed to change quotation state ❌", type: "error" });
    }
  };

  // FILTER (ADMIN ONLY)
  const filteredQuotations = quotations;
  const paginatedQuotations = quotations;

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      {/* HEADER */}
      <div className="relative overflow-hidden rounded-2xl shadow bg-white mb-6">
        <img src={banner} alt="Quotation Banner" className="w-fit h-40 object-cover opacity-80" />
        <div className="absolute inset-0 bg-gradient-to-r from-green-700/70 to-green-500/60"></div>

        <div className="absolute inset-0 flex flex-col justify-center px-6">
          <h1 className="text-3xl md:text-4xl font-bold text-white drop-shadow">Quotation Master</h1>
          <p className="text-white/90 mt-1 text-sm md:text-base">Manage, view, and organize crop quotations.</p>
        </div>
      </div>

      {/* SEARCH */}
      {(role === "admin" || role === "subadmin") && (
        <div className="mb-4">
          <input type="text" placeholder="Search by Farmer / Place / Crop / Generated By" className="p-3 w-full border border-green-600 rounded-lg" value={search} onChange={(e) => { setSearch(e.target.value); setCurrentPage(1); }} />
        </div>
      )}

      {/* TABLE */}
      {loading ? (
        <p className="p-6 text-lg">
          <Loading />
        </p>
      ) : (
        <div className="bg-white rounded-xl shadow p-5">
          <h2 className="text-xl font-semibold text-gray-800 border-l-4 border-green-600 pl-3 mb-4">All Quotations</h2>

          <div className="overflow-x-auto rounded-lg border border-gray-200">
            <table className="min-w-full bg-white">
              <thead className="bg-green-600 text-white">
                <tr>
                  <th className="p-3 text-left">#</th>
                  <th className="p-3 text-left">Crop Name</th>
                  <th className="p-3 text-left">Farmer Name</th>
                  <th className="p-3 text-left">Place</th>
                  <th className="p-3 text-left">Generated By</th>
                  <th className="p-3 text-left">Acres</th>
                  <th className="p-3 text-left">Quotation Date</th>
                  <th className="p-3 text-left">Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredQuotations.length > 0 ? (
                  paginatedQuotations.map((q, index) => (
                    <tr key={q._id} className="border-b hover:bg-gray-100 transition">
                      <td className="p-3">{(currentPage - 1) * ITEMS_PER_PAGE + index + 1}</td>

                      <td className="p-3 font-medium">{q.cropName}</td>
                      <td className="p-3 font-medium">{q.farmerInfo?.name}</td>
                      <td className="p-3 font-medium">{q.farmerInfo?.place}</td>
                      <td className="p-3">
                        <p className="font-medium">{q.creator?.name || "Unknown"}</p>
                        {q.creator?.email && <p className="text-xs text-gray-500">{q.creator.email}</p>}
                      </td>
                      <td className="p-3">{q.acres}</td>
                      <td className="p-3">{new Date(q.quotationDate || q.createdAt).toLocaleDateString()}</td>

                      <td className="p-3 flex gap-4 items-center">
                        {/* VIEW */}
                        <button onClick={() => handleView(q._id)} className="text-blue-600 hover:text-blue-800" title="View">
                          <FaEye size={18} />
                        </button>

                        {/* ADMIN / SUBADMIN */}
                        {(role === "admin" || role === "subadmin") && (
                          <>
                            <button onClick={() => handleEdit(q._id)} className="text-green-600 hover:text-green-800" title="Edit">
                              <FaEdit size={18} />
                            </button>

                            {canDeleteQuotations && (
                              <button onClick={() => openDeleteConfirm(q._id, q.cropName)} className="text-red-600 hover:text-red-800" title="Delete">
                                <FaTrash size={18} />
                              </button>
                            )}

                            {/* Activate / Deactivate */}
                            {(auth.user?.role === "admin" || auth.user?.canActiveQuotation) && (
                              (() => {
                                const isActive = q.isActive !== false; // treat undefined as active
                                return (
                                  <button
                                    onClick={() => toggleQuotationActive(q._id, !isActive)}
                                    className={`px-2 py-1 rounded text-sm ${isActive ? "bg-amber-600 text-white" : "bg-green-400 text-white"}`}
                                    title={isActive ? "Deactivate quotation" : "Activate quotation"}
                                  >
                                    {isActive ? "Deactivate" : "Activate"}
                                  </button>
                                );
                              })()
                            )}
                          </>
                        )}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="6" className="text-center p-6 text-gray-500">
                      No quotations found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
            {/* PAGINATION */}
            {totalPages > 1 && (
              <div className="flex justify-center items-center gap-2 mt-6 flex-wrap">
                <button disabled={currentPage === 1} onClick={() => setCurrentPage((p) => p - 1)} className="px-4 py-2 rounded bg-gray-300 disabled:opacity-50">
                  Prev
                </button>

                {[...Array(totalPages)].map((_, i) => (
                  <button key={i} onClick={() => setCurrentPage(i + 1)} className={`px-4 py-2 rounded ${currentPage === i + 1 ? "bg-green-600 text-white" : "bg-gray-200 hover:bg-gray-300"}`}>
                    {i + 1}
                  </button>
                ))}

                <button disabled={currentPage === totalPages} onClick={() => setCurrentPage((p) => p + 1)} className="px-4 py-2 rounded bg-gray-300 disabled:opacity-50">
                  Next
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* --- EDIT MODAL --- */}
      {editModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex justify-center items-center">
          <div className="bg-white p-6 rounded-xl shadow-lg w-[90%] md:w-[400px]">
            <h3 className="text-xl font-bold mb-4">Edit Quotation</h3>

            <input type="text" value={editData.cropName} onChange={(e) => setEditData({ ...editData, cropName: e.target.value })} className="w-full border p-2 rounded mb-3" placeholder="Crop Name" />

            <input type="number" value={editData.acres} onChange={(e) => setEditData({ ...editData, acres: e.target.value })} className="w-full border p-2 rounded mb-3" placeholder="Acres" />

            <label className="block text-sm font-medium text-gray-700 mb-1">Quotation Date</label>
          <input
  type="date"
  value={editData.quotationDate || ""}
  onChange={(e) =>
    setEditData({
      ...editData,
      quotationDate: e.target.value,
    })
  }
  className="w-full border p-2 rounded mb-3"
  required
/>

            <input
              type="text"
              value={editData.farmerInfo.name}
              onChange={(e) => setEditData({ ...editData, farmerInfo: { ...editData.farmerInfo, name: e.target.value } })}
              className="w-full border p-2 rounded mb-3"
              placeholder="Farmer Name"
            />

            <input
              type="text"
              value={editData.farmerInfo.place}
              onChange={(e) => setEditData({ ...editData, farmerInfo: { ...editData.farmerInfo, place: e.target.value } })}
              className="w-full border p-2 rounded mb-3"
              placeholder="Place"
            />

            <input
              type="tel"
              value={editData.farmerInfo.number || ""}
              onChange={(e) => setEditData({ ...editData, farmerInfo: { ...editData.farmerInfo, number: e.target.value } })}
              className="w-full border p-2 rounded mb-3"
              placeholder="Mobile Number"
              maxLength={12}
              required
            />

            <div className="flex justify-end gap-3 mt-4">
              <button onClick={() => setEditModalOpen(false)} className="px-4 py-2 bg-gray-400 rounded text-white">
                Cancel
              </button>
              <button onClick={saveEdit} className="px-4 py-2 bg-green-600 rounded text-white">
                Save
              </button>
            </div>
          </div>
        </div>
      )}

      <CommonAlert message={alert.message} type={alert.type} onClose={() => setAlert({ message: "", type: "success" })} />
      <ConfirmDialog
        isOpen={confirmOpen}
        title="Delete Quotation"
        message={`Do you really want to delete "${deleteCropName}" quotation?`}
        confirmText="Yes, Delete"
        cancelText="Cancel"
        onConfirm={handleDelete}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}

export default QuotationMaster;
