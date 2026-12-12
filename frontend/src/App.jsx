import Queue from "./pages/Queue";
import Treatments from "./pages/Treatments";
import History from "./pages/History";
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

export default function App() {
  return (
    <>
      <Navbar />
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/patientdashboard" element={<PatientDashboard />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/queue" element={<Queue />} />
        <Route path="/treatments" element={<Treatments />} />
        <Route path="/history" element={<History />} />
        <Route path="/doctortreatments" element={<DoctorTreatments />} />
        <Route path="/patienthistory" element={<PatientHistory />} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </>
  );
}
