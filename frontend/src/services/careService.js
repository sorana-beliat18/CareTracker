import api from "../api/client";

export async function getAppointments() {
  const { data } = await api.get("/appointments");
  return data;
}

export async function bookAppointment(appointment) {
  const { data } = await api.post("/appointments", appointment);
  return data;
}

export async function updateAppointmentStatus(id, status) {
  const { data } = await api.patch(`/appointments/${id}/status`, { status });
  return data;
}

export async function getDoctors() {
  const { data } = await api.get("/doctors");
  return data;
}

export async function getLiveQueue() {
  const { data } = await api.get("/queue/live");
  return data;
}

export async function getAppointmentHistory() {
  const { data } = await api.get("/patients/me/history");
  return data;
}
