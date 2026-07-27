// ═══════════════════════════════════════════════════════════════════
// AETHER — Web Speech API Engine
// Wraps browser SpeechRecognition for voice commands
// ═══════════════════════════════════════════════════════════════════

const SpeechRecognition = typeof window !== 'undefined'
  ? (window.SpeechRecognition || window.webkitSpeechRecognition)
  : null;

/**
 * Create a continuous speech recognition engine
 * @param {function} onResult - called with transcript string
 * @param {function} onStateChange - called with 'listening'|'idle'|'error'
 * @returns {object} engine { start, stop, isSupported }
 */
export function createSpeechEngine(onResult, onStateChange) {
  if (!SpeechRecognition) {
    return {
      start: () => onStateChange('error'),
      stop: () => {},
      isSupported: false,
    };
  }

  const recognition = new SpeechRecognition();
  recognition.continuous = false;
  recognition.interimResults = false;
  recognition.lang = 'en-US';
  recognition.maxAlternatives = 1;

  let active = false;

  recognition.onstart = () => {
    active = true;
    onStateChange('listening');
  };

  recognition.onresult = (event) => {
    const transcript = event.results[0][0].transcript.toLowerCase().trim();
    onResult(transcript);
  };

  recognition.onerror = (event) => {
    // 'no-speech' and 'aborted' are expected, not errors
    if (event.error !== 'no-speech' && event.error !== 'aborted') {
      onStateChange('error');
    }
    active = false;
    onStateChange('idle');
  };

  recognition.onend = () => {
    active = false;
    onStateChange('idle');
  };

  return {
    start: () => {
      if (!active) {
        try {
          recognition.start();
        } catch {
          // Already started — ignore
        }
      }
    },
    stop: () => {
      if (active) {
        recognition.abort();
      }
      active = false;
      onStateChange('idle');
    },
    isSupported: true,
  };
}
