// Turns an uploaded CSV or JSON file into validated rows.
import csv from 'csv-parser';
import { randomUUID } from 'node:crypto';
import { Readable } from 'node:stream';

const REQUIRED = ['prompt', 'agent_id', 'response_text'];
const OPTIONAL = ['context', 'reference', 'metadata'];

export function validateRow(row, number) {
  const errors = [];
  const warnings = [];

  for (const field of REQUIRED) {
    if (!row[field] || row[field].trim() === '') errors.push(`Row ${number}: ${field} is required`);
  }
  if (row.prompt?.length > 5000) warnings.push(`Row ${number}: prompt is very long (${row.prompt.length} chars)`);
  if (row.response_text?.length > 10000) {
    warnings.push(`Row ${number}: response_text is very long (${row.response_text.length} chars)`);
  }
  if (row.agent_id && !/^[a-zA-Z0-9_-]+$/.test(row.agent_id)) {
    errors.push(`Row ${number}: agent_id contains invalid characters`);
  }
  return { errors, warnings };
}

// Trim every string, and turn a metadata string into an object
function cleanRow(row) {
  const cleaned = Object.fromEntries(
    Object.entries(row).map(([key, value]) => [key, typeof value === 'string' ? value.trim() : value])
  );
  if (cleaned.metadata && typeof cleaned.metadata === 'string') {
    try {
      cleaned.metadata = JSON.parse(cleaned.metadata);
    } catch {
      cleaned.metadata = { raw: cleaned.metadata };
    }
  }
  return cleaned;
}

function parseCsv(buffer) {
  return new Promise((resolve, reject) => {
    const data = [];
    const errors = [];
    const warnings = [];

    Readable.from(buffer.toString())
      .pipe(csv({ mapHeaders: ({ header }) => header.toLowerCase().trim() }))
      .on('headers', (headers) => {
        const missingRequired = REQUIRED.filter((header) => !headers.includes(header));
        if (missingRequired.length) {
          return reject({ error: 'Invalid CSV headers', details: { missingRequired } });
        }
        const unknown = headers.filter((header) => ![...REQUIRED, ...OPTIONAL].includes(header));
        if (unknown.length) warnings.push(`Unknown headers: ${unknown.join(', ')}`);
      })
      .on('data', (row) => {
        const cleaned = cleanRow(row);
        const check = validateRow(cleaned, data.length + 1);
        if (check.errors.length) return errors.push(...check.errors);
        warnings.push(...check.warnings);
        data.push(cleaned);
      })
      .on('end', () => resolve({ data, errors, warnings, totalRows: data.length }))
      .on('error', (error) => reject({ error: 'CSV parsing failed', details: error.message }));
  });
}

function parseJson(buffer) {
  try {
    const json = JSON.parse(buffer.toString());
    const rows = Array.isArray(json) ? json : [json];
    const data = [];
    const errors = [];
    const warnings = [];

    rows.forEach((row, i) => {
      const check = validateRow(row, i + 1);
      if (check.errors.length) return errors.push(...check.errors);
      warnings.push(...check.warnings);
      data.push(cleanRow(row));
    });
    return { data, errors, warnings, totalRows: rows.length };
  } catch (error) {
    throw { error: 'JSON parsing failed', details: error.message };
  }
}

// The documents we store in the "responses" collection
export function toResponseDocs(rows, batchId) {
  const now = new Date();
  return rows.map((row) => ({
    _id: randomUUID(),
    batch_id: batchId,
    prompt: row.prompt,
    agent_id: row.agent_id,
    response_text: row.response_text,
    context: row.context || '',
    reference: row.reference || '',
    metadata: row.metadata || {},
    status: 'pending',
    created_at: now,
    updated_at: now,
  }));
}

// The document we store in the "batches" collection
export function summarizeBatch({ data, errors, warnings }, batchId) {
  const agents = {};
  for (const row of data) agents[row.agent_id] = (agents[row.agent_id] || 0) + 1;

  return {
    batch_id: batchId,
    total_responses: data.length,
    agent_count: Object.keys(agents).length,
    agents,
    has_context: data.some((row) => row.context?.trim()),
    has_reference: data.some((row) => row.reference?.trim()),
    parsing_errors: errors,
    parsing_warnings: warnings,
    status: 'uploaded',
  };
}

export async function parseFile(buffer, filename, batchId) {
  try {
    const extension = filename.toLowerCase().split('.').pop();
    if (extension !== 'csv' && extension !== 'json') {
      throw {
        error: 'Unsupported file type',
        details: `File type .${extension} is not supported. Please use CSV or JSON files.`,
      };
    }
    const parsed = extension === 'csv' ? await parseCsv(buffer) : parseJson(buffer);
    if (parsed.data.length === 0) {
      throw { error: 'No valid data found', details: 'The file contains no valid rows after parsing and validation.' };
    }

    const { data, errors, warnings, totalRows } = parsed;
    return {
      success: true,
      data: toResponseDocs(data, batchId),
      batch_summary: summarizeBatch(parsed, batchId),
      parsing_result: {
        stats: { total_rows: totalRows, valid_rows: data.length, error_count: errors.length, warning_count: warnings.length },
        errors,
        warnings,
      },
    };
  } catch (error) {
    return {
      success: false,
      error: error.error || 'Parsing failed',
      details: error.details || error.message || 'Unknown parsing error',
    };
  }
}
