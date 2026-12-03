(function (global) {
  'use strict';

  const Store = global.TodoStore;
  const Morph = global.TodoMorph;
  const RendererFactory = global.TodoRenderer;
  const ShaderBg = global.TodoShaderBg;

  const elements = {
    themeToggle: document.getElementById('theme-toggle'),
    progressSummary: document.getElementById('progress-summary'),
    todoForm: document.getElementById('todo-form'),
    todoInput: document.getElementById('todo-input'),
    formFeedback: document.getElementById('form-feedback'),
    filterGroup: document.getElementById('filter-group'),
    filterIndicator: document.getElementById('filter-indicator'),
    clearCompletedBtn: document.getElementById('clear-completed-btn'),
    listContainer: document.getElementById('list-container'),
    todoList: document.getElementById('todo-list'),
    emptyState: document.getElementById('empty-state'),
    emptyTitle: document.getElementById('empty-title'),
    emptySubtitle: document.getElementById('empty-subtitle')
  };

  const renderer = RendererFactory.create(elements);
  const morph = Morph.createController(elements.listContainer);

  function renderCurrentState() {
    renderer.render({
      visibleTasks: Store.getVisibleTasks(),
      stats: Store.getStats(),
      activeFilter: Store.getFilter(),
      editingTaskId: Store.getEditingTaskId(),
      lastAddedTaskId: Store.consumeLastAddedTaskId()
    });
  }

  function applyTheme(theme, persist) {
    const resolved = Store.setTheme(theme, persist);
    renderer.applyTheme(resolved);
    if (ShaderBg && typeof ShaderBg.setTheme === 'function') {
      ShaderBg.setTheme(resolved);
    }
  }

  function handleAdd(rawText) {
    const trimmed = rawText.trim();
    if (!trimmed) {
      renderer.setFeedback('Введите текст задачи перед добавлением.', true);
      elements.todoInput.focus();
      return;
    }

    const result = Store.addTask(trimmed);
    elements.todoInput.value = '';
    renderer.setFeedback(
      result.saved ? '' : 'Не удалось сохранить изменения в память браузера.',
      !result.saved
    );

    morph.run(renderCurrentState, result.switchedTab);
    elements.todoInput.focus();
  }

  function handleStartEdit(taskId) {
    Store.setEditingTaskId(taskId);
    renderer.setFeedback('', false);
    morph.run(renderCurrentState, false);
    renderer.focusEditInput(taskId);
  }

  function handleCancelEdit(restoreFocus) {
    const previousId = Store.getEditingTaskId();
    Store.setEditingTaskId(null);
    renderer.setFeedback('', false);
    morph.run(renderCurrentState, false);
    if (restoreFocus && previousId) {
      renderer.focusEditButton(previousId);
    }
  }

  function handleSaveEdit(taskId, rawText) {
    const trimmed = rawText.trim();
    if (!trimmed) {
      renderer.markEditInputInvalid(taskId);
      renderer.setFeedback('Текст задачи не может быть пустым.', true);
      return;
    }

    const result = Store.updateTaskText(taskId, trimmed);
    if (!result.found) {
      renderCurrentState();
      return;
    }

    renderer.setFeedback(
      result.saved ? '' : 'Не удалось сохранить изменения в память браузера.',
      !result.saved
    );

    morph.run(renderCurrentState, false);
    renderer.focusEditButton(taskId);
  }

  function handleToggle(taskId) {
    const result = Store.toggleTask(taskId);
    if (!result.saved) {
      renderer.setFeedback('Не удалось сохранить изменения в память браузера.', true);
    }

    if (Store.getFilter() !== 'all') {
      morph.run(renderCurrentState, false);
    } else {
      renderCurrentState();
    }
  }

  function handleDelete(taskId) {
    const result = Store.deleteTask(taskId);
    if (!result.saved) {
      renderer.setFeedback('Не удалось сохранить изменения в память браузера.', true);
    }
    morph.run(renderCurrentState, false);
  }

  function handleClearCompleted() {
    const result = Store.clearCompleted();
    if (!result.saved) {
      renderer.setFeedback('Не удалось сохранить изменения в память браузера.', true);
    }
    morph.run(renderCurrentState, false);
  }

  function handleFilterSwitch(nextFilter) {
    if (Store.getFilter() === nextFilter) {
      return;
    }
    morph.run(function () {
      Store.setFilter(nextFilter);
      renderCurrentState();
    }, true);
  }

  // Event Wiring
  elements.themeToggle.addEventListener('click', function () {
    const nextTheme = Store.getTheme() === 'dark' ? 'light' : 'dark';
    applyTheme(nextTheme, true);
  });

  elements.todoForm.addEventListener('submit', function (event) {
    event.preventDefault();
    handleAdd(elements.todoInput.value);
  });

  elements.todoInput.addEventListener('input', function () {
    if (elements.todoInput.classList.contains('is-invalid')) {
      renderer.setFeedback('', false);
    }
  });

  elements.filterGroup.addEventListener('click', function (event) {
    const button = event.target.closest('.filter-btn');
    if (!button || !button.dataset.filter) {
      return;
    }
    handleFilterSwitch(button.dataset.filter);
  });

  elements.clearCompletedBtn.addEventListener('click', handleClearCompleted);

  elements.todoList.addEventListener('change', function (event) {
    const target = event.target;
    if (target.dataset.action !== 'toggle') {
      return;
    }
    const item = target.closest('.todo-item');
    if (item && item.dataset.id) {
      handleToggle(item.dataset.id);
    }
  });

  elements.todoList.addEventListener('click', function (event) {
    const actionBtn = event.target.closest('button[data-action]');
    if (!actionBtn) {
      return;
    }
    const item = actionBtn.closest('.todo-item');
    if (!item || !item.dataset.id) {
      return;
    }

    const action = actionBtn.dataset.action;
    if (action === 'delete') {
      handleDelete(item.dataset.id);
    } else if (action === 'edit') {
      handleStartEdit(item.dataset.id);
    } else if (action === 'cancel-edit') {
      handleCancelEdit(true);
    }
  });

  elements.todoList.addEventListener('dblclick', function (event) {
    const textSpan = event.target.closest('.todo-text');
    if (!textSpan) {
      return;
    }
    const item = textSpan.closest('.todo-item');
    if (item && item.dataset.id) {
      handleStartEdit(item.dataset.id);
    }
  });

  elements.todoList.addEventListener('submit', function (event) {
    const editForm = event.target.closest('.todo-edit-form');
    if (!editForm) {
      return;
    }
    event.preventDefault();
    const item = editForm.closest('.todo-item');
    const input = editForm.querySelector('.todo-edit-input');
    if (item && item.dataset.id && input) {
      handleSaveEdit(item.dataset.id, input.value);
    }
  });

  elements.todoList.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && event.target.classList.contains('todo-edit-input')) {
      event.preventDefault();
      handleCancelEdit(true);
    }
  });

  elements.todoList.addEventListener('input', function (event) {
    const target = event.target;
    if (target.classList.contains('todo-edit-input') && target.classList.contains('is-invalid')) {
      target.classList.remove('is-invalid');
      renderer.setFeedback('', false);
    }
  });

  global.addEventListener('resize', renderer.updateFilterIndicator);

  // Initial Boot
  applyTheme(Store.getTheme(), false);
  renderCurrentState();
  global.requestAnimationFrame(renderer.enableIndicatorTransitions);
})(window);