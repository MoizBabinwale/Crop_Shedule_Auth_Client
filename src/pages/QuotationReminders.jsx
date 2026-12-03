import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  FaBell,
  FaCalendarAlt,
  FaCheckCircle,
  FaChevronDown,
  FaChevronUp,
  FaClock,
  FaExternalLinkAlt,
  FaMapMarkerAlt,
  FaPhone,
  FaRedo,
  FaSearch,
  FaUser,
  FaWhatsapp,
} from "react-icons/fa";
import { useNavigate } from "react-router-dom";

import { useAuth } from "../context/AuthContext";
import CommonAlert from "../components/CommonAlert";
import {
  getQuotationReminders,
  sendQuotationWhatsAppAlert,
} from "../api/api";

/* =========================================================
   CONSTANTS
========================================================= */

const bucketOrder = [0, 1, 2, 3];

const bucketConfig = {
  0: {
    label: "Today",
    shortLabel: "TODAY",
    color: "red",
    dot: "bg-red-500",
    border: "border-red-200",
    lightBg: "bg-red-50",
    softBg: "bg-red-50/70",
    text: "text-red-700",
    strongText: "text-red-800",
    button: "bg-red-600 hover:bg-red-700",
    icon: "🔴",
  },

  1: {
    label: "Tomorrow",
    shortLabel: "TOMORROW",
    color: "orange",
    dot: "bg-orange-500",
    border: "border-orange-200",
    lightBg: "bg-orange-50",
    softBg: "bg-orange-50/70",
    text: "text-orange-700",
    strongText: "text-orange-800",
    button: "bg-orange-500 hover:bg-orange-600",
    icon: "🟠",
  },

  2: {
    label: "In 2 Days",
    shortLabel: "IN 2 DAYS",
    color: "yellow",
    dot: "bg-yellow-500",
    border: "border-yellow-200",
    lightBg: "bg-yellow-50",
    softBg: "bg-yellow-50/70",
    text: "text-yellow-700",
    strongText: "text-yellow-800",
    button: "bg-yellow-600 hover:bg-yellow-700",
    icon: "🟡",
  },

  3: {
    label: "In 3 Days",
    shortLabel: "IN 3 DAYS",
    color: "green",
    dot: "bg-green-500",
    border: "border-green-200",
    lightBg: "bg-green-50",
    softBg: "bg-green-50/70",
    text: "text-green-700",
    strongText: "text-green-800",
    button: "bg-green-600 hover:bg-green-700",
    icon: "🟢",
  },
};

/* =========================================================
   HELPERS
========================================================= */

const formatDate = (value) => {
  if (!value) return "N/A";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "N/A";
  }

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const formatLongDate = (value) => {
  if (!value) return "N/A";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "N/A";
  }

  return date.toLocaleDateString("en-IN", {
    weekday: "short",
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const formatDateTime = (value) => {
  if (!value) return "N/A";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "N/A";
  }

  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const getProductNames = (week) => {
  if (Array.isArray(week?.productNames)) {
    return Array.from(
      new Set(
        week.productNames
          .map((name) => String(name || "").trim())
          .filter(Boolean),
      ),
    );
  }

  return Array.from(
    new Set(
      (week?.products || [])
        .map((product) => product?.name)
        .filter(Boolean),
    ),
  );
};

const getReminderKey = (reminder) => {
  return `${String(reminder?.quotationId)}-${String(
    reminder?.week?.weekNumber ?? "week",
  )}-${String(reminder?.dueDateKey ?? reminder?.dueDate ?? "")}`;
};

const getReminderCropName = (reminder) => {
  const cropName = reminder?.quotation?.cropName ?? reminder?.cropName;

  return typeof cropName === "string"
    ? cropName.trim()
    : "";
};

const matchesQuery = (reminder, query) => {
  const normalized = query.trim().toLowerCase();

  if (!normalized) return true;

  const farmer = reminder?.farmerInfo || {};
  const week = reminder?.week || {};

  const farmerName = String(farmer.name || "").toLowerCase();
  const farmerNumber = String(farmer.number || "").replace(/\D/g, "");
  const place = String(farmer.place || "").toLowerCase();

  const cropName = getReminderCropName(reminder).toLowerCase();

  const instructions = String(
    week.instructions || "",
  ).toLowerCase();

  const products = getProductNames(week)
    .join(" ")
    .toLowerCase();

  const queryDigits = normalized.replace(/\D/g, "");

  return (
    farmerName.includes(normalized) ||
    cropName.includes(normalized) ||
    place.includes(normalized) ||
    instructions.includes(normalized) ||
    products.includes(normalized) ||
    (queryDigits.length > 0 &&
      farmerNumber.includes(queryDigits))
  );
};

const getBucketDate = (items = []) => {
  if (!items.length) return null;

  return items
    .map((item) => item?.dueDate)
    .filter(Boolean)
    .sort((a, b) => new Date(a) - new Date(b))[0];
};

/* =========================================================
   COMPONENT
========================================================= */

export default function QuotationReminders() {
  const { auth } = useAuth();
  const navigate = useNavigate();

  const [reminders, setReminders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const [alert, setAlert] = useState({
    message: "",
    type: "success",
  });

  const [liveNow, setLiveNow] = useState(new Date());

  const [expandedKey, setExpandedKey] = useState("");

  const sectionRefs = useRef({});

  const canView =
    auth?.user?.role === "admin" ||
    auth?.user?.canAccessQuotationCalendar;

  /* =========================================================
     LIVE CLOCK
  ========================================================= */

  useEffect(() => {
    const timer = window.setInterval(() => {
      setLiveNow(new Date());
    }, 60 * 1000);

    return () => window.clearInterval(timer);
  }, []);

  /* =========================================================
     LOAD REMINDERS
  ========================================================= */

  const loadReminders = async (showRefreshState = false) => {
    try {
      if (showRefreshState) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      const data = await getQuotationReminders();

      setReminders(
        Array.isArray(data?.reminders)
          ? data.reminders
          : [],
      );
    } catch (error) {
      console.error(
        "[Quotation Reminders]",
        error,
      );

      setAlert({
        message:
          error?.response?.data?.message ||
          error?.message ||
          "Failed to load quotation reminders",
        type: "error",
      });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (canView) {
      loadReminders();
    }
  }, [canView]);

  /* =========================================================
     FILTERING
  ========================================================= */

  const filteredReminders = useMemo(() => {
    return reminders.filter((reminder) => {
      const matchesSearch = matchesQuery(
        reminder,
        search,
      );

      const sent = Boolean(
        reminder?.week?.whatsappSentAt,
      );

      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "pending" && !sent) ||
        (statusFilter === "reminded" && sent);

      return matchesSearch && matchesStatus;
    });
  }, [reminders, search, statusFilter]);

  /* =========================================================
     BUCKET DATA
  ========================================================= */

  const bucketedReminders = useMemo(() => {
    return bucketOrder.reduce((acc, daysLeft) => {
      acc[daysLeft] = filteredReminders.filter(
        (reminder) =>
          Number(reminder?.daysLeft) === daysLeft,
      );

      return acc;
    }, {});
  }, [filteredReminders]);

  const bucketStats = useMemo(() => {
    return bucketOrder.reduce((acc, daysLeft) => {
      const items = bucketedReminders[daysLeft] || [];

      const reminded = items.filter((item) =>
        Boolean(item?.week?.whatsappSentAt),
      ).length;

      const pending = items.length - reminded;

      acc[daysLeft] = {
        total: items.length,
        reminded,
        pending,
      };

      return acc;
    }, {});
  }, [bucketedReminders]);

  const overallStats = useMemo(() => {
    const total = reminders.length;

    const reminded = reminders.filter((item) =>
      Boolean(item?.week?.whatsappSentAt),
    ).length;

    const pending = total - reminded;

    return {
      total,
      reminded,
      pending,
    };
  }, [reminders]);

  /* =========================================================
     SCROLL
  ========================================================= */

  const scrollToBucket = (daysLeft) => {
    sectionRefs.current[daysLeft]?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  };

  /* =========================================================
     WHATSAPP STATE
  ========================================================= */

  const updateSentState = (
    quotationId,
    weekNumber,
    sentAt,
  ) => {
    setReminders((current) =>
      current.map((reminder) => {
        const sameQuotation =
          String(reminder?.quotationId) ===
          String(quotationId);

        const sameWeek =
          Number(reminder?.week?.weekNumber) ===
          Number(weekNumber);

        if (!sameQuotation || !sameWeek) {
          return reminder;
        }

        return {
          ...reminder,
          week: {
            ...reminder.week,
            whatsappSentAt: sentAt,
          },
        };
      }),
    );
  };

  const handleWhatsApp = async (
    quotationId,
    weekNumber,
  ) => {
    try {
      setAlert({
        message:
          "Preparing WhatsApp message...",
        type: "success",
      });

      const result =
        await sendQuotationWhatsAppAlert(
          quotationId,
          weekNumber,
        );

      if (result?.whatsappUrl) {
        window.open(
          result.whatsappUrl,
          "_blank",
          "noopener,noreferrer",
        );
      }

      const sentAt =
        result?.sentAt ||
        new Date().toISOString();

      updateSentState(
        quotationId,
        weekNumber,
        sentAt,
      );

      setAlert({
        message:
          result?.message ||
          "WhatsApp message prepared and opened.",
        type: "success",
      });
    } catch (error) {
      console.error(
        "[Reminder WhatsApp Error]",
        error,
      );

      const errorMessage =
        error?.response?.data?.message ||
        error?.response?.data?.error ||
        error?.message ||
        "Failed to prepare WhatsApp alert.";

      setAlert({
        message: errorMessage,
        type: "error",
      });

      /*
       * If your backend returns 409 because the WhatsApp
       * reminder was already sent, refresh the data.
       */
      if (error?.response?.status === 409) {
        await loadReminders(true);
      }
    }
  };

  /* =========================================================
     ACCESS DENIED
  ========================================================= */

  if (!canView) {
    return (
      <div className="page-shell">
        <div className="container-pro mx-auto max-w-3xl p-8">
          <div className="rounded-3xl border border-red-200 bg-white p-8 text-center shadow-sm">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-red-50 text-2xl text-red-600">
              <FaBell />
            </div>

            <h1 className="mt-5 text-3xl font-bold text-gray-900">
              Upcoming Reminders
            </h1>

            <p className="mt-3 text-gray-600">
              This view is available for admin
              and authorized subadmin users only.
            </p>

            <button
              type="button"
              onClick={() => navigate("/admin")}
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-green-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-green-700"
            >
              Back to Dashboard
            </button>
          </div>
        </div>
      </div>
    );
  }

  /* =========================================================
     RENDER
  ========================================================= */

  return (
    <div className="page-shell min-h-screen">
      <div className="container-pro w-full max-w-full px-4 py-6 sm:px-6 lg:px-8">

        {/* =================================================
            MAIN DASHBOARD
        ================================================= */}

        <div className="overflow-hidden rounded-[2rem] border border-green-900/10 bg-gradient-to-br from-emerald-50 via-white to-lime-50 shadow-sm">

          {/* =================================================
              HEADER
          ================================================= */}

          <div className="border-b border-green-900/10 bg-white/70 px-5 py-6 backdrop-blur sm:px-7 lg:px-8">

            <div className="flex flex-col gap-6 xl:flex-row xl:items-center xl:justify-between">

              <div className="min-w-0">

                <div className="inline-flex items-center gap-2 rounded-full border border-green-200 bg-green-50 px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-green-800">
                  <FaBell />
                  Schedule Management
                </div>

                <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-gray-900 sm:text-4xl">
                  Upcoming Reminders
                </h1>

                <p className="mt-2 max-w-2xl text-sm leading-6 text-gray-600 sm:text-base">
                  Stay ahead of farmer schedules,
                  product applications and follow-ups
                  due today and over the next three days.
                </p>

              </div>

              {/* LIVE DATE */}

              <div className="flex flex-wrap items-center gap-3">

                <div className="rounded-2xl border border-green-200 bg-white px-4 py-3 shadow-sm">

                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-green-700">
                    <FaCalendarAlt />
                    Today
                  </div>

                  <div className="mt-1 text-base font-bold text-gray-900">
                    {formatLongDate(liveNow)}
                  </div>

                  <div className="mt-1 flex items-center gap-1.5 text-xs text-gray-500">
                    <FaClock />
                    {liveNow.toLocaleTimeString(
                      "en-IN",
                      {
                        hour: "2-digit",
                        minute: "2-digit",
                      },
                    )}
                  </div>

                </div>

                <button
                  type="button"
                  onClick={() =>
                    loadReminders(true)
                  }
                  disabled={refreshing}
                  className="inline-flex h-full min-h-[74px] items-center gap-2 rounded-2xl border border-gray-200 bg-white px-4 text-sm font-semibold text-gray-700 shadow-sm transition hover:border-green-300 hover:bg-green-50 hover:text-green-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <FaRedo
                    className={
                      refreshing
                        ? "animate-spin"
                        : ""
                    }
                  />
                  {refreshing
                    ? "Refreshing..."
                    : "Refresh"}
                </button>

              </div>
            </div>

          </div>

          {/* =================================================
              OVERALL STATS
          ================================================= */}

          <div className="px-5 pt-5 sm:px-7 lg:px-8">

            <div className="grid gap-3 sm:grid-cols-3">

              {/* TOTAL */}

              <div className="rounded-2xl border border-green-200 bg-white p-4 shadow-sm">

                <div className="flex items-center justify-between">

                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-gray-500">
                      Total Upcoming
                    </p>

                    <p className="mt-1 text-3xl font-extrabold text-gray-900">
                      {overallStats.total}
                    </p>
                  </div>

                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-green-50 text-green-700">
                    <FaCalendarAlt />
                  </div>

                </div>

                <p className="mt-2 text-xs text-gray-500">
                  Schedules due within the
                  next four days
                </p>

              </div>

              {/* PENDING */}

              <div className="rounded-2xl border border-orange-200 bg-white p-4 shadow-sm">

                <div className="flex items-center justify-between">

                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-orange-600">
                      Pending Action
                    </p>

                    <p className="mt-1 text-3xl font-extrabold text-gray-900">
                      {overallStats.pending}
                    </p>
                  </div>

                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-orange-50 text-orange-600">
                    <FaClock />
                  </div>

                </div>

                <p className="mt-2 text-xs text-gray-500">
                  WhatsApp reminders still
                  need to be sent
                </p>

              </div>

              {/* REMINDED */}

              <div className="rounded-2xl border border-emerald-200 bg-white p-4 shadow-sm">

                <div className="flex items-center justify-between">

                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-emerald-600">
                      Reminded
                    </p>

                    <p className="mt-1 text-3xl font-extrabold text-gray-900">
                      {overallStats.reminded}
                    </p>
                  </div>

                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                    <FaCheckCircle />
                  </div>

                </div>

                <p className="mt-2 text-xs text-gray-500">
                  WhatsApp notifications
                  already prepared
                </p>

              </div>

            </div>

          </div>

          {/* =================================================
              QUICK DATE OVERVIEW
          ================================================= */}

          <div className="px-5 pt-5 sm:px-7 lg:px-8">

            <div className="mb-3 flex items-center justify-between">

              <div>
                <h2 className="text-lg font-bold text-gray-900">
                  Quick Overview
                </h2>

                <p className="text-xs text-gray-500">
                  Select a day to jump directly
                  to its reminder queue.
                </p>
              </div>

            </div>

            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">

              {bucketOrder.map((daysLeft) => {
                const config =
                  bucketConfig[daysLeft];

                const stats =
                  bucketStats[daysLeft] || {
                    total: 0,
                    reminded: 0,
                    pending: 0,
                  };

                return (
                  <button
                    key={daysLeft}
                    type="button"
                    onClick={() =>
                      scrollToBucket(daysLeft)
                    }
                    className={`group rounded-2xl border bg-white p-4 text-left shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-md ${config.border}`}
                  >

                    <div className="flex items-start justify-between">

                      <div>

                        <div className="flex items-center gap-2">

                          <span
                            className={`h-3 w-3 rounded-full ${config.dot}`}
                          />

                          <span
                            className={`text-xs font-extrabold uppercase tracking-wider ${config.text}`}
                          >
                            {config.shortLabel}
                          </span>

                        </div>

                        <div className="mt-3 flex items-end gap-2">

                          <span className="text-3xl font-extrabold text-gray-900">
                            {stats.total}
                          </span>

                          <span className="mb-1 text-xs font-medium text-gray-500">
                            schedule
                            {stats.total === 1
                              ? ""
                              : "s"}
                          </span>

                        </div>

                      </div>

                      <span className="text-xl">
                        {config.icon}
                      </span>

                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-gray-100 pt-3 text-xs">

                      <span className="font-semibold text-orange-600">
                        {stats.pending} pending
                      </span>

                      <span className="font-semibold text-emerald-600">
                        {stats.reminded} reminded
                      </span>

                    </div>

                  </button>
                );
              })}

            </div>

          </div>

          {/* =================================================
              SEARCH + FILTER
          ================================================= */}

          <div className="sticky top-0 z-20 mt-6 border-y border-green-900/10 bg-white/95 px-5 py-4 shadow-sm backdrop-blur sm:px-7 lg:px-8">

            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">

              {/* SEARCH */}

              <div className="relative w-full lg:max-w-xl">

                <FaSearch className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />

                <input
                  type="text"
                  value={search}
                  onChange={(event) =>
                    setSearch(event.target.value)
                  }
                  placeholder="Search farmer, mobile, crop, product or instruction..."
                  className="w-full rounded-2xl border border-gray-200 bg-gray-50 py-3 pl-11 pr-4 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-green-500 focus:bg-white focus:ring-4 focus:ring-green-50"
                />

                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch("")}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg px-2 py-1 text-xs font-semibold text-gray-500 hover:bg-gray-100 hover:text-gray-800"
                  >
                    Clear
                  </button>
                )}

              </div>

              {/* STATUS FILTER */}

              <div className="flex flex-wrap items-center gap-2">

                <span className="mr-1 text-xs font-bold uppercase tracking-wider text-gray-400">
                  Status
                </span>

                {[
                  {
                    value: "all",
                    label: `All ${reminders.length}`,
                  },
                  {
                    value: "pending",
                    label: `Pending ${overallStats.pending}`,
                  },
                  {
                    value: "reminded",
                    label: `Reminded ${overallStats.reminded}`,
                  },
                ].map((filter) => (
                  <button
                    key={filter.value}
                    type="button"
                    onClick={() =>
                      setStatusFilter(
                        filter.value,
                      )
                    }
                    className={`rounded-xl px-3 py-2 text-xs font-bold transition ${
                      statusFilter ===
                      filter.value
                        ? "bg-green-600 text-white shadow-sm"
                        : "border border-gray-200 bg-white text-gray-600 hover:border-green-300 hover:bg-green-50 hover:text-green-700"
                    }`}
                  >
                    {filter.label}
                  </button>
                ))}

              </div>

            </div>

            {(search.trim() ||
              statusFilter !== "all") && (
              <div className="mt-3 text-xs text-gray-500">

                Showing{" "}
                <span className="font-bold text-gray-800">
                  {filteredReminders.length}
                </span>{" "}
                of{" "}
                <span className="font-bold text-gray-800">
                  {reminders.length}
                </span>{" "}
                reminders

              </div>
            )}

          </div>

          {/* =================================================
              REMINDER QUEUE
          ================================================= */}

          <div className="space-y-5 px-5 py-6 sm:px-7 lg:px-8">

            {loading ? (
              <LoadingState />
            ) : filteredReminders.length === 0 ? (
              <EmptyState
                hasFilters={
                  Boolean(search.trim()) ||
                  statusFilter !== "all"
                }
                onClear={() => {
                  setSearch("");
                  setStatusFilter("all");
                }}
              />
            ) : (
              bucketOrder.map((daysLeft) => {

                const items =
                  bucketedReminders[
                    daysLeft
                  ] || [];

                if (!items.length) {
                  return null;
                }

                const config =
                  bucketConfig[daysLeft];

                const stats =
                  bucketStats[daysLeft];

                const bucketDate =
                  getBucketDate(items);

                return (
                  <section
                    key={daysLeft}
                    ref={(node) => {
                      sectionRefs.current[
                        daysLeft
                      ] = node;
                    }}
                    className="scroll-mt-28 overflow-hidden rounded-3xl border border-gray-200 bg-white shadow-sm"
                  >

                    {/* SECTION HEADER */}

                    <div
                      className={`border-b ${config.border} ${config.softBg} px-5 py-4 sm:px-6`}
                    >

                      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">

                        <div>

                          <div className="flex flex-wrap items-center gap-3">

                            <span
                              className={`inline-flex items-center gap-2 rounded-full border bg-white px-3 py-1.5 text-xs font-extrabold ${config.border} ${config.text}`}
                            >
                              <span
                                className={`h-2.5 w-2.5 rounded-full ${config.dot}`}
                              />

                              {config.shortLabel}
                            </span>

                            {bucketDate && (
                              <span className="text-sm font-semibold text-gray-600">
                                {formatLongDate(
                                  bucketDate,
                                )}
                              </span>
                            )}

                          </div>

                          <h2 className="mt-2 text-xl font-extrabold text-gray-900">
                            {stats.total}{" "}
                            {stats.total === 1
                              ? "Schedule"
                              : "Schedules"}
                          </h2>

                        </div>

                        <div className="flex items-center gap-4 text-xs font-semibold">

                          <span className="text-orange-600">
                            {stats.pending}{" "}
                            pending
                          </span>

                          <span className="text-emerald-600">
                            {stats.reminded}{" "}
                            reminded
                          </span>

                        </div>

                      </div>

                    </div>

                    {/* CARDS */}

                    <div className="space-y-3 p-4 sm:p-5">

                      {items.map((reminder) => (
                        <ReminderCard
                          key={getReminderKey(
                            reminder,
                          )}
                          reminder={reminder}
                          config={config}
                          expandedKey={
                            expandedKey
                          }
                          setExpandedKey={
                            setExpandedKey
                          }
                          onWhatsApp={
                            handleWhatsApp
                          }
                          onOpenQuotation={() =>
                            navigate(
                              `/schedule/quotation/${reminder.quotationId}`,
                            )
                          }
                        />
                      ))}

                    </div>

                  </section>
                );
              })
            )}

          </div>

          {/* =================================================
              FOOTER
          ================================================= */}

          {!loading &&
            reminders.length > 0 && (
              <div className="border-t border-green-900/10 bg-white/60 px-5 py-4 text-center text-xs text-gray-500 sm:px-7 lg:px-8">

                Showing reminders from{" "}
                <span className="font-semibold text-gray-700">
                  today
                </span>{" "}
                through{" "}
                <span className="font-semibold text-gray-700">
                  the next 3 days
                </span>
                .

                <span className="mx-2">
                  •
                </span>

                Last loaded{" "}
                <span className="font-semibold text-gray-700">
                  {liveNow.toLocaleTimeString(
                    "en-IN",
                    {
                      hour: "2-digit",
                      minute: "2-digit",
                    },
                  )}
                </span>

              </div>
            )}

        </div>
      </div>

      <CommonAlert
        message={alert.message}
        type={alert.type}
        onClose={() =>
          setAlert({
            ...alert,
            message: "",
          })
        }
      />
    </div>
  );
}

/* =========================================================
   REMINDER CARD
========================================================= */

function ReminderCard({
  reminder,
  config,
  expandedKey,
  setExpandedKey,
  onWhatsApp,
  onOpenQuotation,
}) {
  const farmer = reminder?.farmerInfo || {};
  const quotation = reminder?.quotation || {};
  const week = reminder?.week || {};

  const sent = Boolean(week.whatsappSentAt);

  const productNames =
    getProductNames(week);

  const reminderKey =
    getReminderKey(reminder);

  const isOpen =
    expandedKey === reminderKey;

  const toggleExpanded = () => {
    setExpandedKey((current) =>
      current === reminderKey
        ? ""
        : reminderKey,
    );
  };

  return (
    <article
      className={`overflow-hidden rounded-2xl border bg-white transition duration-200 ${
        sent
          ? "border-emerald-200"
          : config.border
      }`}
    >

      {/* =================================================
          TOP INFORMATION
      ================================================= */}

      <div className="p-4 sm:p-5">

        <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">

          {/* LEFT */}

          <button
            type="button"
            onClick={toggleExpanded}
            className="min-w-0 flex-1 text-left"
          >

            <div className="flex flex-wrap items-center gap-2">

              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-extrabold ${config.lightBg} ${config.text}`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${config.dot}`}
                />

                {config.shortLabel}
              </span>

              <span className="rounded-full bg-gray-100 px-2.5 py-1 text-[11px] font-semibold text-gray-600">
                Due{" "}
                {formatDate(
                  reminder.dueDate,
                )}
              </span>

              <span className="rounded-full bg-gray-100 px-2.5 py-1 text-[11px] font-semibold text-gray-600">
                Week{" "}
                {week.weekNumber ||
                  "-"}
              </span>

              {sent ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-2.5 py-1 text-[11px] font-bold text-emerald-700">
                  <FaCheckCircle />
                  Reminded
                </span>
              ) : (
                <span className="rounded-full bg-orange-100 px-2.5 py-1 text-[11px] font-bold text-orange-700">
                  Pending
                </span>
              )}

            </div>

            <div className="mt-3 flex flex-col gap-1 sm:flex-row sm:items-center sm:gap-3">

              <h3 className="truncate text-lg font-extrabold text-gray-900">
                {farmer.name ||
                  "Unknown Farmer"}
              </h3>

              <span className="hidden text-gray-300 sm:inline">
                •
              </span>

              <span className="truncate text-sm font-semibold text-green-700">
                {getReminderCropName(reminder) ||
                  "Quotation"}
              </span>

            </div>

            <div className="mt-2 flex flex-wrap gap-x-5 gap-y-2 text-xs text-gray-500">

              <span className="inline-flex items-center gap-1.5">
                <FaPhone className="text-gray-400" />
                {farmer.number ||
                  "No mobile"}
              </span>

              {farmer.place && (
                <span className="inline-flex items-center gap-1.5">
                  <FaMapMarkerAlt className="text-gray-400" />
                  {farmer.place}
                </span>
              )}

              {quotation.acres !=
                null && (
                <span>
                  {quotation.acres}{" "}
                  acres
                </span>
              )}

            </div>

          </button>

          {/* RIGHT ACTIONS */}

          <div className="flex shrink-0 flex-wrap items-center gap-2">

            <button
              type="button"
              onClick={onOpenQuotation}
              className="inline-flex items-center gap-2 rounded-xl border border-green-200 bg-green-50 px-3 py-2 text-xs font-bold text-green-700 transition hover:border-green-300 hover:bg-green-100"
            >
              <FaExternalLinkAlt />
              Open Quotation
            </button>

            <button
              type="button"
              onClick={() =>
                onWhatsApp(
                  reminder.quotationId,
                  week.weekNumber,
                )
              }
              disabled={sent}
              className={`inline-flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-bold text-white transition ${
                sent
                  ? "cursor-not-allowed bg-gray-400"
                  : "bg-green-600 hover:bg-green-700"
              }`}
            >
              {sent ? (
                <FaCheckCircle />
              ) : (
                <FaWhatsapp />
              )}

              {sent
                ? "Sent"
                : "WhatsApp"}
            </button>

            <button
              type="button"
              onClick={toggleExpanded}
              aria-label={
                isOpen
                  ? "Collapse reminder"
                  : "Expand reminder"
              }
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-gray-200 bg-white text-gray-500 transition hover:border-gray-300 hover:bg-gray-50 hover:text-gray-800"
            >
              {isOpen ? (
                <FaChevronUp />
              ) : (
                <FaChevronDown />
              )}
            </button>

          </div>

        </div>

      </div>

      {/* =================================================
          EXPANDED DETAILS
      ================================================= */}

      {isOpen && (
        <div className="border-t border-gray-100 bg-gray-50/60 p-4 sm:p-5">

          {/* FARMER INFO */}

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">

            <InfoBox
              icon={<FaUser />}
              label="Farmer"
              value={
                farmer.name ||
                "N/A"
              }
            />

            <InfoBox
              icon={<FaPhone />}
              label="Mobile"
              value={
                farmer.number ||
                "N/A"
              }
            />

            <InfoBox
              icon={<FaMapMarkerAlt />}
              label="Place"
              value={
                farmer.place ||
                "N/A"
              }
            />

            <InfoBox
              icon={<FaCalendarAlt />}
              label="Schedule Date"
              value={formatDate(
                reminder.dueDate,
              )}
            />

          </div>

          {/* PRODUCTS */}

          <div className="mt-4 rounded-2xl border border-green-100 bg-white p-4">

            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-green-700">
              <span className="h-2 w-2 rounded-full bg-green-500" />
              Products
            </div>

            <div className="mt-3 flex flex-wrap gap-2">

              {productNames.length > 0 ? (
                productNames.map(
                  (productName) => (
                    <span
                      key={productName}
                      className="rounded-full border border-green-200 bg-green-50 px-3 py-1.5 text-xs font-bold text-green-800"
                    >
                      {productName}
                    </span>
                  ),
                )
              ) : (
                <span className="text-sm text-gray-500">
                  No products listed
                </span>
              )}

            </div>

          </div>

          {/* INSTRUCTION */}

          <div className="mt-3 rounded-2xl border border-amber-200 bg-amber-50/50 p-4">

            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-amber-800">
              <FaBell />
              Instruction
            </div>

            <p className="mt-2 text-sm leading-6 text-gray-700">
              {week.instructions ||
                "No instructions added."}
            </p>

          </div>

          {/* FOOTER ACTIONS */}

          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">

            <div className="flex flex-wrap items-center gap-4 text-xs text-gray-500">

              <span>
                Crop:{" "}
                <strong className="text-gray-700">
                  {getReminderCropName(reminder) ||
                    "N/A"}
                </strong>
              </span>

              <span>
                Week:{" "}
                <strong className="text-gray-700">
                  {week.weekNumber ||
                    "-"}
                </strong>
              </span>

              {week.whatsappSentAt && (
                <span className="font-semibold text-emerald-600">
                  WhatsApp sent{" "}
                  {formatDateTime(
                    week.whatsappSentAt,
                  )}
                </span>
              )}

            </div>

            <div className="flex flex-wrap gap-2">

              <button
                type="button"
                onClick={() =>
                  onWhatsApp(
                    reminder.quotationId,
                    week.weekNumber,
                  )
                }
                disabled={sent}
                className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold text-white ${
                  sent
                    ? "cursor-not-allowed bg-gray-400"
                    : "bg-green-600 hover:bg-green-700"
                }`}
              >
                {sent ? (
                  <FaCheckCircle />
                ) : (
                  <FaWhatsapp />
                )}

                {sent
                  ? "WhatsApp Sent"
                  : "Send WhatsApp"}
              </button>

              <button
                type="button"
                onClick={onOpenQuotation}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-green-200 bg-white px-4 py-2.5 text-sm font-bold text-green-700 hover:bg-green-50"
              >
                Open Quotation
                <FaExternalLinkAlt />
              </button>

            </div>

          </div>

        </div>
      )}

    </article>
  );
}

/* =========================================================
   INFO BOX
========================================================= */

function InfoBox({
  icon,
  label,
  value,
}) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-3">

      <div className="flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-wider text-gray-400">

        <span className="text-green-600">
          {icon}
        </span>

        {label}

      </div>

      <div className="mt-1 truncate text-sm font-bold text-gray-800">
        {value}
      </div>

    </div>
  );
}

/* =========================================================
   LOADING
========================================================= */

function LoadingState() {
  return (
    <div className="space-y-5">

      {/* Summary skeleton */}

      <div className="grid gap-3 sm:grid-cols-3">

        {[1, 2, 3].map(
          (item) => (
            <div
              key={item}
              className="h-28 animate-pulse rounded-2xl bg-white/80"
            />
          ),
        )}

      </div>

      {/* Section skeleton */}

      {[1, 2].map(
        (section) => (
          <div
            key={section}
            className="overflow-hidden rounded-3xl border border-gray-200 bg-white"
          >

            <div className="h-24 animate-pulse bg-gray-100" />

            <div className="space-y-3 p-5">

              {[1, 2, 3].map(
                (card) => (
                  <div
                    key={card}
                    className="h-24 animate-pulse rounded-2xl bg-gray-100"
                  />
                ),
              )}

            </div>

          </div>
        ),
      )}

    </div>
  );
}

/* =========================================================
   EMPTY STATE
========================================================= */

function EmptyState({
  hasFilters,
  onClear,
}) {
  return (
    <div className="rounded-3xl border border-dashed border-green-200 bg-white px-6 py-14 text-center shadow-sm">

      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-green-50 text-2xl text-green-600">
        {hasFilters ? (
          <FaSearch />
        ) : (
          <FaCheckCircle />
        )}
      </div>

      <h3 className="mt-5 text-xl font-extrabold text-gray-900">
        {hasFilters
          ? "No matching reminders"
          : "You're all caught up"}
      </h3>

      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-gray-500">
        {hasFilters
          ? "No reminders match your current search or status filter. Try changing the filters."
          : "There are no quotation schedules requiring attention today or during the next three days."}
      </p>

      {hasFilters && (
        <button
          type="button"
          onClick={onClear}
          className="mt-5 rounded-xl bg-green-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-green-700"
        >
          Clear Filters
        </button>
      )}

    </div>
  );
}
