'use client';

import { useState, useEffect } from 'react';
import { Activity, RefreshCw } from 'lucide-react';
import { apiCall } from './api';
import WorkerList from './WorkerList';

const FINISHED = ['completed', 'failed', 'cancelled'];

// Batch Status Section
const BatchStatusSection = () => {
  const [batchId, setBatchId] = useState('');
  const [batchStatus, setBatchStatus] = useState(null);
  const [workerStatus, setWorkerStatus] = useState(null);
  const [loading, setLoading] = useState(false);

  // Set by the button. A new object each click, so clicking again restarts the refresh below.
  const [watched, setWatched] = useState(null);

  const fetchBatchStatus = () => {
    if (!batchId.trim()) return;
    setLoading(true);
    setWatched({ id: batchId.trim() });
  };

  // Fetch the status, then keep refreshing every 2 seconds until the batch is finished
  useEffect(() => {
    if (!watched) return;
    let timer;
    let cancelled = false;

    const refresh = async () => {
      try {
        const status = await apiCall(`/status/batch/${watched.id}`);
        if (cancelled) return;
        setBatchStatus(status);
        if (!FINISHED.includes(status.status.current_status)) timer = setTimeout(refresh, 2000);
      } catch (error) {
        if (cancelled) return;
        console.error('Failed to fetch batch status:', error);
        setBatchStatus({ success: false, error: error.message });
      }
      setLoading(false);
    };
    refresh();

    // Runs when another batch is checked or the tab is closed: stop the old refresh
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [watched]);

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

  useEffect(() => {
    fetchWorkerStatus();
  }, []);

  return (
    <div className="space-y-6">
      {/* Batch Status Query */}
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Batch Status</h2>
        
        <div className="flex space-x-4 mb-4">
          <input
            type="text"
            placeholder="Enter Batch ID"
            value={batchId}
            onChange={(e) => setBatchId(e.target.value)}
            className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <button
            onClick={fetchBatchStatus}
            disabled={loading || !batchId.trim()}
            className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
          >
            {loading ? <RefreshCw className="animate-spin h-4 w-4 mr-2" /> : <Activity className="h-4 w-4 mr-2" />}
            Check Status
          </button>
        </div>

        {batchStatus && (
          <div className={`rounded-lg p-4 ${batchStatus.success ? 'bg-blue-50' : 'bg-red-50'}`}>
            {batchStatus.success ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-medium text-blue-900">Batch: {batchStatus.batch_id}</h3>
                  <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                    batchStatus.status.current_status === 'completed' ? 'bg-green-100 text-green-800' :
                    batchStatus.status.current_status === 'processing' ? 'bg-yellow-100 text-yellow-800' :
                    batchStatus.status.current_status === 'failed' ? 'bg-red-100 text-red-800' :
                    'bg-gray-100 text-gray-800'
                  }`}>
                    {batchStatus.status.current_status}
                  </span>
                </div>

                {/* Progress Bar */}
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div 
                    className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                    style={{ width: `${batchStatus.status.progress.completion_percentage}%` }}
                  />
                </div>

                <div className="grid grid-cols-2 md:grid-cols-5 gap-4 text-sm">
                  <div className="text-center">
                    <div className="font-medium text-gray-900">{batchStatus.status.progress.total}</div>
                    <div className="text-gray-500">Total</div>
                  </div>
                  <div className="text-center">
                    <div className="font-medium text-green-600">{batchStatus.status.progress.completed}</div>
                    <div className="text-gray-500">Completed</div>
                  </div>
                  <div className="text-center">
                    <div className="font-medium text-yellow-600">{batchStatus.status.progress.processing}</div>
                    <div className="text-gray-500">Processing</div>
                  </div>
                  <div className="text-center">
                    <div className="font-medium text-gray-600">{batchStatus.status.progress.pending}</div>
                    <div className="text-gray-500">Pending</div>
                  </div>
                  <div className="text-center">
                    <div className="font-medium text-red-600">{batchStatus.status.progress.failed}</div>
                    <div className="text-gray-500">Failed</div>
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-red-700">{batchStatus.error}</p>
            )}
          </div>
        )}
      </div>

      <WorkerList workers={workerStatus?.workers ?? []} loading={loading} onRefresh={fetchWorkerStatus} />
    </div>
  );
};

export default BatchStatusSection;
