import React, { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { bookAppointment, getAppointments, getDoctors } from "../services/careService";
import AppointmentCard from "../components/AppointmentCard";
import RoleQuickNav from "../components/RoleQuickNav";

export default function PatientDashboard() {
  const { user } = useAuth() || {};
  const [appointments, setAppointments] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [newAppointment, setNewAppointment] = useState({
    department: "",
    doctorId: "",
    date: "",
    time: "",
    reason: ""
  });
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([getAppointments(), getDoctors()])
      .then(([appointmentsData, doctorsData]) => {
        setAppointments(appointmentsData);
        setDoctors(doctorsData);
      })
      .catch(() => setError("Could not load appointments or doctors. Please try again."));
  }, []);

  const handleAddAppointment = async (e) => {
    e.preventDefault();
    if (
      !newAppointment.department ||
      !newAppointment.doctorId ||
      !newAppointment.date ||
      !newAppointment.time ||
      !newAppointment.reason
    ) {
      setError("Complete all appointment fields before booking.");
      return;
    }

    setError("");
    try {
      const created = await bookAppointment({
        doctorId: newAppointment.doctorId,
        department: newAppointment.department,
        date: newAppointment.date,
        time: newAppointment.time,
        reason: newAppointment.reason
      });
      setAppointments((prev) => [created, ...prev]);
      setConfirmation("Appointment booked successfully!");
      setTimeout(() => setConfirmation(""), 3000);
      setNewAppointment({
        department: "",
        doctorId: "",
        date: "",
        time: "",
        reason: ""
      });
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not book the appointment.");
    }
  };

  const todayFormatted = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric"
  });

  return (
    <main className="bg-[#F6F8F7] min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-semibold tracking-wider text-slate-500 uppercase mb-1">
              PATIENT PORTAL
            </p>
            <h1 className="text-3xl font-bold text-slate-900 tracking-tight">
              Welcome back,{" "}
              <span className="text-[#0f766e]">
                {user?.name || "Clara Oswald"}
              </span>
            </h1>
            <p className="text-sm text-slate-500 mt-1">{todayFormatted}</p>
          </div>

        </div>

        {/* Quick-Navigation Action Bar */}
        <RoleQuickNav role={user?.role || "patient"} />

        {/* Main 2-Column Bento Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left - Make an Appointment Section */}
          <div className="lg:col-span-7">
            <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
              <h2 className="text-xl font-bold text-slate-900 mb-4">
                Make an Appointment
              </h2>
              {confirmation && (
                <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 mb-4 rounded-xl text-sm font-medium">
                  {confirmation}
                </div>
              )}
              {error && <p className="mb-4 text-sm text-red-600" role="alert">{error}</p>}
              <form onSubmit={handleAddAppointment}>
                <div className="mb-4">
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Department / Specialty
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {[
                      "General Practice",
                      "Cardiology",
                      "Dermatology",
                      "Diagnostics"
                    ].map((dept) => (
                      <button
                        key={dept}
                        type="button"
                        className={`px-3 py-1.5 rounded-full text-sm font-semibold transition-colors ${
                          newAppointment.department === dept
                            ? "bg-[#0f766e] text-white"
                            : "bg-white border border-slate-200 text-slate-700 hover:bg-[#0f766e] hover:text-white"
                        }`}
                        onClick={() =>
                          setNewAppointment({
                            ...newAppointment,
                            department: dept
                          })
                        }
                      >
                        {dept}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="mb-4">
                  <label
                    htmlFor="doctor"
                    className="block text-sm font-medium text-slate-700 mb-1"
                  >
                    Doctor
                  </label>
                  <select
                    id="doctor"
                    value={newAppointment.doctorId}
                    onChange={(e) =>
                      setNewAppointment({
                        ...newAppointment,
                        doctorId: e.target.value
                      })
                    }
                    required
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#0f766e]/20 focus:border-[#0f766e]"
                  >
                    <option value="">Select a doctor</option>
                    {doctors.map((doctor) => (
                      <option key={doctor.id} value={doctor.id}>{doctor.name}</option>
                    ))}
                  </select>
                </div>

                <div className="mb-4">
                  <label
                    htmlFor="date"
                    className="block text-sm font-medium text-slate-700 mb-1"
                  >
                    Date
                  </label>
                  <input
                    type="date"
                    id="date"
                    min={new Date().toISOString().slice(0, 10)}
                    value={newAppointment.date}
                    onChange={(e) =>
                      setNewAppointment({
                        ...newAppointment,
                        date: e.target.value
                      })
                    }
                    required
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#0f766e]/20 focus:border-[#0f766e]"
                  />
                </div>

                <div className="mb-4">
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Time
                  </label>
                  <div className="flex flex-wrap gap-2 tabular-nums">
                    {[
                      "09:30 AM",
                      "11:00 AM",
                      "01:30 PM",
                      "03:00 PM",
                      "04:30 PM"
                    ].map((slot) => (
                      <button
                        key={slot}
                        type="button"
                        className={`px-3 py-1.5 rounded-full text-sm font-semibold transition-colors ${
                          newAppointment.time === slot
                            ? "bg-[#0f766e] text-white"
                            : "bg-white border border-slate-200 text-slate-700 hover:bg-[#0f766e] hover:text-white"
                        }`}
                        onClick={() =>
                          setNewAppointment({ ...newAppointment, time: slot })
                        }
                      >
                        {slot}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="mb-4">
                  <label
                    htmlFor="reason"
                    className="block text-sm font-medium text-slate-700 mb-1"
                  >
                    Visit Reason
                  </label>
                  <input
                    type="text"
                    id="reason"
                    placeholder="e.g., Routine check-up, blood pressure follow-up..."
                    value={newAppointment.reason}
                    required
                    onChange={(e) =>
                      setNewAppointment({
                        ...newAppointment,
                        reason: e.target.value
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#0f766e]/20 focus:border-[#0f766e]"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full bg-[#0f766e] text-white px-4 py-2.5 rounded-xl text-sm font-semibold hover:bg-[#115e59] transition-colors"
                >
                  Confirm Appointment
                </button>
              </form>
            </div>
          </div>

          {/* Right - My Upcoming Appointments */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
              <h2 className="text-xl font-bold text-slate-900 mb-4">
                My Upcoming Appointments
              </h2>
              {appointments.length > 0 ? (
                <div className="grid grid-cols-1 gap-4">
                  {appointments.map((appointment) => (
                    <AppointmentCard
                      key={appointment.id}
                      appointment={appointment}
                      canUpdate={false}
                    />
                  ))}
                </div>
              ) : (
                <div className="text-center py-12 border border-dashed border-slate-200 rounded-xl">
                  <p className="text-sm font-medium text-slate-600">
                    No upcoming appointments.
                  </p>
                  <p className="text-xs text-slate-400 mt-1">
                    Book a new appointment to see your schedule.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
