export default function Leaderboard({ agents }) {
  return (
    <div className="bg-white rounded-lg shadow p-6">
      <h3 className="text-xl font-semibold text-gray-900 mb-4">Leaderboard</h3>
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Rank</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Agent ID</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Final Score</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Instruction</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Hallucination</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Assumption</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Coherence</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Accuracy</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Responses</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {agents.map((agent) => (
              <tr key={agent.agent_id} className={agent.rank <= 3 ? 'bg-yellow-50' : ''}>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex items-center">
                    {agent.rank === 1 && <span className="text-yellow-500 mr-2">🥇</span>}
                    {agent.rank === 2 && <span className="text-gray-400 mr-2">🥈</span>}
                    {agent.rank === 3 && <span className="text-orange-600 mr-2">🥉</span>}
                    <span className="text-sm font-medium text-gray-900">#{agent.rank}</span>
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 font-mono">{agent.agent_id}</td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span className="text-sm font-semibold text-gray-900">{agent.final_score.toFixed(3)}</span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{agent.scores.instruction.toFixed(3)}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{agent.scores.hallucination.toFixed(3)}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{agent.scores.assumption.toFixed(3)}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{agent.scores.coherence.toFixed(3)}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{agent.scores.accuracy.toFixed(3)}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{agent.total_responses}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
