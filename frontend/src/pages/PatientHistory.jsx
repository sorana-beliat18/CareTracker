import React, { useState, useEffect, useMemo } from "react";
import { Search, FileText, Calendar, UserCheck, ClipboardList } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import api from "../api/client";
import RoleQuickNav from "../components/RoleQuickNav";

export default function PatientHistory() {
  const { user } = useAuth() || {};
  const [patients, setPatients] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedPatientId, setSelectedPatientId] = useState("");
  const [patientHistory, setPatientHistory] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchPatients = async () => {
      try {
        const response = await api.get("/patients");
        if (Array.isArray(response.data) && response.data.length > 0) {
          setPatients(response.data);
          const firstId = response.data[0].id || response.data[0]._id;
          if (firstId) setSelectedPatientId(String(firstId));
        }
      } catch {
        setError("Could not load patients. Please try again.");
      }
    };
    fetchPatients();
  }, []);

  useEffect(() => {
    if (!selectedPatientId) {
      setPatientHistory([]);
      return;
    }

    const fetchHistory = async () => {
      setLoadingHistory(true);
      try {
        const response = await api.get(`/patients/${selectedPatientId}/history`);
        setPatientHistory(response.data);
      } catch {
        setPatientHistory([]);
        setError("Could not load this patient's history. Please try again.");
      } finally {
        setLoadingHistory(false);
      }
    };

    fetchHistory();
  }, [selectedPatientId]);

  const filteredPatients = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return patients;
    return patients.filter(
      (p) =>
        (p.name || "").toLowerCase().includes(q) ||
        (p.diagnosis || "").toLowerCase().includes(q)
    );
  }, [patients, searchQuery]);

  const selectedPatient = useMemo(
    () => patients.find((p) => String(p.id || p._id) === String(selectedPatientId)) || null,
    [patients, selectedPatientId]
  );

  return (
    <main className="bg-[#F6F8F7] min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {error && <p className="mb-4 text-sm text-red-600" role="alert">{error}</p>}
        {/* Header */}
        <div className="mb-8">
          <p className="text-xs font-semibold tracking-wider text-slate-500 uppercase mb-1">
            CLINICAL RECORDS
          </p>
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight">
            Patient <span className="text-[#0f766e]">History</span>
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Select a patient to inspect appointments, treatment plans, completed care tasks, and check-ins.
          </p>
        </div>

        {/* Quick-Navigation Action Bar */}
        <RoleQuickNav role={user?.role || "doctor"} />

        {/* Patient Search & Selector Card */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs mb-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="patient-search" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Search Patient
              </label>
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                    id="patient-search"
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search by patient name or condition..."
                    style={{ paddingLeft: "2.5rem" }}
                    className="w-full rounded-xl border border-slate-200 pl-10 pr-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#0f766e]/20 focus:border-[#0f766e]"
                />
                </div>
            </div>

            <div>
              <label htmlFor="patient-select" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Select Patient
              </label>
              <select
                id="patient-select"
                value={selectedPatientId}
                onChange={(e) => setSelectedPatientId(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#0f766e]/20 focus:border-[#0f766e]"
              >
                <option value="">Choose a patient...</option>
                {filteredPatients.map((patient) => {
                  const pid = String(patient.id || patient._id);
                  return (
                    <option key={pid} value={pid}>
                      {patient.name} {patient.diagnosis ? `— ${patient.diagnosis}` : ""}
                    </option>
                  );
                })}
              </select>
            </div>
          </div>

          {selectedPatient && (
            <div className="mt-5 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="bg-[#0f766e]/10 text-[#0f766e] p-2.5 rounded-xl">
                  <UserCheck className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900">{selectedPatient.name}</h2>
                  <p className="text-xs text-slate-500">
                    {selectedPatient.age ? `Age ${selectedPatient.age} • ` : ""}
                    {selectedPatient.diagnosis || "Active Care Patient"}
                  </p>
                </div>
              </div>

              {selectedPatient.adherence && (
                <div className="bg-slate-50 border border-slate-200/80 rounded-xl px-4 py-2 text-right">
                  <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Treatment Adherence
                  </span>
                  <span className="text-lg font-bold text-[#0f766e] tabular-nums">
                    {selectedPatient.adherence}
                  </span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Selected Patient Clinical History */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
          <div className="flex items-center gap-2 mb-5">
            <ClipboardList className="w-5 h-5 text-[#0f766e]" />
            <h2 className="text-lg font-bold text-slate-900">
              {selectedPatient ? `Clinical History for ${selectedPatient.name}` : "Clinical History"}
            </h2>
          </div>

          {!selectedPatientId ? (
            <div className="text-center py-12 border border-dashed border-slate-200 rounded-xl">
              <p className="text-sm font-medium text-slate-600">No patient selected.</p>
              <p className="text-xs text-slate-400 mt-1">Select a patient above to view their medical records.</p>
            </div>
          ) : loadingHistory ? (
            <div className="text-center py-12 text-sm text-slate-500">Loading patient records...</div>
          ) : patientHistory.length > 0 ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {patientHistory.map((record, index) => (
                <article
                  key={record.id || record._id || index}
                  className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-5"
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#0f766e]/10 text-[#0f766e]">
                      {record.type || "Clinical Record"}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs text-slate-500 tabular-nums">
                      <Calendar className="w-3.5 h-3.5 text-[#0f766e]" />
                      {record.date || "Recent"}
                    </span>
                  </div>

                  <h3 className="text-base font-bold text-slate-900 mb-1.5">
                    {record.reason || record.title || "Visit Summary"}
                  </h3>
                  <p className="text-sm text-slate-700 mb-3 leading-relaxed">
                    {record.notes || "No additional clinical notes recorded."}
                  </p>

                  <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600">
                    <FileText className="w-3.5 h-3.5 text-[#0f766e]" />
                    <span>{record.status || "Recorded"}</span>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="text-center py-12 border border-dashed border-slate-200 rounded-xl">
              <p className="text-sm font-medium text-slate-600">No history available for this patient.</p>
              <p className="text-xs text-slate-400 mt-1">Add new records or check another patient above.</p>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}