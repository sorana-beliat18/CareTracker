import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import RoleQuickNav from '../components/RoleQuickNav';
import { getHistory } from '../api/client';
import { Card, Typography, Input, Space } from 'antd';
import 'antd/dist/antd.css';

const { Title, Text } = Typography;

export default function History() {
  const { user } = useAuth();
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filteredHistory, setFilteredHistory] = useState([]);

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const historyData = await getHistory();
        setHistory(historyData);
        setFilteredHistory(historyData);
      } catch (err) {
        setError('Failed to fetch history');
      }
    };

    fetchHistory();
    setLoading(false);
  }, []);

  const handleSearch = (e) => {
    setSearchQuery(e.target.value);
    const filtered = history.filter(item => 
      item.visit.includes(e.target.value) || 
      item.diagnosis.includes(e.target.value) || 
      item.notes.includes(e.target.value)
    );
    setFilteredHistory(filtered);
  };

  if (loading) return <div>Loading...</div>;
  if (error) return <div>{error}</div>;

  return (
    <main className="bg-[#F6F8F7] p-6">
      <RoleQuickNav role={user?.role || "patient"} />
      <Title level={2} className="text-[#0f766e]">History</Title>

      <Input.Search
        placeholder="Search history"
        value={searchQuery}
        onChange={handleSearch}
        style={{ marginBottom: 20 }}
      />

      {filteredHistory.length > 0 ? (
        filteredHistory.map(item => (
          <Card key={item.id} title={item.visit} className="mb-4">
            <Text strong>Diagnosis:</Text> {item.diagnosis}
            <Text strong>Treatments:</Text> {item.treatments}
            <Text strong>Notes:</Text> {item.notes}
          </Card>
        ))
      ) : (
        <div>No history found</div>
      )}
    </main>
  );
}
