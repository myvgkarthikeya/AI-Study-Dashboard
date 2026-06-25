/**
 * Main JavaScript Module - Coordinates views, navigation, states, and event bindings
 */

import { 
  createIcons, Menu, GraduationCap, LayoutDashboard, CheckSquare, 
  FileText, Settings, Clock, Zap, TrendingUp, Plus, RefreshCw, 
  RotateCcw, Play, Pause, SkipForward, Headphones, Volume2, 
  VolumeX, Volume, Search, User, Timer, AlertTriangle, Trash2, 
  Edit3, X
} from 'lucide';

import { loadState, saveState } from './storage.js';
import { getRandomQuote } from './quotes.js';
import { 
  initPomodoro, startTimer, pauseTimer, resetTimer, setTimerMode, 
  playChime, playAmbient, stopAmbient, setAmbientVolume, toggleMute, 
  getAmbientStatus, timerState, TIMER_MODES 
} from './pomodoro.js';
import { 
  addTask, editTask, toggleTaskComplete, deleteTask, getTasks, getTaskProgress 
} from './tasks.js';
import { 
  addNote, editNote, deleteNote, getNotes, NOTE_COLORS 
} from './notes.js';

// Application Global State
let appState = loadState();

// Active Note Modal ID tracking
let activeEditingNoteId = null;

// ================= DOM ELEMENT REFERENCES =================
const elements = {
  // Navigation & Menu
  menuToggle: document.getElementById('menu-toggle-btn'),
  sidebar: document.getElementById('sidebar-menu'),
  sidebarOverlay: document.getElementById('sidebar-overlay'),
  navLinks: document.querySelectorAll('.nav-link'),
  viewSections: document.querySelectorAll('.view-section'),
  goTasksLink: document.querySelector('[data-go-view="tasks"]'),
  
  // Sidebar stats
  sbFocusTime: document.getElementById('sb-focus-time'),
  sbTasksComplete: document.getElementById('sb-tasks-complete'),

  // Dashboard View
  welcomeMsg: document.getElementById('welcome-message'),
  streakCount: document.getElementById('streak-count'),
  statTasksComplete: document.getElementById('stat-tasks-complete'),
  statFocusTime: document.getElementById('stat-focus-time'),
  statPomodoroSessions: document.getElementById('stat-pomodoro-sessions'),
  statGoalProgress: document.getElementById('stat-goal-progress'),
  quickTaskTitle: document.getElementById('quick-task-title'),
  quickTaskPriority: document.getElementById('quick-task-priority'),
  quickTaskAddBtn: document.getElementById('quick-task-add-btn'),
  dashboardTasksList: document.getElementById('dashboard-tasks-list'),
  quoteText: document.getElementById('dashboard-quote-text'),
  quoteAuthor: document.getElementById('dashboard-quote-author'),
  quoteRefreshBtn: document.getElementById('quote-refresh-btn'),

  // Pomodoro timer panel
  timerModeTabs: document.querySelectorAll('.timer-mode-tab'),
  timerProgressCircle: document.getElementById('timer-progress-circle'),
  timerCountdown: document.getElementById('timer-countdown'),
  timerPhaseLabel: document.getElementById('timer-phase-label'),
  timerToggleBtn: document.getElementById('timer-toggle-btn'),
  timerPlayIcon: document.getElementById('timer-play-icon'),
  timerResetBtn: document.getElementById('timer-reset-btn'),
  timerSkipBtn: document.getElementById('timer-skip-btn'),
  pomodoroCard: document.querySelector('.pomodoro-card'),

  // Ambient sound panel
  ambientOptBtns: document.querySelectorAll('.ambient-opt-btn'),
  ambientMuteBtn: document.getElementById('ambient-mute-btn'),
  ambientMuteIcon: document.getElementById('ambient-mute-icon'),
  ambientVolumeSlider: document.getElementById('ambient-volume-slider'),

  // Tasks View
  taskPageTitle: document.getElementById('task-page-title'),
  taskPagePriority: document.getElementById('task-page-priority'),
  taskPageAddBtn: document.getElementById('task-page-add-btn'),
  filterTabs: document.querySelectorAll('.filter-tab'),
  tasksCountSummary: document.getElementById('tasks-count-summary'),
  fullTasksList: document.getElementById('full-tasks-list'),
  progressBarFill: document.getElementById('progress-bar-fill'),
  progressPercentLabel: document.getElementById('progress-percentage-label'),
  statsTasksTotal: document.getElementById('stats-tasks-total'),
  statsTasksActive: document.getElementById('stats-tasks-active'),

  // Notes View
  searchNotesInput: document.getElementById('search-notes-input'),
  createNoteBtn: document.getElementById('create-note-btn'),
  notesGrid: document.getElementById('notes-grid'),

  // Sticky Note Modal
  noteModal: document.getElementById('note-modal'),
  noteModalTitle: document.getElementById('note-modal-title'),
  noteModalContent: document.getElementById('note-modal-content'),
  colorDots: document.querySelectorAll('.color-dot'),
  noteModalCancel: document.getElementById('note-modal-cancel'),
  noteModalSave: document.getElementById('note-modal-save'),

  // Settings View
  settingsUsername: document.getElementById('settings-username'),
  settingsThemeToggle: document.getElementById('settings-theme-toggle'),
  settingsFocusSlider: document.getElementById('settings-focus-slider'),
  settingsFocusVal: document.getElementById('settings-focus-val'),
  settingsShortSlider: document.getElementById('settings-short-slider'),
  settingsShortVal: document.getElementById('settings-short-val'),
  settingsLongSlider: document.getElementById('settings-long-slider'),
  settingsLongVal: document.getElementById('settings-long-val'),
  settingsAutostartToggle: document.getElementById('settings-autostart-toggle'),
  settingsSoundSelect: document.getElementById('settings-sound-select'),
  resetDataBtn: document.getElementById('reset-data-btn')
};

// ================= ICONS INJECTOR =================
/**
 * Renders/Updates Lucide SVGs across the DOM
 */
function renderIcons() {
  createIcons({
    icons: {
      Menu, GraduationCap, LayoutDashboard, CheckSquare, FileText, 
      Settings, Clock, Zap, TrendingUp, Plus, RefreshCw, RotateCcw, 
      Play, Pause, SkipForward, Headphones, Volume2, VolumeX, 
      Volume, Search, User, Timer, AlertTriangle, Trash2, Edit3, X
    }
  });
}

// ================= GENERAL HELPERS =================
/**
 * Formats time greeting based on system clock
 */
function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

/**
 * Syncs the current application view state
 */
function switchView(viewName) {
  elements.viewSections.forEach(sec => {
    sec.classList.remove('active');
    if (sec.id === `view-${viewName}`) {
      sec.classList.add('active');
    }
  });

  elements.navLinks.forEach(link => {
    link.classList.remove('active');
    if (link.getAttribute('data-view') === viewName) {
      link.classList.add('active');
    }
  });

  // Mobile Drawer Auto Collapse
  elements.sidebar.classList.remove('active');
  elements.sidebarOverlay.classList.remove('active');

  // Load appropriate data triggers
  if (viewName === 'dashboard') {
    renderDashboardTasks();
    updateStatsGrid();
  } else if (viewName === 'tasks') {
    renderTasksPageList();
  } else if (viewName === 'notes') {
    renderNotesGrid();
  }
}

// ================= THEME MANAGER =================
/**
 * Initializes and toggles page theme
 */
function initTheme() {
  const theme = appState.theme || 'dark';
  document.documentElement.setAttribute('data-theme', theme);
  elements.settingsThemeToggle.checked = (theme === 'dark');
}

function toggleTheme(isChecked) {
  const newTheme = isChecked ? 'dark' : 'light';
  document.documentElement.setAttribute('data-theme', newTheme);
  appState.theme = newTheme;
  saveState(appState);
}

// ================= STATS CONTROLLERS =================
/**
 * Updates stats metrics cards & sidebar trackers
 */
function updateStatsGrid() {
  appState = loadState();
  
  // Get active focus parameters
  const stats = appState.stats;
  const progressData = getTaskProgress();

  // Dashboard Stats
  elements.welcomeMsg.textContent = `${getGreeting()}, ${appState.username}!`;
  elements.streakCount.textContent = stats.streak || 0;
  elements.statTasksComplete.textContent = stats.completedTasksCount || 0;
  elements.statFocusTime.textContent = `${stats.totalFocusTime || 0}m`;
  elements.statPomodoroSessions.textContent = Math.floor(stats.totalFocusTime / appState.pomodoroSettings.focusDuration);
  elements.statGoalProgress.textContent = `${progressData.percentage}%`;

  // Sidebar Tracker
  elements.sbFocusTime.textContent = `${stats.totalFocusTime || 0}m`;
  elements.sbTasksComplete.textContent = `${progressData.completed}/${progressData.total}`;
}

// ================= MOTIVATIONAL QUOTES =================
/**
 * Fetches and displays a random quote
 */
function loadNewQuote() {
  const quote = getRandomQuote();
  elements.quoteText.textContent = `"${quote.text}"`;
  elements.quoteAuthor.textContent = `— ${quote.author}`;
}

// ================= POMODORO TIMER WIDGET =================
// CIRCUMFERENCE of Pomodoro circle is 2 * Math.PI * r = 2 * Math.PI * 45 = 282.74
const CIRCUMFERENCE = 282.74;

/**
 * Handles time tick updates
 */
function handleTimerTick(state) {
  // Update countdown clock format
  const mins = Math.floor(state.timeLeft / 60).toString().padStart(2, '0');
  const secs = (state.timeLeft % 60).toString().padStart(2, '0');
  elements.timerCountdown.textContent = `${mins}:${secs}`;

  // Update circular outline progress
  const settings = appState.pomodoroSettings;
  let totalTime = 25 * 60;
  if (state.mode === TIMER_MODES.FOCUS) totalTime = settings.focusDuration * 60;
  else if (state.mode === TIMER_MODES.SHORT_BREAK) totalTime = settings.shortBreakDuration * 60;
  else if (state.mode === TIMER_MODES.LONG_BREAK) totalTime = settings.longBreakDuration * 60;

  const percentLeft = state.timeLeft / totalTime;
  const offset = CIRCUMFERENCE * (1 - percentLeft);
  elements.timerProgressCircle.style.strokeDashoffset = offset;

  // Sync title text for browser tab focus
  const labelPrefix = state.mode === TIMER_MODES.FOCUS ? 'Focus' : 'Break';
  document.title = `(${mins}:${secs}) ${labelPrefix} - PeakFocus`;
}

/**
 * Handles session timer completions
 */
function handleTimerCompletion(state) {
  updateStatsGrid();
  // Display alert or desktop notification if supported
  if (Notification.permission === 'granted') {
    const label = state.mode === TIMER_MODES.FOCUS ? 'Time to take a break!' : 'Break ended, ready to focus?';
    new Notification('PeakFocus Chime', { body: label });
  }
}

/**
 * Sync play/pause icon states
 */
function updateTimerButtons() {
  if (timerState.isRunning) {
    elements.timerPlayIcon.setAttribute('data-lucide', 'pause');
    elements.timerToggleBtn.title = 'Pause Session';
  } else {
    elements.timerPlayIcon.setAttribute('data-lucide', 'play');
    elements.timerToggleBtn.title = 'Start Session';
  }
  renderIcons();
}

/**
 * Sets visual mode highlight classes on widgets
 */
function updateTimerModeUI(mode) {
  elements.pomodoroCard.setAttribute('data-timer-mode', mode);
  
  elements.timerModeTabs.forEach(tab => {
    tab.classList.remove('active');
    if (tab.getAttribute('data-mode') === mode) {
      tab.classList.add('active');
    }
  });

  const label = mode === TIMER_MODES.FOCUS ? 'Focus' : (mode === TIMER_MODES.SHORT_BREAK ? 'Short Break' : 'Long Break');
  elements.timerPhaseLabel.textContent = label;
  
  // Re-adjust dashoffset
  elements.timerProgressCircle.style.strokeDashoffset = 0;
}

/**
 * Handles ambient audio switches
 */
function initAmbientPlayer() {
  const status = getAmbientStatus();
  
  // Bind ambient sounds
  elements.ambientVolumeSlider.value = status.ambientVolume;
  
  if (status.isMuted) {
    elements.ambientMuteIcon.setAttribute('data-lucide', 'volume-x');
  } else {
    elements.ambientMuteIcon.setAttribute('data-lucide', 'volume-2');
  }
  renderIcons();

  elements.ambientOptBtns.forEach(btn => {
    btn.classList.remove('active');
    if (btn.getAttribute('data-sound') === status.currentAmbientType) {
      btn.classList.add('active');
    }
  });
}

// ================= TASKS LIST UI RENDERING =================
/**
 * Renders a tiny preview checklist in Dashboard view
 */
function renderDashboardTasks() {
  const tasks = getTasks('active').slice(0, 4); // Show up to 4 active goals
  elements.dashboardTasksList.innerHTML = '';

  if (tasks.length === 0) {
    elements.dashboardTasksList.innerHTML = `<div class="no-tasks">All study goals finished! Great work.</div>`;
    return;
  }

  tasks.forEach(task => {
    const item = createTaskDOM(task, 'dashboard');
    elements.dashboardTasksList.appendChild(item);
  });
  renderIcons();
}

/**
 * Renders the full checklist on Tasks view page
 */
let activeTaskFilter = 'all';

function renderTasksPageList() {
  const tasks = getTasks(activeTaskFilter);
  elements.fullTasksList.innerHTML = '';
  
  // Update summaries
  const progress = getTaskProgress();
  elements.progressBarFill.style.width = `${progress.percentage}%`;
  elements.progressPercentLabel.textContent = `${progress.percentage}%`;
  
  elements.statsTasksTotal.textContent = progress.total;
  elements.statsTasksActive.textContent = progress.total - progress.completed;
  
  const remaining = progress.total - progress.completed;
  elements.tasksCountSummary.textContent = `${remaining} task${remaining !== 1 ? 's' : ''} left`;

  if (tasks.length === 0) {
    elements.fullTasksList.innerHTML = `<div class="no-tasks">No tasks found. Get started by adding a task!</div>`;
    return;
  }

  tasks.forEach(task => {
    const item = createTaskDOM(task, 'tasksPage');
    elements.fullTasksList.appendChild(item);
  });
  renderIcons();
}

/**
 * Helper to build Task DOM Nodes
 */
function createTaskDOM(task, context = 'tasksPage') {
  const container = document.createElement('div');
  container.className = `task-item ${task.completed ? 'completed' : ''}`;
  container.setAttribute('data-id', task.id);

  container.innerHTML = `
    <div class="task-item-left">
      <label class="task-checkbox-container">
        <input type="checkbox" ${task.completed ? 'checked' : ''} class="task-check-input" />
        <span class="checkmark"></span>
      </label>
      <span class="task-title">${escapeHTML(task.title)}</span>
    </div>
    <div class="task-item-right">
      <span class="priority-badge ${task.priority}">${task.priority}</span>
      <div class="task-actions">
        <button class="task-btn edit-btn" title="Edit Task Title">
          <i data-lucide="edit-3"></i>
        </button>
        <button class="task-btn delete-btn" title="Delete Task">
          <i data-lucide="trash-2"></i>
        </button>
      </div>
    </div>
  `;

  // Attach event bindings
  const checkbox = container.querySelector('.task-check-input');
  checkbox.addEventListener('change', () => {
    toggleTaskComplete(task.id);
    updateStatsGrid();
    if (context === 'tasksPage') {
      renderTasksPageList();
    } else {
      renderDashboardTasks();
    }
  });

  const editBtn = container.querySelector('.edit-btn');
  editBtn.addEventListener('click', () => {
    const newTitle = prompt('Edit task title:', task.title);
    if (newTitle && newTitle.trim()) {
      editTask(task.id, newTitle.trim(), task.priority);
      if (context === 'tasksPage') {
        renderTasksPageList();
      } else {
        renderDashboardTasks();
      }
    }
  });

  const delBtn = container.querySelector('.delete-btn');
  delBtn.addEventListener('click', () => {
    deleteTask(task.id);
    updateStatsGrid();
    if (context === 'tasksPage') {
      renderTasksPageList();
    } else {
      renderDashboardTasks();
    }
  });

  return container;
}

// ================= STUDY NOTES GRID RENDERING =================
/**
 * Renders sticky notes on Notes view page
 */
function renderNotesGrid() {
  const searchQuery = elements.searchNotesInput.value;
  const notes = getNotes(searchQuery);
  elements.notesGrid.innerHTML = '';

  if (notes.length === 0) {
    elements.notesGrid.innerHTML = `<div class="no-notes">No notes found. Create a new one to jot down formulas or study notes!</div>`;
    return;
  }

  notes.forEach(note => {
    const card = document.createElement('div');
    card.className = `glass-panel note-card color-${note.color}`;
    card.setAttribute('data-id', note.id);
    
    const formattedDate = new Date(note.createdAt).toLocaleDateString(undefined, { 
      month: 'short', day: 'numeric', year: 'numeric' 
    });

    card.innerHTML = `
      <div class="note-header">
        <h3 class="note-title-text">${escapeHTML(note.title)}</h3>
        <div class="note-card-actions">
          <button class="task-btn delete-note-btn" title="Delete Note" style="position:relative; z-index:5;">
            <i data-lucide="trash-2"></i>
          </button>
        </div>
      </div>
      <div class="note-content-preview">${escapeHTML(note.content)}</div>
      <div class="note-footer">
        <span>${formattedDate}</span>
      </div>
    `;

    // Click note to edit
    card.addEventListener('click', (e) => {
      // Don't open modal if click was on delete button
      if (e.target.closest('.delete-note-btn')) return;
      openNoteModal(note);
    });

    // Delete notes listener
    const delBtn = card.querySelector('.delete-note-btn');
    delBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (confirm('Delete this note permanently?')) {
        deleteNote(note.id);
        renderNotesGrid();
      }
    });

    elements.notesGrid.appendChild(card);
  });
  renderIcons();
}

// ================= NOTE MODAL DIALOGS =================
let selectedNoteColor = 'purple';

function openNoteModal(note = null) {
  if (note) {
    activeEditingNoteId = note.id;
    elements.noteModalTitle.value = note.title;
    elements.noteModalContent.value = note.content;
    selectedNoteColor = note.color;
  } else {
    activeEditingNoteId = null;
    elements.noteModalTitle.value = '';
    elements.noteModalContent.value = '';
    selectedNoteColor = 'purple';
  }

  // Set active color dot indicator
  elements.colorDots.forEach(dot => {
    dot.classList.remove('active');
    if (dot.getAttribute('data-color') === selectedNoteColor) {
      dot.classList.add('active');
    }
  });

  elements.noteModal.classList.add('active');
  elements.noteModalTitle.focus();
}

function closeNoteModal() {
  elements.noteModal.classList.remove('active');
  activeEditingNoteId = null;
}

// ================= SETTINGS UPDATES =================
/**
 * Loads current settings into configuration forms
 */
function loadSettingsUI() {
  appState = loadState();
  const settings = appState.pomodoroSettings;

  elements.settingsUsername.value = appState.username;
  
  elements.settingsFocusSlider.value = settings.focusDuration;
  elements.settingsFocusVal.textContent = `${settings.focusDuration}m`;

  elements.settingsShortSlider.value = settings.shortBreakDuration;
  elements.settingsShortVal.textContent = `${settings.shortBreakDuration}m`;

  elements.settingsLongSlider.value = settings.longBreakDuration;
  elements.settingsLongVal.textContent = `${settings.longBreakDuration}m`;

  elements.settingsAutostartToggle.checked = settings.autoStart;
  elements.settingsSoundSelect.value = settings.soundSelection;
}

/**
 * Saves profile, Pomodoro values and notifies callbacks
 */
function saveSettingsFromUI() {
  appState = loadState();

  appState.username = elements.settingsUsername.value.trim() || 'Karthikeya';
  
  appState.pomodoroSettings.focusDuration = parseInt(elements.settingsFocusSlider.value);
  appState.pomodoroSettings.shortBreakDuration = parseInt(elements.settingsShortSlider.value);
  appState.pomodoroSettings.longBreakDuration = parseInt(elements.settingsLongSlider.value);
  
  appState.pomodoroSettings.autoStart = elements.settingsAutostartToggle.checked;
  appState.pomodoroSettings.soundSelection = elements.settingsSoundSelect.value;

  saveState(appState);
  updateStatsGrid();
  
  // Re-sync Pomodoro timer settings
  if (!timerState.isRunning) {
    resetTimer();
  }
}

// ================= SECURITY ESCAPER =================
function escapeHTML(str) {
  if (!str) return '';
  return str.replace(/[&<>'"]/g, 
    tag => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      "'": '&#39;',
      '"': '&quot;'
    }[tag] || tag)
  );
}

// ================= BIND EVENT LISTENERS =================
function setupEventListeners() {
  // Mobile Sidebar Toggles
  elements.menuToggle.addEventListener('click', () => {
    elements.sidebar.classList.toggle('active');
    elements.sidebarOverlay.classList.toggle('active');
  });

  elements.sidebarOverlay.addEventListener('click', () => {
    elements.sidebar.classList.remove('active');
    elements.sidebarOverlay.classList.remove('active');
  });

  // Sidebar Links Navigation
  elements.navLinks.forEach(link => {
    link.addEventListener('click', (e) => {
      const view = e.currentTarget.getAttribute('data-view');
      switchView(view);
    });
  });

  // Quick action navigation redirection
  elements.goTasksLink.addEventListener('click', () => {
    switchView('tasks');
  });

  // Dashboard task quick add
  elements.quickTaskAddBtn.addEventListener('click', () => {
    const title = elements.quickTaskTitle.value;
    const priority = elements.quickTaskPriority.value;
    if (title.trim()) {
      addTask(title, priority);
      elements.quickTaskTitle.value = '';
      renderDashboardTasks();
      updateStatsGrid();
    }
  });

  elements.quickTaskTitle.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      elements.quickTaskAddBtn.click();
    }
  });

  // Quotes refresh
  elements.quoteRefreshBtn.addEventListener('click', loadNewQuote);

  // Pomodoro Controls
  elements.timerToggleBtn.addEventListener('click', () => {
    if (timerState.isRunning) {
      pauseTimer();
    } else {
      startTimer();
    }
    updateTimerButtons();
  });

  elements.timerResetBtn.addEventListener('click', () => {
    resetTimer();
    updateTimerButtons();
  });

  elements.timerSkipBtn.addEventListener('click', () => {
    const currentMode = timerState.mode;
    if (currentMode === TIMER_MODES.FOCUS) {
      if (timerState.completedSessions % 4 === 0) {
        setTimerMode(TIMER_MODES.LONG_BREAK);
      } else {
        setTimerMode(TIMER_MODES.SHORT_BREAK);
      }
    } else {
      setTimerMode(TIMER_MODES.FOCUS);
    }
    updateTimerButtons();
  });

  // Mode tab switching
  elements.timerModeTabs.forEach(tab => {
    tab.addEventListener('click', (e) => {
      const mode = e.currentTarget.getAttribute('data-mode');
      setTimerMode(mode);
      updateTimerButtons();
    });
  });

  // Ambient sound buttons
  elements.ambientOptBtns.forEach(btn => {
    btn.addEventListener('click', (e) => {
      const type = e.currentTarget.getAttribute('data-sound');
      const status = getAmbientStatus();
      
      elements.ambientOptBtns.forEach(b => b.classList.remove('active'));
      
      if (status.currentAmbientType === type) {
        stopAmbient();
      } else {
        e.currentTarget.classList.add('active');
        playAmbient(type);
      }
      initAmbientPlayer();
    });
  });

  elements.ambientMuteBtn.addEventListener('click', () => {
    toggleMute();
    initAmbientPlayer();
  });

  elements.ambientVolumeSlider.addEventListener('input', (e) => {
    setAmbientVolume(e.target.value);
  });

  // Tasks Page Event Listeners
  elements.taskPageAddBtn.addEventListener('click', () => {
    const title = elements.taskPageTitle.value;
    const priority = elements.taskPagePriority.value;
    if (title.trim()) {
      addTask(title, priority);
      elements.taskPageTitle.value = '';
      renderTasksPageList();
      updateStatsGrid();
    }
  });

  elements.taskPageTitle.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      elements.taskPageAddBtn.click();
    }
  });

  elements.filterTabs.forEach(tab => {
    tab.addEventListener('click', (e) => {
      elements.filterTabs.forEach(t => t.classList.remove('active'));
      e.currentTarget.classList.add('active');
      activeTaskFilter = e.currentTarget.getAttribute('data-filter');
      renderTasksPageList();
    });
  });

  // Notes Search & Create
  elements.searchNotesInput.addEventListener('input', renderNotesGrid);
  
  elements.createNoteBtn.addEventListener('click', () => {
    openNoteModal();
  });

  // Note Modal Actions
  elements.noteModalCancel.addEventListener('click', closeNoteModal);
  
  elements.noteModalSave.addEventListener('click', () => {
    const title = elements.noteModalTitle.value;
    const content = elements.noteModalContent.value;
    
    if (activeEditingNoteId) {
      editNote(activeEditingNoteId, title, content, selectedNoteColor);
    } else {
      addNote(title, content, selectedNoteColor);
    }
    
    closeNoteModal();
    renderNotesGrid();
  });

  // Note color dots
  elements.colorDots.forEach(dot => {
    dot.addEventListener('click', (e) => {
      elements.colorDots.forEach(d => d.classList.remove('active'));
      e.currentTarget.classList.add('active');
      selectedNoteColor = e.currentTarget.getAttribute('data-color');
    });
  });

  // Close modal when clicking outside modal panel
  elements.noteModal.addEventListener('click', (e) => {
    if (e.target === elements.noteModal) {
      closeNoteModal();
    }
  });

  // Settings updates on inputs changes
  const saveSettingsInputs = [
    elements.settingsUsername,
    elements.settingsAutostartToggle,
    elements.settingsSoundSelect
  ];
  saveSettingsInputs.forEach(input => {
    input.addEventListener('change', saveSettingsFromUI);
  });

  // Username instant change on keyup
  elements.settingsUsername.addEventListener('keyup', () => {
    appState = loadState();
    appState.username = elements.settingsUsername.value.trim() || 'Karthikeya';
    saveState(appState);
    updateStatsGrid();
  });

  // Settings Sliders
  elements.settingsFocusSlider.addEventListener('input', (e) => {
    elements.settingsFocusVal.textContent = `${e.target.value}m`;
    saveSettingsFromUI();
  });
  elements.settingsShortSlider.addEventListener('input', (e) => {
    elements.settingsShortVal.textContent = `${e.target.value}m`;
    saveSettingsFromUI();
  });
  elements.settingsLongSlider.addEventListener('input', (e) => {
    elements.settingsLongVal.textContent = `${e.target.value}m`;
    saveSettingsFromUI();
  });

  // Settings Theme
  elements.settingsThemeToggle.addEventListener('change', (e) => {
    toggleTheme(e.target.checked);
  });

  // Reset Data
  elements.resetDataBtn.addEventListener('click', () => {
    if (confirm('CRITICAL WARNING: This will completely delete all of your tasks, focus logs, streak history, and study notes. Are you absolutely sure you want to reset all data?')) {
      localStorage.clear();
      location.reload();
    }
  });
}

// ================= APP INITIALIZATION =================
document.addEventListener('DOMContentLoaded', () => {
  // 1. Initialize CSS layout and theme variables
  initTheme();
  
  // 2. Load settings forms
  loadSettingsUI();
  
  // 3. Register Event Listeners
  setupEventListeners();

  // 4. Initialize Pomodoro Engine
  initPomodoro(
    // Tick Callback
    (pState) => {
      handleTimerTick(pState);
      updateTimerModeUI(pState.mode);
    },
    // Completion Callback
    (pState) => {
      handleTimerCompletion(pState);
    }
  );

  // 5. Load dashboard statistics
  updateStatsGrid();
  loadNewQuote();
  renderDashboardTasks();
  initAmbientPlayer();

  // Request notification permissions for timer alarm alerts
  if ('Notification' in window && Notification.permission === 'default') {
    Notification.requestPermission();
  }

  // 6. Draw Lucide Icons SVGs initially
  renderIcons();
});
