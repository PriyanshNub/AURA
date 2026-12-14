'use client';

import { useState, useEffect, useRef } from 'react';
import { Upload, Play, RefreshCw, CheckCircle } from 'lucide-react';
import { apiCall, API_BASE } from './api';

// Upload and Validation Section
const UploadSection = () => {
  const [file, setFile] = useState(null);
  const [validationResult, setValidationResult] = useState(null);
  const [uploadResult, setUploadResult] = useState(null);
  const [supportedFormats, setSupportedFormats] = useState(null);
  const [loading, setLoading] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    fetchSupportedFormats();
  }, []);

  const fetchSupportedFormats = async () => {
    try {
      const formats = await apiCall('/upload/formats');
      setSupportedFormats(formats);
    } catch (error) {
      console.error('Failed to fetch supported formats:', error);
    }
  };

  const handleFileSelect = (event) => {
    const selectedFile = event.target.files[0];
    setFile(selectedFile);
    setValidationResult(null);
    setUploadResult(null);
  };

  const validateFile = async () => {
    if (!file) return;

    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);

      const response = await fetch(`${API_BASE}/upload/validate`, {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        throw new Error(`Validation failed: ${response.statusText}`);
      }

      const result = await response.json();
      setValidationResult(result);
    } catch (error) {
      console.error('Validation error:', error);
      setValidationResult({ success: false, error: error.message });
    }
    setLoading(false);
  };

  const uploadFile = async () => {
    if (!file) return;

    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);

      const response = await fetch(`${API_BASE}/upload/upload`, {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        throw new Error(`Upload failed: ${response.statusText}`);
      }

      const result = await response.json();
      setUploadResult(result);
    } catch (error) {
      console.error('Upload error:', error);
      setUploadResult({ success: false, error: error.message });
    }
    setLoading(false);
  };

  // The server creates and queues the rows itself; we only show the new batch ID
  const runSampleBatch = async () => {
    setLoading(true);
    try {
      setUploadResult(await apiCall('/upload/sample-data', { method: 'POST' }));
    } catch (error) {
      console.error('Failed to run sample batch:', error);
      setUploadResult({ success: false, error: error.message });
    }
    setLoading(false);
  };

  return (
    <div className="space-y-6">
      {/* File Upload Card */}
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">File Upload & Validation</h2>
        
        <div className="space-y-4">
          {/* File Input */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Select File (CSV or JSON)
            </label>
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,.json,.txt"
              onChange={handleFileSelect}
              className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
            />
          </div>

          {/* Action Buttons */}
          <div className="flex space-x-4">
            <button
              onClick={validateFile}
              disabled={!file || loading}
              className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
            >
              {loading ? <RefreshCw className="animate-spin h-4 w-4 mr-2" /> : <CheckCircle className="h-4 w-4 mr-2" />}
              Validate File
            </button>
            <button
              onClick={uploadFile}
              disabled={!file || loading || (validationResult && !validationResult.success)}
              className="flex items-center px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 disabled:opacity-50"
            >
              {loading ? <RefreshCw className="animate-spin h-4 w-4 mr-2" /> : <Upload className="h-4 w-4 mr-2" />}
              Upload & Process
            </button>
            <button
              onClick={runSampleBatch}
              disabled={loading}
              className="flex items-center px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700 disabled:opacity-50"
            >
              <Play className="h-4 w-4 mr-2" />
              Run Sample Batch
            </button>
          </div>
        </div>
      </div>

      {/* Supported Formats Info */}
      {supportedFormats && (
        <div className="bg-blue-50 rounded-lg p-4">
          <h3 className="text-lg font-medium text-blue-900 mb-2">Supported Formats</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div>
              <h4 className="font-medium text-blue-800">Required Fields:</h4>
              <ul className="list-disc list-inside text-blue-700">
                {supportedFormats.required_fields.map(field => (
                  <li key={field}>{field}</li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="font-medium text-blue-800">Optional Fields:</h4>
              <ul className="list-disc list-inside text-blue-700">
                {supportedFormats.optional_fields.map(field => (
                  <li key={field}>{field}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* Validation Results */}
      {validationResult && (
        <div className={`rounded-lg p-4 ${validationResult.success ? 'bg-green-50' : 'bg-red-50'}`}>
          <h3 className={`text-lg font-medium mb-2 ${validationResult.success ? 'text-green-900' : 'text-red-900'}`}>
            Validation Results
          </h3>
          {validationResult.success ? (
            <div className="space-y-2">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                <div>
                  <span className="font-medium">Total Rows:</span> {validationResult.validation.total_rows}
                </div>
                <div>
                  <span className="font-medium">Valid Rows:</span> {validationResult.validation.valid_rows}
                </div>
                <div>
                  <span className="font-medium">File Size:</span> {Math.round(validationResult.validation.file_size / 1024)} KB
                </div>
                <div>
                  <span className="font-medium">Est. Processing:</span> {validationResult.validation.estimated_processing_time} min
                </div>
              </div>
              {validationResult.validation.errors.length > 0 && (
                <div className="mt-2">
                  <span className="font-medium text-red-600">Errors:</span>
                  <ul className="list-disc list-inside text-red-600 text-sm">
                    {validationResult.validation.errors.map((error, i) => (
                      <li key={i}>{error}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          ) : (
            <p className="text-red-700">{validationResult.error}</p>
          )}
        </div>
      )}

      {/* Upload Results */}
      {uploadResult && (
        <div className={`rounded-lg p-4 ${uploadResult.success ? 'bg-green-50' : 'bg-red-50'}`}>
          <h3 className={`text-lg font-medium mb-2 ${uploadResult.success ? 'text-green-900' : 'text-red-900'}`}>
            Upload Results
          </h3>
          {uploadResult.success ? (
            <div className="space-y-2">
              <p className="text-green-700">
                Successfully uploaded and queued batch: <strong>{uploadResult.batch_id}</strong>
              </p>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                <div>
                  <span className="font-medium">Total Responses:</span> {uploadResult.summary.total_responses}
                </div>
                <div>
                  <span className="font-medium">Agents:</span> {uploadResult.summary.agents}
                </div>
                <div>
                  <span className="font-medium">Status:</span> {uploadResult.summary.processing_status}
                </div>
              </div>
            </div>
          ) : (
            <p className="text-red-700">{uploadResult.error}</p>
          )}
        </div>
      )}
    </div>
  );
};

export default UploadSection;
