// ═══════════════════════════════════════════════════════════════════
// AETHER — AI Scientific Assistant Chat Panel
// Powered by Google Gemini Pro (via AETHER Backend)
//
// Features:
//  - Floating chat panel with glassmorphism design
//  - Context-aware: sends current simulation params with every message
//  - Multi-turn conversation history
//  - Typewriter streaming effect
//  - Metric explain shortcut
//  - Keyboard shortcut: Ctrl+Shift+A to toggle
// ═══════════════════════════════════════════════════════════════════

import React, { useState, useRef, useEffect, useCallback } from 'react';
import useSimulationStore from '../../store/simulationStore';
import useUIStore from '../../store/uiStore';
import { apiFetch } from '../../services/apiClient';


// ── Typing animation for AI responses ────────────────────────────
function TypingText({ text, speed = 8 }) {
  const [displayed, setDisplayed] = useState('');
  const [done, setDone] = useState(false);

  useEffect(() => {
    setDisplayed('');
    setDone(false);
    if (!text) return;

    let i = 0;
    const timer = setInterval(() => {
      i++;
      setDisplayed(text.slice(0, i));
      if (i >= text.length) {
        clearInterval(timer);
        setDone(true);
      }
    }, speed);
    return () => clearInterval(timer);
  }, [text, speed]);

  return (
    <span>
      {displayed}
      {!done && <span style={{ animation: 'blink 1s step-end infinite' }}>▌</span>}
    </span>
  );
}

// ── Message Bubble ────────────────────────────────────────────────
function MessageBubble({ msg, isLatest }) {
  const isUser = msg.role === 'user';
  return (
    <div style={{
      display: 'flex',
      flexDirection: isUser ? 'row-reverse' : 'row',
      alignItems: 'flex-start',
      gap: 8,
      marginBottom: 12,
      animation: 'fadeSlideUp 0.3s ease',
    }}>
      {/* Avatar */}
      <div style={{
        width: 28, height: 28, borderRadius: '50%', flexShrink: 0,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: 13,
        background: isUser
          ? 'linear-gradient(135deg, var(--color-primary-500), var(--color-purple-500))'
          : 'linear-gradient(135deg, hsl(40,90%,45%), hsl(20,90%,50%))',
        boxShadow: isUser
          ? '0 0 10px rgba(0,180,216,0.4)'
          : '0 0 10px rgba(255,140,0,0.4)',
      }}>
        {isUser ? '👤' : '🌌'}
      </div>

      {/* Bubble */}
      <div style={{
        maxWidth: '80%',
        padding: '10px 14px',
        borderRadius: isUser ? '16px 4px 16px 16px' : '4px 16px 16px 16px',
        background: isUser
          ? 'linear-gradient(135deg, rgba(0,180,216,0.18), rgba(100,50,200,0.12))'
          : 'rgba(255,255,255,0.05)',
        border: `1px solid ${isUser ? 'rgba(0,180,216,0.3)' : 'rgba(255,255,255,0.1)'}`,
        fontSize: 12.5,
        lineHeight: 1.6,
        color: 'var(--text-primary)',
        fontFamily: 'var(--font-sans)',
        whiteSpace: 'pre-wrap',
        wordBreak: 'break-word',
      }}>
        {isUser ? msg.content : (
          isLatest ? <TypingText text={msg.content} speed={6} /> : msg.content
        )}
      </div>
    </div>
  );
}

// ── Thinking indicator ────────────────────────────────────────────
function ThinkingDots() {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
      <div style={{
        width: 28, height: 28, borderRadius: '50%', flexShrink: 0,
        display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13,
        background: 'linear-gradient(135deg, hsl(40,90%,45%), hsl(20,90%,50%))',
      }}>🌌</div>
      <div style={{
        padding: '8px 14px',
        background: 'rgba(255,255,255,0.05)',
        border: '1px solid rgba(255,255,255,0.1)',
        borderRadius: '4px 16px 16px 16px',
        display: 'flex', gap: 5, alignItems: 'center',
      }}>
        {[0, 1, 2].map(i => (
          <div key={i} style={{
            width: 6, height: 6, borderRadius: '50%',
            background: 'var(--color-gold-400)',
            animation: `pulse-glow 1.2s ease-in-out ${i * 0.2}s infinite`,
            opacity: 0.8,
          }} />
        ))}
      </div>
    </div>
  );
}

// ── Suggested Prompts ─────────────────────────────────────────────
const SUGGESTED_PROMPTS = [
  "What is the photon sphere?",
  "Explain time dilation here",
  "How does frame dragging work?",
  "What is the PINN model?",
  "Describe Hawking radiation",
  "What happens at the ISCO?",
];

// ── Main AI Chat Panel ────────────────────────────────────────────
export default function AIChat({ onClose }) {
  const { physics, params } = useSimulationStore();
  const { notifications } = useUIStore();

  const [messages, setMessages] = useState([
    {
      role: 'model',
      content: "Welcome to AETHER's scientific assistant! 🌌\n\nI'm powered by Google Gemini and can explain any physics concept in the simulation — time dilation, gravitational lensing, Kerr spacetime, Hawking radiation, or the neural PINN model.\n\nWhat would you like to explore?",
    }
  ]);
  const [input, setInput]       = useState('');
  const [loading, setLoading]   = useState(false);
  const [aiMode, setAiMode]     = useState('checking…');
  const messagesEndRef           = useRef(null);
  const inputRef                 = useRef(null);

  // Scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  // Check AI status
  useEffect(() => {
    apiFetch('/api/ai/status')
      .then(d => setAiMode(d.available ? 'Gemini Pro' : 'Local KB'))
      .catch(() => setAiMode('offline'));
  }, []);

  // Build simulation context for backend
  const buildContext = useCallback(() => ({
    mass_solar:    params.mass,
    spin:          params.spin || 0,
    bh_type:       params.blackHoleType,
    observer_rs:   params.observerDistance || 50,
    rs_km:         physics.schwarzschildRadiusKm,
    time_dilation: physics.timeDilationFactor,
    redshift_z:    physics.redshift,
  }), [physics, params]);

  const sendMessage = useCallback(async (text) => {
    const msg = text || input.trim();
    if (!msg || loading) return;
    setInput('');

    // Add user message
    setMessages(prev => [...prev, { role: 'user', content: msg }]);
    setLoading(true);

    // Build history (last 10 turns, excluding welcome)
    const history = messages.slice(1).map(m => ({
      role:    m.role,
      content: m.content,
    }));

    try {
      const data = await apiFetch('/api/ai/chat', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: msg,
          context: buildContext(),
          history: history.slice(-10),
        }),
      });
      setMessages(prev => [...prev, { role: 'model', content: data.response }]);
    } catch (err) {
      setMessages(prev => [...prev, {
        role:    'model',
        content: 'Connection error — the backend may be offline. Start it with:\n`uvicorn app.main:app --reload --port 8000`',
      }]);
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  }, [input, loading, messages, buildContext]);

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const clearChat = () => {
    setMessages([{
      role: 'model',
      content: "Chat cleared. What would you like to explore? 🌌",
    }]);
  };

  return (
    <div style={{
      position: 'fixed',
      bottom: 24,
      right: 24,
      width: 380,
      height: 560,
      zIndex: 1000,
      display: 'flex',
      flexDirection: 'column',
      background: 'rgba(0, 4, 20, 0.92)',
      backdropFilter: 'blur(24px) saturate(1.4)',
      border: '1px solid rgba(0,180,216,0.25)',
      borderRadius: 16,
      boxShadow: '0 24px 80px rgba(0,0,0,0.7), 0 0 0 1px rgba(255,255,255,0.04), inset 0 1px 0 rgba(255,255,255,0.06)',
      overflow: 'hidden',
      animation: 'slideInFromRight 0.35s cubic-bezier(0.34,1.56,0.64,1)',
    }}>

      {/* Header */}
      <div style={{
        padding: '14px 16px 12px',
        background: 'rgba(0,180,216,0.06)',
        borderBottom: '1px solid rgba(0,180,216,0.15)',
        display: 'flex', alignItems: 'center', gap: 10,
        flexShrink: 0,
      }}>
        <div style={{
          width: 36, height: 36, borderRadius: 10,
          background: 'linear-gradient(135deg, hsl(40,90%,45%), hsl(20,90%,50%))',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 18, boxShadow: '0 0 16px rgba(255,140,0,0.4)',
        }}>🌌</div>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)', letterSpacing: '0.02em' }}>
            AETHER Assistant
          </div>
          <div style={{ fontSize: 10, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
            {aiMode} · GR Expert
          </div>
        </div>
        <div style={{ display: 'flex', gap: 6 }}>
          <button onClick={clearChat} title="Clear chat" style={{
            background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)',
            borderRadius: 6, width: 28, height: 28, cursor: 'pointer',
            color: 'var(--text-muted)', fontSize: 13, display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>🗑</button>
          <button onClick={onClose} title="Close" style={{
            background: 'rgba(255,80,80,0.12)', border: '1px solid rgba(255,80,80,0.2)',
            borderRadius: 6, width: 28, height: 28, cursor: 'pointer',
            color: 'var(--color-danger)', fontSize: 14, display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>✕</button>
        </div>
      </div>

      {/* Context badge */}
      <div style={{
        padding: '6px 14px',
        background: 'rgba(0,180,216,0.04)',
        borderBottom: '1px solid rgba(0,180,216,0.08)',
        fontSize: 10, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)',
        flexShrink: 0,
      }}>
        Context: {params.mass} M☉ {params.blackHoleType} ·{' '}
        r_s = {physics.schwarzschildRadiusKm?.toFixed(2)} km ·{' '}
        td = {physics.timeDilationFactor?.toFixed(4)}
      </div>

      {/* Messages */}
      <div style={{
        flex: 1, overflowY: 'auto', padding: '14px 12px 8px',
        scrollbarWidth: 'thin', scrollbarColor: 'rgba(0,180,216,0.2) transparent',
      }}>
        {messages.map((msg, i) => (
          <MessageBubble key={i} msg={msg} isLatest={i === messages.length - 1 && msg.role === 'model'} />
        ))}
        {loading && <ThinkingDots />}
        <div ref={messagesEndRef} />
      </div>

      {/* Suggested prompts (only when minimal messages) */}
      {messages.length <= 2 && !loading && (
        <div style={{
          padding: '0 12px 10px',
          display: 'flex', flexWrap: 'wrap', gap: 6,
          flexShrink: 0,
        }}>
          {SUGGESTED_PROMPTS.map(p => (
            <button key={p} onClick={() => sendMessage(p)} style={{
              background: 'rgba(0,180,216,0.08)',
              border: '1px solid rgba(0,180,216,0.2)',
              borderRadius: 20, padding: '4px 10px',
              fontSize: 10.5, color: 'var(--color-primary-300)',
              cursor: 'pointer', whiteSpace: 'nowrap',
              transition: 'all 0.2s',
              fontFamily: 'var(--font-sans)',
            }}>{p}</button>
          ))}
        </div>
      )}

      {/* Input area */}
      <div style={{
        padding: '10px 12px 14px',
        borderTop: '1px solid rgba(255,255,255,0.06)',
        display: 'flex', gap: 8, alignItems: 'flex-end',
        flexShrink: 0,
      }}>
        <textarea
          ref={inputRef}
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Ask about black hole physics…"
          rows={1}
          disabled={loading}
          style={{
            flex: 1,
            background: 'rgba(255,255,255,0.05)',
            border: '1px solid rgba(0,180,216,0.2)',
            borderRadius: 10,
            padding: '9px 12px',
            fontSize: 12.5,
            color: 'var(--text-primary)',
            fontFamily: 'var(--font-sans)',
            resize: 'none',
            outline: 'none',
            transition: 'border-color 0.2s',
            lineHeight: 1.5,
            minHeight: 36,
            maxHeight: 90,
          }}
          onFocus={e => e.target.style.borderColor = 'rgba(0,180,216,0.5)'}
          onBlur={e => e.target.style.borderColor = 'rgba(0,180,216,0.2)'}
        />
        <button
          onClick={() => sendMessage()}
          disabled={!input.trim() || loading}
          id="ai-chat-send-btn"
          style={{
            width: 36, height: 36, borderRadius: 10, border: 'none',
            background: input.trim() && !loading
              ? 'linear-gradient(135deg, var(--color-primary-500), var(--color-purple-500))'
              : 'rgba(255,255,255,0.05)',
            color: input.trim() && !loading ? 'white' : 'var(--text-muted)',
            cursor: input.trim() && !loading ? 'pointer' : 'not-allowed',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 16, transition: 'all 0.2s',
            flexShrink: 0,
            boxShadow: input.trim() && !loading ? '0 0 12px rgba(0,180,216,0.3)' : 'none',
          }}
        >
          {loading ? '⏳' : '➤'}
        </button>
      </div>
    </div>
  );
}
