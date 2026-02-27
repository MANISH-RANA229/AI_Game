// Utility helpers for the frontend

/**
 * Format timestamp to a readable time format (e.g., "14:30")
 * @param {Date|string} date
 * @returns {string} Formatted time string
 */
export const formatTime = (date) => {
    if (!date) return '';
    const d = new Date(date);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
};
