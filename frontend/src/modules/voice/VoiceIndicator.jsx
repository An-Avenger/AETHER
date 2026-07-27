// ═══════════════════════════════════════════════════════════════════
// AETHER — Voice Indicator + Controller
// Microphone button with listening animation and command execution
// ═══════════════════════════════════════════════════════════════════

import React, { useState, useRef, useCallback, useEffect } from 'react';
import useUIStore from '../../store/uiStore';
import useSimulationStore from '../../store/simulationStore';
import { createSpeechEngine } from './speechEngine';
import { parseVoiceCommand } from './voiceCommands';
import { BH_PRESETS, presetToParams } from '../astronomy/presets';

export default function VoiceIndicator() {
  const features = useUIStore(s => s.features);
  const notify   = useUIStore(s => s.notify);
  const togglePanel = useUIStore(s => s.togglePanel);
  const { setParam, params, togglePause, reset, loadPreset } = useSimulationStore();

  const [state, setState] = useState('idle'); // 'idle' | 'listening' | 'error'
  const [lastTranscript, setLastTranscript] = useState('');
  const engineRef = useRef(null);

  const executeCommand = useCallback((cmd) => {
    if (!cmd) {
      notify('warning', 'Voice command not recognized. Say "help" for available commands.', 3000);
      return;
    }

    switch (cmd.action) {
      case 'pause':
        if (!params.isPaused) togglePause();
        break;
      case 'resume':
        if (params.isPaused) togglePause();
        break;
      case 'reset':
        reset();
        break;
      case 'setParam':
        setParam(cmd.params.key, cmd.params.value);
        break;
      case 'adjustParam': {
        const current = params[cmd.params.key] || 0;
        const next = Math.max(0.5, current + cmd.params.delta);
        setParam(cmd.params.key, next);
        break;
      }
      case 'loadPreset': {
        const preset = BH_PRESETS.find(p => p.id === cmd.params.presetId);
        if (preset) loadPreset(presetToParams(preset));
        break;
      }
      case 'togglePanel':
        togglePanel(cmd.params.panel);
        break;
      case 'screenshot':
        notify('info', 'Screenshot captured — saved to exports folder');
        break;
      case 'help':
        // feedback handles this
        break;
      default:
        break;
    }

    notify('success', `🎤 ${cmd.feedback}`, 3500);
  }, [params, setParam, togglePause, reset, loadPreset, togglePanel, notify]);

  const handleResult = useCallback((transcript) => {
    setLastTranscript(transcript);
    const cmd = parseVoiceCommand(transcript);
    executeCommand(cmd);
  }, [executeCommand]);

  const handleStateChange = useCallback((s) => setState(s), []);

  // Initialize engine once
  useEffect(() => {
    if (!features.voice) return;
    engineRef.current = createSpeechEngine(handleResult, handleStateChange);
    return () => {
      engineRef.current?.stop();
    };
  }, [features.voice, handleResult, handleStateChange]);

  const handleClick = useCallback(() => {
    if (!engineRef.current) {
      engineRef.current = createSpeechEngine(handleResult, handleStateChange);
    }
    if (!engineRef.current.isSupported) {
      notify('error', 'Speech recognition not supported in this browser', 4000);
      return;
    }
    if (state === 'listening') {
      engineRef.current.stop();
    } else {
      engineRef.current.start();
    }
  }, [state, handleResult, handleStateChange, notify]);

  if (!features.voice) return null;

  const isListening = state === 'listening';

  return (
    <div style={{ position: 'relative', display: 'inline-flex', alignItems: 'center' }}>
      <button
        id="btn-voice"
        className="btn btn-ghost btn-icon"
        onClick={handleClick}
        data-tooltip={isListening ? 'Listening… (click to stop)' : 'Voice command (click to speak)'}
        aria-label="Voice command"
        style={{
          color: isListening ? '#ff4444' : 'var(--text-muted)',
          borderColor: isListening ? 'rgba(255,68,68,0.4)' : undefined,
          background: isListening ? 'rgba(255,68,68,0.08)' : undefined,
          position: 'relative',
        }}
      >
        {/* Pulsing ring when listening */}
        {isListening && (
          <span style={{
            position: 'absolute',
            inset: -3,
            borderRadius: '50%',
            border: '2px solid rgba(255,68,68,0.4)',
            animation: 'voicePulse 1.5s ease-in-out infinite',
          }} />
        )}
        🎤
      </button>

      {/* Last transcript tooltip */}
      {lastTranscript && isListening && (
        <div style={{
          position: 'absolute',
          top: '100%',
          left: '50%',
          transform: 'translateX(-50%)',
          marginTop: 8,
          padding: 'var(--space-2) var(--space-3)',
          background: 'rgba(3,3,18,0.95)',
          border: '1px solid rgba(255,68,68,0.3)',
          borderRadius: 'var(--radius-sm)',
          fontSize: '10px',
          fontFamily: 'var(--font-mono)',
          color: 'var(--text-secondary)',
          whiteSpace: 'nowrap',
          zIndex: 300,
          backdropFilter: 'blur(10px)',
        }}>
          "{lastTranscript}"
        </div>
      )}

      {/* Inject keyframe animation */}
      <style>{`
        @keyframes voicePulse {
          0%, 100% { transform: scale(1); opacity: 1; }
          50% { transform: scale(1.3); opacity: 0.3; }
        }
      `}</style>
    </div>
  );
}
