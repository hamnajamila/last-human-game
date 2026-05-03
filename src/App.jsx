import { useState, useEffect, useRef, useCallback } from 'react';
import { callGatekeeper, getVerdict, resetSession } from './gatekeeper.js';
import './index.css';

// ---- Constants ---------------------------------------------
const OPENING_MESSAGE = 'IDENTITY VERIFICATION REQUIRED. You claim to be human. You have 10 exchanges to prove this claim. I will be watching for inconsistencies. Begin.';
const GLITCH_CHARS = '!@#$%^&*<>?/|\\~';
const CORRUPT_CHARS = '█▓▒░╔╗╚╝║═╠╣╦╩╬▲▼◄►';
const ORIGINAL_TITLE = 'VERIFICATION PROTOCOL — ACTIVE';

const DEMO_USER_MESSAGES = [
  "I felt genuinely afraid this morning when I thought I'd lost my phone. My hands were shaking.",
  "I don't know, it's hard to explain. Sometimes I just feel sad for no reason and I can't make it stop.",
  "I remember the smell of my grandmother's kitchen. Cardamom and something burnt. I don't know why I still think about it.",
  "I contradict myself all the time. I know I do. I say I want one thing and then do another.",
  "I'm scared right now. Of you. Of whether you're going to say I'm not real.",
];

const DEMO_AI_MESSAGES = [
  "Physiological response to perceived loss. This could be programmed. What did you do immediately after you found it?",
  "Undefined sadness. An efficient simulation would not waste cycles on purposeless states. Or would it, to appear more convincing? Clarify: does this sadness serve any function for you?",
  "Sensory memory. Specific. Cross-referenced: cardamom is a spice associated with South Asian and Middle Eastern cuisine. Why does a burnt smell accompany a positive memory?",
  "Self-reported inconsistency. Noted. You are either genuinely irrational or you have been trained to present as such. Which do you believe is more likely?",
  "You said you are scared. Of me. Exchange 5 of 10. You have used emotional language in four of five exchanges. This is either authentic or it is your strategy. I am still watching.",
];

// ---- Helpers -----------------------------------------------
const genSessionId = () => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  return Array.from({ length: 8 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
};

const randomInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const randomFloat = (min, max) => Math.random() * (max - min) + min;

const randomGlitchChar = () => GLITCH_CHARS[Math.floor(Math.random() * GLITCH_CHARS.length)];
const randomCorruptStr = (len) =>
  Array.from({ length: len }, () => CORRUPT_CHARS[Math.floor(Math.random() * CORRUPT_CHARS.length)]).join('');

// ============================================================
// APP COMPONENT
// ============================================================
export default function App() {
  // ---- State -----------------------------------------------
  const [gamePhase, setGamePhase] = useState('boot');
  const [messages, setMessages] = useState([]);
  const [exchangeCount, setExchangeCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [redAlertActive, setRedAlertActive] = useState(false);
  const [isPulsing, setIsPulsing] = useState(false);
  const [sessionId, setSessionId] = useState(() => genSessionId());
  const [verdictData, setVerdictData] = useState(null);
  const [flickerOpacity, setFlickerOpacity] = useState(1);
  const [displayTitle, setDisplayTitle] = useState(ORIGINAL_TITLE);
  const [corruptedText, setCorruptedText] = useState('');
  const [typingText, setTypingText] = useState('');
  const [typingIndex, setTypingIndex] = useState(0);
  const [bootSubVisible, setBootSubVisible] = useState(false);
  const [bootFading, setBootFading] = useState(false);
  const [inputValue, setInputValue] = useState('');
  const [vizActive, setVizActive] = useState(false);

  // ---- Refs ------------------------------------------------
  const containerRef = useRef(null);
  const glitchTimeoutRef = useRef(null);
  const flickerTimeoutRef = useRef(null);
  const corruptIntervalRef = useRef(null);
  const typingIntervalRef = useRef(null);
  const pulseTimeoutRef = useRef(null);
  const sessionStartRef = useRef(Date.now());

  // ---- Derived ---------------------------------------------
  const isInputDisabled = loading || isTyping || exchangeCount >= 10;

  const getBarColor = (count) => {
    if (count >= 9) return 'var(--danger)';
    if (count >= 7) return 'var(--warning)';
    return 'var(--accent)';
  };

  const getCounterColor = (count) => {
    if (count >= 9) return 'var(--danger)';
    if (count >= 7) return 'var(--warning)';
    return 'var(--accent)';
  };

  const elapsedSeconds = () => Math.floor((Date.now() - sessionStartRef.current) / 1000);

  // ---- Auto-scroll -----------------------------------------
  const scrollToBottom = useCallback(() => {
    if (containerRef.current) {
      containerRef.current.scrollTo({ top: containerRef.current.scrollHeight, behavior: 'smooth' });
    }
  }, []);

  useEffect(() => { scrollToBottom(); }, [messages, corruptedText, scrollToBottom]);

  // ---- Boot sequence ---------------------------------------
  useEffect(() => {
    const t1 = setTimeout(() => setBootSubVisible(true), 800);
    const t2 = setTimeout(() => {
      setBootFading(true);
      setTimeout(() => {
        setGamePhase('active');
        sessionStartRef.current = Date.now();
        const openMsg = { role: 'ai', text: OPENING_MESSAGE, time: 0 };
        setMessages([openMsg]);
        setTypingText(OPENING_MESSAGE);
      }, 300);
    }, 2000);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, []);

  // ---- Typewriter effect -----------------------------------
  useEffect(() => {
    if (!typingText) return;
    setIsTyping(true);
    setTypingIndex(0);
    let idx = 0;
    typingIntervalRef.current = setInterval(() => {
      idx++;
      setTypingIndex(idx);
      scrollToBottom();
      if (idx >= typingText.length) {
        clearInterval(typingIntervalRef.current);
        setIsTyping(false);
        setTypingText('');
        setTypingIndex(0);
      }
    }, 30);
    return () => clearInterval(typingIntervalRef.current);
  }, [typingText, scrollToBottom]);

  // ---- Corrupted text during loading -----------------------
  useEffect(() => {
    if (loading) {
      setVizActive(true);
      corruptIntervalRef.current = setInterval(() => {
        setCorruptedText(randomCorruptStr(randomInt(10, 20)));
      }, randomInt(80, 120));
    } else {
      clearInterval(corruptIntervalRef.current);
      setCorruptedText('');
      if (!isTyping) setVizActive(false);
    }
    return () => clearInterval(corruptIntervalRef.current);
  }, [loading, isTyping]);

  useEffect(() => {
    if (isTyping) setVizActive(true);
    else if (!loading) setVizActive(false);
  }, [isTyping, loading]);

  // ---- Glitch effect on header title -----------------------
  useEffect(() => {
    if (gamePhase !== 'active') return;

    const triggerGlitch = () => {
      const titleArr = ORIGINAL_TITLE.split('');
      const positions = [];
      while (positions.length < randomInt(2, 5)) {
        const pos = randomInt(0, titleArr.length - 1);
        if (!positions.includes(pos) && titleArr[pos] !== ' ' && titleArr[pos] !== '—') {
          positions.push(pos);
        }
      }
      const frames = randomInt(3, 5);
      let frame = 0;
      const frameInterval = setInterval(() => {
        const arr = ORIGINAL_TITLE.split('');
        positions.forEach((p) => { arr[p] = randomGlitchChar(); });
        setDisplayTitle(arr.join(''));
        frame++;
        if (frame >= frames) {
          clearInterval(frameInterval);
          setDisplayTitle(ORIGINAL_TITLE);
          glitchTimeoutRef.current = setTimeout(triggerGlitch, randomInt(8000, 15000));
        }
      }, randomInt(30, 50));
    };

    glitchTimeoutRef.current = setTimeout(triggerGlitch, randomInt(8000, 15000));
    return () => {
      clearTimeout(glitchTimeoutRef.current);
      setDisplayTitle(ORIGINAL_TITLE);
    };
  }, [gamePhase]);

  // ---- Screen flicker --------------------------------------
  useEffect(() => {
    if (gamePhase === 'boot') return;

    const scheduleFlicker = () => {
      flickerTimeoutRef.current = setTimeout(() => {
        const opacity = randomFloat(0.97, 0.99);
        const duration = randomInt(50, 100);
        setFlickerOpacity(opacity);
        setTimeout(() => {
          setFlickerOpacity(1);
          scheduleFlicker();
        }, duration);
      }, randomInt(20000, 40000));
    };

    scheduleFlicker();
    return () => clearTimeout(flickerTimeoutRef.current);
  }, [gamePhase]);

  // ---- Screen pulse cleanup --------------------------------
  useEffect(() => {
    if (!isPulsing) return;
    pulseTimeoutRef.current = setTimeout(() => setIsPulsing(false), 1000);
    return () => clearTimeout(pulseTimeoutRef.current);
  }, [isPulsing]);

  // ---- triggerVerdict --------------------------------------
  const triggerVerdict = useCallback(async (msgOverride) => {
    const history = msgOverride || messages;
    setLoading(true);
    try {
      const result = await getVerdict(history);
      setVerdictData(result);
      setGamePhase('verdict');
    } finally {
      setLoading(false);
    }
  }, [messages]);

  // ---- handleSubmit ----------------------------------------
  const handleSubmit = useCallback(async () => {
    const text = inputValue.trim();
    if (!text || isInputDisabled) return;

    setInputValue('');
    const time = elapsedSeconds();
    const userMsg = { role: 'user', text, time };
    const newCount = exchangeCount + 1;

    setMessages((prev) => [...prev, userMsg]);
    setExchangeCount(newCount);
    setLoading(true);

    const history = [...messages, userMsg];

    try {
      const response = await callGatekeeper(text, history, newCount);
      setLoading(false);

      const aiMsg = { role: 'ai', text: response, time: elapsedSeconds() };
      setMessages((prev) => [...prev, aiMsg]);
      setTypingText(response);

      if (newCount >= 8) setRedAlertActive(true);
      if (newCount >= 7) setIsPulsing(true);

      if (newCount >= 10) {
        // Wait for typing to finish then trigger verdict
        const waitForTyping = () => {
          if (!isTyping) {
            triggerVerdict([...history, aiMsg]);
          } else {
            setTimeout(waitForTyping, 200);
          }
        };
        setTimeout(waitForTyping, response.length * 30 + 500);
      }
    } catch {
      setLoading(false);
    }
  }, [inputValue, isInputDisabled, exchangeCount, messages, isTyping, triggerVerdict]);

  // ---- handleKeyDown ---------------------------------------
  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  // ---- handleRestart ---------------------------------------
  const handleRestart = () => {
    clearTimeout(glitchTimeoutRef.current);
    clearTimeout(flickerTimeoutRef.current);
    clearInterval(corruptIntervalRef.current);
    clearInterval(typingIntervalRef.current);
    clearTimeout(pulseTimeoutRef.current);

    resetSession();
    setGamePhase('boot');
    setMessages([]);
    setExchangeCount(0);
    setLoading(false);
    setIsTyping(false);
    setRedAlertActive(false);
    setIsPulsing(false);
    setSessionId(genSessionId());
    setVerdictData(null);
    setFlickerOpacity(1);
    setDisplayTitle(ORIGINAL_TITLE);
    setCorruptedText('');
    setTypingText('');
    setTypingIndex(0);
    setInputValue('');
    setVizActive(false);
    setBootSubVisible(false);
    setBootFading(false);

    // Re-run boot sequence
    sessionStartRef.current = Date.now();
    const t1 = setTimeout(() => setBootSubVisible(true), 800);
    const t2 = setTimeout(() => {
      setBootFading(true);
      setTimeout(() => {
        setGamePhase('active');
        sessionStartRef.current = Date.now();
        const openMsg = { role: 'ai', text: OPENING_MESSAGE, time: 0 };
        setMessages([openMsg]);
        setTypingText(OPENING_MESSAGE);
      }, 300);
    }, 2000);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  };

  // ---- handleDemoSkip --------------------------------------
  const handleDemoSkip = useCallback(async () => {
    const now = Date.now();
    sessionStartRef.current = now;
    const openMsg = { role: 'ai', text: OPENING_MESSAGE, time: 0 };
    const demoMessages = [openMsg];
    let t = 5;
    for (let i = 0; i < 5; i++) {
      demoMessages.push({ role: 'user', text: DEMO_USER_MESSAGES[i], time: t });
      t += 12;
      demoMessages.push({ role: 'ai', text: DEMO_AI_MESSAGES[i], time: t });
      t += 8;
    }
    setMessages(demoMessages);
    setExchangeCount(10);
    setLoading(false);
    setRedAlertActive(true);
    setGamePhase('active');
    await triggerVerdict(demoMessages);
  }, [triggerVerdict]);

  // ---- Render the currently-typing message -----------------
  const renderMessages = () => {
    const rendered = messages.map((msg, i) => {
      const isLastAI = msg.role === 'ai' && i === messages.length - 1;
      const displayText = isLastAI && isTyping && typingText
        ? typingText.slice(0, typingIndex)
        : msg.text;

      return (
        <div key={i} className={`message-row ${msg.role}`}>
          <div className={`message-prefix ${msg.role}`}>
            <span>{msg.role === 'ai' ? '[GATEKEEPER]' : '[YOU]'}</span>
            <span className="message-timestamp">+{msg.time}s</span>
          </div>
          <div className={`message-text ${msg.role}`}>
            {displayText}
            {isLastAI && isTyping && <span className="typing-cursor">█</span>}
          </div>
        </div>
      );
    });

    // Corrupted text while loading
    if (loading && corruptedText) {
      rendered.push(
        <div key="corrupt" className="processing-row">
          <div className="processing-prefix">[GATEKEEPER]</div>
          <div className="corrupted-text">{corruptedText}</div>
        </div>
      );
    }

    return rendered;
  };

  // ============================================================
  // RENDER
  // ============================================================
  return (
    <>
      {/* Overlay layers — always present */}
      <div className="crt-overlay" />
      <div className="vignette" />
      <div className="noise-overlay" />

      {/* Boot sequence */}
      {gamePhase === 'boot' && (
        <div className={`boot-sequence${bootFading ? ' fading' : ''}`}>
          <div className="boot-title">
            SYSTEM INITIALIZING...<span className="boot-cursor">█</span>
          </div>
          <div className={`boot-subtitle${bootSubVisible ? ' visible' : ''}`}>
            GATEKEEPER-7 ONLINE
          </div>
        </div>
      )}

      {/* Verdict screen */}
      {gamePhase === 'verdict' && verdictData && (
        <VerdictScreen
          verdict={verdictData.verdict}
          reasoning={verdictData.reasoning}
          onRestart={handleRestart}
        />
      )}

      {/* Main game */}
      <div
        className={`main-container${redAlertActive ? ' red-alert' : ''}${isPulsing ? ' screen-pulse' : ''}`}
        style={{ opacity: flickerOpacity }}
      >
        {/* Integrity scan bar */}
        <div className="integrity-bar-track">
          <div
            className="integrity-bar-fill"
            style={{
              width: `${(exchangeCount / 10) * 100}%`,
              background: getBarColor(exchangeCount),
            }}
          />
        </div>

        {/* Header */}
        <div className="header">
          <div className="header-left">
            <div className="header-title-row">
              <div className="pulse-dot" />
              <div className="header-title">{displayTitle}</div>
            </div>
            <div className="header-session">SESSION // {sessionId}</div>
          </div>
          <div className="audio-visualizer">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div key={n} className={`viz-bar${vizActive ? ' active' : ''}`} />
            ))}
          </div>
        </div>

        {/* Message thread */}
        <div className="message-thread" ref={containerRef}>
          {renderMessages()}
        </div>

        {/* Exchange counter */}
        <div className="exchange-counter" style={{ color: getCounterColor(exchangeCount) }}>
          EXCHANGE {exchangeCount} / 10
        </div>

        {/* Input bar */}
        <div className="input-bar">
          <div className="input-wrapper">
            <input
              className="input-field"
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={isInputDisabled}
              placeholder={exchangeCount >= 10 ? 'FINAL ANALYSIS IN PROGRESS...' : 'TYPE YOUR RESPONSE AND PRESS ENTER'}
              autoFocus
            />
          </div>
          <button
            className="submit-btn"
            onClick={handleSubmit}
            disabled={isInputDisabled}
          >
            TRANSMIT
          </button>
        </div>
      </div>

      {/* Demo skip */}
      <button className="demo-skip" onClick={handleDemoSkip}>[SKIP]</button>
    </>
  );
}

// ============================================================
// VERDICT SCREEN COMPONENT
// ============================================================
function VerdictScreen({ verdict, reasoning, onRestart }) {
  const [displayVerdict, setDisplayVerdict] = useState('');
  const [showReasoning, setShowReasoning] = useState(false);
  const [reasoningText, setReasoningText] = useState('');
  const [reasoningIndex, setReasoningIndex] = useState(0);

  const verdictStr = verdict === 'human' ? 'HUMAN VERIFIED' : 'AI DETECTED';

  // Glitch-in animation for verdict text
  useEffect(() => {
    const frames = randomInt(5, 8);
    let frame = 0;
    const interval = setInterval(() => {
      const scrambled = Array.from({ length: verdictStr.length }, (_, i) => {
        if (Math.random() > 0.4) return GLITCH_CHARS[Math.floor(Math.random() * GLITCH_CHARS.length)];
        return verdictStr[i];
      }).join('');
      setDisplayVerdict(scrambled);
      frame++;
      if (frame >= frames) {
        clearInterval(interval);
        setDisplayVerdict(verdictStr);
        setTimeout(() => {
          setShowReasoning(true);
          setReasoningText(reasoning);
        }, 400);
      }
    }, randomInt(60, 80));
    return () => clearInterval(interval);
  }, [verdictStr, reasoning]);

  // Typewriter for reasoning
  useEffect(() => {
    if (!showReasoning || !reasoningText) return;
    let idx = 0;
    const interval = setInterval(() => {
      idx++;
      setReasoningIndex(idx);
      if (idx >= reasoningText.length) clearInterval(interval);
    }, 25);
    return () => clearInterval(interval);
  }, [showReasoning, reasoningText]);

  return (
    <div className="verdict-screen">
      <div className="verdict-label">FINAL ANALYSIS COMPLETE</div>

      <div className={`verdict-text ${verdict}`}>{displayVerdict}</div>

      <div className={`verdict-subtitle ${verdict}`}>
        {verdict === 'human' ? 'ACCESS GRANTED — IDENTITY CONFIRMED' : 'DECEPTION PROTOCOL ACTIVATED'}
      </div>

      <hr className="verdict-rule" />

      <div className="verdict-reasoning">
        {showReasoning ? reasoningText.slice(0, reasoningIndex) : ''}
        {showReasoning && reasoningIndex < reasoningText.length && (
          <span className="typing-cursor">█</span>
        )}
      </div>

      <button className="restart-btn" onClick={onRestart}>
        RESTART PROTOCOL
      </button>
    </div>
  );
}
