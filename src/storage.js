/**
 * Storage Module - Handles all localStorage operations
 */

const STORAGE_KEY = 'ai_study_dashboard_state';

const DEFAULT_STATE = {
  username: 'Karthikeya',
  theme: 'dark',
  tasks: [
    { id: '1', title: 'Review Chapter 3 of AI & ML models', completed: false, priority: 'high', createdAt: new Date(Date.now() - 3600000 * 2).toISOString() },
    { id: '2', title: 'Complete Mathematics assignment', completed: true, priority: 'medium', createdAt: new Date(Date.now() - 3600000 * 24).toISOString() },
    { id: '3', title: 'Prepare study notes for Physics exam', completed: false, priority: 'low', createdAt: new Date().toISOString() }
  ],
  notes: [
    { id: '1', title: 'Active Recall Method', content: '1. Read material once.\n2. Write down questions based on what was read.\n3. Close books and answer the questions.\n4. Review wrong answers.', color: 'purple', createdAt: new Date().toISOString() },
    { id: '2', title: 'Neural Networks Basics', content: '- Feedforward vs Recurrent\n- Activation functions: ReLU, Sigmoid, Tanh\n- Backpropagation uses Gradient Descent and Chain Rule.', color: 'blue', createdAt: new Date().toISOString() }
  ],
  pomodoroSettings: {
    focusDuration: 25,
    shortBreakDuration: 5,
    longBreakDuration: 15,
    autoStart: false,
    soundSelection: 'bell'
  },
  stats: {
    completedTasksCount: 1,
    totalFocusTime: 0, // in minutes
    streak: 0,
    lastFocusDate: null
  }
};

/**
 * Load the state from localStorage or initialize with defaults
 * @returns {Object} Application state
 */
export function loadState() {
  try {
    const serializedState = localStorage.getItem(STORAGE_KEY);
    if (serializedState === null) {
      saveState(DEFAULT_STATE);
      return JSON.parse(JSON.stringify(DEFAULT_STATE));
    }
    const state = JSON.parse(serializedState);
    
    // Ensure all required top-level keys exist (for backward compatibility if we change schema)
    return { ...DEFAULT_STATE, ...state };
  } catch (err) {
    console.error('Error loading state from localStorage:', err);
    return JSON.parse(JSON.stringify(DEFAULT_STATE));
  }
}

/**
 * Save the state to localStorage
 * @param {Object} state - The full application state
 */
export function saveState(state) {
  try {
    const serializedState = JSON.stringify(state);
    localStorage.setItem(STORAGE_KEY, serializedState);
  } catch (err) {
    console.error('Error saving state to localStorage:', err);
  }
}
