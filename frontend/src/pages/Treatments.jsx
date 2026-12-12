import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import RoleQuickNav from '../components/RoleQuickNav';
import { getPlanAdherence, getTodayLogs, toggleLog } from '../api/client';
import { Card, Typography, Button, Checkbox, Progress, Select, Input, Space } from 'antd';
import 'antd/dist/antd.css';

const { Title, Text } = Typography;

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
      await toggleLog(logId, !updatedLog.find(log => log.id === logId).completed);
    } catch (err) {
      setError('Failed to toggle log');
      setLogs(logs); // Rollback
    }
  };

  const handleStatusChange = (value) => {
    // Handle status change logic
  };

  const handleFeedbackSubmit = () => {
    // Handle feedback submission logic
  };

  if (loading) return <div>Loading...</div>;
  if (error) return <div>{error}</div>;

  return (
    <main className="bg-[#F6F8F7] p-6">
      <RoleQuickNav role={user?.role || "patient"} />
      <Title level={2} className="text-[#0f766e]">Treatments</Title>

      {plan && (
        <Card title={plan.title} className="mb-4">
          <Text strong>Specialty/Doctor:</Text> {plan.specialty}
          <Text strong>Schedule/Duration:</Text> {plan.schedule}
          <Text strong>Adherence Summary:</Text> {plan.adherence}%
        </Card>
      )}

      <Card title="Today's Daily Checklist" className="mb-4">
        {logs.map(log => (
          <div key={log.id} className="flex items-center mb-2">
            <Checkbox checked={log.completed} onChange={() => handleToggleLog(log.id)} />
            <Text>{log.task}</Text>
          </div>
        ))}
        <Progress percent={logs.filter(log => log.completed).length / logs.length * 100} />
      </Card>

      <Card title="Daily Check-in & Doctor Feedback" className="mb-4">
        <Select defaultValue="On Track" style={{ width: 200 }} onChange={handleStatusChange}>
          <Select.Option value="On Track">On Track</Select.Option>
          <Select.Option value="Mild Side Effects">Mild Side Effects</Select.Option>
          <Select.Option value="Need Advice">Need Advice</Select.Option>
        </Select>
        <Input.TextArea rows={4} placeholder="Enter your daily progress or questions for the doctor" />
        <Button type="primary" onClick={handleFeedbackSubmit}>Submit</Button>
      </Card>
    </main>
  );
}
