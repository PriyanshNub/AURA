// Reads and checks the uploaded file from a multipart/form-data request.
import { fail } from './http.js';

const MAX_BYTES = 50 * 1024 * 1024;
const TYPES = ['text/csv', 'application/json', 'text/plain'];
const EXTENSIONS = ['csv', 'json', 'txt'];

// Returns { file, buffer } or { error: Response }
export async function readUpload(request) {
  const form = await request.formData().catch(() => null);
  const file = form?.get('file');
  if (!file || typeof file === 'string') {
    return { error: fail(400, 'No file uploaded', 'Please select a CSV or JSON file to upload') };
  }
  const extension = file.name.toLowerCase().split('.').pop();
  if (!TYPES.includes(file.type) && !EXTENSIONS.includes(extension)) {
    return { error: fail(400, 'Invalid file type', 'Only CSV and JSON files are supported') };
  }
  if (file.size > MAX_BYTES) return { error: fail(400, 'File too large', 'File size must be less than 50MB') };

  return { file, buffer: Buffer.from(await file.arrayBuffer()) };
}
