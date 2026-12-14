// All settings in one place. Used by both the web app and the worker.
export const config = {
  MONGODB_URI: process.env.MONGODB_URI || 'mongodb://localhost:27017/agentic-eval',
  DB_NAME: process.env.DB_NAME || 'agentic-eval',

  REDIS_HOST: process.env.REDIS_HOST || 'localhost',
  REDIS_PORT: Number(process.env.REDIS_PORT) || 6379,
  REDIS_PASSWORD: process.env.REDIS_PASSWORD || undefined,

  MAX_RETRIES: parseInt(process.env.MAX_RETRIES) || 3,
  PYTHON_PATH: process.env.PYTHON_PATH || (process.platform === 'win32' ? 'python' : 'python3'),

  // Python processes per dimension: the limit on how much scoring happens at once
  SCORERS_PER_DIMENSION: parseInt(process.env.SCORERS_PER_DIMENSION) || 1,

  DIMENSIONS: ['instruction', 'hallucination', 'assumption', 'coherence', 'accuracy'],

  // How much each dimension counts towards the final score (adds up to 1)
  WEIGHTS: {
    instruction: 0.2,
    hallucination: 0.25,
    assumption: 0.2,
    coherence: 0.15,
    accuracy: 0.2,
  },
};

export const QUEUES = {
  main: 'main_evaluation_tasks',
  results: 'dimension_results',
  dimension: (name) => `dimension_queue:${name}`,
};
