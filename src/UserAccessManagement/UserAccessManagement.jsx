import React, { useCallback, useEffect, useMemo, useState } from "react";
import { AlertCircle, Check, Filter, Search, ShieldAlert, UserCog, X } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import UserAccessDetails from "./UserAccessDetails";
import UserAccessSummary from "./UserAccessSummary";
import UserAccessTable from "./UserAccessTable";
import { fetchAllUsers, updateUserAccess } from "./userAccessService";

const PAGE_SIZE = 10;
const permissionKeys = ["canSeeSchedule", "canCreateCrop", "canCreateFarmerId", "canDeleteFarmerId", "canEditSchedule", "canRemoveSchedule", "canAccessQuotationCalendar", "canCreateQuotation", "canActiveQuotation", "canDeleteQuotation", "canViewProformaInvoices"];
const getCount = (user) => permissionKeys.filter((key) => user[key]).length;
const toStatus = (user) => user.isActive === false ? "disabled" : user.approved ? "active" : "pending";

export default function UserAccessManagement() {
  const { auth } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [role, setRole] = useState("all");
  const [accountStatus, setAccountStatus] = useState("all");
  const [permissionLevel, setPermissionLevel] = useState("all");
  const [location, setLocation] = useState("all");
  const [page, setPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");

  const loadUsers = useCallback(async () => {
    setLoading(true); setError("");
    try { setUsers(await fetchAllUsers()); } catch (requestError) { setError(requestError.response?.data?.message || "Could not load users."); } finally { setLoading(false); }
  }, []);
  useEffect(() => { loadUsers(); }, [loadUsers]);

  const locationOptions = useMemo(() => [...new Set(users.map((user) => [user.place, user.tahsil, user.district, user.state].filter(Boolean).join(", ")).filter(Boolean))].sort(), [users]);
  const filteredUsers = useMemo(() => users.filter((user) => {
    const haystack = `${user.name || ""} ${user.email || ""} ${user.number || ""}`.toLowerCase();
    const userLocation = [user.place, user.tahsil, user.district, user.state].filter(Boolean).join(", ");
    const matchesQuery = !query.trim() || haystack.includes(query.trim().toLowerCase());
    const matchesRole = role === "all" || user.role === role;
    const matchesStatus = accountStatus === "all" || toStatus(user) === accountStatus;
    const matchesLocation = location === "all" || userLocation === location;
    const matchesPermission = permissionLevel === "all" || (permissionLevel === "none" ? getCount(user) === 0 : permissionLevel === "some" ? getCount(user) > 0 : getCount(user) >= 5);
    return matchesQuery && matchesRole && matchesStatus && matchesLocation && matchesPermission;
  }).sort((a, b) => (a.name || "").localeCompare(b.name || "")), [users, query, role, accountStatus, location, permissionLevel]);
  const totalPages = Math.max(1, Math.ceil(filteredUsers.length / PAGE_SIZE));
  const visibleUsers = filteredUsers.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  useEffect(() => { setPage(1); }, [query, role, accountStatus, location, permissionLevel]);
  useEffect(() => { if (page > totalPages) setPage(totalPages); }, [page, totalPages]);

  const saveUser = async (changes) => {
    setSaving(true); setNotice("");
    try { await updateUserAccess(selectedUser._id, changes); setNotice("Access updated successfully."); setSelectedUser(null); await loadUsers(); } catch (requestError) { setError(requestError.response?.data?.message || "Could not save access changes."); } finally { setSaving(false); }
  };
  const updateSelection = (id) => setSelectedIds((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
  const selectVisible = (checked) => setSelectedIds((current) => checked ? [...new Set([...current, ...visibleUsers.map((user) => user._id)])] : current.filter((id) => !visibleUsers.some((user) => user._id === id)));
  const bulkUpdate = async (field, value) => {
    if (!selectedIds.length || !window.confirm(`Apply this change to ${selectedIds.length} selected user(s)?`)) return;
    setSaving(true); setError("");
    try { await Promise.all(selectedIds.map((id) => updateUserAccess(id, field === "status" ? { status: value } : { [field]: value }))); setSelectedIds([]); setNotice("Bulk access update completed."); await loadUsers(); } catch (requestError) { setError(requestError.response?.data?.message || "Bulk update failed."); } finally { setSaving(false); }
  };

  if (auth.user?.role !== "admin") return <main className="mx-auto max-w-xl px-4 py-20"><div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-amber-900"><ShieldAlert className="mb-3" /><h1 className="text-xl font-black">Administrator access required</h1><p className="mt-2 text-sm">This independent access master is restricted to administrators.</p></div></main>;
  if (selectedUser) return <UserAccessDetails user={selectedUser} saving={saving} onBack={() => setSelectedUser(null)} onSave={saveUser} />;

  return <main className="min-h-[calc(100vh-80px)] bg-[#f7fbf8] px-4 py-8 sm:px-6 lg:px-8"><div className="mx-auto max-w-[1500px]">
    <div className="mb-7 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between"><div><p className="text-sm font-black uppercase tracking-wide text-green-700">Administration</p><h1 className="mt-1 text-3xl font-black text-slate-950 sm:text-4xl">User Access Management Master</h1><p className="mt-2 max-w-2xl text-sm leading-7 text-slate-600">Manage existing account access and permissions from one dedicated workspace.</p></div><div className="flex items-center gap-2 rounded-xl border border-green-200 bg-white px-4 py-3 text-sm font-bold text-green-800"><UserCog size={18} /> Admin-only workspace</div></div>
    {notice && <div className="mb-4 flex items-center gap-2 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm font-bold text-green-800"><Check size={17} />{notice}<button className="ml-auto" onClick={() => setNotice("")} aria-label="Dismiss"><X size={16} /></button></div>}
    {error && <div className="mb-4 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-bold text-red-800"><AlertCircle size={17} />{error}</div>}
    <UserAccessSummary users={users} />
    <div className="mt-7 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"><div className="flex flex-col gap-3 xl:flex-row xl:items-center"><label className="relative min-w-0 flex-1"><Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search name, email, or mobile number" className="w-full rounded-lg border border-slate-300 py-2.5 pl-9 pr-3 text-sm focus:border-green-600 focus:outline-none focus:ring-2 focus:ring-green-100" /></label><div className="flex items-center gap-2 text-xs font-black uppercase text-slate-500"><Filter size={15} /> Filters</div><select value={role} onChange={(event) => setRole(event.target.value)} className="rounded-lg border border-slate-300 px-3 py-2.5 text-sm"><option value="all">All roles</option><option value="admin">Admin</option><option value="subadmin">Sub Admin</option><option value="user">User</option></select><select value={accountStatus} onChange={(event) => setAccountStatus(event.target.value)} className="rounded-lg border border-slate-300 px-3 py-2.5 text-sm"><option value="all">All statuses</option><option value="active">Active</option><option value="pending">Pending</option><option value="disabled">Disabled</option></select><select value={location} onChange={(event) => setLocation(event.target.value)} className="max-w-[180px] rounded-lg border border-slate-300 px-3 py-2.5 text-sm"><option value="all">All locations</option>{locationOptions.map((item) => <option key={item} value={item}>{item}</option>)}</select><select value={permissionLevel} onChange={(event) => setPermissionLevel(event.target.value)} className="rounded-lg border border-slate-300 px-3 py-2.5 text-sm"><option value="all">All permissions</option><option value="none">No permissions</option><option value="some">1+ enabled</option><option value="many">5+ enabled</option></select></div></div>
    {selectedIds.length > 0 && <div className="mt-4 flex flex-wrap items-center gap-2 rounded-xl border border-green-200 bg-green-50 p-3"><span className="mr-2 text-sm font-black text-green-900">{selectedIds.length} selected</span><button disabled={saving} onClick={() => bulkUpdate("canCreateFarmerId", true)} className="rounded-lg bg-green-700 px-3 py-2 text-xs font-bold text-white disabled:opacity-50">Enable Farmer IDs</button><button disabled={saving} onClick={() => bulkUpdate("canCreateFarmerId", false)} className="rounded-lg border border-green-300 bg-white px-3 py-2 text-xs font-bold text-green-800 disabled:opacity-50">Disable Farmer IDs</button><button disabled={saving} onClick={() => bulkUpdate("status", "approved")} className="rounded-lg border border-green-300 bg-white px-3 py-2 text-xs font-bold text-green-800 disabled:opacity-50">Approve &amp; activate</button><button disabled={saving} onClick={() => bulkUpdate("status", "pending")} className="rounded-lg border border-amber-300 bg-white px-3 py-2 text-xs font-bold text-amber-800 disabled:opacity-50">Set pending</button><select disabled={saving} defaultValue="" onChange={(event) => { if (event.target.value) bulkUpdate("role", event.target.value); event.target.value = ""; }} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-700"><option value="">Assign role...</option><option value="user">User</option><option value="subadmin">Sub Admin</option><option value="admin">Admin</option></select></div>}
    <div className="mt-4">{loading ? <div className="rounded-2xl border border-slate-200 bg-white p-14 text-center font-bold text-slate-500">Loading users...</div> : <UserAccessTable users={visibleUsers} selectedIds={selectedIds} onSelect={updateSelection} onSelectAll={selectVisible} onManage={setSelectedUser} page={page} totalPages={totalPages} onPageChange={setPage} />}</div>
  </div></main>;
}
