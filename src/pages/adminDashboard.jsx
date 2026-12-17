import React, { useEffect, useState } from "react";
import axios from "axios";
import { BASE_URL } from "../config/baseURL";
import { useNavigate } from "react-router-dom";
import { FaPencil } from "react-icons/fa6";
import { useAuth } from "../context/AuthContext";
import { FaCheck, FaTrash, FaEdit } from "react-icons/fa";
import CommonAlert from "../components/CommonAlert";
import { updateProfile } from "../api/api";
import Loading from "../components/Loading";
import ConfirmDialog from "../components/ConfirmDialog";

import { useCallback } from "react";

const AccessSwitch = ({ checked, label, onChange }) => (
  <span className="inline-flex shrink-0 items-center gap-2">
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2 ${checked ? "bg-green-600" : "bg-gray-300"}`}
    >
      <span className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${checked ? "translate-x-5" : "translate-x-0.5"}`} />
    </button>
    <span className={`w-7 text-xs font-bold ${checked ? "text-green-700" : "text-gray-500"}`}>{checked ? "ON" : "OFF"}</span>
  </span>
);

export default function AdminDashboard() {
  const { auth, setAuth, logout } = useAuth();
  const navigate = useNavigate();
  const [users, setUsers] = useState([]);
  const [userPage, setUserPage] = useState(1);
  const [userTotalPages, setUserTotalPages] = useState(1);

  const [loading, setLoading] = useState(false);

  const [showModal, setShowModal] = useState(false);
  const [currentAdmin, setCurrentAdmin] = useState(null);
  const [form, setForm] = useState({
    place: "",
    tahsil: "",
    district: "",
    state: "",
  });

  const [alert, setAlert] = useState({
    message: "",
    type: "success",
  });

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState(null);
  const [selectedUserName, setSelectedUserName] = useState("");

  const token = sessionStorage.getItem("token");

  const currentRole = auth?.user?.role; // "admin" | "subadmin"
  const currentViewAccess = auth?.user?.viewAccess || "none";
  const visibleUsers = users.filter((u) => u._id !== currentAdmin?._id);
  const canShowEmptyUsersState = currentRole === "admin" || currentViewAccess !== "none";
  const canAccessQuotationCalendar = auth?.user?.role === "admin" || auth?.user?.canAccessQuotationCalendar;
  const canViewProformaInvoices = auth?.user?.role === "admin" || auth?.user?.canViewProformaInvoices;
  // const canManageFarmers = currentRole === "admin" || auth?.user?.canManageFarmers;

  // Fetch all users
  const getAllUsers = useCallback(async () => {
    setLoading(true);

    try {
      const response = await axios.get(`${BASE_URL}/auth/admin/get-users?page=${userPage}&pageSize=25`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      setUsers(response.data.users);
      setUserTotalPages(response.data.totalPages || 1);
    } catch (error) {
      console.error("Error fetching users:", error);
    } finally {
      setLoading(false);
    }
  }, [token, userPage]);

  // Approve user
  const approveUser = async (id) => {
    try {
      await axios.put(`${BASE_URL}/auth/admin/approve/${id}`, {}, { headers: { Authorization: `Bearer ${token}` } });
      getAllUsers();
    } catch (error) {
      console.error("Error approving user:", error);
    }
  };

  // Delete user
  const deleteUser = async (id) => {
    try {
      await axios.delete(`${BASE_URL}/auth/admin/delete/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      getAllUsers();
    } catch (error) {
      console.error("Error deleting user:", error);
    }
  };

  // Update user role
  // const updateRole = async (id, role) => {
  //   try {
  //     await axios.put(`${BASE_URL}/auth/admin/update-role/${id}`, { role }, { headers: { Authorization: `Bearer ${token}` } });
  //     getAllUsers();
  //   } catch (error) {
  //     console.error("Error updating role:", error);
  //   }
  // };

  useEffect(() => {
    getAllUsers();

    const loggedInUser = JSON.parse(sessionStorage.getItem("user"));
    setCurrentAdmin(loggedInUser);

    if (loggedInUser) {
      setForm({
        place: loggedInUser.place || "",
        tahsil: loggedInUser.tahsil || "",
        district: loggedInUser.district || "",
        state: loggedInUser.state || "",
      });
    }
  }, [getAllUsers]);

  const handleSaveProfile = async () => {
    try {
      await axios.put(`${BASE_URL}/auth/admin/edit/${currentAdmin._id}`, form, { headers: { Authorization: `Bearer ${token}` } });

      const updatedUser = { ...auth.user, ...form };

      // ✅ update context (this auto updates sessionStorage through useEffect)
      setAuth({
        ...auth,
        user: updatedUser,
      });

      setCurrentAdmin(updatedUser);
      setShowModal(false);
    } catch (error) {
      console.error("Update error:", error);
    }
  };

  const [editUserModal, setEditUserModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [editForm, setEditForm] = useState({
    name: "",
    email: "",
    number: "",
    role: "user",
    approved: false,
    isActive: true,
    status: "approved",
    place: "",
    tahsil: "",
    district: "",
    state: "",
    viewAccess: "none",
    canEditSchedule: false,
    canCreateCrop: false,
            canManageFarmers: false,
    canSeeSchedule: false,
    canRemoveSchedule: false,
    canAccessQuotationCalendar: false,
    canCreateQuotation: false,
    canActiveQuotation: false,
    canDeleteQuotation: false,
    canViewProformaInvoices: false,
  });

  const updateUserDetails = async () => {
    try {
      const res = await updateProfile(editForm, selectedUser._id);
      if (res) {
        const updatedUser = res.user || null;
        setAlert({
          message: "User Updated Successfully!",
          type: "success",
        });

        if (updatedUser && auth?.user?._id === updatedUser._id) {
          const mustLogout = updatedUser.isActive === false || !updatedUser.approved;

          setAuth({
            ...auth,
            user: updatedUser,
          });
          sessionStorage.setItem("user", JSON.stringify(updatedUser));

          if (mustLogout) {
            logout();
            return;
          }
        }

        setEditUserModal(false);
        getAllUsers();
      }
    } catch (error) {
      console.error("Update user error:", error);
    }
  };

  const openEditUserModal = (user) => {
    setSelectedUser(user);
    setEditForm({
      name: user.name || "",
      email: user.email || "",
      number: user.number || "",
      role: user.role || "user",
      approved: user.approved || false,
      isActive: user.isActive !== false,
      status: user.approved ? "approved" : "pending",
      place: user.place || "",
      tahsil: user.tahsil || "",
      district: user.district || "",
      state: user.state || "",
      viewAccess: user.viewAccess || "none",
      canEditSchedule: user.canEditSchedule || false,
      canCreateCrop: user.canCreateCrop || false,
      canManageFarmers: user.canManageFarmers || false,
      canSeeSchedule: user.canSeeSchedule || false,
      canRemoveSchedule: user.canRemoveSchedule || false,
      canAccessQuotationCalendar: user.canAccessQuotationCalendar || false,
      canCreateQuotation: user.canCreateQuotation || false,
      canActiveQuotation: user.canActiveQuotation || false,
      canDeleteQuotation: user.canDeleteQuotation || false,
      canViewProformaInvoices: user.canViewProformaInvoices || false,
    });
    setEditUserModal(true);
  };

  const isAdmin = currentRole === "admin";
  const isSubAdmin = currentRole === "subadmin";

  const canEditUser = (user) => {
    if (isAdmin) return true;
    if (isSubAdmin && user.role !== "admin") return true;
    return false;
  };

  // const canChangeRole = (user) => {
  //   if (isAdmin) return true;
  //   if (isSubAdmin && user.role !== "admin") return true;
  //   return false;
  // };

  const handleConfirmDelete = async () => {
    try {
      await deleteUser(selectedUserId); // 🔥 API call

      setConfirmOpen(false);
      setSelectedUserId(null);
      setSelectedUserName("");

      // Optional: refresh users list
      getAllUsers();
    } catch (err) {
      console.error(err);
      setConfirmOpen(false);
    }
  };

  return (
    <div className="page-shell w-full">
      <div className="container-pro max-w-full w-full px-0 panel-pro p-4 sm:p-6 lg:p-8">
        <h1 className="text-3xl font-bold text-green-700 mb-4">🛠️ Admin Dashboard</h1>

        <p className="text-lg mb-6 text-gray-700">Manage users, approve accounts, edit roles, and remove users.</p>

        {/* Users Table */}
        <div className="w-full">
          <div>
            {currentAdmin && (
              <div className="mb-6 rounded-2xl border border-green-900/10 bg-green-50/80 p-4 sm:p-5">
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
                  <p className="text-lg">
                    <span className="font-semibold">Name:</span> {currentAdmin.name}
                  </p>
                  <p className="text-lg">
                    <span className="font-semibold">Email:</span> {currentAdmin.email}
                  </p>

                  <p className="text-lg">
                    <span className="font-semibold">Role:</span> <span className="capitalize">{currentAdmin.role}</span>
                  </p>

                  <p className="text-lg">
                    <span className="font-semibold">Status:</span> <span className="text-green-600 font-bold">Approved ✔️</span>
                  </p>

                  <p className="text-lg">
                    <span className="font-semibold">Place:</span> {currentAdmin.place || "Not Updated"}
                  </p>
                  <p className="text-lg">
                    <span className="font-semibold">Tahsil:</span> {currentAdmin.tahsil || "Not Updated"}
                  </p>
                  <p className="text-lg">
                    <span className="font-semibold">District:</span> {currentAdmin.district || "Not Updated"}
                  </p>
                  <p className="text-lg">
                    <span className="font-semibold">State:</span> {currentAdmin.state || "Not Updated"}
                  </p>

                  <button onClick={() => setShowModal(true)} className="flex items-center gap-2 text-green-700 font-semibold hover:text-green-900">
                    <FaPencil /> Edit Profile
                  </button>
                </div>
              </div>
            )}
          </div>
          <div className="flex justify-start flex-wrap gap-3">
            <div className="mb-5 w-full rounded-2xl border border-green-900/10 bg-white p-5 shadow-sm sm:max-w-md mr-3">
              {" "}
              <h2 className="font-bold text-xl text-green-700 mb-2">📄 Quotations</h2> <p className="text-gray-700">Check your generated quotations.</p>{" "}
              <button onClick={() => navigate("/quotation/master")} className="mt-3 bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg">
                {" "}
                View Quotations{" "}
              </button>{" "}
            </div>{" "}
            {canAccessQuotationCalendar && (
              <>
              <div className="mb-5 w-full rounded-2xl border border-green-900/10 bg-white p-5 shadow-sm sm:max-w-md">
                <h2 className="font-bold text-xl text-green-700 mb-2">🗓️ Quotation Calendar</h2>
                <p className="text-gray-700">See quotation dates, farmer details, instructions, and send WhatsApp alerts from one place.</p>
                <button onClick={() => navigate("/quotation/calendar")} className="mt-3 bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg">
                  Open Calendar
                </button>
              </div>
              <div className="mb-5 w-full rounded-2xl border border-amber-200 bg-white p-5 shadow-sm sm:max-w-md">
                <h2 className="font-bold text-xl text-amber-700 mb-2">Upcoming Reminders</h2>
                <p className="text-gray-700">Track reminders due today, tomorrow, and within the next three days.</p>
                <button onClick={() => navigate("/quotation/reminders")} className="mt-3 bg-amber-500 hover:bg-amber-600 text-white px-4 py-2 rounded-lg">
                  Open Reminders
                </button>
              </div>
              </>
            )}
            {(isAdmin || canViewProformaInvoices) && (
              <div className="mb-5 w-full rounded-2xl border border-green-900/10 bg-white p-5 shadow-sm sm:max-w-md">
                <h2 className="mb-2 text-xl font-bold text-green-700">Master Data</h2>
                <p className="text-gray-700">{isAdmin ? "Manage relation options used in Farmer ID Master." : "View Proforma Invoices from the masters dashboard."}</p>
                <button onClick={() => navigate("/masters")} className="mt-3 rounded-lg bg-green-600 px-4 py-2 text-white hover:bg-green-700">Open Masters</button>
              </div>
            )}
            {/* {canManageFarmers && (
              <div className="mb-5 w-full rounded-2xl border border-green-900/10 bg-white p-5 shadow-sm sm:max-w-md">
                <h2 className="mb-2 text-xl font-bold text-green-700">Farmer ID Master</h2>
                <p className="text-gray-700">Add, update, and remove farmer records.</p>
                <button onClick={() => navigate("/farmers")} className="mt-3 rounded-lg bg-green-600 px-4 py-2 text-white hover:bg-green-700">
                  Open Farmer Master
                </button>
              </div>
            )} */}
          </div>
          {loading ? (
            <Loading />
          ) : (
            <div className="w-full overflow-x-auto border rounded-lg">
              {canShowEmptyUsersState && (
                <table className="table-pro w-full text-left">
                  <thead>
                    <tr>
                      <th className="p-3 min-w-[40px] text-center"></th>
                      <th className="p-3 min-w-[140px] text-center">Name</th>
                      <th className="p-3 min-w-[180px] text-center">Email</th>
                      <th className="p-3 min-w-[80px] text-center">Role</th>
                      {isAdmin && <th className="p-3 min-w-[110px] text-center">View Access</th>}
                      {isAdmin && <th className="p-2 min-w-[72px] text-center">Edit</th>}
                      {isAdmin && <th className="p-2 text-center min-w-[72px]">View</th>}
                      {isAdmin && <th className="p-2 text-center min-w-[92px]">Calendar</th>}
                      {isAdmin && <th className="p-2 text-center min-w-[72px]">Remove</th>}
                      <th className="p-3 text-center min-w-[80px]">Quotations</th>
                      {/* <th className="p-3 min-w-[100px] text-center">Status</th> */}
                      {isAdmin && <th className="p-3 text-center min-w-[140px]">Actions</th>}
                    </tr>
                  </thead>

                  <tbody>
                    {visibleUsers.length === 0 ? (
                      <tr>
                        <td colSpan={isAdmin ? 10 : 5} className="text-center p-4 text-gray-500">
                          No users found.
                        </td>
                      </tr>
                    ) : (
                      visibleUsers.map((u) => (
                  <tr key={u._id} className="px-2 border-b hover:bg-green-50 transition">
  <td className="w-6 p-1">
  <div
    className={`mx-auto h-[15px] w-[4px] rounded-full ${
      u.isActive === false
        ? "bg-red-600"
        : u.approved
        ? "bg-green-600"
        : "bg-yellow-500"
    }`}
    title={
      u.isActive === false
        ? "Inactive"
        : u.approved
        ? "Approved"
        : "Pending"
    }
  />
</td>
                          {/* NAME */}
                          <td className="p-1 font-medium text-gray-800 min-w-[140px]">{u.name}</td>

                          {/* EMAIL */}
                          <td className="p-1 text-gray-700 min-w-[180px] break-words">{u.email}</td>

                          {/* ROLE */}
                          <td className="p-1 capitalize min-w-[80px] text-center"> 
                            <span className="px-2 py-1 rounded-md bg-gray-200 text-sm font-semibold">{u.role}</span>
                          </td>

                          {isAdmin && (
                            <td className="p-1 min-w-[110px]  text-center">
                              <span className="text-sm font-semibold capitalize">{u.viewAccess || "none"}</span>
                            </td>
                          )}

                          {isAdmin && (
                            <td className="p-1 text-center min-w-[100px]">
                              <span
                                className={`inline-flex items-center rounded-full px-2 py-1 text-xs font-semibold ${u.canEditSchedule ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}
                              >
                                {u.canEditSchedule ? "Yes" : "No"}
                              </span>
                            </td>
                          )}

                          {isAdmin && (
                            <td className="p-1 text-center min-w-[100px]">
                              <span className={`inline-flex items-center rounded-full px-2 py-1 text-xs font-semibold ${u.canSeeSchedule ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}>
                                {u.canSeeSchedule ? "Yes" : "No"}
                              </span>
                            </td>
                          )}

                          {isAdmin && (
                            <td className="p-1 text-center min-w-[120px]">
                              <span
                                className={`inline-flex items-center rounded-full px-2 py-1 text-xs font-semibold ${u.canAccessQuotationCalendar ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}
                              >
                                {u.canAccessQuotationCalendar ? "Yes" : "No"}
                              </span>
                            </td>
                          )}

                          {isAdmin && (
                            <td className="p-1 text-center min-w-[100px]">
                              <span
                                className={`inline-flex items-center rounded-full px-2 py-1 text-xs font-semibold ${u.canRemoveSchedule ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}
                              >
                                {u.canRemoveSchedule ? "Yes" : "No"}
                              </span>
                            </td>
                          )}

                          {/* QUOTATIONS COUNT */}
                          <td className="p-1 text-center font-bold text-green-700 min-w-[90px]">{u.totalQuotations || 0}</td>

                          {/* STATUS */}
                          {/* <td className="p-1 text-center min-w-[70px]">
                            <div
                              className={`mx-auto h-[15px] w-[15px] rounded-full ${
                                u.isActive === false ? "bg-red-600" : u.approved ? "bg-green-600" : "bg-yellow-500"
                              }`}
                              title={u.isActive === false ? "Inactive" : u.approved ? "Approved" : "Pending"}
                            />
                          </td> */}

                          {/* ACTIONS */}
                          {isAdmin && (
                            <td className="p-1 min-w-[140px] ">
                              <div className="flex items-center gap-2 flex-wrap  justify-center d-flex">
                                {/* Role Change */}
                                {/* {canChangeRole(u) && (
                                  <select value={u.role} onChange={(e) => updateRole(u._id, e.target.value)} className="border px-2 py-1 rounded-md text-sm whitespace-nowrap">
                                    <option value="user">User</option>
                                    <option value="subadmin">Sub Admin</option>
                                    {isAdmin && <option value="admin">Admin</option>}
                                  </select>
                                )} */}

                                {/* Edit */}
                                {canEditUser(u) && (
                                  <button onClick={() => openEditUserModal(u)} className="bg-blue-600 hover:bg-blue-700 text-white p-2 rounded-full" title="Edit User">
                                    <FaEdit size={14} />
                                  </button>
                                )}

                                {/* Delete */}
                                <button
                                  onClick={() => {
                                    setSelectedUserId(u._id);
                                    setSelectedUserName(u.name);
                                    setConfirmOpen(true);
                                  }}
                                  className="bg-red-600 hover:bg-red-700 text-white p-2 rounded-full"
                                  title="Delete User"
                                >
                                  <FaTrash size={14} />
                                </button>

                                {/* Approve */}
                                {!u.approved && u.role !== "admin" && (
                                  <button onClick={() => approveUser(u._id)} className="bg-green-600 hover:bg-green-700 text-white p-2 rounded-full" title="Approve User">
                                    <FaCheck size={14} />
                                  </button>
                                )}
                              </div>
                            </td>
                          )}
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              )}
              {canShowEmptyUsersState && userTotalPages > 1 && (
              <div className="mt-4 flex items-center justify-center gap-3">
                <button
                  type="button"
                  className="btn-secondary disabled:opacity-50"
                  disabled={userPage === 1}
                  onClick={() => setUserPage((page) => page - 1)}
                >
                  Previous
                </button>
                <span className="text-sm text-gray-600">
                  Page {userPage} of {userTotalPages}
                </span>
                <button
                  type="button"
                  className="btn-secondary disabled:opacity-50"
                  disabled={userPage >= userTotalPages}
                  onClick={() => setUserPage((page) => page + 1)}
                >
                  Next
                </button>
              </div>
            )}
            </div>
          )}
        </div>
      </div>

      {/* Edit Profile Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 w-full max-w-md shadow-lg">
            <h2 className="text-xl font-bold text-green-700 mb-4">Edit Profile</h2>

            <div className="space-y-3">
              <div>
                <label className="font-semibold">Place:</label>
                <input name="place" value={form.place} onChange={(e) => setForm({ ...form, place: e.target.value })} className="w-full mt-1 p-2 border rounded" />
              </div>

              <div>
                <label className="font-semibold">Tahsil:</label>
                <input name="tahsil" value={form.tahsil} onChange={(e) => setForm({ ...form, tahsil: e.target.value })} className="w-full mt-1 p-2 border rounded" />
              </div>

              <div>
                <label className="font-semibold">District:</label>
                <input name="district" value={form.district} onChange={(e) => setForm({ ...form, district: e.target.value })} className="w-full mt-1 p-2 border rounded" />
              </div>

              <div>
                <label className="font-semibold">State:</label>
                <input name="state" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} className="w-full mt-1 p-2 border rounded" />
              </div>
            </div>

            <div className="flex justify-end gap-3 mt-5">
              <button onClick={() => setShowModal(false)} className="px-4 py-2 bg-gray-400 text-white rounded">
                Cancel
              </button>
              <button onClick={handleSaveProfile} className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700">
                Save
              </button>
            </div>
          </div>
        </div>
      )}

      {editUserModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4">
          <div className="max-h-[92vh] w-full max-w-6xl overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl sm:p-7">
            <h2 className="mb-2 text-2xl font-bold text-green-800">Edit User Details</h2>
            <p className="mb-6 text-sm text-slate-500">Update account information and access permissions.</p>

            {/* FORM GRID */}
            <div className="grid items-start grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
              <input placeholder="Full Name" value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} className="h-10 w-full self-start rounded-lg border border-slate-300 px-3 py-2" />

              <input placeholder="Email" value={editForm.email} onChange={(e) => setEditForm({ ...editForm, email: e.target.value })} className="h-10 w-full self-start rounded-lg border border-slate-300 px-3 py-2" />

              <input placeholder="Mobile Number" value={editForm.number} onChange={(e) => setEditForm({ ...editForm, number: e.target.value })} className="h-10 w-full self-start rounded-lg border border-slate-300 px-3 py-2" />

              <label className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3 lg:col-start-1">
                <span className="w-full text-sm font-semibold text-slate-700">Role</span>
                <select value={editForm.role} onChange={(e) => setEditForm({ ...editForm, role: e.target.value })} className="h-10 min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3">
                  <option value="user">User — basic access</option>
                  <option value="subadmin">Sub Admin — schedule support</option>
                  <option value="admin">Admin — full permissions</option>
                </select>
                <p className="w-full text-xs text-gray-500">Choose the permission level for this user.</p>
              </label>

              <label className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
                <span className="w-full text-sm font-semibold text-slate-700">Account status</span>
                <select
                  value={editForm.status}
                  onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}
                  className={`h-10 min-w-0 flex-1 rounded-lg border px-3 ${
                    editForm.status === "approved"
                      ? "bg-green-100 text-green-800 border-green-300"
                      : "bg-yellow-100 text-yellow-800 border-yellow-300"
                  }`}
                >
                  <option value="approved">Approved & Active</option>
                  <option value="pending">Pending approval</option>
                </select>
                <p className="w-full text-xs text-gray-500">Set whether the user can log in and whether their account is approved.</p>
              </label>

              <label className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
                <span className="w-full text-sm font-semibold text-slate-700">User visibility</span>
                <select value={editForm.viewAccess} onChange={(e) => setEditForm({ ...editForm, viewAccess: e.target.value })} className="h-10 min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3">
                  <option value="none">No user list access</option>
                  <option value="all-users">Can view all users</option>
                  <option value="subadmins">Can view subadmins only</option>
                </select>
                <p className="w-full text-xs text-gray-500">Control which users this user can see in the admin list.</p>
              </label>

              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 lg:col-start-1">
                <div className="flex min-h-10 items-center justify-between gap-3">
                  <span className="min-w-0 flex-1 text-sm font-medium">Can view farmer schedules</span>
                  <AccessSwitch checked={editForm.canSeeSchedule} label="Can view farmer schedules" onChange={(checked) => setEditForm({ ...editForm, canSeeSchedule: checked })} />
                </div>
                <p className="text-xs text-gray-500">Allows this user to view schedules created for farmers.</p>
              </div>

              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <div className="flex min-h-10 items-center justify-between gap-3">
                  <span className="min-w-0 flex-1 text-sm font-medium">Can create Schedule</span>
                  <AccessSwitch checked={editForm.canCreateCrop} label="Can create Schedule" onChange={(checked) => setEditForm({ ...editForm, canCreateCrop: checked })} />
                </div>
                <p className="text-xs text-gray-500">Allows this user to add new Crop/schedule.</p>
              </div>

              {/* <div className="flex flex-col gap-1 rounded border bg-white p-3">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm font-medium">Can manage Farmer ID Master</span>
                  <AccessSwitch checked={editForm.canManageFarmers} label="Can manage Farmer ID Master" onChange={(checked) => setEditForm({ ...editForm, canManageFarmers: checked })} />
                </div>
                <p className="text-xs text-gray-500">Allows this subadmin to add, edit, and delete farmer records.</p>
              </div> */}

              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <div className="flex min-h-10 items-center justify-between gap-3">
                  <span className="min-w-0 flex-1 text-sm font-medium">Can generate or update schedules</span>
                  <AccessSwitch checked={editForm.canEditSchedule} label="Can generate or update schedules" onChange={(checked) => setEditForm({ ...editForm, canEditSchedule: checked })} />
                </div>
                <p className="text-xs text-gray-500">Allows opening the schedule editor and saving schedule changes.</p>
              </div>

              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <div className="flex min-h-10 items-center justify-between gap-3">
                  <span className="min-w-0 flex-1 text-sm font-medium">Can remove schedules</span>
                  <AccessSwitch checked={editForm.canRemoveSchedule} label="Can remove schedules" onChange={(checked) => setEditForm({ ...editForm, canRemoveSchedule: checked })} />
                </div>
                <p className="text-xs text-gray-500">Allows deleting schedules (use with caution).</p>
              </div>

              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <div className="flex min-h-10 items-center justify-between gap-3">
                  <span className="min-w-0 flex-1 text-sm font-medium">Can access quotation calendar</span>
                  <AccessSwitch checked={editForm.canAccessQuotationCalendar} label="Can access quotation calendar" onChange={(checked) => setEditForm({ ...editForm, canAccessQuotationCalendar: checked })} />
                </div>
                <p className="text-xs text-gray-500">Allows opening the shared quotation calendar and sending reminders.</p>
              </div>

              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <div className="flex min-h-10 items-center justify-between gap-3">
                  <span className="min-w-0 flex-1 text-sm font-medium">Can create quotations</span>
                  <AccessSwitch checked={editForm.canCreateQuotation} label="Can create quotations" onChange={(checked) => setEditForm({ ...editForm, canCreateQuotation: checked })} />
                </div>
                <p className="text-xs text-gray-500">Allows generating quotations from the crop list.</p>
              </div>

              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <div className="flex min-h-10 items-center justify-between gap-3">
                  <span className="min-w-0 flex-1 text-sm font-medium">Can activate / deactivate quotations</span>
                  <AccessSwitch checked={editForm.canActiveQuotation} label="Can activate or deactivate quotations" onChange={(checked) => setEditForm({ ...editForm, canActiveQuotation: checked })} />
                </div>
                <p className="text-xs text-gray-500">When enabled the user can toggle a quotation's active state (affects calendar visibility).</p>
              </div>

              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <div className="flex min-h-10 items-center justify-between gap-3">
                  <span className="min-w-0 flex-1 text-sm font-medium">Can delete quotations</span>
                  <AccessSwitch checked={editForm.canDeleteQuotation} label="Can delete quotations" onChange={(checked) => setEditForm({ ...editForm, canDeleteQuotation: checked })} />
                </div>
                <p className="text-xs text-gray-500">Allows this subadmin to delete quotations from Quotation Master.</p>
              </div>

              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <div className="flex min-h-10 items-center justify-between gap-3">
                  <span className="min-w-0 flex-1 text-sm font-medium">Can view Proforma Invoices</span>
                  <AccessSwitch checked={editForm.canViewProformaInvoices} label="Can view Proforma Invoices" onChange={(checked) => setEditForm({ ...editForm, canViewProformaInvoices: checked })} />
                </div>
                <p className="text-xs text-gray-500">Allows viewing the Proforma Invoices card and invoice list.</p>
              </div>

              <input placeholder="Place" value={editForm.place} onChange={(e) => setEditForm({ ...editForm, place: e.target.value })} className="h-10 w-full self-start rounded-lg border border-slate-300 px-3 py-2 lg:col-start-1" />

              <input placeholder="Tahsil" value={editForm.tahsil} onChange={(e) => setEditForm({ ...editForm, tahsil: e.target.value })} className="h-10 w-full self-start rounded-lg border border-slate-300 px-3 py-2" />

              <input placeholder="District" value={editForm.district} onChange={(e) => setEditForm({ ...editForm, district: e.target.value })} className="h-10 w-full self-start rounded-lg border border-slate-300 px-3 py-2" />

              <input placeholder="State" value={editForm.state} onChange={(e) => setEditForm({ ...editForm, state: e.target.value })} className="h-10 w-full self-start rounded-lg border border-slate-300 px-3 py-2" />
            </div>

            {/* ACTIONS */}
            <div className="flex justify-end gap-4 mt-6">
              <button onClick={() => setEditUserModal(false)} className="px-5 py-2 bg-gray-400 text-white rounded-lg">
                Cancel
              </button>

              <button onClick={updateUserDetails} className="px-5 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700">
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}

      <CommonAlert message={alert.message} type={alert.type} onClose={() => setAlert({ ...alert, message: "" })} />
      <ConfirmDialog
        isOpen={confirmOpen}
        title="Delete User"
        message={`Are you sure you want to delete "${selectedUserName}"?`}
        confirmText="Yes, Delete"
        cancelText="Cancel"
        onConfirm={handleConfirmDelete}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}
