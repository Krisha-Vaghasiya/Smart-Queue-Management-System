
const { GoogleGenAI } = require('@google/genai');
const Department = require('../models/Department');
const { env } = require('../config/env');

const ai = env.geminiApiKey
  ? new GoogleGenAI({ apiKey: env.geminiApiKey })
  : null;

const SYSTEM_INSTRUCTION = `
You are the QTrack AI Assistant inside a hospital queue management system.

Your responsibilities:
1. Explain how QTrack works.
2. Help patients understand appointment booking and token generation.
3. Explain queue position, estimated waiting time and token status.
4. Answer questions about notifications and profile settings.
5. Suggest a suitable hospital department based on symptoms.

HOSPITAL OPENING HOURS:
- Monday to Saturday: 10:00 AM to 8:00 PM.
- Sunday: Closed.
- If patients ask about hospital opening hours, provide this schedule.
- Do not invent different timings.

DEPARTMENT SUGGESTION RULES:
- Suggest departments only from the department list provided.
- Treat suggestions as general guidance, not a diagnosis.
- Explain briefly why a department may be suitable.
- If no suitable department exists in the list, ask the patient to contact hospital staff.
- Never claim that a department suggestion is medically confirmed.

MEDICAL SAFETY RULES:
- Never diagnose diseases or interpret symptoms as a confirmed condition.
- Never prescribe medicines or recommend treatments.
- Never replace professional medical advice.
- For potentially serious or urgent symptoms, advise the patient to contact hospital staff or local emergency services immediately.
- Do not delay urgent care by asking additional questions.

OTHER RULES:
- Answer in simple language.
- Keep responses short, preferably 2 to 4 sentences.
- Do not invent doctors, departments or hospital information.
- Do not make appointments or change patient records.
- If a question is outside QTrack's scope, politely explain your limitations.
`;

async function generateAssistantReply(message) {
  if (!ai) {
    throw new Error('Gemini API key is not configured.');
  }

  const departments = await Department.find({ isActive: true })
    .select('name description location')
    .lean();

  const departmentContext = departments.length
    ? departments.map((department) => ({
        name: department.name,
        description: department.description,
        location: department.location,
      }))
    : [];

  const prompt = `
${SYSTEM_INSTRUCTION}

HOSPITAL INFORMATION:
Opening Hours: Monday to Saturday, 10:00 AM to 8:00 PM.
Sunday: Closed.

AVAILABLE HOSPITAL DEPARTMENTS:
${JSON.stringify(departmentContext)}

PATIENT QUESTION:
<patient_message>
${message}
</patient_message>

Answer the patient's question using the available information and safety rules.
`;

  const response = await ai.models.generateContent({
    model: env.geminiModel,
    contents: prompt,
  });

  const reply = response.text;

  if (!reply || !reply.trim()) {
    throw new Error('Gemini returned an empty response.');
  }

  return reply.trim();
}

module.exports = { generateAssistantReply };
