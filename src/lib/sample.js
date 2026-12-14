// Made-up rows for trying the system out.
const PROMPTS = [
  'What is artificial intelligence?',
  'Explain machine learning in simple terms',
  'How does natural language processing work?',
  'What are the benefits of cloud computing?',
  'Describe the process of software development',
  'What is the difference between AI and ML?',
  'How can businesses use data analytics?',
  'Explain the concept of cybersecurity',
  'What is blockchain technology?',
  'How does the internet work?',
];

export function sampleRows(count, agents) {
  return Array.from({ length: count }, (_, i) => {
    const agentId = `agent_${(i % agents) + 1}`;
    const number = (i % PROMPTS.length) + 1;
    return {
      prompt: PROMPTS[number - 1],
      agent_id: agentId,
      response_text: `This is a sample response from ${agentId} for prompt ${number}. The response contains detailed information and explanations relevant to the question asked.`,
      context: `Sample context for ${agentId}`,
      reference: `Reference answer for prompt ${number}`,
      metadata: { task_type: 'QA', difficulty: ['easy', 'medium', 'hard'][i % 3], source: 'sample_generator' },
    };
  });
}
