import React, { useState, useEffect, useMemo } from "react";
import {
  Search,
  UserCheck,
  PlusCircle,
  CheckCircle2,
  Circle,
  ClipboardCheck,
  Stethoscope,
  Calendar
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import RoleQuickNav from "../components/RoleQuickNav";
import api from "../api/client";

const samplePatients = [
  {
    id: "p-101",
    name: "John Doe",
    age: 44,
    diagnosis: "Essential Hypertension (Stage 1)",
    activePlan: {
      id: "plan-101",
      title: "Cardiovascular & Blood Pressure Recovery Plan",
      specialty: "Cardiology",
      duration: 14,
      instructions:
        "Take Lisinopril 10mg each morning after breakfast, record resting BP every afternoon, and limit sodium intake.",
      adherence: 86,
      tasks: [
        { id: "t-1", task: "Take Lisinopril 10mg after breakfast", done: true },
        { id: "t-2", task: "Measure resting blood pressure & heart rate", done: true },
        { id: "t-3", task: "20-minute brisk walk & 2L hydration check", done: false }
      ],
      checkIns: [
        {
          id: "c-1",
          date: "Yesterday, 6:15 PM",
          status: "On Track",
          notes: "Feeling energetic after morning dose. Blood pressure reading was 122/78 mmHg."
        }
      ]
    }
  },
  {
    id: "p-102",
    name: "Jane Smith",
    age: 37,
    diagnosis: "Type 2 Diabetes Mellitus",
    activePlan: {
      id: "plan-102",
      title: "Glycemic Control & Nutrition Protocol",
      specialty: "Endocrinology",
      duration: 30,
      instructions:
        "Log fasting glucose before breakfast, take Metformin 500mg with meals, and complete post-meal walks.",
      adherence: 92,
      tasks: [
        { id: "t-4", task: "Record fasting morning blood glucose", done: true },
        { id: "t-5", task: "Take Metformin 500mg with breakfast & dinner", done: true },
        { id: "t-6", task: "15-minute post-dinner walk", done: true }
      ],
      checkIns: [
        {
          id: "c-2",
          date: "Today, 8:40 AM",
          status: "On Track",
          notes: "Fasting glucose was 104 mg/dL this morning. No stomach discomfort."
        }
      ]
    }
  },
  {
    id: "p-103",
    name: "Emily Davis",
    age: 52,
    diagnosis: "Mild Persistent Asthma",
    activePlan: null
  }
];

export default function DoctorTreatments() {
  const { user } = useAuth() || {};
  const [patients, setPatients] = useState(samplePatients);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedPatientId, setSelectedPatientId] = useState(samplePatients[0].id);

  // Add / Assign Treatment Form State
  const [title, setTitle] = useState("");
  const [specialty, setSpecialty] = useState("");
  const [duration, setDuration] = useState(14);
  const [instructions, setInstructions] = useState("");
  const [tasksText, setTasksText] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    const fetchPatientsAndTemplates = async () => {
      try {
        const response = await api.get("/patients");
        if (Array.isArray(response.data) && response.data.length > 0) {
          const normalized = response.data.map((p) => ({
            id: String(p.id || p._id),
            name: p.name,
            age: p.age,
            diagnosis: p.diagnosis || p.primaryCondition || "General Clinical Care",
            activePlan: p.activePlan || null
          }));
          setPatients(normalized);
          setSelectedPatientId(normalized[0].id);
        }
      } catch {
        // Keep realistic sample patients when offline or unauthenticated
      }
    };

    fetchPatientsAndTemplates();
  }, []);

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
    () => patients.find((p) => String(p.id) === String(selectedPatientId)) || null,
    [patients, selectedPatientId]
  );

  // Fetch live adherence if the selected patient has a real Mongo ObjectId plan
  useEffect(() => {
    const planId = selectedPatient?.activePlan?.id;
    if (!planId || String(planId).length !== 24) return;

    const fetchAdherence = async () => {
      try {
        const { data } = await api.get(`/plans/${planId}/adherence`);
        if (Array.isArray(data) && data.length > 0) {
          const latest = data[data.length - 1];
          setPatients((prev) =>
            prev.map((p) =>
              String(p.id) === String(selectedPatient.id) && p.activePlan
                ? {
                    ...p,
                    activePlan: {
                      ...p.activePlan,
                      adherence: latest.adherencePercentage ?? p.activePlan.adherence
                    }
                  }
                : p
            )
          );
        }
      } catch {
        // Keep local adherence value on error
      }
    };

    fetchAdherence();
  }, [selectedPatient?.id, selectedPatient?.activePlan?.id]);

  const handleAssignTreatment = async (e) => {
    e.preventDefault();
    if (!selectedPatient || !title.trim()) return;

    const parsedTasks = tasksText
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);

    const taskList =
      parsedTasks.length > 0
        ? parsedTasks
        : ["Take prescribed medication as directed", "Log daily symptoms & vitals"];

    let createdTemplateId = `tpl-${Date.now()}`;
    let assignedPlanId = `plan-${Date.now()}`;

    try {
      const { data: template } = await api.post("/templates", {
        title: title.trim(),
        specialty: specialty.trim() || selectedPatient.diagnosis,
        tasks: taskList
      });
      if (template?._id) createdTemplateId = template._id;

      const { data: assigned } = await api.post("/plans/assign", {
        patientId: selectedPatient.id,
        templateId: createdTemplateId,
        startDate: new Date().toISOString().slice(0, 10),
        days: Number(duration) || 14
      });
      if (assigned?._id) assignedPlanId = assigned._id;
    } catch {
      // Fall back to immediate local state update when offline/unauthenticated
    }

    const newPlan = {
      id: assignedPlanId,
      title: title.trim(),
      specialty: specialty.trim() || selectedPatient.diagnosis,
      duration: Number(duration) || 14,
      instructions:
        instructions.trim() ||
        "Follow daily prescribed tasks and report any side effects through your daily check-in.",
      adherence: 0,
      tasks: taskList.map((task, idx) => ({
        id: `task-${Date.now()}-${idx}`,
        task,
        done: false
      })),
      checkIns: []
    };

    setPatients((prev) =>
      prev.map((p) =>
        String(p.id) === String(selectedPatient.id) ? { ...p, activePlan: newPlan } : p
      )
    );

    setTitle("");
    setSpecialty("");
    setDuration(14);
    setInstructions("");
    setTasksText("");
    setNotice(`Treatment plan assigned to ${selectedPatient.name}.`);
    setTimeout(() => setNotice(""), 3500);
  };

  const activePlan = selectedPatient?.activePlan || null;
  const completedTasks = activePlan ? activePlan.tasks.filter((t) => t.done).length : 0;
  const totalTasks = activePlan ? activePlan.tasks.length : 0;

  return (
    <main className="bg-[#F6F8F7] min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <p className="text-xs font-semibold tracking-wider text-slate-500 uppercase mb-1">
            CLINICAL TREATMENTS
          </p>
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight">
            Doctor <span className="text-[#0f766e]">Treatments</span>
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Search patients, review their diagnosis, assign a treatment plan, and follow how they are coping.
          </p>
        </div>

        {/* Quick-Navigation Action Bar */}
        <RoleQuickNav role={user?.role || "doctor"} />

        {/* Patient Search & Selection */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs mb-6">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-5">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Select Patient</h2>
              <p className="text-xs text-slate-500">
                Click a patient to view their diagnosis, assign a treatment, or check their progress.
              </p>
            </div>

           <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 text-slate-400 pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by patient name or diagnosis..."
                style={{ paddingLeft: "2.5rem" }}
                className="w-full rounded-xl border border-slate-200 pl-10 pr-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#0f766e]/20 focus:border-[#0f766e]"
            />
            </div>
          </div>

          {filteredPatients.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {filteredPatients.map((patient) => {
                const isSelected = String(patient.id) === String(selectedPatientId);
                return (
                  <button
                    key={patient.id}
                    type="button"
                    onClick={() => setSelectedPatientId(String(patient.id))}
                    className={`rounded-2xl border p-4 text-left transition-all ${
                      isSelected
                        ? "border-[#0f766e] bg-[#0f766e]/5 shadow-xs"
                        : "border-slate-200/80 bg-white hover:border-[#0f766e]/50"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2 mb-1.5">
                      <span className="text-base font-bold text-slate-900">{patient.name}</span>
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                          patient.activePlan
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {patient.activePlan ? "Active Treatment" : "No Treatment"}
                      </span>
                    </div>
                    <p className="text-xs font-medium text-slate-600">
                      Diagnosis: <span className="text-slate-800">{patient.diagnosis}</span>
                    </p>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-8 border border-dashed border-slate-200 rounded-xl">
              <p className="text-sm font-medium text-slate-600">No patients match your search.</p>
            </div>
          )}
        </div>

        {/* Selected Patient Workspace */}
        {selectedPatient && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left: Add / Assign Treatment Form */}
            <div className="lg:col-span-6">
              <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs h-full">
                <div className="flex items-center gap-2 mb-1">
                  <PlusCircle className="w-5 h-5 text-[#0f766e]" />
                  <h2 className="text-lg font-bold text-slate-900">
                    Add Treatment for {selectedPatient.name}
                  </h2>
                </div>
                <p className="text-xs text-slate-500 mb-5">
                  Diagnosis: <span className="font-semibold text-slate-700">{selectedPatient.diagnosis}</span>
                </p>

                {notice && (
                  <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-2.5 mb-4 rounded-xl text-sm font-medium">
                    {notice}
                  </div>
                )}

                <form onSubmit={handleAssignTreatment} className="space-y-4">
                  <div>
                    <label htmlFor="tx-title" className="block text-xs font-semibold text-slate-700 mb-1">
                      Treatment Plan Title
                    </label>
                    <input
                      id="tx-title"
                      type="text"
                      required
                      placeholder="e.g., Daily Inhaler & Symptom Control Plan"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#0f766e]/20 focus:border-[#0f766e]"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="tx-specialty" className="block text-xs font-semibold text-slate-700 mb-1">
                        Specialty / Condition Focus
                      </label>
                      <input
                        id="tx-specialty"
                        type="text"
                        placeholder={selectedPatient.diagnosis}
                        value={specialty}
                        onChange={(e) => setSpecialty(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#0f766e]/20 focus:border-[#0f766e]"
                      />
                    </div>

                    <div>
                      <label htmlFor="tx-duration" className="block text-xs font-semibold text-slate-700 mb-1">
                        Duration (Days)
                      </label>
                      <input
                        id="tx-duration"
                        type="number"
                        min={1}
                        max={365}
                        required
                        value={duration}
                        onChange={(e) => setDuration(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#0f766e]/20 focus:border-[#0f766e]"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="tx-tasks" className="block text-xs font-semibold text-slate-700 mb-1">
                      Daily Tasks &amp; Medications (one per line)
                    </label>
                    <textarea
                      id="tx-tasks"
                      rows={3}
                      required
                      placeholder={"Take prescribed medication each morning\nRecord daily symptoms or vitals"}
                      value={tasksText}
                      onChange={(e) => setTasksText(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#0f766e]/20 focus:border-[#0f766e]"
                    />
                  </div>

                  <div>
                    <label htmlFor="tx-instructions" className="block text-xs font-semibold text-slate-700 mb-1">
                      Clinical Instructions
                    </label>
                    <textarea
                      id="tx-instructions"
                      rows={2}
                      placeholder="Dosage notes, precautions, or follow-up guidance..."
                      value={instructions}
                      onChange={(e) => setInstructions(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#0f766e]/20 focus:border-[#0f766e]"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full bg-[#0f766e] text-white px-4 py-2.5 rounded-xl text-sm font-semibold hover:bg-[#115e59] transition-colors"
                  >
                    Assign Treatment to {selectedPatient.name}
                  </button>
                </form>
              </div>
            </div>

            {/* Right: Follow How the Patient Is Coping */}
            <div className="lg:col-span-6">
              <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs h-full">
                <div className="flex items-center justify-between gap-2 mb-4">
                  <div className="flex items-center gap-2">
                    <ClipboardCheck className="w-5 h-5 text-[#0f766e]" />
                    <h2 className="text-lg font-bold text-slate-900">
                      Treatment Follow-Up
                    </h2>
                  </div>
                  {activePlan && (
                    <span className="text-xs font-semibold bg-[#0f766e]/10 text-[#0f766e] px-3 py-1 rounded-full tabular-nums">
                      Adherence: {activePlan.adherence}%
                    </span>
                  )}
                </div>

                {activePlan ? (
                  <div className="space-y-5">
                    {/* Active Plan Summary */}
                    <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                        <h3 className="text-base font-bold text-slate-900">{activePlan.title}</h3>
                        <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                          <Calendar className="w-3.5 h-3.5 text-[#0f766e]" />
                          {activePlan.duration} days
                        </span>
                      </div>
                      <p className="text-xs font-medium text-slate-500 mb-2 flex items-center gap-1.5">
                        <Stethoscope className="w-3.5 h-3.5 text-[#0f766e]" />
                        {activePlan.specialty}
                      </p>
                      <p className="text-sm text-slate-700 leading-relaxed">{activePlan.instructions}</p>
                    </div>

                    {/* Daily Checklist Progress */}
                    <div>
                      <div className="flex items-center justify-between text-xs font-semibold text-slate-600 mb-2">
                        <span>Today&apos;s Regimen Progress</span>
                        <span className="tabular-nums">
                          {completedTasks}/{totalTasks} tasks completed
                        </span>
                      </div>
                      <div className="w-full bg-slate-100 rounded-full h-2 mb-3 overflow-hidden">
                        <div
                          className="bg-[#0f766e] h-2 rounded-full transition-all"
                          style={{
                            width: `${totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0}%`
                          }}
                        />
                      </div>

                      <div className="space-y-2">
                        {activePlan.tasks.map((item) => (
                          <div
                            key={item.id}
                            className="flex items-center gap-2.5 text-sm p-2.5 rounded-xl border border-slate-200/80 bg-white"
                          >
                            {item.done ? (
                              <CheckCircle2 className="w-4 h-4 text-[#0f766e] shrink-0" />
                            ) : (
                              <Circle className="w-4 h-4 text-slate-400 shrink-0" />
                            )}
                            <span className={item.done ? "text-slate-500 line-through" : "text-slate-800"}>
                              {item.task}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Patient Check-ins & Coping Notes */}
                    <div className="pt-4 border-t border-slate-100">
                      <h3 className="text-sm font-bold text-slate-800 mb-3">
                        How {selectedPatient.name} Is Coping (Recent Check-ins)
                      </h3>
                      {activePlan.checkIns && activePlan.checkIns.length > 0 ? (
                        <div className="space-y-3">
                          {activePlan.checkIns.map((entry) => (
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
                      ) : (
                        <p className="text-xs text-slate-500 italic">
                          No patient check-in notes submitted yet for this plan.
                        </p>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-16 border border-dashed border-slate-200 rounded-xl">
                    <UserCheck className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                    <p className="text-sm font-semibold text-slate-700">
                      No active treatment assigned to {selectedPatient.name}.
                    </p>
                    <p className="text-xs text-slate-400 mt-1">
                      Use the form on the left to assign a treatment plan and start tracking progress.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}