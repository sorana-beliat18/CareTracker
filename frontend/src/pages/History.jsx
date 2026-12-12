import React, { useState, useMemo } from "react";
import { Search, FileText, Stethoscope, FlaskConical, Calendar } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import RoleQuickNav from "../components/RoleQuickNav";

const sampleHistory = [
  {
    id: 1,
    date: "Nov 27, 2026",
    type: "Visit",
    title: "General Check-up & Blood Pressure Review",
    provider: "Dr. Elena Vance • General Practice",
    summary: "Vitals stable (BP 120/78 mmHg). Continued daily walking and hydration plan.",
    details: "No acute symptoms reported. Routine follow-up scheduled in 4 weeks."
  },
  {
    id: 2,
    date: "Nov 18, 2026",
    type: "Lab Result",
    title: "Comprehensive Metabolic & Lipid Panel",
    provider: "CareTracker Diagnostics Lab",
    summary: "Fasting glucose, HbA1c, and electrolytes within target reference range.",
    details: "LDL slightly elevated; dietary sodium reduction recommended."
  },
  {
    id: 3,
    date: "Nov 05, 2026",
    type: "Prescription",
    title: "Lisinopril 10mg Daily Regimen",
    provider: "Dr. Marcus Johnson • Cardiology",
    summary: "Started once-daily morning dose with afternoon blood pressure tracking.",
    details: "Advised to report dizziness or persistent dry cough."
  }
];

const filterOptions = ["All", "Visit", "Lab Result", "Prescription"];

export default function History() {
  const { user } = useAuth() || {};
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedType, setSelectedType] = useState("All");

  const filteredRecords = useMemo(() => {
    return sampleHistory.filter((item) => {
      const matchesType = selectedType === "All" || item.type === selectedType;
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.provider.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q) ||
        item.details.toLowerCase().includes(q);
      return matchesType && matchesSearch;
    });
  }, [searchQuery, selectedType]);

  const getTypeIcon = (type) => {
    if (type === "Lab Result") return <FlaskConical className="w-4 h-4 text-[#0f766e]" />;
    if (type === "Prescription") return <Stethoscope className="w-4 h-4 text-[#0f766e]" />;
    return <FileText className="w-4 h-4 text-[#0f766e]" />;
  };

  return (
    <main className="bg-[#F6F8F7] min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <p className="text-xs font-semibold tracking-wider text-slate-500 uppercase mb-1">
            PATIENT RECORDS
          </p>
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight">
            Medical <span className="text-[#0f766e]">History</span>
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Review your past visits, prescriptions, and diagnostic results in one place.
          </p>
        </div>

        <RoleQuickNav role={user?.role || "patient"} />

        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs mb-6">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search visits, doctors, medications, or lab results..."
                style={{ paddingLeft: "2.5rem" }}
                className="w-full rounded-xl border border-slate-200 pl-10 pr-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#0f766e]/20 focus:border-[#0f766e]"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              {filterOptions.map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setSelectedType(option)}
                  className={`px-3.5 py-1.5 rounded-full text-sm font-semibold transition-colors ${
                    selectedType === option
                      ? "bg-[#0f766e] text-white"
                      : "bg-white border border-slate-200 text-slate-700 hover:border-[#0f766e]"
                  }`}
                >
                  {option}
                </button>
              ))}
            </div>
          </div>
        </div>

        {filteredRecords.length > 0 ? (
          <div className="space-y-4">
            {filteredRecords.map((record) => (
              <article
                key={record.id}
                className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs"
              >
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#0f766e]/10 text-[#0f766e]">
                      {getTypeIcon(record.type)}
                      {record.type}
                    </span>
                    <h2 className="text-lg font-bold text-slate-900">{record.title}</h2>
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 tabular-nums">
                    <Calendar className="w-3.5 h-3.5 text-[#0f766e]" />
                    {record.date}
                  </span>
                </div>

                <p className="text-xs font-semibold text-slate-500 mb-2">{record.provider}</p>
                <p className="text-sm text-slate-700 mb-1.5">{record.summary}</p>
                <p className="text-xs text-slate-500">{record.details}</p>
              </article>
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-12 text-center">
            <p className="text-sm font-semibold text-slate-700">No matching medical records found.</p>
            <p className="text-xs text-slate-400 mt-1">
              Try clearing your search filter or selecting another record category.
            </p>
          </div>
        )}
      </div>
    </main>
  );
}