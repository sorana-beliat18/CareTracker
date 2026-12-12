import RoleQuickNav from "../components/RoleQuickNav";

export default function DoctorTreatments() {
  return (
    <main className="bg-[#F6F8F7] min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <RoleQuickNav role="doctor" />
        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          <h1 className="text-2xl font-bold text-slate-900">Doctor Treatments</h1>
        </div>
      </div>
    </main>
  );
}