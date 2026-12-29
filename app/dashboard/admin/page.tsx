"use client";
import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  LuLayoutDashboard,
  LuMegaphone,
  LuUsers,
  LuBuilding2,
  LuLogOut,
  LuPlus,
  LuPencil,
  LuTrash2,
  LuX,
  LuCheck,
  LuUser,
  LuBell,
  LuMenu,
} from "react-icons/lu";

interface User {
  id: number;
  name: string;
  email: string;
  role: string;
  createdAt: string;
}

interface Announcement {
  id: number;
  title: string;
  content: string;
  postedBy: string;
  createdAt: string;
}

interface Employee {
  id: number;
  name: string;
  email: string;
  designation: string;
  departmentId: number;
  department?: { name: string };
}

interface Department {
  id: number;
  name: string;
}

const NAV_ITEMS = [
  { key: "dashboard", label: "Dashboard", Icon: LuLayoutDashboard },
  { key: "announcements", label: "Announcements", Icon: LuMegaphone },
  { key: "employees", label: "Employees", Icon: LuUsers },
  { key: "departments", label: "Departments", Icon: LuBuilding2 },
];

export default function AdminDashboard() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState("dashboard");
  const [user, setUser] = useState<User | null>(null);
  const [toast, setToast] = useState<{ msg: string; type: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [deptName, setDeptName] = useState("");

  // Data
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);

  // Modals
  const [annModal, setAnnModal] = useState<{ open: boolean; editing: Announcement | null }>({
    open: false,
    editing: null,
  });
  const [annForm, setAnnForm] = useState({ title: "", content: "" });

  const [empModal, setEmpModal] = useState<{ open: boolean; editing: Employee | null }>({
    open: false,
    editing: null,
  });
  const [empForm, setEmpForm] = useState({
    name: "",
    email: "",
    designation: "",
    departmentId: "",
  });

  const [delModal, setDelModal] = useState<{
    open: boolean;
    type: string;
    id: number;
    name: string;
  } | null>(null);

  const showToast = (msg: string, type = "info") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchAll = useCallback(async () => {
    try {
      const [annRes, empRes, deptRes] = await Promise.all([
        fetch("/api/announcements"),
        fetch("/api/employees"),
        fetch("/api/departments"),
      ]);
      const [annData, empData, deptData] = await Promise.all([
        annRes.json(),
        empRes.json(),
        deptRes.json(),
      ]);

      if ([annRes, empRes, deptRes].some((res) => res.status === 401)) {
        localStorage.removeItem("hrm_user");
        router.replace("/login");
        return;
      }

      if (annData.success) setAnnouncements(annData.data || []);
      if (empData.success) setEmployees(empData.data || []);
      if (deptData.success) setDepartments(deptData.data || []);
    } catch {
      showToast("Failed to load admin data", "error");
    }
  }, [router]);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch("/api/auth/me");
        const data = await res.json();
        if (!data.success || !data.data) {
          localStorage.removeItem("hrm_user");
          router.replace("/login");
          return;
        }
        if (data.data.role !== "ADMIN") {
          router.replace("/dashboard/employee");
          return;
        }
        localStorage.setItem("hrm_user", JSON.stringify(data.data));
        setUser(data.data);
        fetchAll();
      } catch {
        router.replace("/login");
      }
    };
    load();
  }, [router, fetchAll]);

  // Announcement CRUD
  const openNewAnnouncement = () => {
    setAnnForm({ title: "", content: "" });
    setAnnModal({ open: true, editing: null });
  };

  const openEditAnnouncement = (a: Announcement) => {
    setAnnForm({ title: a.title, content: a.content });
    setAnnModal({ open: true, editing: a });
  };

  const saveAnnouncement = async () => {
    if (!annForm.title.trim() || !annForm.content.trim()) {
      return showToast("Please fill all fields", "error");
    }
    setLoading(true);
    try {
      const isEdit = !!annModal.editing;
      const url = isEdit
        ? `/api/announcements/${annModal.editing!.id}`
        : "/api/announcements";
      const method = isEdit ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...annForm, postedBy: user?.name || "Admin" }),
      });
      const data = await res.json();
      if (data.success) {
        showToast(isEdit ? "Announcement updated!" : "Announcement posted!", "success");
        setAnnModal({ open: false, editing: null });
        fetchAll();
      } else {
        showToast(data.message || "Failed to save", "error");
      }
    } catch {
      showToast("Network error", "error");
    } finally {
      setLoading(false);
    }
  };

  // Employee CRUD
  const openNewEmployee = () => {
    setEmpForm({ name: "", email: "", designation: "", departmentId: "" });
    setEmpModal({ open: true, editing: null });
  };

  const openEditEmployee = (e: Employee) => {
    setEmpForm({
      name: e.name,
      email: e.email,
      designation: e.designation,
      departmentId: String(e.departmentId),
    });
    setEmpModal({ open: true, editing: e });
  };

  const saveEmployee = async () => {
    if (
      !empForm.name.trim() ||
      !empForm.email.trim() ||
      !empForm.designation.trim() ||
      !empForm.departmentId
    ) {
      return showToast("Please fill all fields", "error");
    }
    setLoading(true);
    try {
      const isEdit = !!empModal.editing;
      const url = isEdit ? `/api/employees/${empModal.editing!.id}` : "/api/employees";
      const method = isEdit ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...empForm,
          departmentId: parseInt(empForm.departmentId),
        }),
      });
      const data = await res.json();
      if (data.success) {
        showToast(isEdit ? "Employee updated!" : "Employee added!", "success");
        setEmpModal({ open: false, editing: null });
        fetchAll();
      } else {
        showToast(data.message || "Failed to save employee", "error");
      }
    } catch {
      showToast("Network error", "error");
    } finally {
      setLoading(false);
    }
  };

  const saveDepartment = async () => {
    if (!deptName.trim()) return showToast("Enter a department name", "error");
    setLoading(true);
    try {
      const res = await fetch("/api/departments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: deptName.trim() }),
      });
      const data = await res.json();
      if (data.success) {
        showToast("Department added", "success");
        setDeptName("");
        fetchAll();
      } else {
        showToast(data.message || "Failed to add department", "error");
      }
    } catch {
      showToast("Network error", "error");
    } finally {
      setLoading(false);
    }
  };

  const confirmDelete = async () => {
    if (!delModal) return;
    try {
      const url =
        delModal.type === "announcement"
          ? `/api/announcements/${delModal.id}`
          : `/api/employees/${delModal.id}`;
      const res = await fetch(url, { method: "DELETE" });
      const data = await res.json();
      if (data.success) {
        showToast("Deleted successfully", "success");
        fetchAll();
      } else {
        showToast(data.message || "Delete failed", "error");
      }
    } catch {
      showToast("Network error", "error");
    } finally {
      setDelModal(null);
    }
  };

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      // ignore
    }
    localStorage.removeItem("hrm_user");
    router.push("/login");
  };

  const inputStyle =
    "hrm-input w-full px-3.5 py-2.5 text-sm";
  const labelStyle =
    "block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5";

  return (
    <div className="flex h-screen overflow-hidden bg-[#eef3fb] text-slate-800 antialiased font-sans">
      {/* Toast */}
      {toast && (
        <div
          className={`fixed top-5 right-5 z-50 px-4 py-3 rounded-xl shadow-lg flex items-center gap-2 text-sm font-medium text-white transition-all ${
            toast.type === "success"
              ? "bg-emerald-600"
              : toast.type === "error"
              ? "bg-rose-600"
              : "bg-blue-600"
          }`}
        >
          {toast.type === "success" ? <LuCheck size={16} /> : null}
          <span>{toast.msg}</span>
        </div>
      )}

      {sidebarOpen && (
        <button
          className="fixed inset-0 z-30 bg-black/40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close menu"
        />
      )}

      {/* ─── Sidebar (Fixed Left Side, No Page Scroll) ─── */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-[#0a101f] text-slate-300 h-screen flex flex-col justify-between p-4 shrink-0 select-none overflow-y-auto transition-transform lg:static lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div>
          {/* Top Brand with Gold 'HR' Badge */}
          <div className="flex items-center gap-3 px-2 py-4 mb-4">
            <div className="w-9 h-9 rounded-lg bg-[#eab308] text-slate-950 font-black text-xs flex items-center justify-center tracking-tight shadow-sm shrink-0">
              HR
            </div>
            <div>
              <p className="text-white font-bold text-sm tracking-wide leading-none">HRM</p>
              <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider mt-1">
                ADMIN WORKSPACE
              </p>
            </div>
          </div>

          {/* Navigation Items */}
          <nav className="space-y-1.5">
            {NAV_ITEMS.map(({ key, label, Icon }) => {
              const isActive = activeTab === key;
              return (
                <button
                  key={key}
                  onClick={() => {
                    setActiveTab(key);
                    setSidebarOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl font-medium text-sm transition-all text-left ${
                    isActive
                      ? "hrm-nav-active font-semibold"
                      : "hrm-nav-idle"
                  }`}
                >
                  <Icon size={18} className="shrink-0" />
                  <span>{label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* User Profile at Bottom */}
        <div className="border-t border-slate-800/80 pt-4 px-2 flex items-center justify-between">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-full bg-[#2563eb] text-white font-bold flex items-center justify-center text-xs shrink-0 shadow-sm">
              {user?.name?.charAt(0)?.toUpperCase() || "A"}
            </div>
            <div className="min-w-0">
              <p className="text-white font-semibold text-sm leading-tight truncate capitalize">
                {user?.name || "Admin"}
              </p>
              <p className="text-slate-400 text-xs truncate">Administrator</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            title="Logout"
            className="text-slate-400 hover:text-white hover:bg-rose-500/20 p-2 rounded-lg transition-colors"
          >
            <LuLogOut size={16} />
          </button>
        </div>
      </aside>

      {/* ─── Main Content Area (Scrolls independently) ─── */}
      <div className="flex-1 flex flex-col min-w-0 h-screen overflow-y-auto">
        {/* Top Header Bar */}
        <header className="px-4 sm:px-8 pt-5 pb-2 flex items-center justify-between shrink-0">
          <button
            onClick={() => setSidebarOpen(true)}
            className="lg:hidden w-9 h-9 rounded-xl border border-slate-200 bg-white flex items-center justify-center text-slate-600 hover:bg-blue-50 hover:text-blue-700 hover:border-blue-300"
            aria-label="Open menu"
          >
            <LuMenu size={18} />
          </button>
          <button
            onClick={() => setActiveTab("announcements")}
            className="ml-auto w-9 h-9 rounded-xl border border-slate-200 bg-white flex items-center justify-center text-slate-600 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 transition-colors shadow-sm relative"
          >
            <LuBell size={18} />
            {announcements.length > 0 && (
              <span className="absolute top-2 right-2 w-2 h-2 bg-blue-600 rounded-full" />
            )}
          </button>
        </header>

        {/* Dynamic Tab Content */}
        <main className="px-4 sm:px-8 pt-3 pb-10 flex-1">
          {/* DASHBOARD OVERVIEW */}
          {activeTab === "dashboard" && (
            <div>
              {/* Header greeting */}
              <div className="mb-7">
                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                  SYSTEM OVERVIEW
                </p>
                <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight">
                  Welcome, {user?.name || "Admin"}.
                </h2>
                <p className="text-sm text-slate-500 mt-1">
                  Manage announcements, employees, and organizational departments.
                </p>
              </div>

              {/* 4 Stat Cards Row */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
                {/* Card 1: TOTAL EMPLOYEES */}
                <div className="hrm-card p-5 bg-gradient-to-br from-white to-blue-50">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold tracking-wider text-blue-500 uppercase">
                      TOTAL EMPLOYEES
                    </span>
                    <span className="w-8 h-8 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center">
                      <LuUsers size={16} />
                    </span>
                  </div>
                  <p className="text-3xl font-extrabold text-slate-900 mt-2 mb-1 tracking-tight">
                    {String(employees.length).padStart(2, "0")}
                  </p>
                  <p className="text-xs text-slate-400 font-medium">Registered staff</p>
                </div>

                {/* Card 2: DEPARTMENTS */}
                <div className="hrm-card p-5 bg-gradient-to-br from-white to-teal-50">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold tracking-wider text-teal-600 uppercase">
                      DEPARTMENTS
                    </span>
                    <span className="w-8 h-8 rounded-lg bg-teal-100 text-teal-700 flex items-center justify-center">
                      <LuBuilding2 size={16} />
                    </span>
                  </div>
                  <p className="text-3xl font-extrabold text-slate-900 mt-2 mb-1 tracking-tight">
                    {String(departments.length).padStart(2, "0")}
                  </p>
                  <p className="text-xs text-slate-400 font-medium">Active units</p>
                </div>

                {/* Card 3: ANNOUNCEMENTS */}
                <div className="hrm-card p-5 bg-gradient-to-br from-white to-amber-50">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold tracking-wider text-amber-600 uppercase">
                      ANNOUNCEMENTS
                    </span>
                    <span className="w-8 h-8 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center">
                      <LuMegaphone size={16} />
                    </span>
                  </div>
                  <p className="text-3xl font-extrabold text-slate-900 mt-2 mb-1 tracking-tight">
                    {String(announcements.length).padStart(2, "0")}
                  </p>
                  <p className="text-xs text-slate-400 font-medium">Published notices</p>
                </div>

                {/* Card 4: Solid Royal Blue ROLE Card */}
                <div className="bg-gradient-to-br from-[#2563eb] to-[#1d4ed8] text-white rounded-2xl p-5 shadow-[0_10px_24px_rgba(37,99,235,0.28)] relative overflow-hidden transition-transform hover:-translate-y-0.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold tracking-wider text-white/80 uppercase">
                      ROLE
                    </span>
                    <LuUser size={18} className="text-white" />
                  </div>
                  <p className="text-2xl font-bold text-white mt-2 mb-1 tracking-tight">
                    Administrator
                  </p>
                  <p className="text-xs text-white/80 font-medium">Full management access</p>
                </div>
              </div>

              {/* Action Buttons & Recent List */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Recent Announcements (7 cols) */}
                <div className="lg:col-span-7 hrm-card p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h4 className="text-base font-bold text-slate-900">Recent Announcements</h4>
                    <button
                      onClick={openNewAnnouncement}
                      className="hrm-btn-primary flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg"
                    >
                      <LuPlus size={14} /> New Post
                    </button>
                  </div>

                  {announcements.length === 0 ? (
                    <div className="py-8 text-center">
                      <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-500 flex items-center justify-center mx-auto mb-2">
                        <LuMegaphone size={18} />
                      </div>
                      <p className="text-sm font-bold text-slate-800">No announcements yet</p>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Post an announcement to notify your employees.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {announcements.slice(0, 3).map((a) => (
                        <div
                          key={a.id}
                          className="hrm-row p-3.5 rounded-xl border border-slate-100 bg-[#f8fbff] flex items-start justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-slate-800 leading-snug">
                              {a.title}
                            </p>
                            <p className="text-xs text-slate-500 mt-1 line-clamp-1">
                              {a.content}
                            </p>
                            <p className="text-[11px] text-slate-400 mt-1.5 font-medium">
                              {new Date(a.createdAt).toLocaleDateString("en-US", {
                                day: "numeric",
                                month: "short",
                              })}
                            </p>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              onClick={() => openEditAnnouncement(a)}
                              className="p-1.5 rounded-lg hover:bg-slate-200/60 text-slate-500 hover:text-blue-600 transition-colors"
                            >
                              <LuPencil size={14} />
                            </button>
                            <button
                              onClick={() =>
                                setDelModal({
                                  open: true,
                                  type: "announcement",
                                  id: a.id,
                                  name: a.title,
                                })
                              }
                              className="p-1.5 rounded-lg hover:bg-rose-50 text-slate-400 hover:text-rose-600 transition-colors"
                            >
                              <LuTrash2 size={14} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Employees Quick View (5 cols) */}
                <div className="lg:col-span-5 hrm-card p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h4 className="text-base font-bold text-slate-900">Staff Members</h4>
                    <button
                      onClick={openNewEmployee}
                      className="flex items-center gap-1.5 bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold px-3 py-1.5 rounded-lg transition-all shadow-sm hover:-translate-y-0.5"
                    >
                      <LuPlus size={14} /> Add
                    </button>
                  </div>

                  {employees.length === 0 ? (
                    <div className="py-8 text-center">
                      <LuUsers size={32} className="text-slate-300 mx-auto mb-2" />
                      <p className="text-slate-700 font-bold text-sm">No employees found</p>
                      <p className="text-slate-400 text-xs mt-0.5">Click Add to register employees.</p>
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {employees.slice(0, 4).map((e) => (
                        <div
                          key={e.id}
                          className="hrm-row flex items-center justify-between p-3 rounded-xl border border-slate-100 bg-[#f8fbff]"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center text-xs font-bold shrink-0">
                              {e.name.charAt(0).toUpperCase()}
                            </div>
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-slate-800 leading-tight truncate">
                                {e.name}
                              </p>
                              <p className="text-[11px] text-slate-400 truncate">
                                {e.designation}
                              </p>
                            </div>
                          </div>
                          <span className="text-[10px] font-semibold bg-white border border-slate-200 text-slate-600 px-2 py-0.5 rounded-md shrink-0">
                            {e.department?.name || "Dept"}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ANNOUNCEMENTS TAB (Admin Can Create, Edit, Delete) */}
          {activeTab === "announcements" && (
            <div className="max-w-4xl space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-xl font-bold text-slate-900">All Announcements</h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Create, update or delete announcements visible to employees.
                  </p>
                </div>
                <button
                  onClick={openNewAnnouncement}
                  className="hrm-btn-primary flex items-center gap-2 text-xs font-semibold px-4 py-2.5 rounded-xl"
                >
                  <LuPlus size={16} /> Post Announcement
                </button>
              </div>

              {announcements.length === 0 ? (
                <div className="hrm-card p-12 text-center">
                  <LuMegaphone size={36} className="text-slate-300 mx-auto mb-2" />
                  <p className="text-slate-700 font-bold text-base">No announcements yet</p>
                  <p className="text-slate-400 text-xs mt-1">
                    Click &quot;Post Announcement&quot; above to create one.
                  </p>
                </div>
              ) : (
                <div className="space-y-3.5">
                  {announcements.map((a) => (
                    <div
                      key={a.id}
                      className="hrm-card p-5 flex items-start justify-between gap-4"
                    >
                      <div className="flex items-start gap-3.5">
                        <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-500 flex items-center justify-center shrink-0 mt-0.5">
                          <LuMegaphone size={18} />
                        </div>
                        <div>
                          <h4 className="text-base font-bold text-slate-900">{a.title}</h4>
                          <p className="text-sm text-slate-600 mt-1 leading-relaxed">
                            {a.content}
                          </p>
                          <div className="flex items-center gap-3 mt-3 text-xs text-slate-400 font-medium">
                            <span>Author: {a.postedBy}</span>
                            <span>•</span>
                            <span>
                              {new Date(a.createdAt).toLocaleDateString("en-US", {
                                day: "numeric",
                                month: "short",
                                year: "numeric",
                              })}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          onClick={() => openEditAnnouncement(a)}
                          className="w-8 h-8 rounded-lg border border-slate-200 bg-white hover:bg-blue-50 hover:border-blue-300 text-slate-600 hover:text-blue-600 flex items-center justify-center transition-colors shadow-sm"
                        >
                          <LuPencil size={15} />
                        </button>
                        <button
                          onClick={() =>
                            setDelModal({
                              open: true,
                              type: "announcement",
                              id: a.id,
                              name: a.title,
                            })
                          }
                          className="w-8 h-8 rounded-lg border border-slate-200 bg-white hover:bg-rose-50 hover:border-rose-300 text-slate-600 hover:text-rose-600 flex items-center justify-center transition-colors shadow-sm"
                        >
                          <LuTrash2 size={15} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* EMPLOYEES TAB (Admin Can Add, Edit, Delete) */}
          {activeTab === "employees" && (
            <div className="max-w-5xl space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-xl font-bold text-slate-900">Manage Employees</h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    View employee list, edit assignments, or add new personnel.
                  </p>
                </div>
                <button
                  onClick={openNewEmployee}
                  className="hrm-btn-primary flex items-center gap-2 text-xs font-semibold px-4 py-2.5 rounded-xl"
                >
                  <LuPlus size={16} /> Add Employee
                </button>
              </div>

              <div className="hrm-card overflow-x-auto">
                {employees.length === 0 ? (
                  <div className="p-12 text-center">
                    <LuUsers size={36} className="text-slate-300 mx-auto mb-2" />
                    <p className="text-slate-700 font-bold text-base">No employees found</p>
                    <p className="text-slate-400 text-xs mt-1">Click &quot;Add Employee&quot; to begin.</p>
                  </div>
                ) : (
                  <table className="w-full text-left">
                    <thead className="bg-[#eff6ff] border-b border-blue-100">
                      <tr>
                        {["Employee", "Email", "Designation", "Department", "Actions"].map((h) => (
                          <th
                            key={h}
                            className="px-5 py-3.5 text-xs font-bold text-slate-500 uppercase tracking-wider"
                          >
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-sm">
                      {employees.map((e) => (
                        <tr key={e.id} className="hrm-row transition-colors">
                          <td className="px-5 py-3.5">
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center text-xs font-bold shrink-0">
                                {e.name.charAt(0).toUpperCase()}
                              </div>
                              <span className="font-semibold text-slate-900">{e.name}</span>
                            </div>
                          </td>
                          <td className="px-5 py-3.5 text-slate-600">{e.email}</td>
                          <td className="px-5 py-3.5">
                            <span className="bg-slate-100 text-slate-700 text-xs font-medium px-2.5 py-1 rounded-md">
                              {e.designation}
                            </span>
                          </td>
                          <td className="px-5 py-3.5 text-slate-600 font-medium">
                            {e.department?.name || "—"}
                          </td>
                          <td className="px-5 py-3.5">
                            <div className="flex items-center gap-2">
                              <button
                                onClick={() => openEditEmployee(e)}
                                className="p-1.5 rounded-lg border border-slate-200 hover:bg-blue-50 hover:border-blue-300 text-slate-600 hover:text-blue-600 transition-colors"
                              >
                                <LuPencil size={14} />
                              </button>
                              <button
                                onClick={() =>
                                  setDelModal({
                                    open: true,
                                    type: "employee",
                                    id: e.id,
                                    name: e.name,
                                  })
                                }
                                className="p-1.5 rounded-lg border border-slate-200 hover:bg-rose-50 hover:border-rose-300 text-slate-600 hover:text-rose-600 transition-colors"
                              >
                                <LuTrash2 size={14} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          )}

          {/* DEPARTMENTS TAB */}
          {activeTab === "departments" && (
            <div className="max-w-4xl space-y-5">
              <div>
                <h3 className="text-xl font-bold text-slate-900">Departments</h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Overview of organizational branches and member counts.
                </p>
              </div>

              <div className="hrm-card p-4 flex flex-col sm:flex-row gap-3">
                <input
                  type="text"
                  className={inputStyle}
                  placeholder="Add a department, e.g. Sales"
                  value={deptName}
                  onChange={(e) => setDeptName(e.target.value)}
                />
                <button
                  onClick={saveDepartment}
                  disabled={loading}
                  className="hrm-btn-primary flex items-center justify-center gap-2 text-xs font-semibold px-4 py-2.5 rounded-xl disabled:opacity-60 shrink-0"
                >
                  <LuPlus size={16} /> Add Department
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {departments.map((d) => {
                  const count = employees.filter((e) => e.departmentId === d.id).length;
                  return (
                    <div
                      key={d.id}
                      className="hrm-card p-5"
                    >
                      <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mb-3">
                        <LuBuilding2 size={20} />
                      </div>
                      <h4 className="text-base font-bold text-slate-900">{d.name}</h4>
                      <p className="text-xs text-slate-400 mt-1">
                        {count} {count === 1 ? "Employee" : "Employees"} assigned
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </main>
      </div>

      {/* ─── Modal: Announcement Create / Edit ─── */}
      {annModal.open && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg border border-slate-200">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900">
                {annModal.editing ? "Edit Announcement" : "Post New Announcement"}
              </h3>
              <button
                onClick={() => setAnnModal({ open: false, editing: null })}
                className="text-slate-400 hover:text-slate-700 hover:bg-slate-100 p-1 rounded-lg transition-colors"
              >
                <LuX size={18} />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className={labelStyle}>Announcement Title</label>
                <input
                  type="text"
                  className={inputStyle}
                  placeholder="e.g. Office Holiday Notice"
                  value={annForm.title}
                  onChange={(e) => setAnnForm({ ...annForm, title: e.target.value })}
                />
              </div>
              <div>
                <label className={labelStyle}>Message / Details</label>
                <textarea
                  rows={4}
                  className={`${inputStyle} resize-none`}
                  placeholder="Write the announcement description..."
                  value={annForm.content}
                  onChange={(e) => setAnnForm({ ...annForm, content: e.target.value })}
                />
              </div>
              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  onClick={() => setAnnModal({ open: false, editing: null })}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 text-xs font-semibold hover:bg-slate-100 hover:border-slate-300 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={saveAnnouncement}
                  disabled={loading}
                  className="hrm-btn-primary px-5 py-2.5 rounded-xl text-xs font-semibold disabled:opacity-60"
                >
                  {loading ? "Saving..." : annModal.editing ? "Update Post" : "Publish"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ─── Modal: Employee Create / Edit ─── */}
      {empModal.open && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md border border-slate-200">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900">
                {empModal.editing ? "Edit Employee" : "Add New Employee"}
              </h3>
              <button
                onClick={() => setEmpModal({ open: false, editing: null })}
                className="text-slate-400 hover:text-slate-700 hover:bg-slate-100 p-1 rounded-lg transition-colors"
              >
                <LuX size={18} />
              </button>
            </div>
            <div className="p-6 space-y-3.5">
              <div>
                <label className={labelStyle}>Full Name</label>
                <input
                  type="text"
                  className={inputStyle}
                  placeholder="John Doe"
                  value={empForm.name}
                  onChange={(e) => setEmpForm({ ...empForm, name: e.target.value })}
                />
              </div>
              <div>
                <label className={labelStyle}>Email Address</label>
                <input
                  type="email"
                  className={inputStyle}
                  placeholder="john@company.com"
                  value={empForm.email}
                  onChange={(e) => setEmpForm({ ...empForm, email: e.target.value })}
                />
              </div>
              <div>
                <label className={labelStyle}>Designation</label>
                <input
                  type="text"
                  className={inputStyle}
                  placeholder="Software Engineer"
                  value={empForm.designation}
                  onChange={(e) => setEmpForm({ ...empForm, designation: e.target.value })}
                />
              </div>
              <div>
                <label className={labelStyle}>Department</label>
                <select
                  className={inputStyle}
                  value={empForm.departmentId}
                  onChange={(e) => setEmpForm({ ...empForm, departmentId: e.target.value })}
                >
                  <option value="">Select Department</option>
                  {departments.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  onClick={() => setEmpModal({ open: false, editing: null })}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 text-xs font-semibold hover:bg-slate-100 hover:border-slate-300 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={saveEmployee}
                  disabled={loading}
                  className="hrm-btn-primary px-5 py-2.5 rounded-xl text-xs font-semibold disabled:opacity-60"
                >
                  {loading ? "Saving..." : empModal.editing ? "Update Member" : "Save Member"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ─── Modal: Delete Confirmation ─── */}
      {delModal?.open && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm p-6 border border-slate-200 text-center">
            <div className="w-12 h-12 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto mb-3">
              <LuTrash2 size={22} />
            </div>
            <h4 className="text-base font-bold text-slate-900 mb-1">Confirm Deletion</h4>
            <p className="text-xs text-slate-500 mb-5">
              Are you sure you want to remove &quot;{delModal.name}&quot;? This action cannot be
              undone.
            </p>
            <div className="flex items-center gap-3">
              <button
                onClick={() => setDelModal(null)}
                className="flex-1 py-2.5 rounded-xl border border-slate-200 text-slate-600 text-xs font-semibold hover:bg-slate-100 hover:border-slate-300 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={confirmDelete}
                className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 hover:shadow-md text-white text-xs font-semibold transition-all shadow-sm"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
