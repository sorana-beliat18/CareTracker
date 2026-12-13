import { Navigate, Route, Routes } from "react-router-dom";
import Navbar from "./components/Navbar";
import ProtectedRoute from "./components/ProtectedRoute";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Profile from "./pages/Profile";
import Dashboard from "./pages/Dashboard";
import PatientDashboard from "./pages/PatientDashboard";
import DoctorTreatments from "./pages/DoctorTreatments";
import PatientHistory from "./pages/PatientHistory";
import Queue from "./pages/Queue";
import Treatments from "./pages/Treatments";
import History from "./pages/History";
import ClinicLocation from "./pages/ClinicLocation";
import FaqAssistant from "./pages/FaqAssistant";

export default function App() {
  return (
    <>
      <Navbar />
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/clinic" element={<ClinicLocation />} />
        <Route path="/faq" element={<FaqAssistant />} />

        {/* Doctor-only routes */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute roles={["doctor"]}>
              <Dashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/doctortreatments"
          element={
            <ProtectedRoute roles={["doctor"]}>
              <DoctorTreatments />
            </ProtectedRoute>
          }
        />
        <Route
          path="/patienthistory"
          element={
            <ProtectedRoute roles={["doctor"]}>
              <PatientHistory />
            </ProtectedRoute>
          }
        />

        {/* Patient-only routes */}
        <Route
          path="/patientdashboard"
          element={
            <ProtectedRoute roles={["patient"]}>
              <PatientDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/treatments"
          element={
            <ProtectedRoute roles={["patient"]}>
              <Treatments />
            </ProtectedRoute>
          }
        />
        <Route
          path="/history"
          element={
            <ProtectedRoute roles={["patient"]}>
              <History />
            </ProtectedRoute>
          }
        />

        {/* Shared authenticated routes */}
        <Route
          path="/queue"
          element={
            <ProtectedRoute roles={["doctor", "patient", "receptionist"]}>
              <Queue />
            </ProtectedRoute>
          }
        />
        <Route
          path="/profile"
          element={
            <ProtectedRoute roles={["doctor", "patient"]}>
              <Profile />
            </ProtectedRoute>
          }
        />

        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </>
  );
}