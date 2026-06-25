/**
 * Notes Module - Handles study notes CRUD operations and search filtering
 */

import { saveState, loadState } from './storage.js';

export const NOTE_COLORS = ['purple', 'blue', 'green', 'amber', 'rose'];

/**
 * Add a new study note
 * @param {string} title - Note title
 * @param {string} content - Note body text
 * @param {string} color - Glassmorphism color preset
 * @returns {Object} Newly created note
 */
export function addNote(title, content, color = 'purple') {
  const state = loadState();
  const newNote = {
    id: Date.now().toString(),
    title: title.trim() || 'Untitled Note',
    content: content || '',
    color: NOTE_COLORS.includes(color) ? color : 'purple',
    createdAt: new Date().toISOString()
  };
  
  state.notes.unshift(newNote); // Add to the beginning
  saveState(state);
  return newNote;
}

/**
 * Edit an existing study note
 * @param {string} id - Note ID
 * @param {string} title - New title
 * @param {string} content - New content
 * @param {string} color - New color
 * @returns {Object} Updated note or null
 */
export function editNote(id, title, content, color) {
  const state = loadState();
  const noteIndex = state.notes.findIndex(n => n.id === id);
  
  if (noteIndex === -1) return null;
  
  state.notes[noteIndex].title = title.trim() || 'Untitled Note';
  state.notes[noteIndex].content = content || '';
  if (color && NOTE_COLORS.includes(color)) {
    state.notes[noteIndex].color = color;
  }
  
  saveState(state);
  return state.notes[noteIndex];
}

/**
 * Delete a study note
 * @param {string} id - Note ID
 * @returns {boolean} Success state
 */
export function deleteNote(id) {
  const state = loadState();
  const initialLength = state.notes.length;
  
  state.notes = state.notes.filter(n => n.id !== id);
  
  saveState(state);
  return state.notes.length < initialLength;
}

/**
 * Get notes matching query string, sorted by newest first
 * @param {string} query - Search term
 * @returns {Array} List of notes
 */
export function getNotes(query = '') {
  const state = loadState();
  const normalizedQuery = query.toLowerCase().trim();
  
  if (!normalizedQuery) {
    return state.notes;
  }
  
  return state.notes.filter(note => 
    note.title.toLowerCase().includes(normalizedQuery) ||
    note.content.toLowerCase().includes(normalizedQuery)
  );
}
