(function (global) {
  'use strict';

  const TASKS_KEY = 'todo_app_tasks_v1';
  const THEME_KEY = 'todo_app_theme_v1';

  function isValidTask(item) {
    return (
      item !== null &&
      typeof item === 'object' &&
      typeof item.id === 'string' &&
      item.id.length > 0 &&
      typeof item.text === 'string' &&
      item.text.trim().length > 0 &&
      typeof item.completed === 'boolean'
    );
  }

  function loadTasks() {
    try {
      const raw = global.localStorage.getItem(TASKS_KEY);
      if (!raw) {
        return [];
      }

      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) {
        return [];
      }

      return parsed
        .filter(isValidTask)
        .map(function (item) {
          return {
            id: item.id,
            text: item.text.trim(),
            completed: item.completed,
            createdAt: typeof item.createdAt === 'number' ? item.createdAt : Date.now()
          };
        });
    } catch (error) {
      return [];
    }
  }

  function saveTasks(tasks) {
    try {
      global.localStorage.setItem(TASKS_KEY, JSON.stringify(tasks));
      return true;
    } catch (error) {
      return false;
    }
  }

  function loadTheme() {
    try {
      const saved = global.localStorage.getItem(THEME_KEY);
      return saved === 'dark' || saved === 'light' ? saved : null;
    } catch (error) {
      return null;
    }
  }

  function saveTheme(theme) {
    if (theme !== 'dark' && theme !== 'light') {
      return false;
    }

    try {
      global.localStorage.setItem(THEME_KEY, theme);
      return true;
    } catch (error) {
      return false;
    }
  }

  global.TodoStorage = {
    TASKS_KEY: TASKS_KEY,
    THEME_KEY: THEME_KEY,
    loadTasks: loadTasks,
    saveTasks: saveTasks,
    loadTheme: loadTheme,
    saveTheme: saveTheme
  };
})(window);