import { useEffect, useState } from "react";
import api from "../api/client";

export default function ClinicLocation() {
  const [clinic, setClinic] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api.get("/clinic")
      .then(({ data }) => setClinic(data))
      .catch(() => setError("Could not load clinic details. Please try again."));
  }, []);

  return (
    <main className="min-h-screen bg-[#F6F8F7]">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <p className="text-xs font-semibold tracking-wider text-slate-500 uppercase mb-1">
          VISIT US
        </p>
        <h1 className="text-3xl font-bold text-slate-900 tracking-tight mb-6">
          Clinic <span className="text-[#0f766e]">Location</span>
        </h1>

        {error && <p className="text-sm text-red-600" role="alert">{error}</p>}
        {!clinic && !error && <p className="text-sm text-slate-500">Loading clinic details…</p>}
        {clinic && (
          <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
            <h2 className="text-xl font-bold text-slate-900">{clinic.name}</h2>
            <address className="not-italic text-slate-600 mt-3">{clinic.address}</address>
            <dl className="grid gap-4 mt-6 sm:grid-cols-2">
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Phone
                </dt>
                <dd className="mt-1">
                  <a
                    href={`tel:${clinic.phone.replace(/[^\d+]/g, "")}`}
                    className="font-medium text-[#0f766e] hover:underline"
                  >
                    {clinic.phone}
                  </a>
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Opening hours
                </dt>
                <dd className="mt-1 font-medium text-slate-800">{clinic.hours}</dd>
              </div>
            </dl>
            <a
              href={clinic.directionsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex mt-6 bg-[#0f766e] hover:bg-[#115e59] text-white font-semibold text-sm py-3 px-5 rounded-xl transition-colors"
            >
              Open directions in Google Maps
            </a>
          </section>
        )}
      </div>
    </main>
  );
}
