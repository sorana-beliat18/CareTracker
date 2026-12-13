import React from "react";
import { Link } from "react-router-dom";
import { Users, Pill, FileText, UserCircle, ClipboardList, ClipboardCheck } from "lucide-react";

const roleNavItems = {
  patient: [
    { path: "/patientdashboard", title: "Dashboard", subtitle: "Overview & appointments", icon: UserCircle },
    { path: "/queue", title: "Live Queue", subtitle: "Check current wait times", icon: Users },
    { path: "/treatments", title: "Treatments", subtitle: "Active prescriptions & plans", icon: Pill },
    { path: "/history", title: "Medical History", subtitle: "Past visits & lab results", icon: FileText }
  ],
  doctor: [
    { path: "/dashboard", title: "Dashboard", subtitle: "Clinic overview & schedule", icon: ClipboardList },
    { path: "/queue", title: "Live Queue", subtitle: "Manage patient queue", icon: Users },
    { path: "/doctortreatments", title: "Doctor Treatments", subtitle: "Prescribe & track adherence", icon: ClipboardCheck },
    { path: "/patienthistory", title: "Patient History", subtitle: "Patient records & notes", icon: FileText }
  ],
  receptionist: [
    { path: "/queue", title: "Live Queue", subtitle: "Call the next patient", icon: Users }
  ]
};

export default function RoleQuickNav({ role }) {
  const items = roleNavItems[role] || [];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-4 gap-3 mb-8">
      {items.map((item) => (
        <Link
          key={item.path}
          to={item.path}
          state={{ from: role === "doctor" ? "/dashboard" : "/patientdashboard" }}
          className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs flex flex-col items-center justify-center text-center space-y-2 hover:border-[#0f766e] transition-colors"
        >
          <div className="bg-[#0f766e]/10 text-[#0f766e] p-2.5 rounded-xl">
            <item.icon className="w-5 h-5" />
          </div>
          <h2 className="text-lg font-bold text-slate-900">{item.title}</h2>
          <p className="text-sm text-slate-500">{item.subtitle}</p>
        </Link>
      ))}
    </div>
  );
}
