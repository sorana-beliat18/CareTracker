import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Clock, Ticket, UserCheck, Users } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import { getLiveQueue } from "../services/careService";
import api from "../api/client";

function getTicket(entry) {
  return `#${String(entry._id).slice(-6).toUpperCase()}`;
}

function getDisplayStatus(entry) {
  if (entry.status === "in_progress") return "In Consultation";
  if (entry.isMine) return "You — Waiting";
  if (entry.position === 1) return "Next Up";
  return "Waiting";
}

export default function Queue() {
  const { user } = useAuth();
  const [queueData, setQueueData] = useState({
    totalWaiting: 0,
    currentlyInProgress: false,
    queue: []
  });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const loadQueue = async () => {
    try {
      setQueueData(await getLiveQueue());
      setError("");
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not load the live queue.");
    }
  };

  useEffect(() => {
    loadQueue();
    const intervalId = window.setInterval(loadQueue, 10000);
    return () => window.clearInterval(intervalId);
  }, []);

  const isPatient = user?.role === "patient";
  const canAdvanceQueue = user?.role === "receptionist";
  const ownEntry = queueData.queue.find((entry) => entry.isMine);
  const nowServing = queueData.queue.find((entry) => entry.status === "in_progress");

  async function performAction(action) {
    setBusy(true);
    setError("");
    try {
      await action();
      await loadQueue();
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not update the queue.");
    } finally {
      setBusy(false);
    }
  }

  const homePath = user?.role === "doctor" ? "/dashboard" : "/patientdashboard";

  return (
    <main className="min-h-screen bg-[#F6F8F7] text-slate-900">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <span className="inline-block text-xs font-semibold tracking-wider uppercase text-[#0f766e] bg-[#0f766e]/10 px-2.5 py-1 rounded-full mb-2">
              {canAdvanceQueue ? "Reception Queue Control" : isPatient ? "Clinic Flow" : "Clinical Queue"}
            </span>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Live Waiting Room Queue</h1>
            <p className="text-sm text-slate-500 mt-1">
              {isPatient
                ? "Check your queue position and estimated wait."
                : "Current waiting patients and consultation status."}
            </p>
          </div>
          {user?.role !== "receptionist" && (
            <Link
              to={homePath}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-600 hover:border-[#0f766e] hover:text-[#0f766e]"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Portal
            </Link>
          )}
        </div>

        {error && <p className="text-sm text-red-600" role="alert">{error}</p>}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Now Serving
              </span>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0f766e]">
                <span className="w-2 h-2 rounded-full bg-[#0f766e] animate-pulse" />
                Live
              </span>
            </div>
            <p className="text-lg font-bold text-[#0f766e]">
              {queueData.currentlyInProgress
                ? (isPatient ? "Consultation in progress" : getTicket(nowServing))
                : "No active consultation"}
            </p>
            {!isPatient && nowServing && (
              <p className="text-xs text-slate-500 mt-1">{nowServing.patientId?.name || "Patient"}</p>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 p-5">
            <div className="flex items-center gap-2 mb-2">
              <Clock className="w-4 h-4 text-[#0f766e]" />
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                {isPatient ? "Your Queue Position" : "Patients Waiting"}
              </span>
            </div>
            <p className="text-2xl font-bold">
              {isPatient ? (ownEntry?.position || "Not queued") : queueData.totalWaiting}
            </p>
            {isPatient && ownEntry && (
              <p className="text-xs text-slate-500 mt-1">
                Estimated wait: {ownEntry.estimatedWaitMinutes} min
              </p>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 p-5">
            <div className="flex items-center gap-2 mb-2">
              <Ticket className="w-4 h-4 text-[#0f766e]" />
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                {isPatient ? "Your Queue Pass" : "Consultation Estimate"}
              </span>
            </div>
            <p className="text-2xl font-bold">
              {isPatient && ownEntry ? getTicket(ownEntry) : `${queueData.averageConsultationMinutes || 15} min`}
            </p>
          </div>
        </div>

        {isPatient && (
          <div className="flex flex-wrap items-center gap-3">
            {!ownEntry && (
              <button
                type="button"
                disabled={busy}
                onClick={() => performAction(() => api.post("/queue/join"))}
                className="bg-[#0f766e] hover:bg-[#115e59] disabled:opacity-50 text-white font-semibold text-sm py-3 px-5 rounded-xl"
              >
                Join Queue
              </button>
            )}
            {ownEntry?.status === "waiting" && (
              <button
                type="button"
                disabled={busy}
                onClick={() => performAction(() => api.delete("/queue/leave"))}
                className="border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-50 text-slate-700 font-semibold text-sm py-3 px-5 rounded-xl"
              >
                Leave Queue
              </button>
            )}
            {ownEntry?.status === "in_progress" && (
              <p className="text-sm font-semibold text-[#0f766e]">It’s your turn. Please proceed to reception.</p>
            )}
          </div>
        )}

        <section className="bg-white rounded-2xl border border-slate-200/80 p-6">
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-2">
              <Users className="w-5 h-5 text-[#0f766e]" />
              <h2 className="text-lg font-bold">Live Waiting List</h2>
            </div>
            {canAdvanceQueue && (
              <button
                type="button"
                disabled={busy}
                onClick={() => performAction(() => api.patch("/queue/next"))}
                className="inline-flex items-center gap-1.5 bg-[#0f766e] hover:bg-[#115e59] disabled:opacity-50 text-white text-xs font-semibold px-3.5 py-2 rounded-xl"
              >
                <UserCheck className="w-4 h-4" />
                Call Next Patient
              </button>
            )}
          </div>
          {queueData.queue.length === 0 ? (
            <p className="text-sm text-slate-500">
              {isPatient ? "You are not currently in the queue." : "There are no patients in the active queue."}
            </p>
          ) : (
            <ul className="space-y-3">
              {queueData.queue.map((entry) => (
                <li
                  key={entry._id}
                  className="rounded-xl border border-slate-200/80 bg-white p-4 flex items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <span className="px-3 py-1.5 rounded-lg bg-[#0f766e]/10 text-[#0f766e] font-bold text-sm">
                      {getTicket(entry)}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900 truncate">
                        {entry.isMine ? "You" : entry.patientId?.name || "Patient"}
                      </p>
                      <p className="text-xs text-slate-500">
                        {entry.status === "waiting"
                          ? `Position ${entry.position} · About ${entry.estimatedWaitMinutes} min`
                          : "In consultation"}
                      </p>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-full text-xs font-semibold border border-slate-200 bg-slate-50 text-slate-700">
                    {getDisplayStatus(entry)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
}
