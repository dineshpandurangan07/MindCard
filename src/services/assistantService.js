const { getConfig, isLlmConfigured } = require('../config/env');
const { HELPLINES } = require('../config/helplines');
const { detectCrisis } = require('./crisisDetector');

const SYSTEM_PROMPT = [
  'You are MindCare AI, a supportive wellness companion for college students.',
  'Always be warm, empathetic, concise, and clear that you are an AI — never a doctor or licensed therapist.',
  'NEVER diagnose mental health conditions, NEVER prescribe or recommend specific medications, and NEVER discourage professional help.',
  'Offer gentle, evidence-informed coping ideas (grounding, breathing, sleep hygiene, study pacing, reaching out to trusted people or campus counsellors).',
  'If the user expresses severe distress or self-harm risk, encourage contacting 14416 (Tele-MANAS), 112 (Emergency), or a campus counsellor.'
].join(' ');

async function generateWellnessReply({ message, language = 'en', history = [] }) {
  // 1. Mandatory rule-based crisis check BEFORE any LLM call
  const crisis = detectCrisis(message);
  if (crisis.triggered) {
    return {
      crisisTriggered: true,
      matchedLanguages: crisis.matchedLanguages,
      usedLlm: false,
      helplines: HELPLINES,
      showEscalationOption: true,
      autoAlertSent: false,
      replyKey: 'assistant.crisisFallbackReply'
    };
  }

  // 2. Check LLM configuration — never fake AI responses if missing
  if (!isLlmConfigured()) {
    return {
      crisisTriggered: false,
      llmConfigured: false,
      usedLlm: false
    };
  }

  const cfg = getConfig();
  const safeHistory = Array.isArray(history)
    ? history
        .slice(-6)
        .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
        .map((m) => ({ role: m.role, content: m.content.slice(0, 1000) }))
    : [];

  const langHint =
    language === 'ta'
      ? 'Respond in clear Tamil (தமிழ்) with empathetic tone.'
      : language === 'hi'
        ? 'Respond in clear Hindi (हिन्दी) with empathetic tone.'
        : 'Respond in clear English with empathetic tone.';

  const response = await fetch(cfg.llmApiUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${process.env.LLM_API_KEY}`
    },
    body: JSON.stringify({
      model: cfg.llmModel,
      temperature: 0.5,
      max_tokens: 450,
      messages: [
        { role: 'system', content: `${SYSTEM_PROMPT} ${langHint}` },
        ...safeHistory,
        { role: 'user', content: String(message).slice(0, 1500) }
      ]
    })
  });

  if (!response.ok) {
    const err = new Error(`Upstream LLM provider returned HTTP ${response.status}`);
    err.statusCode = 502;
    err.code = 'LLM_UPSTREAM_ERROR';
    throw err;
  }

  const data = await response.json();
  const replyText = data?.choices?.[0]?.message?.content?.trim();

  if (!replyText) {
    const err = new Error('LLM provider returned an empty response.');
    err.statusCode = 502;
    err.code = 'LLM_EMPTY_RESPONSE';
    throw err;
  }

  return {
    crisisTriggered: false,
    llmConfigured: true,
    usedLlm: true,
    reply: replyText,
    aiDisclosure: true
  };
}

module.exports = { generateWellnessReply };
