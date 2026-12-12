import RoleQuickNav from "../components/RoleQuickNav";

export default function PatientHistory() {
  return (
    <main className="bg-[#F6F8F7] min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <RoleQuickNav role="doctor" />
        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          <h1 className="text-2xl font-bold text-slate-900">Patient History</h1>
        </div>
      </div>
    </main>
  );
}import React, { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { api } from "../api/client";
import RoleQuickNav from "../components/RoleQuickNav";
import { Calendar, FileText } from "lucide-react";

export default function PatientHistory() {
  const { user } = useAuth() || {};
  const [patients, setPatients] = useState([]);
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [patientHistory, setPatientHistory] = useState([]);

  useEffect(() => {
    const fetchPatients = async () => {
      try {
        const response = await api.get("/api/patients");
        setPatients(response.data);
      } catch {
        setPatients([]);
      }
    };
    fetchPatients();
  }, []);

  useEffect(() => {
    if (selectedPatient) {
      const fetchHistory = async () => {
        try {
          const response = await api.get(`/api/patients/${selectedPatient}/history`);
          setPatientHistory(response.data);
        } catch {
          setPatientHistory([]);
        }
      };
      fetchHistory();
    }
  }, [selectedPatient]);

  return (
    <main className="bg-[#F6F8F7] min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <RoleQuickNav role={user?.role || "doctor"} />
        <h1 className="text-3xl font-bold text-slate-900 tracking-tight mb-8">Patient History</h1>

        {/* Patient Selector */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs mb-8">
          <h2 className="text-lg font-bold text-slate-900 mb-4">Select Patient</h2>
          <select
            value={selectedPatient}
            onChange={(e) => setSelectedPatient(e.target.value)}
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#0f766e]/20 focus:border-[#0f766e]"
          >
            <option value="">Select a patient</option>
            {patients.map((patient) => (
              <option key={patient.id} value={patient.id}>
                {patient.name}
              </option>
            ))}
          </select>
        </div>

        {/* Patient History */}
        {selectedPatient && (
          <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
            <h2 className="text-lg font-bold text-slate-900 mb-4">History for {selectedPatient.name}</h2>
            {patientHistory.length > 0 ? (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {patientHistory.map((record, index) => (
                  <div key={index} className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
                    <h3 className="text-lg font-bold text-slate-900 mb-2">{record.type}</h3>
                    <p className="text-sm text-slate-500 mb-2">Date: {record.date}</p>
                    <p className="text-sm text-slate-700 mb-2">Reason: {record.reason}</p>
                    <p className="text-sm text-slate-700 mb-2">Notes: {record.notes}</p>
                    <div className="flex items-center space-x-2">
                      <FileText className="w-4 h-4 text-[#0f766e]" />
                      <span>{record.status}</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12 border border-dashed border-slate-200 rounded-xl">
                <p className="text-sm font-medium text-slate-600">No history available for this patient.</p>
                <p className="text-xs text-slate-400 mt-1">Add new records to get started.</p>
              </div>
            )}
          </div>
        )}
      </div>
    </main>
  );
}
