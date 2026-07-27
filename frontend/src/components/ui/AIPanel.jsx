import React, { useState, useRef, useEffect } from 'react';
import useUIStore from '../../store/uiStore';
import useSimulationStore from '../../store/simulationStore';
import { apiFetch } from '../../services/apiClient';
import { fetchAIScientistRecommendation } from '../../services/aiScientistAPI';

export default function AIPanel() {
  const { panels, closePanel } = useUIStore();
  const { params, physics } = useSimulationStore();
  
  const [messages, setMessages] = useState([
    { role: 'model', content: "Greetings. I am AETHER's AI Scientist. How may I assist you with this simulation?" }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);

  // Auto-scroll to bottom of chat
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  if (!panels.ai) return null;

  const handleSend = async (e) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const userMessage = input.trim();
    setInput('');
    setMessages(prev => [...prev, { role: 'user', content: userMessage }]);
    setLoading(true);

    const context = {
      mass_solar: params.mass,
      spin: params.spin || 0,
      bh_type: params.blackHoleType,
      observer_rs: params.observerDistance || 50,
      rs_km: physics.schwarzschildRadiusKm,
      time_dilation: physics.timeDilationFactor,
      redshift_z: physics.redshift,
    };

    try {
      // Use the existing chat endpoint for conversational AI Scientist
      const data = await apiFetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: userMessage, context })
      });
      
      setMessages(prev => [...prev, { role: 'model', content: data.response || 'No response.' }]);
    } catch (err) {
      setMessages(prev => [...prev, { role: 'model', content: 'Connection to AI core failed.' }]);
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateExperiment = async () => {
    if (loading) return;
    setLoading(true);

    const context = {
      mass_solar: params.mass,
      spin: params.spin || 0,
      bh_type: params.blackHoleType,
      observer_rs: params.observerDistance || 50,
      rs_km: physics.schwarzschildRadiusKm,
      time_dilation: physics.timeDilationFactor,
      redshift_z: physics.redshift,
    };

    try {
      setMessages(prev => [...prev, { role: 'user', content: 'Generate an experiment idea for this configuration.' }]);
      const data = await fetchAIScientistRecommendation(context);
      setMessages(prev => [...prev, { role: 'model', content: data.recommendation || 'No experiment generated.' }]);
    } catch (err) {
      setMessages(prev => [...prev, { role: 'model', content: 'Failed to generate experiment.' }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <aside 
      className="panel animate-slide-in-right"
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        borderLeft: '1px solid var(--glass-border)',
        borderRight: '1px solid var(--glass-border)',
        background: 'rgba(3, 3, 14, 0.88)',
        zIndex: 10
      }}
      aria-label="AI Scientist Panel"
    >
      {/* Header */}
      <div className="dashboard-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ fontSize: 16 }}>✨</span>
          <span className="section-label" style={{ marginBottom: 0 }}>AI Scientist</span>
        </div>
        <button 
          className="btn btn-ghost btn-icon" 
          onClick={() => closePanel('ai')}
          aria-label="Close AI Panel"
        >
          ✕
        </button>
      </div>

      {/* Toolbar */}
      <div style={{ padding: 'var(--space-2) var(--space-3)', borderBottom: '1px solid var(--glass-border)', background: 'rgba(0, 180, 216, 0.05)' }}>
        <button 
          className="btn btn-ghost" 
          style={{ width: '100%', justifyContent: 'center', fontSize: 'var(--text-xs)' }}
          onClick={handleGenerateExperiment}
          disabled={loading}
        >
          🧪 Generate Experiment
        </button>
      </div>

      {/* Chat Messages */}
      <div 
        className="sidebar-content" 
        style={{ 
          flex: 1, 
          overflowY: 'auto', 
          padding: 'var(--space-3)',
          display: 'flex',
          flexDirection: 'column',
          gap: 'var(--space-3)'
        }}
      >
        {messages.map((msg, idx) => (
          <div 
            key={idx} 
            style={{
              alignSelf: msg.role === 'user' ? 'flex-end' : 'flex-start',
              background: msg.role === 'user' ? 'rgba(0, 180, 216, 0.15)' : 'rgba(255, 180, 0, 0.08)',
              border: `1px solid ${msg.role === 'user' ? 'rgba(0, 180, 216, 0.3)' : 'rgba(255, 180, 0, 0.2)'}`,
              padding: 'var(--space-2) var(--space-3)',
              borderRadius: 'var(--radius-md)',
              maxWidth: '85%',
              color: 'var(--text-primary)',
              fontSize: 'var(--text-sm)',
              lineHeight: 1.5,
              whiteSpace: 'pre-wrap'
            }}
          >
            {msg.content}
          </div>
        ))}
        {loading && (
          <div style={{ alignSelf: 'flex-start', fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>
            AI is thinking...
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Form */}
      <form 
        onSubmit={handleSend} 
        style={{ 
          padding: 'var(--space-3)', 
          borderTop: '1px solid var(--glass-border)',
          background: 'rgba(0, 4, 12, 0.6)',
          display: 'flex',
          gap: 'var(--space-2)'
        }}
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask the AI Scientist..."
          style={{
            flex: 1,
            background: 'rgba(0, 0, 0, 0.4)',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            borderRadius: 'var(--radius-sm)',
            padding: 'var(--space-2)',
            color: 'var(--text-primary)',
            outline: 'none',
            fontSize: 'var(--text-sm)'
          }}
          disabled={loading}
        />
        <button 
          type="submit" 
          className="btn btn-primary" 
          disabled={!input.trim() || loading}
          style={{ padding: '0 var(--space-3)' }}
        >
          Send
        </button>
      </form>
    </aside>
  );
}
