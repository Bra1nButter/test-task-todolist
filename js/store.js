(function (global) {
  'use strict';

  const Storage = global.TodoStorage;

  function generateId() {
    if (global.crypto && typeof global.crypto.randomUUID === 'function') {
      return global.crypto.randomUUID();
    }
    return 'task-' + Date.now() + '-' + Math.random().toString(36).slice(2, 9);
  }

  function getInitialTheme() {
    const saved = Storage.loadTheme();
    if (saved) {
      return saved;
    }
    const prefersDark =
      global.matchMedia && global.matchMedia('(prefers-color-scheme: dark)').matches;
    return prefersDark ? 'dark' : 'light';
  }

  const state = {
    tasks: Storage.loadTasks(),
    filter: 'all',
    theme: getInitialTheme(),
    editingTaskId: null,
    lastAddedTaskId: null
  };

  function getFilter() {
    return state.filter;
  }

  function getTheme() {
    return state.theme;
  }

  function getEditingTaskId() {
    return state.editingTaskId;
  }

  function consumeLastAddedTaskId() {
    const id = state.lastAddedTaskId;
    state.lastAddedTaskId = null;
    return id;
  }

  function getVisibleTasks() {
    if (state.filter === 'active') {
      return state.tasks.filter(function (task) {
        return !task.completed;
      });
    }
    if (state.filter === 'completed') {
      return state.tasks.filter(function (task) {
        return task.completed;
      });
    }
    return state.tasks;
  }

  function getStats() {
    const total = state.tasks.length;
    const completed = state.tasks.filter(function (task) {
      return task.completed;
    }).length;
    return {
      total: total,
      completed: completed,
      active: total - completed
    };
  }

  function setFilter(nextFilter) {
    state.filter = nextFilter;
    state.editingTaskId = null;
  }

  function setTheme(theme, persist) {
    state.theme = theme === 'dark' ? 'dark' : 'light';
    if (persist) {
      Storage.saveTheme(state.theme);
    }
    return state.theme;
  }

  function setEditingTaskId(taskId) {
    state.editingTaskId = taskId;
  }

  function addTask(trimmedText) {
    const newId = generateId();
    state.tasks.unshift({
      id: newId,
      text: trimmedText,
      completed: false,
      createdAt: Date.now()
    });

    state.editingTaskId = null;
    state.lastAddedTaskId = newId;

    const switchedTab = state.filter === 'completed';
    if (switchedTab) {
      state.filter = 'all';
    }

    return {
      id: newId,
      switchedTab: switchedTab,
      saved: Storage.saveTasks(state.tasks)
    };
  }

  function toggleTask(taskId) {
    state.tasks = state.tasks.map(function (task) {
      if (task.id !== taskId) {
        return task;
      }
      return {
        id: task.id,
        text: task.text,
        completed: !task.completed,
        createdAt: task.createdAt
      };
    });

    return {
      saved: Storage.saveTasks(state.tasks)
    };
  }

  function updateTaskText(taskId, trimmedText) {
    const existing = state.tasks.find(function (task) {
      return task.id === taskId;
    });

    if (!existing) {
      state.editingTaskId = null;
      return { found: false, changed: false, saved: true };
    }

    if (existing.text === trimmedText) {
      state.editingTaskId = null;
      return { found: true, changed: false, saved: true };
    }

    state.tasks = state.tasks.map(function (task) {
      if (task.id !== taskId) {
        return task;
      }
      return {
        id: task.id,
        text: trimmedText,
        completed: task.completed,
        createdAt: task.createdAt
      };
    });

    state.editingTaskId = null;
    return {
      found: true,
      changed: true,
      saved: Storage.saveTasks(state.tasks)
    };
  }

  function deleteTask(taskId) {
    if (state.editingTaskId === taskId) {
      state.editingTaskId = null;
    }

    state.tasks = state.tasks.filter(function (task) {
      return task.id !== taskId;
    });

    return {
      saved: Storage.saveTasks(state.tasks)
    };
  }

  function clearCompleted() {
    state.editingTaskId = null;
    state.tasks = state.tasks.filter(function (task) {
      return !task.completed;
    });

    return {
      saved: Storage.saveTasks(state.tasks)
    };
  }

  global.TodoStore = {
    getFilter: getFilter,
    getTheme: getTheme,
    getEditingTaskId: getEditingTaskId,
    consumeLastAddedTaskId: consumeLastAddedTaskId,
    getVisibleTasks: getVisibleTasks,
    getStats: getStats,
    setFilter: setFilter,
    setTheme: setTheme,
    setEditingTaskId: setEditingTaskId,
    addTask: addTask,
    toggleTask: toggleTask,
    updateTaskText: updateTaskText,
    deleteTask: deleteTask,
    clearCompleted: clearCompleted
  };
})(window);