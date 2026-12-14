'use client';

import { useState } from 'react';
import { BarChart3, Users, Download, RefreshCw } from 'lucide-react';
import { apiCall, API_BASE } from './api';
import Leaderboard from './Leaderboard';
import ResultCard from './ResultCard';

// Results Section
const ResultsSection = () => {
  const [batchId, setBatchId] = useState('');
  const [agentId, setAgentId] = useState('');
  const [results, setResults] = useState(null);
  const [leaderboard, setLeaderboard] = useState(null);
  const [agentResults, setAgentResults] = useState(null);
  const [loading, setLoading] = useState(false);

  const fetchResults = async () => {
    if (!batchId.trim()) return;

    setLoading(true);
    try {
      const [resultsData, leaderboardData] = await Promise.all([
        apiCall(`/results/batch/${batchId}`),
        apiCall(`/results/leaderboard/${batchId}`)
      ]);
      setResults(resultsData);
      setLeaderboard(leaderboardData);
    } catch (error) {
      console.error('Failed to fetch results:', error);
    }
    setLoading(false);
  };

  const fetchAgentResults = async () => {
    if (!agentId.trim() || !batchId.trim()) return;

    setLoading(true);
    try {
      const agentData = await apiCall(`/results/agent/${agentId}?batch_id=${batchId}`);
      setAgentResults(agentData);
    } catch (error) {
      console.error('Failed to fetch agent results:', error);
      setAgentResults({ success: false, error: error.message });
    }
    setLoading(false);
  };

  const exportResults = async (format = 'json') => {
    if (!batchId.trim()) return;

    try {
      const response = await fetch(`${API_BASE}/results/export/${batchId}?format=${format}`);
      if (!response.ok) throw new Error('Export failed');

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `results-${batchId}.${format}`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Export error:', error);
    }
  };

  return (
    <div className="space-y-6">
      {/* Results Query */}
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Results & Leaderboard</h2>
        
        <div className="flex space-x-4 mb-4">
          <input
            type="text"
            placeholder="Enter Batch ID"
            value={batchId}
            onChange={(e) => setBatchId(e.target.value)}
            className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <button
            onClick={fetchResults}
            disabled={loading || !batchId.trim()}
            className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
          >
            {loading ? <RefreshCw className="animate-spin h-4 w-4 mr-2" /> : <BarChart3 className="h-4 w-4 mr-2" />}
            Get Results
          </button>
          <button
            onClick={() => exportResults('json')}
            disabled={!results}
            className="flex items-center px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 disabled:opacity-50"
          >
            <Download className="h-4 w-4 mr-2" />
            Export JSON
          </button>
          <button
            onClick={() => exportResults('csv')}
            disabled={!results}
            className="flex items-center px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 disabled:opacity-50"
          >
            <Download className="h-4 w-4 mr-2" />
            Export CSV
          </button>
        </div>

        {/* Agent-specific Results */}
        <div className="flex space-x-4 mt-4 pt-4 border-t">
          <input
            type="text"
            placeholder="Enter Agent ID (optional)"
            value={agentId}
            onChange={(e) => setAgentId(e.target.value)}
            className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
          />
          <button
            onClick={fetchAgentResults}
            disabled={loading || !agentId.trim() || !batchId.trim()}
            className="flex items-center px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 disabled:opacity-50"
          >
            {loading ? <RefreshCw className="animate-spin h-4 w-4 mr-2" /> : <Users className="h-4 w-4 mr-2" />}
            Get Agent Results
          </button>
        </div>
      </div>

      {/* Agent-specific Results Display */}
      {agentResults && (
        <div className={`rounded-lg p-4 ${agentResults.success ? 'bg-green-50' : 'bg-red-50'}`}>
          {agentResults.success ? (
            <div>
              <h3 className="text-lg font-medium text-green-900 mb-2">
                Agent Results: {agentResults.agent_id}
              </h3>
              {/* Display agent-specific data based on your API response structure */}
              <pre className="text-sm text-green-700 whitespace-pre-wrap overflow-auto max-h-40">
                {JSON.stringify(agentResults, null, 2)}
              </pre>
            </div>
          ) : (
            <p className="text-red-700">{agentResults.error}</p>
          )}
        </div>
      )}

      {leaderboard && leaderboard.success && <Leaderboard agents={leaderboard.leaderboard} />}

      {results && results.success && (
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-xl font-semibold text-gray-900 mb-4">Detailed Results</h3>
          <div className="space-y-4">
            {results.results.map((result, index) => (
              <ResultCard key={result._id} result={result} index={index} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default ResultsSection;
