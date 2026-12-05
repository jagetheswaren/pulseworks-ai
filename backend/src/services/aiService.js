const dns = require('dns');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const env = require('../config/env');
const ApiError = require('../utils/ApiError');

dns.setDefaultResultOrder('ipv4first');

const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';

const isGeminiConfigured = () => Boolean(env.geminiApiKey && env.geminiApiKey.trim().length > 0);

const getModel = () => {
  if (!isGeminiConfigured()) {
    throw new ApiError(
      503,
      'Gemini AI is not configured. Add GEMINI_API_KEY in backend/.env to enable AI summarization.'
    );
  }
  const genAI = new GoogleGenerativeAI(env.geminiApiKey.trim());
  return genAI.getGenerativeModel({ model: GEMINI_MODEL });
};

const withTimeout = (promise, ms = 30000) =>
  Promise.race([
    promise,
    new Promise((_, reject) =>
      setTimeout(() => reject(new ApiError(504, 'AI service request timed out. Please try again.')), ms)
    ),
  ]);

const summarizeTask = async (task) => {
  const description = (task.description || '').trim();
  if (!description) {
    throw new ApiError(400, 'Task description is empty. Add a description before generating an AI summary.');
  }

  const model = getModel();
  const dueText = task.dueDate ? new Date(task.dueDate).toISOString().split('T')[0] : 'Not specified';

  const prompt = [
    'You are an assistant for PulseWorks AI, a team collaboration platform.',
    'Summarize the following task clearly in plain text (no HTML, no markdown code blocks).',
    'Include: 1) Short summary, 2) Main objective, 3) Action items, 4) Deadline note if provided.',
    'Do not invent facts that are not present in the task details.',
    '',
    `Title: ${task.title}`,
    `Priority: ${task.priority}`,
    `Status: ${task.status}`,
    `Due Date: ${dueText}`,
    `Description: ${description.slice(0, 4000)}`,
  ].join('\n');

  try {
    const result = await withTimeout(model.generateContent(prompt));
    const text = result?.response?.text()?.trim();
    if (!text) {
      throw new ApiError(502, 'AI service returned an empty summary.');
    }
    return {
      text,
      model: GEMINI_MODEL,
      generatedAt: new Date(),
    };
  } catch (err) {
    if (err instanceof ApiError) throw err;
    throw new ApiError(502, `AI summarization failed: ${err.message || 'External service error'}`);
  }
};

const askTaskDocuments = async ({ taskTitle, attachmentsWithText, question }) => {
  const readableDocs = attachmentsWithText.filter((att) => att.extractedText && att.extractedText.trim().length > 0);

  if (readableDocs.length === 0) {
    throw new ApiError(
      400,
      'No extractable text was found in this task’s attachments. Upload a text-based PDF to use Ask Your Documents.'
    );
  }

  const model = getModel();

  const contextChunks = readableDocs.map((doc) => {
    const snippet = doc.extractedText.trim().slice(0, 6000);
    return `--- Document: ${doc.name} ---\n${snippet}`;
  });

  const prompt = [
    'You are a grounded document assistant for PulseWorks AI.',
    'Answer the user question using ONLY the provided document excerpts below.',
    'If the answer is not in the documents, explicitly state that the uploaded documents do not contain that information.',
    'Cite the source document filename in your answer.',
    '',
    `Task: ${taskTitle}`,
    '',
    contextChunks.join('\n\n'),
    '',
    `Question: ${question}`,
  ].join('\n');

  try {
    const result = await withTimeout(model.generateContent(prompt));
    const answer = result?.response?.text()?.trim();
    if (!answer) {
      throw new ApiError(502, 'AI service returned an empty answer.');
    }
    return {
      answer,
      sources: readableDocs.map((d) => ({ name: d.name, id: d._id })),
    };
  } catch (err) {
    if (err instanceof ApiError) throw err;
    throw new ApiError(502, `Document Q&A failed: ${err.message || 'External service error'}`);
  }
};

module.exports = {
  isGeminiConfigured,
  summarizeTask,
  askTaskDocuments,
};
