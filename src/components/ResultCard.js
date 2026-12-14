// One scored response: the texts, the five dimension scores and any errors
export default function ResultCard({ result, index }) {
  return (
      <div className="border border-gray-200 rounded-lg p-4">
        <div className="flex items-center justify-between mb-3">
          <h4 className="text-lg font-medium text-gray-900">Response #{index + 1}</h4>
          <div className="flex items-center space-x-2">
            <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded text-sm font-medium">
              Score: {result.final_score.toFixed(3)}
            </span>
            <span className="text-xs text-gray-500">
              {result.processing_time_ms}ms
            </span>
          </div>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Prompt</label>
            <p className="text-sm text-gray-600 bg-gray-50 p-2 rounded">{result.prompt}</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Agent ID</label>
            <p className="text-sm text-gray-600 font-mono bg-gray-50 p-2 rounded">{result.agent_id}</p>
          </div>
        </div>

        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-1">Response</label>
          <p className="text-sm text-gray-600 bg-gray-50 p-2 rounded whitespace-pre-wrap">{result.response_text}</p>
        </div>

        {result.context && (
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-1">Context</label>
            <p className="text-sm text-gray-600 bg-gray-50 p-2 rounded">{result.context}</p>
          </div>
        )}

        {result.reference && (
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-1">Reference</label>
            <p className="text-sm text-gray-600 bg-gray-50 p-2 rounded">{result.reference}</p>
          </div>
        )}

        {/* Dimension Scores */}
        <div className="grid grid-cols-5 gap-4 mb-4">
          {Object.entries(result.scores).map(([dimension, score]) => (
            <div key={dimension} className="text-center">
              <div className="text-xs font-medium text-gray-500 uppercase mb-1">{dimension}</div>
              <div className={`text-lg font-semibold ${
                score >= 0.8 ? 'text-green-600' :
                score >= 0.6 ? 'text-yellow-600' :
                score >= 0.4 ? 'text-orange-600' :
                'text-red-600'
              }`}>
                {score.toFixed(3)}
              </div>
              <div className="w-full bg-gray-200 rounded-full h-1 mt-1">
                <div
                  className={`h-1 rounded-full ${
                    score >= 0.8 ? 'bg-green-500' :
                    score >= 0.6 ? 'bg-yellow-500' :
                    score >= 0.4 ? 'bg-orange-500' :
                    'bg-red-500'
                  }`}
                  style={{ width: `${score * 100}%` }}
                />
              </div>
            </div>
          ))}
        </div>

        {result.processing_errors && result.processing_errors.length > 0 && (
          <div className="mt-3 p-2 bg-red-50 rounded">
            <h5 className="text-sm font-medium text-red-800 mb-1">Processing Errors:</h5>
            <ul className="list-disc list-inside text-sm text-red-700">
              {result.processing_errors.map((error, i) => (
                <li key={i}>{error}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
  );
}
