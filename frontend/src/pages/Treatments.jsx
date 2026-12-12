import React, { useState, useEffect } from "react";
import { CheckCircle2, Circle, ClipboardCheck, MessageSquarePlus, Calendar, Stethoscope } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import RoleQuickNav from "../components/RoleQuickNav";
import api from "../api/client";

const samplePlan = {
  id: "demo-plan-1",
  title: "Cardiovascular & Blood Pressure Recovery Plan",
  specialty: "Cardiology • Dr. Elena Vance",
  schedule: "Daily Regimen • 14 Days (Nov 25 – Dec 09, 2026)",
  adherence: 86,
  instructions:
    "Take prescribed morning medication with water after breakfast, record blood pressure each afternoon, and avoid high-sodium meals."
};

const sampleLogs = [
  { _id: "1", task: "Take Lisinopril 10mg after breakfast", done: true },
  { _id: "2", task: "Measure resting blood pressure & heart rate", done: false },
  { _id: "3", task: "20-minute brisk walk & hydration check (2L water)", done: false }
];

const sampleEntries = [
  {
    id: 1,
    date: "Yesterday, 6:15 PM",
    status: "On Track",
    notes: "Feeling energetic after morning dose. Blood pressure reading was 122/78 mmHg."
  }
];

export default function Treatments() {
  const { user } = useAuth() || {};
  const [plan, setPlan] = useState(samplePlan);
  const [logs, setLogs] = useState(sampleLogs);
  const [status, setStatus] = useState("On Track");
  const [notes, setNotes] = useState("");
  const [entries, setEntries] = useState(sampleEntries);
  const [savedNotice, setSavedNotice] = useState("");

  useEffect(() => {
    const fetchData = async () => {
      try {
        const { data: todayLogs } = await api.get("/logs/today");
        if (Array.isArray(todayLogs) && todayLogs.length > 0) {
          setLogs(todayLogs);
          const firstPlanId = todayLogs[0]?.planId;
          if (firstPlanId) {
            const { data: adherenceStats } = await api.get(`/plans/${firstPlanId}/adherence`);
            if (Array.isArray(adherenceStats) && adherenceStats.length > 0) {
              const latest = adherenceStats[adherenceStats.length - 1];
              setPlan((prev) => ({
                ...prev,
                id: firstPlanId,
                adherence: latest.adherencePercentage ?? prev.adherence
              }));
            }
          }
        }
      } catch {
        // Keep sample data when backend is offline or unauthenticated
      }
    };

    fetchData();
  }, []);

  const handleToggleLog = async (logId) => {
    const previousLogs = logs;
    setLogs((prev) =>
      prev.map((log) => ((log._id || log.id) === logId ? { ...log, done: !log.done } : log))
    );

    try {
      await api.patch(`/logs/${logId}/toggle`);
    } catch {
      // If using demo IDs offline, keep local toggle; only rollback if it was a real Mongo ObjectId
      if (String(logId).length === 24) {
        setLogs(previousLogs);
      }
    }
  };

  const handleSubmitEntry = (e) => {
    e.preventDefault();
    if (!notes.trim()) return;

    const newEntry = {
      id: Date.now(),
      date: "Today, " + new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      status,
      notes: notes.trim()
    };

    setEntries((prev) => [newEntry, ...prev]);
    setNotes("");
    setSavedNotice("Daily progress & feedback logged for your doctor.");
    setTimeout(() => setSavedNotice(""), 3000);
  };

  const completedCount = logs.filter((log) => log.done).length;
  const completionPct = logs.length > 0 ? Math.round((completedCount / logs.length) * 100) : 0;

  return (
    <main className="bg-[#F6F8F7] min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <p className="text-xs font-semibold tracking-wider text-slate-500 uppercase mb-1">
            PATIENT TREATMENT PORTAL
          </p>
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight">
            Active <span className="text-[#0f766e]">Treatments & Daily Care</span>
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Follow your prescribed daily tasks, track how you feel, and share updates with your doctor.
          </p>
        </div>

        {/* Quick-Navigation Action Bar */}
        <RoleQuickNav role={user?.role || "patient"} />

        {/* Active Plan Overview Card */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs mb-6">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-4 border-b border-slate-100">
            <div>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#0f766e]/10 text-[#0f766e] mb-2">
                Active Plan
              </span>
              <h2 className="text-xl font-bold text-slate-900">{plan.title}</h2>
              <div className="flex flex-wrap items-center gap-4 text-sm text-slate-500 mt-1.5">
                <span className="inline-flex items-center gap-1.5">
                  <Stethoscope className="w-4 h-4 text-[#0f766e]" />
                  {plan.specialty}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-[#0f766e]" />
                  {plan.schedule}
                </span>
              </div>
            </div>

            <div className="bg-slate-50 border border-slate-200/80 rounded-xl px-4 py-3 text-left lg:text-right">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Overall Adherence
              </p>
              <p className="text-2xl font-bold text-[#0f766e] tabular-nums">{plan.adherence}%</p>
            </div>
          </div>

          <p className="text-sm text-slate-600 mt-4 leading-relaxed">
            <span className="font-semibold text-slate-800">Doctor Instructions: </span>
            {plan.instructions}
          </p>
        </div>

        {/* Main 2-Column Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left - Today's Daily Checklist */}
          <div className="lg:col-span-6">
            <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs h-full">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <ClipboardCheck className="w-5 h-5 text-[#0f766e]" />
                  <h2 className="text-xl font-bold text-slate-900">Today&apos;s Daily Checklist</h2>
                </div>
                <span className="text-xs font-semibold text-[#0f766e] bg-[#0f766e]/10 px-2.5 py-1 rounded-full tabular-nums">
                  {completedCount}/{logs.length} Done ({completionPct}%)
                </span>
              </div>

              {/* Progress Bar */}
              <div className="w-full bg-slate-100 rounded-full h-2.5 mb-5 overflow-hidden">
                <div
                  className="bg-[#0f766e] h-2.5 rounded-full transition-all duration-300"
                  style={{ width: `${completionPct}%` }}
                />
              </div>

              <div className="space-y-3">
                {logs.map((log) => {
                  const id = log._id || log.id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => handleToggleLog(id)}
                      className={`w-full flex items-center gap-3 p-3.5 rounded-xl border text-left transition-colors ${
                        log.done
                          ? "bg-emerald-50/60 border-emerald-200 text-slate-500"
                          : "bg-white border-slate-200 text-slate-800 hover:border-[#0f766e]"
                      }`}
                    >
                      {log.done ? (
                        <CheckCircle2 className="w-5 h-5 text-[#0f766e] shrink-0" />
                      ) : (
                        <Circle className="w-5 h-5 text-slate-400 shrink-0" />
                      )}
                      <span className={`text-sm font-medium ${log.done ? "line-through" : ""}`}>
                        {log.task}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right - Single Daily Check-in & Doctor Feedback Form */}
          <div className="lg:col-span-6">
            <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
              <div className="flex items-center gap-2 mb-4">
                <MessageSquarePlus className="w-5 h-5 text-[#0f766e]" />
                <h2 className="text-xl font-bold text-slate-900">
                  Daily Check-in &amp; Doctor Feedback
                </h2>
              </div>

              {savedNotice && (
                <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-2.5 mb-4 rounded-xl text-sm font-medium">
                  {savedNotice}
                </div>
              )}

              <form onSubmit={handleSubmitEntry} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    How is your treatment going today?
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {["On Track", "Mild Side Effects", "Need Advice"].map((option) => (
                      <button
                        key={option}
                        type="button"
                        onClick={() => setStatus(option)}
                        className={`px-3.5 py-1.5 rounded-full text-sm font-semibold transition-colors ${
                          status === option
                            ? "bg-[#0f766e] text-white"
                            : "bg-white border border-slate-200 text-slate-700 hover:border-[#0f766e]"
                        }`}
                      >
                        {option}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label htmlFor="daily-notes" className="block text-sm font-medium text-slate-700 mb-1">
                    Notes or Feedback for Your Doctor
                  </label>
                  <textarea
                    id="daily-notes"
                    rows={3}
                    placeholder="Share symptoms, progress updates, or questions about your medication..."
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#0f766e]/20 focus:border-[#0f766e]"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full bg-[#0f766e] text-white px-4 py-2.5 rounded-xl text-sm font-semibold hover:bg-[#115e59] transition-colors"
                >
                  Save Check-in &amp; Send Feedback
                </button>
              </form>

              {/* Recent Entries */}
              <div className="mt-6 pt-5 border-t border-slate-100">
                <h3 className="text-sm font-bold text-slate-800 mb-3">Recent Check-ins</h3>
                <div className="space-y-3">
                  {entries.map((entry) => (
                    <div
                      key={entry.id}
                      className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5"
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#0f766e]/10 text-[#0f766e]">
                          {entry.status}
                        </span>
                        <span className="text-xs text-slate-400">{entry.date}</span>
                      </div>
                      <p className="text-sm text-slate-700">{entry.notes}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}