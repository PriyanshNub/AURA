import { RefreshCw } from 'lucide-react';

// "accuracy_worker_1712" -> "accuracy", "master_1712" -> "distributor"
const workerName = (id) => (id.startsWith('master') ? 'distributor' : id.split('_')[0]);

export default function WorkerList({ workers, loading, onRefresh }) {
  return (
    <div className="bg-white rounded-lg shadow p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-900">Worker Status</h3>
        <button
          onClick={onRefresh}
          disabled={loading}
          className="flex items-center px-3 py-1 bg-gray-100 text-gray-700 rounded-md hover:bg-gray-200 disabled:opacity-50"
        >
          <RefreshCw className={`h-4 w-4 mr-1 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {workers.length === 0 && (
        <p className="text-sm text-gray-500">No workers running. Start one with: npm run worker</p>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {workers.map((worker) => (
          <div key={worker.worker_id} className="p-4 bg-gray-50 rounded-lg">
            <div className="flex items-center justify-between mb-2">
              <h4 className="font-medium text-gray-900 capitalize">{workerName(worker.worker_id)}</h4>
              <div className={`w-3 h-3 rounded-full ${worker.is_active ? 'bg-green-500' : 'bg-red-500'}`} />
            </div>
            <div className="text-sm text-gray-600">
              <div>Status: {worker.status}</div>
              <div>Last seen: {new Date(worker.last_updated).toLocaleTimeString()}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
