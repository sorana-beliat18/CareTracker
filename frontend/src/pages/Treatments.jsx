import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import RoleQuickNav from '../components/RoleQuickNav';
import api from '../api/client';

const sampleLogs = [
  { id: 1, task: "Take medication", completed: false },
  { id: 2, task: "Check blood pressure", completed: false },
  { id: 3, task: "Log symptoms", completed: false }
];

export default function Treatments() {
  const { user } = useAuth();
  const [plan, setPlan] = useState(null);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchPlanAdherence = async () => {
      try {
        const adherence = await getPlanAdherence(user.planId);
        setPlan(adherence);
      } catch (err) {
        setError('Failed to fetch plan adherence');
      }
    };

    const fetchTodayLogs = async () => {
      try {
        const todayLogs = await getTodayLogs();
        setLogs(todayLogs);
      } catch (err) {
        setError('Failed to fetch today\'s logs');
      }
    };

    fetchPlanAdherence();
    fetchTodayLogs();
    setLoading(false);
  }, [user.planId]);

  const handleToggleLog = async (logId) => {
    const updatedLog = logs.map(log => log.id === logId ? { ...log, completed: !log.completed } : log);
    setLogs(updatedLog);

    try {
      await api.patch(`/logs/${logId}/toggle`, { completed: !updatedLog.find(log => log.id === logId).completed });
    } catch (err) {
      setError('Failed to toggle log');
      setLogs(logs); // Rollback
    }
  };

  const [status, setStatus] = useState('On Track');
  const [feedback, setFeedback] = useState('');
  const [feedbackEntries, setFeedbackEntries] = useState([]);

  const handleStatusChange = (value) => {
    setStatus(value);
  };

  const handleFeedbackSubmit = async () => {
    if (feedback.trim() === '') return;

    const newEntry = {
      id: Date.now(),
      status,
      feedback
    };

    setFeedbackEntries([newEntry, ...feedbackEntries]);
    setFeedback('');

    try {
      await api.post('/feedback', newEntry);
    } catch (err) {
      console.error('Failed to submit feedback', err);
    }
  };

  if (loading) return <div className="text-center py-12">Loading...</div>;
  if (error) return <div className="text-center py-12 text-red-500">{error}</div>;

  return (
    <main className="bg-[#F6F8F7] min-h-screen p-6">
      <RoleQuickNav role="patient" />
      <h1 className="text-3xl font-bold text-slate-900 tracking-tight text-[#0f766e] mb-4">Treatments</h1>

      {plan && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs mb-4">
          <h2 className="text-xl font-bold text-slate-900 mb-4">{plan.title}</h2>
          <div className="flex items-center mb-2">
            <span className="text-sm font-semibold text-slate-700 mr-2">Specialty/Doctor:</span>
            <span className="text-sm text-slate-500">{plan.specialty}</span>
          </div>
          <div className="flex items-center mb-2">
            <span className="text-sm font-semibold text-slate-700 mr-2">Schedule/Duration:</span>
            <span className="text-sm text-slate-500">{plan.schedule}</span>
          </div>
          <div className="flex items-center">
            <span className="text-sm font-semibold text-slate-700 mr-2">Adherence Summary:</span>
            <span className="text-sm text-slate-500">{plan.adherence}%</span>
          </div>
        </div>
      )}
      )}

      <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs mb-4">
        <h2 className="text-xl font-bold text-slate-900 mb-4">Today's Daily Checklist</h2>
        {logs.map(log => (
          <div key={log.id} className="flex items-center mb-2">
            <input
              type="checkbox"
              checked={log.completed}
              onChange={() => handleToggleLog(log.id)}
              className="mr-2"
            />
            <span className="text-sm text-slate-700">{log.task}</span>
          </div>
        ))}
        {logs.length > 0 && (
          <div className="mt-4">
            <div className="bg-[#0f766e] text-white px-3 py-1.5 rounded-full text-sm font-semibold">
              {((logs.filter(log => log.completed).length / logs.length) * 100).toFixed(0)}% Completed
            </div>
          </div>
        )}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs mb-4">
        <h2 className="text-xl font-bold text-slate-900 mb-4">Daily Check-in & Doctor Feedback</h2>
        <div className="mb-4">
          <select
            value={status}
            onChange={(e) => handleStatusChange(e.target.value)}
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#0f766e]/20 focus:border-[#0f766e]"
          >
            <option value="On Track">On Track</option>
            <option value="Mild Side Effects">Mild Side Effects</option>
            <option value="Need Advice">Need Advice</option>
          </select>
        </div>
        <textarea
          rows={4}
          placeholder="Enter your daily progress or questions for the doctor"
          value={feedback}
          onChange={(e) => setFeedback(e.target.value)}
          className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#0f766e]/20 focus:border-[#0f766e] mb-4"
        />
        <button
          type="button"
          onClick={handleFeedbackSubmit}
          className="w-full bg-[#0f766e] text-white px-4 py-2.5 rounded-xl text-sm font-semibold hover:bg-[#115e59] transition-colors"
        >
          Submit
        </button>
      </div>

      {feedbackEntries.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs mb-4">
          <h2 className="text-xl font-bold text-slate-900 mb-4">Recent Feedback Entries</h2>
          <ul className="space-y-4">
            {feedbackEntries.map(entry => (
              <li key={entry.id} className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-700">{entry.feedback}</p>
                  <p className="text-xs text-slate-400">Status: {entry.status}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </main>
  );
}
