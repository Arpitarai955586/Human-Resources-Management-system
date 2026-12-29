"use client";
import { useState, useEffect, useCallback, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import {
  LuLayoutDashboard,
  LuClock,
  LuMegaphone,
  LuUser,
  LuCalendar,
  LuBell,
  LuChevronLeft,
  LuChevronRight,
  LuCheck,
  LuLogOut,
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

interface Attendance {
  id: number;
  date: string;
  clockIn?: string;
  clockOut?: string;
  status: string;
}

const NAV_ITEMS = [
  { key: "dashboard", label: "Dashboard", Icon: LuLayoutDashboard },
  { key: "attendance", label: "Attendance", Icon: LuClock },
  { key: "announcements", label: "Announcements", Icon: LuMegaphone },
  { key: "profile", label: "My Profile", Icon: LuUser },
];

const FULL_MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
const DAYS_HEADER = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

let cachedNow = 0;
function subscribeToClock(onStoreChange: () => void) {
  cachedNow = Date.now();
  onStoreChange();
  const timer = setInterval(() => {
    cachedNow = Date.now();
    onStoreChange();
  }, 1000);
  return () => clearInterval(timer);
}
function getClockSnapshot() {
  return cachedNow;
}
function getServerClockSnapshot() {
  return 0;
}

export default function EmployeeDashboard() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState("dashboard");
  const [user, setUser] = useState<User | null>(null);
  const [toast, setToast] = useState<{ msg: string; type: string } | null>(null);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [attendances, setAttendances] = useState<Attendance[]>([]);
  const [todayRecord, setTodayRecord] = useState<Attendance | null>(null);
  const [clockLoading, setClockLoading] = useState(false);
  const nowMs = useSyncExternalStore(
    subscribeToClock,
    getClockSnapshot,
    getServerClockSnapshot
  );
  const currentTime = nowMs ? new Date(nowMs) : null;
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Calendar State
  const [calendarView, setCalendarView] = useState<{
    year: number;
    month: number;
  } | null>(null);
  const visibleCalendar =
    calendarView ||
    (currentTime
      ? { year: currentTime.getFullYear(), month: currentTime.getMonth() }
      : null);

  const showToast = useCallback((msg: string, type = "info") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  }, []);

  const localDateString = (date = new Date()) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  };

  const fetchData = useCallback(async (u: User) => {
    try {
      const todayStr = localDateString();
      const [annRes, attRes] = await Promise.all([
        fetch("/api/announcements"),
        fetch(`/api/attendance?userId=${u.id}`),
      ]);
      if (annRes.status === 401 || attRes.status === 401) {
        localStorage.removeItem("hrm_user");
        router.replace("/login");
        return;
      }
      const [annData, attData] = await Promise.all([annRes.json(), attRes.json()]);

      if (annData.success) setAnnouncements(annData.data || []);
      if (attData.success) {
        const records: Attendance[] = attData.data || [];
        setAttendances(records);
        const todayRec = records.find((r) => r.date === todayStr);
        setTodayRecord(todayRec || null);
      }
    } catch {
      showToast("Failed to load dashboard data", "error");
    }
  }, [router, showToast]);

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
        if (data.data.role === "ADMIN") {
          router.replace("/dashboard/admin");
          return;
        }
        localStorage.setItem("hrm_user", JSON.stringify(data.data));
        setUser(data.data);
        fetchData(data.data);
      } catch {
        router.replace("/login");
      }
    };
    load();
  }, [router, fetchData]);

  const handleClockAction = async (action: "clockIn" | "clockOut") => {
    if (!user) return;
    setClockLoading(true);
    try {
      const res = await fetch("/api/attendance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: user.id, action, date: localDateString() }),
      });
      const data = await res.json();
      if (data.success) {
        showToast(data.message, "success");
        fetchData(user);
      } else {
        showToast(data.message || "Action failed", "error");
      }
    } catch {
      showToast("Network error", "error");
    } finally {
      setClockLoading(false);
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

  // Calendar calculations
  const daysInMonth = visibleCalendar
    ? new Date(visibleCalendar.year, visibleCalendar.month + 1, 0).getDate()
    : 0;
  const firstDayIndex = visibleCalendar
    ? new Date(visibleCalendar.year, visibleCalendar.month, 1).getDay()
    : 0;
  const attendMap = new Map(attendances.map((a) => [a.date, a]));

  const prevMonth = () => {
    setCalendarView(() => {
      const v = visibleCalendar;
      if (!v) return null;
      return v.month === 0 ? { year: v.year - 1, month: 11 } : { ...v, month: v.month - 1 };
    });
  };
  const nextMonth = () => {
    setCalendarView(() => {
      const v = visibleCalendar;
      if (!v) return null;
      return v.month === 11 ? { year: v.year + 1, month: 0 } : { ...v, month: v.month + 1 };
    });
  };

  const today = currentTime;
  const presentDaysCount = attendances.filter((a) => {
    if (!a.clockIn) return false;
    const [year, month] = a.date.split("-").map(Number);
    return !!today && year === today.getFullYear() && month === today.getMonth() + 1;
  }).length;

  // Greeting logic
  const getGreeting = () => {
    const hour = currentTime?.getHours() ?? 0;
    if (hour < 12) return "Good morning";
    if (hour < 17) return "Good afternoon";
    return "Good evening";
  };

  const formattedHeaderDate = currentTime
    ? currentTime
        .toLocaleDateString("en-US", {
          weekday: "long",
          day: "numeric",
          month: "long",
          year: "numeric",
        })
        .toUpperCase()
    : "LOADING DATE";

  const formattedCardDate = currentTime
    ? currentTime.toLocaleDateString("en-US", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : "Loading date";

  const hours12 = currentTime ? currentTime.getHours() % 12 || 12 : 0;
  const minutesStr = currentTime
    ? String(currentTime.getMinutes()).padStart(2, "0")
    : "00";
  const timeFormatted = currentTime
    ? `${String(hours12).padStart(2, "0")}:${minutesStr}`
    : "--:--";
  const ampm = currentTime && currentTime.getHours() >= 12 ? "pm" : "am";

  const firstName = user?.name ? user.name.split(" ")[0] : "Employee";
  const capitalizedFirstName =
    firstName.charAt(0).toUpperCase() + firstName.slice(1).toLowerCase();

  return (
    <div className="flex h-screen overflow-hidden bg-[#eef3fb] text-slate-800 antialiased font-sans">
      {/* Toast Notification */}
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
                EMPLOYEE WORKSPACE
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
                {user?.name || "arpita"}
              </p>
              <p className="text-slate-400 text-xs truncate">
                {user?.role === "EMPLOYEE" ? "Employee" : user?.role || "Employee"}
              </p>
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
          {activeTab === "dashboard" && (
            <div>
              {/* Greeting Section */}
              <div className="mb-7">
                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                  {formattedHeaderDate}
                </p>
                <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight">
                  {getGreeting()}, {capitalizedFirstName}.
                </h2>
                <p className="text-sm text-slate-500 mt-1">
                  Here&apos;s your workday at a glance.
                </p>
              </div>

              {/* 4 Stat Cards Row */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
                {/* Card 1: DAYS PRESENT */}
                <div className="hrm-card p-5 bg-gradient-to-br from-white to-emerald-50">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold tracking-wider text-emerald-600 uppercase">
                      DAYS PRESENT
                    </span>
                    <span className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center">
                      <LuCalendar size={16} />
                    </span>
                  </div>
                  <p className="text-3xl font-extrabold text-slate-900 mt-2 mb-1 tracking-tight">
                    {String(presentDaysCount).padStart(2, "0")}
                  </p>
                  <p className="text-xs text-slate-400 font-medium">This month</p>
                </div>

                {/* Card 2: ANNOUNCEMENTS */}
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
                  <p className="text-xs text-slate-400 font-medium">New updates</p>
                </div>

                {/* Card 3: CURRENT MONTH */}
                <div className="hrm-card p-5 bg-gradient-to-br from-white to-blue-50">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold tracking-wider text-blue-500 uppercase">
                      CURRENT MONTH
                    </span>
                    <span className="w-8 h-8 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center">
                      <LuCalendar size={16} />
                    </span>
                  </div>
                  <p className="text-3xl font-extrabold text-slate-900 mt-2 mb-1 tracking-tight">
                    {currentTime ? FULL_MONTHS[currentTime.getMonth()].slice(0, 3) : "—"}
                  </p>
                  <p className="text-xs text-slate-400 font-medium">{currentTime ? currentTime.getFullYear() : "—"}</p>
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
                    {user?.role === "EMPLOYEE" ? "Employee" : user?.role || "Employee"}
                  </p>
                  <p className="text-xs text-white/80 font-medium">Active account</p>
                </div>
              </div>

              {/* Main Content Grid: Left Calendar (7 cols), Right Cards (5 cols) */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* ─── Left Column: Attendance Calendar ─── */}
                <div className="lg:col-span-7 hrm-card p-6">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <p className="text-[10px] font-bold tracking-wider text-slate-400 uppercase mb-1">
                        ATTENDANCE CALENDAR
                      </p>
                      <h3 className="text-xl font-bold text-slate-900">
                        {visibleCalendar
                          ? `${FULL_MONTHS[visibleCalendar.month]} ${visibleCalendar.year}`
                          : "Loading calendar"}
                      </h3>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={prevMonth}
                        className="w-8 h-8 rounded-lg border border-slate-200 bg-white hover:bg-blue-50 hover:border-blue-300 hover:text-blue-700 flex items-center justify-center text-slate-600 transition-colors shadow-sm"
                      >
                        <LuChevronLeft size={16} />
                      </button>
                      <button
                        onClick={nextMonth}
                        className="w-8 h-8 rounded-lg border border-slate-200 bg-white hover:bg-blue-50 hover:border-blue-300 hover:text-blue-700 flex items-center justify-center text-slate-600 transition-colors shadow-sm"
                      >
                        <LuChevronRight size={16} />
                      </button>
                    </div>
                  </div>

                  {/* Day Names Header */}
                  <div className="grid grid-cols-7 text-center text-xs font-semibold text-slate-400 py-2.5 mb-1">
                    {DAYS_HEADER.map((d) => (
                      <div key={d}>{d}</div>
                    ))}
                  </div>

                  {/* Dates Grid */}
                  <div className="grid grid-cols-7 gap-y-3 text-center items-center">
                    {Array(firstDayIndex)
                      .fill(null)
                      .map((_, i) => (
                        <div key={`empty-${i}`} />
                      ))}

                    {Array(daysInMonth)
                      .fill(null)
                      .map((_, i) => {
                        const day = i + 1;
                        const dateStr = `${visibleCalendar?.year}-${String(
                          (visibleCalendar?.month || 0) + 1
                        ).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
                        const rec = attendMap.get(dateStr);
                        const isPresent = !!(rec && rec.clockIn);
                        const isToday =
                          !!today &&
                          !!visibleCalendar &&
                          day === today.getDate() &&
                          visibleCalendar.month === today.getMonth() &&
                          visibleCalendar.year === today.getFullYear();
                        const isWeekend = [0, 6].includes(
                          new Date(
                            visibleCalendar?.year || 1970,
                            visibleCalendar?.month || 0,
                            day
                          ).getDay()
                        );

                        return (
                          <div
                            key={day}
                            className="flex flex-col items-center justify-center py-0.5"
                          >
                            {isToday ? (
                              <div className="flex flex-col items-center">
                                <span className="w-8 h-8 rounded-lg bg-[#2563eb] text-white font-semibold text-sm flex items-center justify-center shadow-sm">
                                  {day}
                                </span>
                                {isPresent ? (
                                  <span className="w-1.5 h-1.5 rounded-full bg-sky-300 mt-1" />
                                ) : (
                                  <span className="w-1.5 h-1.5 mt-1" />
                                )}
                              </div>
                            ) : (
                              <div className="flex flex-col items-center">
                                <span
                                  className={`w-8 h-8 rounded-lg flex items-center justify-center text-sm font-medium transition-colors ${
                                    isPresent
                                      ? "bg-sky-100 text-sky-800 font-bold shadow-xs hover:bg-sky-200"
                                      : isWeekend
                                      ? "text-slate-400 hover:bg-slate-100"
                                      : "text-slate-700 hover:bg-blue-50 hover:text-blue-700"
                                  }`}
                                >
                                  {day}
                                </span>
                                {isPresent ? (
                                  <span className="w-1.5 h-1.5 rounded-full bg-sky-500 mt-1" />
                                ) : (
                                  <span className="w-1.5 h-1.5 mt-1" />
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                  </div>

                  {/* Legend */}
                  <div className="border-t border-slate-100 mt-6 pt-4 flex items-center gap-6 text-xs text-slate-500 font-medium">
                    <span className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#2563eb]" /> Today
                    </span>
                    <span className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-sky-500" /> Present
                    </span>
                  </div>
                </div>

                {/* ─── Right Column: Today's Attendance & Announcements ─── */}
                <div className="lg:col-span-5 space-y-6">
                  {/* Today's Attendance Card */}
                  <div className="hrm-card p-6">
                    <div className="flex items-center justify-between mb-3">
                      <h4 className="text-base font-bold text-slate-900">Today&apos;s attendance</h4>
                      {todayRecord?.clockOut ? (
                        <span className="bg-slate-100 text-slate-700 text-[10px] font-bold px-2.5 py-1 rounded-full flex items-center gap-1.5 uppercase tracking-wider">
                          <span className="w-1.5 h-1.5 rounded-full bg-slate-500" /> CLOCKED OUT
                        </span>
                      ) : todayRecord?.clockIn ? (
                        <span className="bg-emerald-50 text-emerald-700 text-[10px] font-bold px-2.5 py-1 rounded-full flex items-center gap-1.5 uppercase tracking-wider">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" /> CLOCKED IN
                        </span>
                      ) : (
                        <span className="bg-amber-50 text-amber-700 text-[10px] font-bold px-2.5 py-1 rounded-full flex items-center gap-1.5 uppercase tracking-wider">
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-500" /> NOT CLOCKED IN
                        </span>
                      )}
                    </div>

                    {/* Clock Display */}
                    <div className="mt-4 mb-5">
                      <div className="flex items-baseline">
                        <span className="text-5xl font-extrabold text-slate-900 tracking-tight font-sans">
                          {timeFormatted}
                        </span>
                        <span className="text-lg font-medium text-slate-500 ml-1.5">{ampm}</span>
                      </div>
                      <p className="text-xs text-slate-400 mt-1">{formattedCardDate}</p>
                    </div>

                    {/* Clock In / Clock Out Side-by-Side Boxes */}
                    <div className="grid grid-cols-2 gap-3 mb-5">
                      <div className="bg-blue-50/70 rounded-xl p-3.5 border border-blue-100">
                        <p className="text-[11px] font-medium text-slate-400 mb-0.5">Clock in</p>
                        <p className="text-sm font-bold text-slate-900">
                          {todayRecord?.clockIn || "—"}
                        </p>
                      </div>
                      <div className="bg-blue-50/70 rounded-xl p-3.5 border border-blue-100">
                        <p className="text-[11px] font-medium text-slate-400 mb-0.5">Clock out</p>
                        <p className="text-sm font-bold text-slate-900">
                          {todayRecord?.clockOut || "—"}
                        </p>
                      </div>
                    </div>

                    {/* Action Button or Done State */}
                    {todayRecord?.clockOut ? (
                      <div className="w-full py-3.5 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-700 text-xs font-semibold flex items-center justify-center gap-1.5">
                        <LuCheck size={14} className="text-emerald-600" /> Done for today
                      </div>
                    ) : todayRecord?.clockIn ? (
                      <button
                        onClick={() => handleClockAction("clockOut")}
                        disabled={clockLoading}
                        className="w-full py-3.5 bg-slate-900 hover:bg-rose-600 text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-all shadow-sm hover:-translate-y-0.5 disabled:opacity-60"
                      >
                        <LuClock size={14} />
                        {clockLoading ? "Clocking out..." : "Clock Out"}
                      </button>
                    ) : (
                      <button
                        onClick={() => handleClockAction("clockIn")}
                        disabled={clockLoading}
                        className="hrm-btn-primary w-full py-3.5 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 disabled:opacity-60"
                      >
                        <LuClock size={14} />
                        {clockLoading ? "Clocking in..." : "Clock In"}
                      </button>
                    )}
                  </div>

                  {/* Announcements Card */}
                  <div className="hrm-card p-6">
                    <div className="flex items-center justify-between mb-4">
                      <h4 className="text-base font-bold text-slate-900">Announcements</h4>
                      <span className="text-xs text-slate-400 font-medium">
                        {announcements.length} new
                      </span>
                    </div>

                    {announcements.length === 0 ? (
                      <div className="py-6 text-center">
                        <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-500 flex items-center justify-center mx-auto mb-2">
                          <LuMegaphone size={18} />
                        </div>
                        <p className="text-sm font-bold text-slate-800">All caught up</p>
                        <p className="text-xs text-slate-400 mt-0.5">
                          No announcements right now.
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {announcements.slice(0, 3).map((a) => (
                          <div
                            key={a.id}
                            className="hrm-row p-3.5 rounded-xl border border-slate-100 bg-[#f8fbff] transition-colors"
                          >
                            <p className="text-sm font-semibold text-slate-800 leading-snug">
                              {a.title}
                            </p>
                            <p className="text-xs text-slate-500 mt-1 line-clamp-2 leading-relaxed">
                              {a.content}
                            </p>
                            <p className="text-[11px] text-slate-400 mt-2 font-medium">
                              By {a.postedBy} ·{" "}
                              {new Date(a.createdAt).toLocaleDateString("en-US", {
                                day: "numeric",
                                month: "short",
                              })}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ATTENDANCE TAB */}
          {activeTab === "attendance" && (
            <div className="max-w-4xl space-y-6">
              <div>
                <h3 className="text-xl font-bold text-slate-900">Attendance Log</h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Detailed view of your work sessions and check-in times.
                </p>
              </div>

              {/* Attendance Table */}
              <div className="hrm-card overflow-x-auto">
                {attendances.length === 0 ? (
                  <div className="p-12 text-center">
                    <LuClock size={32} className="text-slate-300 mx-auto mb-2" />
                    <p className="text-slate-600 font-semibold text-sm">No attendance records yet</p>
                    <p className="text-slate-400 text-xs mt-0.5">Clock in to start tracking.</p>
                  </div>
                ) : (
                  <table className="w-full text-left">
                    <thead className="bg-[#eff6ff] border-b border-blue-100">
                      <tr>
                        {["Date", "Clock In", "Clock Out", "Status"].map((h) => (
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
                      {attendances.map((rec) => (
                        <tr key={rec.id} className="hrm-row transition-colors">
                          <td className="px-5 py-3.5 font-medium text-slate-800">
                            {(() => {
                              const [year, month, day] = rec.date.split("-").map(Number);
                              return new Date(year, month - 1, day).toLocaleDateString("en-US", {
                                weekday: "short",
                                day: "numeric",
                                month: "short",
                                year: "numeric",
                              });
                            })()}
                          </td>
                          <td className="px-5 py-3.5">
                            <span className="bg-emerald-50 text-emerald-700 text-xs font-semibold px-2.5 py-1 rounded-md">
                              {rec.clockIn || "—"}
                            </span>
                          </td>
                          <td className="px-5 py-3.5">
                            <span className="bg-slate-100 text-slate-600 text-xs font-medium px-2.5 py-1 rounded-md">
                              {rec.clockOut || "—"}
                            </span>
                          </td>
                          <td className="px-5 py-3.5">
                            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-700 bg-sky-50 px-2.5 py-1 rounded-md">
                              <span className="w-1.5 h-1.5 rounded-full bg-sky-500" />
                              {rec.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          )}

          {/* ANNOUNCEMENTS TAB */}
          {activeTab === "announcements" && (
            <div className="max-w-3xl space-y-4">
              <div>
                <h3 className="text-xl font-bold text-slate-900">Company Announcements</h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Stay updated with notices and information from your team.
                </p>
              </div>

              {announcements.length === 0 ? (
                <div className="hrm-card p-12 text-center">
                  <LuMegaphone size={32} className="text-slate-300 mx-auto mb-2" />
                  <p className="text-slate-700 font-bold text-sm">No announcements posted yet</p>
                  <p className="text-slate-400 text-xs mt-0.5">Check back later for updates.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {announcements.map((a) => (
                    <div
                      key={a.id}
                      className="hrm-card p-5"
                    >
                      <div className="flex items-start gap-3.5">
                        <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-500 flex items-center justify-center shrink-0">
                          <LuMegaphone size={18} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h4 className="text-base font-bold text-slate-900 leading-snug">
                            {a.title}
                          </h4>
                          <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
                            {a.content}
                          </p>
                          <div className="flex items-center gap-3 mt-3 text-xs text-slate-400 font-medium">
                            <span>Posted by {a.postedBy}</span>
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
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* PROFILE TAB */}
          {activeTab === "profile" && (
            <div className="max-w-md space-y-4">
              <div>
                <h3 className="text-xl font-bold text-slate-900">My Profile</h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Your account details and employment status.
                </p>
              </div>

              <div className="hrm-card p-6">
                <div className="text-center pb-6 border-b border-slate-100">
                  <div className="w-20 h-20 rounded-full bg-[#2563eb] text-white text-3xl font-extrabold flex items-center justify-center mx-auto mb-3 shadow-sm">
                    {user?.name?.charAt(0)?.toUpperCase() || "A"}
                  </div>
                  <h4 className="text-lg font-bold text-slate-900">{user?.name}</h4>
                  <p className="text-xs text-slate-400 mt-0.5">{user?.email}</p>
                  <span className="mt-2.5 inline-block text-[11px] font-bold uppercase tracking-wider bg-blue-50 text-blue-700 px-3 py-1 rounded-full">
                    {user?.role || "Employee"}
                  </span>
                </div>

                <div className="divide-y divide-slate-100 pt-3">
                  {[
                    { label: "Account ID", val: `#${user?.id || 1}` },
                    {
                      label: "Days Present",
                      val: `${presentDaysCount} ${presentDaysCount === 1 ? "day" : "days"}`,
                    },
                    {
                      label: "Joined Date",
                      val: user?.createdAt
                        ? new Date(user.createdAt).toLocaleDateString("en-US", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })
                        : "—",
                    },
                    { label: "Status", val: "Active Member" },
                  ].map(({ label, val }) => (
                    <div key={label} className="flex items-center justify-between py-3 text-xs">
                      <span className="text-slate-400 font-medium">{label}</span>
                      <span className="text-slate-800 font-semibold">{val}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
