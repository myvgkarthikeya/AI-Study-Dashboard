/**
 * Pomodoro Module - Manages the timer state, Web Audio API chime, and ambient audio
 */

import { saveState, loadState } from './storage.js';

let state = loadState();

export const TIMER_MODES = {
  FOCUS: 'focus',
  SHORT_BREAK: 'shortBreak',
  LONG_BREAK: 'longBreak'
};

export const timerState = {
  mode: TIMER_MODES.FOCUS,
  isRunning: false,
  timeLeft: state.pomodoroSettings.focusDuration * 60,
  completedSessions: 0,
  timerInterval: null
};

// Callbacks
let tickCallback = null;
let completeCallback = null;

// Audio Context and Nodes (Lazy loaded on first user interaction)
let audioCtx = null;
let ambientNodes = {
  source: null,
  gain: null,
  rainInterval: null
};
let isMuted = false;
let ambientVolume = 0.5;
let currentAmbientType = null; // 'rain' | 'whiteNoise' | 'lofi' | null

// HTML Audio for Lofi
let lofiAudio = null;
const LOFI_URL = 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3'; // relaxing chill instrumental track

function initAudioContext() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
}

/**
 * Initializes the Pomodoro timer callbacks
 * @param {Function} onTick - Called every second with current state
 * @param {Function} onComplete - Called when timer reaches 0
 */
export function initPomodoro(onTick, onComplete) {
  tickCallback = onTick;
  completeCallback = onComplete;
  
  // Set default duration based on current mode
  const settings = state.pomodoroSettings;
  timerState.timeLeft = getDurationForMode(timerState.mode) * 60;
  
  if (tickCallback) tickCallback(timerState);
}

/**
 * Returns the duration in minutes for a given mode
 */
function getDurationForMode(mode) {
  state = loadState(); // Reload to get fresh settings
  const settings = state.pomodoroSettings;
  switch (mode) {
    case TIMER_MODES.FOCUS:
      return settings.focusDuration;
    case TIMER_MODES.SHORT_BREAK:
      return settings.shortBreakDuration;
    case TIMER_MODES.LONG_BREAK:
      return settings.longBreakDuration;
    default:
      return 25;
  }
}

/**
 * Starts the Pomodoro timer
 */
export function startTimer() {
  if (timerState.isRunning) return;
  
  initAudioContext();
  timerState.isRunning = true;
  
  // Resume ambient sound if one was active
  if (currentAmbientType) {
    playAmbient(currentAmbientType);
  }
  
  timerState.timerInterval = setInterval(() => {
    timerState.timeLeft--;
    
    if (timerState.timeLeft <= 0) {
      clearInterval(timerState.timerInterval);
      timerState.isRunning = false;
      timerState.timerInterval = null;
      
      handleTimerCompletion();
    } else {
      if (tickCallback) tickCallback(timerState);
    }
  }, 1000);
  
  if (tickCallback) tickCallback(timerState);
}

/**
 * Pauses the Pomodoro timer
 */
export function pauseTimer() {
  if (!timerState.isRunning) return;
  
  clearInterval(timerState.timerInterval);
  timerState.isRunning = false;
  timerState.timerInterval = null;
  
  // Pause ambient audio if playing
  pauseAmbientNodesOnly();
  
  if (tickCallback) tickCallback(timerState);
}

/**
 * Resets the Pomodoro timer
 */
export function resetTimer() {
  clearInterval(timerState.timerInterval);
  timerState.isRunning = false;
  timerState.timerInterval = null;
  timerState.timeLeft = getDurationForMode(timerState.mode) * 60;
  
  // Pause ambient audio
  pauseAmbientNodesOnly();
  
  if (tickCallback) tickCallback(timerState);
}

/**
 * Switches the active mode of the Pomodoro timer
 */
export function setTimerMode(mode) {
  clearInterval(timerState.timerInterval);
  timerState.isRunning = false;
  timerState.timerInterval = null;
  timerState.mode = mode;
  timerState.timeLeft = getDurationForMode(mode) * 60;
  
  // Pause ambient
  pauseAmbientNodesOnly();
  
  if (tickCallback) tickCallback(timerState);
}

/**
 * Handles action on timer finishing
 */
function handleTimerCompletion() {
  const isFocus = timerState.mode === TIMER_MODES.FOCUS;
  
  if (isFocus) {
    timerState.completedSessions++;
    // Add stats logic
    state = loadState();
    state.stats.totalFocusTime += state.pomodoroSettings.focusDuration;
    
    // Check/update daily streak
    const todayStr = new Date().toISOString().split('T')[0];
    if (state.stats.lastFocusDate !== todayStr) {
      // If it was yesterday, increment streak. Otherwise reset if it's been more than a day
      if (state.stats.lastFocusDate) {
        const lastDate = new Date(state.stats.lastFocusDate);
        const diffTime = Math.abs(new Date(todayStr) - lastDate);
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        if (diffDays === 1) {
          state.stats.streak++;
        } else if (diffDays > 1) {
          state.stats.streak = 1;
        }
      } else {
        state.stats.streak = 1;
      }
      state.stats.lastFocusDate = todayStr;
    }
    saveState(state);
  }
  
  // Play chime
  playChime();
  
  // Trigger callback to update main state
  if (completeCallback) {
    completeCallback(timerState);
  }
  
  // Transition modes
  if (isFocus) {
    if (timerState.completedSessions % 4 === 0) {
      setTimerMode(TIMER_MODES.LONG_BREAK);
    } else {
      setTimerMode(TIMER_MODES.SHORT_BREAK);
    }
  } else {
    setTimerMode(TIMER_MODES.FOCUS);
  }
  
  // Auto-start next session if setting is true
  if (state.pomodoroSettings.autoStart) {
    setTimeout(() => {
      startTimer();
    }, 1500); // 1.5s delay to let chime play
  }
}

/**
 * Synthesizes a beautiful soft chime bell sound using Web Audio API
 */
export function playChime() {
  try {
    initAudioContext();
    if (isMuted) return;
    
    const now = audioCtx.currentTime;
    const freqs = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6 major chord
    
    freqs.forEach((f, idx) => {
      const osc = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();
      
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now);
      
      // Fundamental is louder, higher partials are softer
      const volume = idx === 0 ? 0.35 : 0.15;
      gainNode.gain.setValueAtTime(0, now);
      gainNode.gain.linearRampToValueAtTime(volume, now + 0.05); // Attack
      
      // Exponential decay envelope
      const decayDuration = idx === 0 ? 2.5 : 1.5;
      gainNode.gain.exponentialRampToValueAtTime(0.0001, now + decayDuration);
      
      osc.connect(gainNode);
      gainNode.connect(audioCtx.destination);
      
      osc.start(now);
      osc.stop(now + decayDuration + 0.1);
    });
  } catch (error) {
    console.error('Error playing chime:', error);
  }
}

/**
 * Synthesizes Brownian noise (warm focus noise, resembling heavy rain/waterfall)
 */
function createBrownianNoiseNode() {
  const bufferSize = audioCtx.sampleRate * 2; // 2 seconds
  const noiseBuffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
  const output = noiseBuffer.getChannelData(0);
  
  let lastOut = 0.0;
  for (let i = 0; i < bufferSize; i++) {
    const white = Math.random() * 2 - 1;
    // Low pass filter white noise to make brownian noise
    output[i] = (lastOut + (0.02 * white)) / 1.02;
    lastOut = output[i];
    output[i] *= 3.5; // Gain compensation
  }
  
  const source = audioCtx.createBufferSource();
  source.buffer = noiseBuffer;
  source.loop = true;
  return source;
}

/**
 * Synthesizes a rain generator using Brownian noise + occasional droplet splats
 */
function playRainSynth(gainNode) {
  // Generate background rumbling
  const rumblingSource = createBrownianNoiseNode();
  
  // Bandpass filter to make it sound more like rain outside a window
  const filter = audioCtx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 400; // mid-low frequencies
  filter.Q.value = 0.5;
  
  rumblingSource.connect(filter);
  filter.connect(gainNode);
  rumblingSource.start();
  
  // Save source for cleanup
  ambientNodes.source = {
    stop: () => {
      rumblingSource.stop();
      if (ambientNodes.rainInterval) {
        clearInterval(ambientNodes.rainInterval);
        ambientNodes.rainInterval = null;
      }
    }
  };
  
  // Periodically generate delicate water drop sounds in the Web Audio context
  ambientNodes.rainInterval = setInterval(() => {
    if (!audioCtx || isMuted || audioCtx.state === 'suspended' || currentAmbientType !== 'rain') return;
    
    // Randomize drops
    const dropsCount = Math.floor(Math.random() * 3) + 1;
    const now = audioCtx.currentTime;
    
    for (let i = 0; i < dropsCount; i++) {
      const scheduledTime = now + Math.random() * 0.5;
      
      const osc = audioCtx.createOscillator();
      const dropGain = audioCtx.createGain();
      
      // High frequency bandpass for drops
      const dropFilter = audioCtx.createBiquadFilter();
      dropFilter.type = 'bandpass';
      dropFilter.frequency.setValueAtTime(1000 + Math.random() * 2000, scheduledTime);
      dropFilter.Q.value = 2.0;
      
      // Brief click/pop envelope
      dropGain.gain.setValueAtTime(0, scheduledTime);
      dropGain.gain.linearRampToValueAtTime(0.015 * ambientVolume, scheduledTime + 0.01);
      dropGain.gain.exponentialRampToValueAtTime(0.00001, scheduledTime + 0.15);
      
      // Use noise or high freq sine
      osc.type = 'sine';
      osc.frequency.setValueAtTime(800 + Math.random() * 400, scheduledTime);
      
      osc.connect(dropGain);
      dropGain.connect(dropFilter);
      dropFilter.connect(audioCtx.destination);
      
      osc.start(scheduledTime);
      osc.stop(scheduledTime + 0.2);
    }
  }, 400);
}

/**
 * Play ambient noise of a specific type ('rain' | 'whiteNoise' | 'lofi')
 */
export function playAmbient(type) {
  initAudioContext();
  stopAmbient();
  
  currentAmbientType = type;
  if (isMuted) return;
  
  // Set up Gain Node for Volume control
  ambientNodes.gain = audioCtx.createGain();
  ambientNodes.gain.gain.setValueAtTime(ambientVolume, audioCtx.currentTime);
  ambientNodes.gain.connect(audioCtx.destination);
  
  if (type === 'whiteNoise') {
    const sourceNode = createBrownianNoiseNode();
    
    // Add a lowpass filter to make it a pleasant low-frequency brownian rumble
    const filter = audioCtx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 600;
    
    sourceNode.connect(filter);
    filter.connect(ambientNodes.gain);
    sourceNode.start();
    
    ambientNodes.source = sourceNode;
  } else if (type === 'rain') {
    playRainSynth(ambientNodes.gain);
  } else if (type === 'lofi') {
    if (!lofiAudio) {
      lofiAudio = new Audio(LOFI_URL);
      lofiAudio.loop = true;
      lofiAudio.crossOrigin = "anonymous";
    }
    
    lofiAudio.volume = ambientVolume;
    lofiAudio.play().catch(e => console.warn('Lofi Audio failed to play:', e));
    
    ambientNodes.source = {
      stop: () => {
        if (lofiAudio) {
          lofiAudio.pause();
        }
      }
    };
  }
}

/**
 * Stops any active ambient sound completely
 */
export function stopAmbient() {
  if (ambientNodes.source) {
    try {
      ambientNodes.source.stop();
    } catch (e) {
      // Already stopped
    }
    ambientNodes.source = null;
  }
  if (ambientNodes.rainInterval) {
    clearInterval(ambientNodes.rainInterval);
    ambientNodes.rainInterval = null;
  }
  if (lofiAudio) {
    lofiAudio.pause();
  }
  currentAmbientType = null;
}

/**
 * Pauses the nodes (used during Pomodoro pauses) without clearing current type
 */
function pauseAmbientNodesOnly() {
  if (ambientNodes.source) {
    try {
      ambientNodes.source.stop();
    } catch (e) {}
    ambientNodes.source = null;
  }
  if (ambientNodes.rainInterval) {
    clearInterval(ambientNodes.rainInterval);
    ambientNodes.rainInterval = null;
  }
  if (lofiAudio) {
    lofiAudio.pause();
  }
}

/**
 * Sets ambient sound volume
 * @param {Number} val - Volume between 0 and 1
 */
export function setAmbientVolume(val) {
  ambientVolume = parseFloat(val);
  if (ambientNodes.gain) {
    ambientNodes.gain.gain.setValueAtTime(ambientVolume, audioCtx.currentTime);
  }
  if (lofiAudio) {
    lofiAudio.volume = ambientVolume;
  }
}

/**
 * Toggles the global sound mute state
 */
export function toggleMute() {
  isMuted = !isMuted;
  
  if (isMuted) {
    pauseAmbientNodesOnly();
  } else if (currentAmbientType) {
    playAmbient(currentAmbientType);
  }
  
  return isMuted;
}

/**
 * Get current ambient sound status
 */
export function getAmbientStatus() {
  return {
    isMuted,
    ambientVolume,
    currentAmbientType
  };
}
