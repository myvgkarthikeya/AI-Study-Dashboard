/**
 * Tasks Module - Handles add, edit, delete, toggle completion, and stats calculations for tasks
 */

import { saveState, loadState } from './storage.js';

/**
 * Add a new task to the list
 * @param {string} title - Task description
 * @param {string} priority - 'high' | 'medium' | 'low'
 * @returns {Object} Newly created task
 */
export function addTask(title, priority = 'medium') {
  if (!title.trim()) return null;
  
  const state = loadState();
  const newTask = {
    id: Date.now().toString(),
    title: title.trim(),
    completed: false,
    priority,
    createdAt: new Date().toISOString()
  };
  
  state.tasks.push(newTask);
  saveState(state);
  return newTask;
}

/**
 * Edit an existing task's title and priority
 * @param {string} id - Task ID
 * @param {string} newTitle - New task title
 * @param {string} newPriority - 'high' | 'medium' | 'low'
 * @returns {Object} Updated task or null
 */
export function editTask(id, newTitle, newPriority) {
  const state = loadState();
  const taskIndex = state.tasks.findIndex(t => t.id === id);
  
  if (taskIndex === -1) return null;
  if (!newTitle.trim()) return null;
  
  state.tasks[taskIndex].title = newTitle.trim();
  state.tasks[taskIndex].priority = newPriority;
  
  saveState(state);
  return state.tasks[taskIndex];
}

/**
 * Toggle the completed status of a task
 * @param {string} id - Task ID
 * @returns {Object} Updated task or null
 */
export function toggleTaskComplete(id) {
  const state = loadState();
  const taskIndex = state.tasks.findIndex(t => t.id === id);
  
  if (taskIndex === -1) return null;
  
  const task = state.tasks[taskIndex];
  task.completed = !task.completed;
  
  // Update stats completedTasksCount
  if (task.completed) {
    state.stats.completedTasksCount++;
  } else {
    state.stats.completedTasksCount = Math.max(0, state.stats.completedTasksCount - 1);
  }
  
  saveState(state);
  return task;
}

/**
 * Delete a task
 * @param {string} id - Task ID
 * @returns {boolean} Success state
 */
export function deleteTask(id) {
  const state = loadState();
  const initialLength = state.tasks.length;
  
  // If the deleted task was completed, we do NOT decrement completedTasksCount since that's a historical tally,
  // but if the user wants it tied to current items we can. Historical tracking is standard. We keep it as is.
  state.tasks = state.tasks.filter(t => t.id !== id);
  
  saveState(state);
  return state.tasks.length < initialLength;
}

/**
 * Get filtered and sorted tasks
 * @param {string} filter - 'all' | 'active' | 'completed'
 * @returns {Array} List of tasks
 */
export function getTasks(filter = 'all') {
  const state = loadState();
  let filtered = [...state.tasks];
  
  if (filter === 'active') {
    filtered = filtered.filter(t => !t.completed);
  } else if (filter === 'completed') {
    filtered = filtered.filter(t => t.completed);
  }
  
  // Sort: incomplete first, then by priority (high > medium > low), then by date created (newest first)
  const priorityWeight = { high: 3, medium: 2, low: 1 };
  
  return filtered.sort((a, b) => {
    if (a.completed !== b.completed) {
      return a.completed ? 1 : -1; // Incomplete first
    }
    
    const priorityDiff = priorityWeight[b.priority] - priorityWeight[a.priority];
    if (priorityDiff !== 0) {
      return priorityDiff; // High priority first
    }
    
    return new Date(b.createdAt) - new Date(a.createdAt); // Newest first
  });
}

/**
 * Get summary stats for tasks
 * @returns {Object} Stats object { completed, total, percentage }
 */
export function getTaskProgress() {
  const state = loadState();
  const total = state.tasks.length;
  const completed = state.tasks.filter(t => t.completed).length;
  const percentage = total === 0 ? 0 : Math.round((completed / total) * 100);
  
  return {
    completed,
    total,
    percentage
  };
}
