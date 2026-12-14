'use client';

import { useState, useEffect } from 'react';
import { Activity, RefreshCw, CheckCircle, XCircle, Clock } from 'lucide-react';
import { apiCall } from './api';
import WorkerList from './WorkerList';

// System Health Section
const SystemHealthSection = ({ systemStatus }) => {
  const [workerStatus, setWorkerStatus] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchWorkerStatus();
  }, []);

  const fetchWorkerStatus = async () => {
    setLoading(true);
    try {
      const status = await apiCall('/status/workers');
      setWorkerStatus(status);
    } catch (error) {
      console.error('Failed to fetch worker status:', error);
    }
    setLoading(false);
  };

  if (!systemStatus) {
    return (
      <div className="text-center py-8">
        <RefreshCw className="animate-spin h-8 w-8 mx-auto text-gray-400 mb-2" />
        <p className="text-gray-500">Loading system status...</p>
      </div>
    );
  }

  const formatUptime = (seconds) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return `${hours}h ${minutes}m ${secs}s`;
  };

  const formatBytes = (bytes) => {
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    if (bytes === 0) return '0 Bytes';
    const i = parseInt(Math.floor(Math.log(bytes) / Math.log(1024)));
    return Math.round(bytes / Math.pow(1024, i) * 100) / 100 + ' ' + sizes[i];
  };

  return (
    <div className="space-y-6">
      {/* System Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className={`w-4 h-4 rounded-full mr-3 ${
              systemStatus.system_status.overall_health === 'healthy' ? 'bg-green-500' : 'bg-red-500'
            }`} />
            <h3 className="text-lg font-semibold text-gray-900">Overall Health</h3>
          </div>
          <p className={`text-2xl font-bold mt-2 ${
            systemStatus.system_status.overall_health === 'healthy' ? 'text-green-600' : 'text-red-600'
          }`}>
            {systemStatus.system_status.overall_health}
          </p>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <Clock className="h-4 w-4 text-gray-400 mr-3" />
            <h3 className="text-lg font-semibold text-gray-900">Uptime</h3>
          </div>
          <p className="text-2xl font-bold text-blue-600 mt-2">
            {formatUptime(systemStatus.system_status.uptime_seconds)}
          </p>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <Activity className="h-4 w-4 text-gray-400 mr-3" />
            <h3 className="text-lg font-semibold text-gray-900">Active Workers</h3>
          </div>
          <p className="text-2xl font-bold text-green-600 mt-2">
            {systemStatus.statistics.queue.active_workers}
          </p>
        </div>
      </div>

      {/* Health Checks */}
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Health Checks</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {Object.entries(systemStatus.system_status.health_checks).map(([check, status]) => (
            <div key={check} className="flex items-center p-3 bg-gray-50 rounded-lg">
              {status ? (
                <CheckCircle className="h-5 w-5 text-green-500 mr-3" />
              ) : (
                <XCircle className="h-5 w-5 text-red-500 mr-3" />
              )}
              <div>
                <div className="font-medium text-gray-900 capitalize">{check.replace('_', ' ')}</div>
                <div className={`text-sm ${status ? 'text-green-600' : 'text-red-600'}`}>
                  {status ? 'Healthy' : 'Unhealthy'}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Batch Statistics */}
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Batch Statistics</h3>
          <div className="space-y-3">
            {Object.entries(systemStatus.statistics.batches).map(([status, count]) => (
              <div key={status} className="flex justify-between items-center">
                <span className="text-sm text-gray-600 capitalize">{status.replace('_', ' ')}</span>
                <span className={`font-semibold ${
                  status === 'completed' ? 'text-green-600' :
                  status === 'processing' ? 'text-yellow-600' :
                  status === 'failed' ? 'text-red-600' :
                  'text-gray-600'
                }`}>
                  {count}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Response Statistics */}
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Response Statistics</h3>
          <div className="space-y-3">
            {Object.entries(systemStatus.statistics.responses).map(([status, count]) => (
              <div key={status} className="flex justify-between items-center">
                <span className="text-sm text-gray-600 capitalize">{status.replace('_', ' ')}</span>
                <span className={`font-semibold ${
                  status === 'completed' ? 'text-green-600' :
                  status === 'processing' ? 'text-yellow-600' :
                  status === 'failed' ? 'text-red-600' :
                  'text-gray-600'
                }`}>
                  {count}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Performance Metrics */}
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Performance Metrics</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <h4 className="font-medium text-gray-700 mb-3">Memory Usage</h4>
            <div className="space-y-2">
              {Object.entries(systemStatus.performance.memory_usage).map(([type, bytes]) => (
                <div key={type} className="flex justify-between items-center text-sm">
                  <span className="text-gray-600 capitalize">{type}</span>
                  <span className="font-mono text-gray-900">{formatBytes(bytes)}</span>
                </div>
              ))}
            </div>
          </div>
          <div>
            <h4 className="font-medium text-gray-700 mb-3">CPU Usage</h4>
            <div className="space-y-2">
              {Object.entries(systemStatus.performance.cpu_usage).map(([type, microseconds]) => (
                <div key={type} className="flex justify-between items-center text-sm">
                  <span className="text-gray-600 capitalize">{type}</span>
                  <span className="font-mono text-gray-900">{(microseconds / 1000).toFixed(2)}ms</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <WorkerList workers={workerStatus?.workers ?? []} loading={loading} onRefresh={fetchWorkerStatus} />
    </div>
  );
};

export default SystemHealthSection;
