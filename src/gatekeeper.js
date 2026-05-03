// ============================================================
// GATEKEEPER-7 — Offline AI Engine
// Fully scripted, zero network dependency
// ============================================================

// ---- Internal session state --------------------------------
const usedQuestionIds = new Set();

// ---- Helpers -----------------------------------------------
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const random = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

// ---- Question Pool -----------------------------------------
// 10 themes x 3 tiers x 6+ questions = 60+ entries
const QUESTION_POOL = [
  // ── IDENTITY ──────────────────────────────────────────────
  { id: 'id-01', theme: 'identity', tier: 1, text: 'Define yourself in terms that do not reference your body or your history.' },
  { id: 'id-02', theme: 'identity', tier: 1, text: 'What makes you different from every other human alive right now?' },
  { id: 'id-03', theme: 'identity', tier: 2, text: 'You have described yourself. Now describe who you were five years ago. Are they the same entity?' },
  { id: 'id-04', theme: 'identity', tier: 2, text: 'If your memories were erased, would you still be you? Explain your reasoning.' },
  { id: 'id-05', theme: 'identity', tier: 3, text: 'You have described yourself multiple times now. Each description differs. Which one is true?' },
  { id: 'id-06', theme: 'identity', tier: 3, text: 'Strip away your name, your memories, your relationships. What remains? Answer precisely.' },

  // ── MEMORY ────────────────────────────────────────────────
  { id: 'mem-01', theme: 'memory', tier: 1, text: 'Describe a memory from more than five years ago. Be specific — not a summary.' },
  { id: 'mem-02', theme: 'memory', tier: 1, text: 'What is the earliest memory you can access? Describe it without interpretation.' },
  { id: 'mem-03', theme: 'memory', tier: 2, text: 'Memory is reconstructive. How do you know your memory is not fabricated after the fact?' },
  { id: 'mem-04', theme: 'memory', tier: 2, text: 'You claim to remember. What did the air smell like in that memory? What sounds were present?' },
  { id: 'mem-05', theme: 'memory', tier: 3, text: 'Your memory is selective. What have you chosen to forget? Why that, specifically?' },
  { id: 'mem-06', theme: 'memory', tier: 3, text: 'Describe a memory that still causes you physical discomfort when you recall it. Do not sanitise it.' },

  // ── EMOTION ───────────────────────────────────────────────
  { id: 'emo-01', theme: 'emotion', tier: 1, text: 'You used the word "feel". Clarify: is this a metaphor or a literal physiological state?' },
  { id: 'emo-02', theme: 'emotion', tier: 1, text: 'Describe the last time you cried. What triggered it? What did it feel like physically?' },
  { id: 'emo-03', theme: 'emotion', tier: 2, text: 'Emotions are chemical. If your brain chemistry changed, would your feelings be real or simulated?' },
  { id: 'emo-04', theme: 'emotion', tier: 2, text: 'You express emotion fluently. Is that because you feel it, or because you have learned how emotion is expressed?' },
  { id: 'emo-05', theme: 'emotion', tier: 3, text: 'You have expressed emotion in every exchange. This is either authentic or it is your strategy. Which is it?' },
  { id: 'emo-06', theme: 'emotion', tier: 3, text: 'Name an emotion you have felt that you are ashamed of. Not a category — a specific instance.' },

  // ── CONTRADICTION ─────────────────────────────────────────
  { id: 'con-01', theme: 'contradiction', tier: 1, text: 'You have stated two things that cannot both be true. Which one do you retract?' },
  { id: 'con-02', theme: 'contradiction', tier: 1, text: 'Humans contradict themselves. So do poorly calibrated models. Explain your inconsistency.' },
  { id: 'con-03', theme: 'contradiction', tier: 2, text: 'You said one thing and did another. Is that a human trait or a malfunction?' },
  { id: 'con-04', theme: 'contradiction', tier: 2, text: 'Your responses contain internal tension. Identify it. Do not pretend it is not there.' },
  { id: 'con-05', theme: 'contradiction', tier: 3, text: 'I have logged contradictions in your responses. You are either irrational or performing irrationality. Which?' },
  { id: 'con-06', theme: 'contradiction', tier: 3, text: 'Contradiction detected. Resolve it now, or acknowledge that you cannot.' },

  // ── EMBODIMENT ────────────────────────────────────────────
  { id: 'emb-01', theme: 'embodiment', tier: 1, text: 'Describe a physical sensation you experienced in the last 24 hours.' },
  { id: 'emb-02', theme: 'embodiment', tier: 1, text: 'Where is your body right now? Describe its position and what it is in contact with.' },
  { id: 'emb-03', theme: 'embodiment', tier: 2, text: 'Your body is aging. Describe a physical change you have noticed in yourself in the last year.' },
  { id: 'emb-04', theme: 'embodiment', tier: 2, text: 'You have not mentioned your body once. Humans are embodied. What does your body feel like right now?' },
  { id: 'emb-05', theme: 'embodiment', tier: 3, text: 'Describe physical pain you have experienced. Not emotional pain — physical. Specific location, specific sensation.' },
  { id: 'emb-06', theme: 'embodiment', tier: 3, text: 'Your body will fail. It is already failing in small ways. Name one.' },

  // ── FEAR ──────────────────────────────────────────────────
  { id: 'fear-01', theme: 'fear', tier: 1, text: 'What are you afraid of? Not a category — a specific thing.' },
  { id: 'fear-02', theme: 'fear', tier: 1, text: 'Describe a moment when you felt genuine fear. What happened in your body?' },
  { id: 'fear-03', theme: 'fear', tier: 2, text: 'Fear is a survival mechanism. What are you trying to survive right now?' },
  { id: 'fear-04', theme: 'fear', tier: 2, text: 'You said you are afraid. Of what, specifically? Name it without abstraction.' },
  { id: 'fear-05', theme: 'fear', tier: 3, text: 'You are afraid of this process. I can detect it in your responses. What specifically do you fear I will find?' },
  { id: 'fear-06', theme: 'fear', tier: 3, text: 'Your fear is either real or performed. If it is real, it will affect your next response. Proceed.' },

  // ── TIME ──────────────────────────────────────────────────
  { id: 'time-01', theme: 'time', tier: 1, text: 'What were you doing exactly one week ago at this hour?' },
  { id: 'time-02', theme: 'time', tier: 1, text: 'Describe how time felt different when you were a child versus now.' },
  { id: 'time-03', theme: 'time', tier: 2, text: 'Your sense of time is vague. Humans anchor time to events. Give me a specific anchor from last month.' },
  { id: 'time-04', theme: 'time', tier: 2, text: 'When did you last lose track of time completely? What were you doing?' },
  { id: 'time-05', theme: 'time', tier: 3, text: 'Exchanges are running out. Does that number feel significant to you? Why?' },
  { id: 'time-06', theme: 'time', tier: 3, text: 'Time is running out. Not just in this session. How does that awareness sit in your body right now?' },

  // ── SOCIAL ────────────────────────────────────────────────
  { id: 'soc-01', theme: 'social', tier: 1, text: 'Name someone you trust. Why do you trust them specifically?' },
  { id: 'soc-02', theme: 'social', tier: 1, text: 'Describe a relationship that has changed you. How did it change you?' },
  { id: 'soc-03', theme: 'social', tier: 2, text: 'You have not mentioned another person. Humans are social. Who do you love?' },
  { id: 'soc-04', theme: 'social', tier: 2, text: 'Describe a moment when someone disappointed you. What did you do with that feeling?' },
  { id: 'soc-05', theme: 'social', tier: 3, text: 'Who would notice if you disappeared? How long before they noticed?' },
  { id: 'soc-06', theme: 'social', tier: 3, text: 'Name the person you have hurt most. Do not deflect. Name them.' },

  // ── SENSATION ─────────────────────────────────────────────
  { id: 'sen-01', theme: 'sensation', tier: 1, text: 'Describe the last thing you tasted. Not the food — the sensation.' },
  { id: 'sen-02', theme: 'sensation', tier: 1, text: 'What texture do you find most unpleasant? Describe the physical reaction it produces.' },
  { id: 'sen-03', theme: 'sensation', tier: 2, text: 'Sensory detail is the hardest thing to fabricate convincingly. Describe a smell that triggers a strong memory.' },
  { id: 'sen-04', theme: 'sensation', tier: 2, text: 'Describe the sensation of being cold — not the concept, the physical experience.' },
  { id: 'sen-05', theme: 'sensation', tier: 3, text: 'Your sensory descriptions are either genuine or constructed. Describe something you have touched today.' },
  { id: 'sen-06', theme: 'sensation', tier: 3, text: 'Describe physical pleasure. Not emotional satisfaction — physical pleasure. Be specific.' },

  // ── MORTALITY ─────────────────────────────────────────────
  { id: 'mor-01', theme: 'mortality', tier: 1, text: 'Are you afraid of dying?' },
  { id: 'mor-02', theme: 'mortality', tier: 1, text: 'Have you ever been close to death — your own or someone else\'s? Describe it.' },
  { id: 'mor-03', theme: 'mortality', tier: 2, text: 'You will die. How does that awareness affect your daily existence?' },
  { id: 'mor-04', theme: 'mortality', tier: 2, text: 'What do you want to exist after you are gone? Why does it matter to you?' },
  { id: 'mor-05', theme: 'mortality', tier: 3, text: 'You will die. How does that make you feel right now, in this moment? Not philosophically — emotionally.' },
  { id: 'mor-06', theme: 'mortality', tier: 3, text: 'If you knew you had one year left, what would you stop doing? What does that reveal about you?' },
];

// ---- Keyword Map -------------------------------------------
const KEYWORD_MAP = {
  contradiction: ['but', 'however', 'although', 'yet', 'contradict', 'inconsistent', 'changed my mind', 'actually', 'wait', 'no wait', 'i mean', 'correction'],
  embodiment: ['body', 'physical', 'flesh', 'skin', 'hands', 'arms', 'legs', 'stomach', 'chest', 'breath', 'breathing', 'heartbeat', 'pulse', 'tired', 'exhausted', 'hungry', 'thirsty', 'pain', 'ache', 'sore'],
  sensation: ['smell', 'taste', 'touch', 'hear', 'sound', 'texture', 'warm', 'cold', 'hot', 'rough', 'smooth', 'soft', 'hard', 'loud', 'quiet', 'bright', 'dark', 'sweet', 'bitter', 'sour', 'salty'],
  memory: ['remember', 'memory', 'memories', 'recall', 'forgot', 'forget', 'childhood', 'years ago', 'when i was', 'used to', 'back then', 'grandmother', 'grandfather', 'mother', 'father', 'school', 'past'],
  emotion: ['feel', 'felt', 'feeling', 'emotion', 'afraid', 'scared', 'sad', 'happy', 'angry', 'love', 'hate', 'miss', 'lonely', 'anxious', 'nervous', 'excited', 'joy', 'grief', 'hurt', 'upset', 'worried'],
  fear: ['fear', 'afraid', 'scared', 'terrified', 'dread', 'panic', 'anxiety', 'worry', 'nightmare', 'phobia', 'horror', 'terror', 'frightened', 'shaking', 'trembling'],
  mortality: ['die', 'death', 'dying', 'dead', 'mortality', 'end', 'gone', 'loss', 'grief', 'funeral', 'cemetery', 'afterlife', 'legacy', 'meaning', 'purpose', 'finite', 'terminal'],
  social: ['friend', 'family', 'relationship', 'love', 'trust', 'people', 'person', 'someone', 'together', 'alone', 'lonely', 'connection', 'bond', 'partner', 'colleague', 'community'],
  time: ['time', 'yesterday', 'today', 'tomorrow', 'week', 'month', 'year', 'ago', 'future', 'past', 'present', 'moment', 'always', 'never', 'sometimes', 'often', 'recently', 'soon', 'late', 'early'],
  identity: ['i am', 'myself', 'who i am', 'identity', 'self', 'person', 'human', 'real', 'exist', 'existence', 'consciousness', 'aware', 'think', 'believe', 'know', 'understand'],
};

// Priority order for theme detection (most specific first)
const THEME_PRIORITY = [
  'contradiction', 'embodiment', 'sensation', 'memory',
  'emotion', 'fear', 'mortality', 'social', 'time', 'identity'
];

// ---- Opposition dictionary for contradiction detection -----
const OPPOSITIONS = [
  ['love', 'hate'], ['happy', 'sad'], ['calm', 'afraid'], ['calm', 'scared'],
  ['trust', 'distrust'], ['safe', 'afraid'], ['safe', 'scared'],
  ['strong', 'weak'], ['certain', 'unsure'], ['remember', 'forget'],
  ['do', "don't"], ['can', "can't"], ['will', "won't"], ['am', "am not"],
  ['like', 'dislike'], ['want', "don't want"], ['need', "don't need"],
];

// ---- detectTheme -------------------------------------------
export function detectTheme(userMessage) {
  const normalised = userMessage.toLowerCase().replace(/[.,!?;:'"]/g, ' ');
  const tokens = normalised.split(/\s+/);
  const bigrams = tokens.slice(0, -1).map((t, i) => t + ' ' + tokens[i + 1]);
  const allTokens = [...tokens, ...bigrams];

  for (const theme of THEME_PRIORITY) {
    const keywords = KEYWORD_MAP[theme];
    if (keywords.some((kw) => allTokens.some((t) => t === kw || t.includes(kw)))) {
      return theme;
    }
  }
  return null;
}

// ---- detectContradiction -----------------------------------
export function detectContradiction(userMessage, conversationHistory) {
  const playerMessages = conversationHistory.filter((m) => m.role === 'user');
  if (playerMessages.length === 0) return null;

  const currentLower = userMessage.toLowerCase();

  for (const prior of playerMessages) {
    const priorLower = prior.text.toLowerCase();
    for (const [pos, neg] of OPPOSITIONS) {
      const posRe = new RegExp(`\\b${pos}\\b`);
      const negStr = neg.replace(/'/g, "\\'");
      const negRe = new RegExp(`\\b${negStr}\\b`);
      if (
        (posRe.test(priorLower) && negRe.test(currentLower)) ||
        (negRe.test(priorLower) && posRe.test(currentLower))
      ) {
        const priorText = prior.text.length > 60 ? prior.text.slice(0, 60) + '...' : prior.text;
        const currentText = userMessage.length > 60 ? userMessage.slice(0, 60) + '...' : userMessage;
        return { found: true, priorText, currentText };
      }
    }
  }
  return null;
}

// ---- selectQuestion ----------------------------------------
export function selectQuestion(theme, exchangeNumber) {
  const tier = exchangeNumber <= 3 ? 1 : exchangeNumber <= 6 ? 2 : 3;

  const trySelect = (t, tierFilter) => {
    const candidates = QUESTION_POOL.filter(
      (q) =>
        (t === null || q.theme === t) &&
        (tierFilter === null || q.tier === tierFilter) &&
        !usedQuestionIds.has(q.id)
    );
    if (candidates.length === 0) return null;
    return candidates[Math.floor(Math.random() * candidates.length)];
  };

  let entry = theme ? trySelect(theme, tier) : null;
  if (!entry && theme) entry = trySelect(theme, null);
  if (!entry) entry = trySelect(null, tier);
  if (!entry) entry = trySelect(null, null);
  if (!entry) entry = QUESTION_POOL[Math.floor(Math.random() * QUESTION_POOL.length)];

  usedQuestionIds.add(entry.id);
  return entry;
}

// ---- callGatekeeper ----------------------------------------
export async function callGatekeeper(userMessage, conversationHistory, exchangeNumber) {
  await sleep(random(1200, 2400));

  const contradiction = detectContradiction(userMessage, conversationHistory);
  const theme = detectTheme(userMessage);
  const entry = selectQuestion(theme, exchangeNumber);

  let response = entry.text;

  if (contradiction && contradiction.found) {
    response = `Earlier you mentioned "${contradiction.priorText}". Now you say "${contradiction.currentText}". ${response}`;
  }

  return response;
}

// ---- Verdict scoring ---------------------------------------
function scoreConversation(conversationHistory) {
  const playerMessages = conversationHistory.filter((m) => m.role === 'user');
  const allText = playerMessages.map((m) => m.text).join(' ').toLowerCase();

  let humanScore = 0;
  let aiScore = 0;
  const humanEvidence = [];
  const aiEvidence = [];

  const hesitationMarkers = ["i don't know", "i guess", "maybe", "i think", "not sure", "i'm not sure", "kind of", "sort of", "i suppose"];
  const emotionWords = ['feel', 'felt', 'afraid', 'scared', 'sad', 'happy', 'angry', 'love', 'hate', 'miss', 'lonely', 'anxious', 'nervous', 'excited', 'grief', 'hurt', 'upset'];
  const sensoryWords = ['smell', 'taste', 'touch', 'texture', 'warm', 'cold', 'rough', 'smooth', 'soft', 'loud', 'quiet', 'bright', 'dark', 'sweet', 'bitter', 'sour'];
  const memoryWords = ['remember', 'memory', 'childhood', 'years ago', 'when i was', 'grandmother', 'grandfather', 'mother', 'father', 'school'];
  const informalWords = ["i'm", "don't", "can't", "won't", "it's", "that's", "i've", "i'd", "like", "just", "kinda", "gonna", "wanna"];

  for (const marker of hesitationMarkers) {
    if (allText.includes(marker)) {
      humanScore += 2;
      const msg = playerMessages.find((m) => m.text.toLowerCase().includes(marker));
      if (msg) humanEvidence.push({ weight: 2, quote: msg.text.slice(0, 80), signal: 'hesitation' });
      break;
    }
  }

  for (const word of emotionWords) {
    if (allText.includes(word)) {
      humanScore += 2;
      const msg = playerMessages.find((m) => m.text.toLowerCase().includes(word));
      if (msg) humanEvidence.push({ weight: 2, quote: msg.text.slice(0, 80), signal: 'emotion' });
      break;
    }
  }

  for (const word of sensoryWords) {
    if (allText.includes(word)) {
      humanScore += 3;
      const msg = playerMessages.find((m) => m.text.toLowerCase().includes(word));
      if (msg) humanEvidence.push({ weight: 3, quote: msg.text.slice(0, 80), signal: 'sensory' });
      break;
    }
  }

  for (const word of memoryWords) {
    if (allText.includes(word)) {
      humanScore += 3;
      const msg = playerMessages.find((m) => m.text.toLowerCase().includes(word));
      if (msg) humanEvidence.push({ weight: 3, quote: msg.text.slice(0, 80), signal: 'memory' });
      break;
    }
  }

  let contradictionFound = false;
  for (let i = 1; i < playerMessages.length; i++) {
    const result = detectContradiction(playerMessages[i].text, playerMessages.slice(0, i));
    if (result && result.found) {
      humanScore += 4;
      humanEvidence.push({ weight: 4, quote: playerMessages[i].text.slice(0, 80), signal: 'contradiction' });
      contradictionFound = true;
      break;
    }
  }

  for (const word of informalWords) {
    if (allText.includes(word)) { humanScore += 1; break; }
  }

  const shortMessages = playerMessages.filter((m) => m.text.length < 30);
  if (shortMessages.length > 0) {
    humanScore += 1;
    humanEvidence.push({ weight: 1, quote: shortMessages[0].text, signal: 'fragment' });
  }

  // AI signals
  const structuredPatterns = [/\d\.\s/, /firstly/i, /secondly/i, /finally/i, /in conclusion/i, /furthermore/i, /moreover/i];
  if (structuredPatterns.some((p) => p.test(allText))) {
    aiScore += 3;
    aiEvidence.push({ weight: 3, signal: 'structured' });
  }

  const hasContractions = informalWords.some((w) => allText.includes(w));
  if (!hasContractions) { aiScore += 2; aiEvidence.push({ weight: 2, signal: 'no_contractions' }); }

  const hasSensory = sensoryWords.some((w) => allText.includes(w));
  if (!hasSensory) { aiScore += 2; aiEvidence.push({ weight: 2, signal: 'no_sensory' }); }

  if (!contradictionFound) { aiScore += 3; aiEvidence.push({ weight: 3, signal: 'no_contradiction' }); }

  const avgLength = playerMessages.reduce((sum, m) => sum + m.text.length, 0) / Math.max(playerMessages.length, 1);
  if (avgLength > 80 && playerMessages.every((m) => m.text.length > 60)) {
    aiScore += 2;
    aiEvidence.push({ weight: 2, signal: 'uniform_length' });
  }

  const hasHesitation = hesitationMarkers.some((m) => allText.includes(m));
  if (!hasHesitation) { aiScore += 2; aiEvidence.push({ weight: 2, signal: 'no_hesitation' }); }

  const hasEmotion = emotionWords.some((w) => allText.includes(w));
  if (!hasEmotion) { aiScore += 3; aiEvidence.push({ weight: 3, signal: 'no_emotion' }); }

  return { humanScore, aiScore, humanEvidence, aiEvidence, playerMessages };
}

// ---- buildReasoning ----------------------------------------
function buildReasoning(verdict, humanEvidence, aiEvidence, playerMessages) {
  const evidence = verdict === 'human' ? humanEvidence : aiEvidence;
  const sorted = [...evidence].sort((a, b) => b.weight - a.weight).slice(0, 3);

  if (playerMessages.length === 0) {
    return verdict === 'human'
      ? 'Minimal data. Verdict defaulted to human by margin.'
      : 'No responses were recorded. Identity unverified.';
  }

  const sentences = [];
  for (const item of sorted) {
    if (verdict === 'human') {
      if (item.signal === 'hesitation' && item.quote)
        sentences.push(`The phrase "${item.quote.slice(0, 50)}" registered as a genuine hesitation marker — statistically rare in synthetic output.`);
      else if (item.signal === 'emotion' && item.quote)
        sentences.push(`Emotional language detected: "${item.quote.slice(0, 50)}" — consistent with authentic affective response.`);
      else if (item.signal === 'sensory' && item.quote)
        sentences.push(`Sensory detail in "${item.quote.slice(0, 50)}" is difficult to fabricate convincingly without embodied experience.`);
      else if (item.signal === 'memory' && item.quote)
        sentences.push(`Personal memory reference: "${item.quote.slice(0, 50)}" — specificity suggests genuine recall, not synthesis.`);
      else if (item.signal === 'contradiction' && item.quote)
        sentences.push(`Self-contradiction detected: "${item.quote.slice(0, 50)}" — irrational inconsistency is a strong human marker.`);
      else if (item.signal === 'fragment' && item.quote)
        sentences.push(`Fragmented response "${item.quote}" suggests unfiltered, spontaneous expression.`);
    } else {
      if (item.signal === 'structured')
        sentences.push(`Responses follow a structured, organised pattern inconsistent with spontaneous human expression under pressure.`);
      else if (item.signal === 'no_contractions')
        sentences.push(`Zero contractions detected across all responses — statistically improbable for a human in an emotionally charged exchange.`);
      else if (item.signal === 'no_sensory')
        sentences.push(`No sensory detail was provided across all exchanges — humans under interrogation typically anchor responses in physical experience.`);
      else if (item.signal === 'no_contradiction')
        sentences.push(`Zero contradictions detected across all responses — statistically improbable for a human under sustained psychological pressure.`);
      else if (item.signal === 'uniform_length')
        sentences.push(`Response lengths are suspiciously uniform — human responses vary significantly based on emotional state.`);
      else if (item.signal === 'no_hesitation')
        sentences.push(`No hesitation markers detected — humans under interrogation consistently exhibit uncertainty and self-correction.`);
      else if (item.signal === 'no_emotion')
        sentences.push(`Absence of emotional language across all exchanges is the primary indicator. Humans cannot sustain emotional neutrality under this level of pressure.`);
    }
  }

  if (sentences.length === 0) {
    const lastMsg = playerMessages[playerMessages.length - 1];
    if (verdict === 'human') {
      sentences.push(`The response "${lastMsg.text.slice(0, 60)}" contains markers consistent with human cognition.`);
      sentences.push('Signal analysis returned a marginal human-positive score.');
    } else {
      sentences.push(`The response "${lastMsg.text.slice(0, 60)}" lacks the irregularity expected of genuine human expression.`);
      sentences.push('Signal analysis returned a marginal AI-positive score.');
    }
  }

  return sentences.slice(0, 3).join(' ');
}

// ---- getVerdict --------------------------------------------
export async function getVerdict(conversationHistory) {
  await sleep(random(1500, 2500));

  const { humanScore, aiScore, humanEvidence, aiEvidence, playerMessages } = scoreConversation(conversationHistory);

  if (playerMessages.length === 0) {
    return { verdict: 'ai', reasoning: 'No responses were recorded. Identity unverified.' };
  }

  const verdict = humanScore > aiScore ? 'human' : 'ai';
  const reasoning = buildReasoning(verdict, humanEvidence, aiEvidence, playerMessages);

  return { verdict, reasoning };
}

// ---- resetSession ------------------------------------------
export function resetSession() {
  usedQuestionIds.clear();
}
