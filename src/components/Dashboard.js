'use client';

import { useState, useEffect } from 'react';
import { Upload, BarChart3, Users, Activity } from 'lucide-react';
import { apiCall } from './api';
import UploadSection from './UploadSection';
import BatchStatusSection from './BatchStatusSection';
import ResultsSection from './ResultsSection';
import SystemHealthSection from './SystemHealthSection';

// Main Dashboard Component
const AgenticEvalDashboard = () => {
  const [activeTab, setActiveTab] = useState('upload');
  const [systemStatus, setSystemStatus] = useState(null);

  useEffect(() => {
    fetchSystemStatus();
    const interval = setInterval(fetchSystemStatus, 30000); // Update every 30 seconds
    return () => clearInterval(interval);
  }, []);

  const fetchSystemStatus = async () => {
    try {
      const status = await apiCall('/status/system');
      setSystemStatus(status);
    } catch (error) {
      console.error('Failed to fetch system status:', error);
    }
  };

  const tabs = [
    { id: 'upload', label: 'Upload & Validate', icon: Upload },
    { id: 'batches', label: 'Batch Status', icon: Activity },
    { id: 'results', label: 'Results & Leaderboard', icon: BarChart3 },
    { id: 'system', label: 'System Health', icon: Users },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <BarChart3 className="h-8 w-8 text-blue-600 mr-3" />
              <h1 className="text-2xl font-bold text-gray-900">Agentic Evaluation Platform</h1>
            </div>
            <div className="flex items-center space-x-4">
              {systemStatus && (
                <div className={`flex items-center px-3 py-1 rounded-full text-sm font-medium ${
                  systemStatus.system_status.overall_health === 'healthy' 
                    ? 'bg-green-100 text-green-800' 
                    : 'bg-red-100 text-red-800'
                }`}>
                  <div className={`w-2 h-2 rounded-full mr-2 ${
                    systemStatus.system_status.overall_health === 'healthy' ? 'bg-green-500' : 'bg-red-500'
                  }`} />
                  {systemStatus.system_status.overall_health === 'healthy' ? 'System Healthy' : 'System Issues'}
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Navigation */}
      <nav className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex space-x-8">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center px-3 py-4 text-sm font-medium border-b-2 transition-colors ${
                    activeTab === tab.id
                      ? 'border-blue-500 text-blue-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
                >
                  <Icon className="h-4 w-4 mr-2" />
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {activeTab === 'upload' && <UploadSection />}
        {activeTab === 'batches' && <BatchStatusSection />}
        {activeTab === 'results' && <ResultsSection />}
        {activeTab === 'system' && <SystemHealthSection systemStatus={systemStatus} />}
      </main>
    </div>
  );
};

export default AgenticEvalDashboard;
