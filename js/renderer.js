(function (global) {
  'use strict';

  function createSvgIcon(paths) {
    const svgNS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(svgNS, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '2');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.setAttribute('aria-hidden', 'true');

    paths.forEach(function (d) {
      const path = document.createElementNS(svgNS, 'path');
      path.setAttribute('d', d);
      svg.appendChild(path);
    });

    return svg;
  }

  function createEditIcon() {
    return createSvgIcon([
      'M12 20h9',
      'M16.5 3.5a2.121 2.121 0 1 1 3 3L7 19l-4 1 1-4Z'
    ]);
  }

  function createDeleteIcon() {
    return createSvgIcon([
      'M3 6h18',
      'M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6',
      'M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2'
    ]);
  }

  function createSaveIcon() {
    return createSvgIcon(['M20 6 9 17l-5-5']);
  }

  function createCancelIcon() {
    return createSvgIcon([
      'M18 6 6 18',
      'm6 6 12 12'
    ]);
  }

  function create(elements) {
    function applyTheme(theme) {
      const isDark = theme === 'dark';
      document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
      elements.themeToggle.setAttribute('aria-pressed', String(isDark));
      elements.themeToggle.setAttribute(
        'aria-label',
        isDark ? 'Переключить на светлую тему' : 'Переключить на тёмную тему'
      );
    }

    function setFeedback(message, isError) {
      elements.formFeedback.textContent = message;
      elements.formFeedback.classList.toggle('is-info', !isError);
      elements.todoInput.classList.toggle('is-invalid', Boolean(isError));
    }

    function populateViewMode(li, task) {
      li.textContent = '';
      li.dataset.editing = 'false';
      li.classList.remove('is-editing');
      li.classList.toggle('is-completed', task.completed);

      const label = document.createElement('label');
      label.className = 'todo-label';

      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.className = 'todo-checkbox';
      checkbox.checked = task.completed;
      checkbox.dataset.action = 'toggle';
      checkbox.setAttribute('aria-label', 'Отметить задачу "' + task.text + '" как выполненную');

      const textSpan = document.createElement('span');
      textSpan.className = 'todo-text';
      textSpan.textContent = task.text;

      label.appendChild(checkbox);
      label.appendChild(textSpan);

      const actions = document.createElement('div');
      actions.className = 'todo-actions';

      const editBtn = document.createElement('button');
      editBtn.type = 'button';
      editBtn.className = 'action-btn edit-btn';
      editBtn.dataset.action = 'edit';
      editBtn.setAttribute('aria-label', 'Изменить задачу "' + task.text + '"');
      editBtn.title = 'Изменить';
      editBtn.appendChild(createEditIcon());

      const deleteBtn = document.createElement('button');
      deleteBtn.type = 'button';
      deleteBtn.className = 'action-btn delete-btn';
      deleteBtn.dataset.action = 'delete';
      deleteBtn.setAttribute('aria-label', 'Удалить задачу "' + task.text + '"');
      deleteBtn.title = 'Удалить';
      deleteBtn.appendChild(createDeleteIcon());

      actions.appendChild(editBtn);
      actions.appendChild(deleteBtn);

      li.appendChild(label);
      li.appendChild(actions);
    }

    function populateEditMode(li, task) {
      li.textContent = '';
      li.dataset.editing = 'true';
      li.classList.add('is-editing');
      li.classList.toggle('is-completed', task.completed);

      const form = document.createElement('form');
      form.className = 'todo-edit-form';
      form.noValidate = true;

      const input = document.createElement('input');
      input.type = 'text';
      input.className = 'todo-edit-input';
      input.value = task.text;
      input.maxLength = 200;
      input.autocomplete = 'off';
      input.setAttribute('aria-label', 'Новый текст задачи');

      const actions = document.createElement('div');
      actions.className = 'todo-actions';

      const saveBtn = document.createElement('button');
      saveBtn.type = 'submit';
      saveBtn.className = 'action-btn save-btn';
      saveBtn.setAttribute('aria-label', 'Сохранить изменения');
      saveBtn.title = 'Сохранить (Enter)';
      saveBtn.appendChild(createSaveIcon());

      const cancelBtn = document.createElement('button');
      cancelBtn.type = 'button';
      cancelBtn.className = 'action-btn cancel-btn';
      cancelBtn.dataset.action = 'cancel-edit';
      cancelBtn.setAttribute('aria-label', 'Отменить редактирование');
      cancelBtn.title = 'Отмена (Esc)';
      cancelBtn.appendChild(createCancelIcon());

      actions.appendChild(saveBtn);
      actions.appendChild(cancelBtn);

      form.appendChild(input);
      form.appendChild(actions);
      li.appendChild(form);
    }

    function syncTaskElement(li, task, editingTaskId) {
      const shouldEdit = editingTaskId === task.id;
      const isCurrentlyEditing = li.dataset.editing === 'true';

      if (shouldEdit && !isCurrentlyEditing) {
        populateEditMode(li, task);
        return;
      }

      if (!shouldEdit && isCurrentlyEditing) {
        populateViewMode(li, task);
        return;
      }

      li.classList.toggle('is-completed', task.completed);

      if (!shouldEdit) {
        const checkbox = li.querySelector('.todo-checkbox');
        const textSpan = li.querySelector('.todo-text');
        const editBtn = li.querySelector('.edit-btn');
        const deleteBtn = li.querySelector('.delete-btn');

        if (checkbox && checkbox.checked !== task.completed) {
          checkbox.checked = task.completed;
        }
        if (checkbox) {
          checkbox.setAttribute('aria-label', 'Отметить задачу "' + task.text + '" как выполненную');
        }
        if (textSpan && textSpan.textContent !== task.text) {
          textSpan.textContent = task.text;
        }
        if (editBtn) {
          editBtn.setAttribute('aria-label', 'Изменить задачу "' + task.text + '"');
        }
        if (deleteBtn) {
          deleteBtn.setAttribute('aria-label', 'Удалить задачу "' + task.text + '"');
        }
      }
    }

    function createTaskElement(task, editingTaskId) {
      const li = document.createElement('li');
      li.className = 'todo-item';
      li.dataset.id = task.id;

      if (editingTaskId === task.id) {
        populateEditMode(li, task);
      } else {
        populateViewMode(li, task);
      }

      return li;
    }

    function updateFilterIndicator() {
      if (!elements.filterIndicator || !elements.filterGroup) {
        return;
      }
      const activeBtn = elements.filterGroup.querySelector('.filter-btn.is-active');
      if (!activeBtn) {
        return;
      }

      elements.filterIndicator.style.width = activeBtn.offsetWidth + 'px';
      elements.filterIndicator.style.height = activeBtn.offsetHeight + 'px';
      elements.filterIndicator.style.transform =
        'translate3d(' + activeBtn.offsetLeft + 'px, ' + activeBtn.offsetTop + 'px, 0)';
      elements.filterGroup.classList.add('has-indicator');
    }

    function enableIndicatorTransitions() {
      if (elements.filterGroup) {
        elements.filterGroup.classList.add('is-indicator-ready');
      }
    }

    function updateToolbar(stats, activeFilter) {
      elements.progressSummary.textContent =
        'Выполнено: ' + stats.completed + ' из ' + stats.total;

      const countMap = {
        all: stats.total,
        active: stats.active,
        completed: stats.completed
      };

      const filterButtons = elements.filterGroup.querySelectorAll('.filter-btn');
      filterButtons.forEach(function (btn) {
        const filterKey = btn.dataset.filter;
        const isActive = filterKey === activeFilter;
        btn.classList.toggle('is-active', isActive);
        btn.setAttribute('aria-pressed', String(isActive));

        const badge = btn.querySelector('.filter-count');
        if (badge && Object.prototype.hasOwnProperty.call(countMap, filterKey)) {
          badge.textContent = String(countMap[filterKey]);
        }
      });

      elements.clearCompletedBtn.hidden = stats.completed === 0;
      updateFilterIndicator();
    }

    function updateEmptyState(visibleTasks, totalCount, activeFilter) {
      if (visibleTasks.length > 0) {
        elements.emptyState.hidden = true;
        return;
      }

      elements.emptyState.hidden = false;

      if (totalCount === 0) {
        elements.emptyTitle.textContent = 'Список задач пока пуст';
        elements.emptySubtitle.textContent =
          'Добавьте первую задачу выше — она сохранится автоматически.';
        return;
      }

      if (activeFilter === 'active') {
        elements.emptyTitle.textContent = 'Нет активных задач';
        elements.emptySubtitle.textContent = 'Отличная работа — все текущие задачи выполнены!';
        return;
      }

      if (activeFilter === 'completed') {
        elements.emptyTitle.textContent = 'Нет выполненных задач';
        elements.emptySubtitle.textContent = 'Отметьте любую задачу галочкой, чтобы она появилась здесь.';
      }
    }

    function reconcileList(visibleTasks, editingTaskId, lastAddedTaskId) {
      const existingById = new Map();
      Array.from(elements.todoList.children).forEach(function (node) {
        if (node.dataset && node.dataset.id) {
          existingById.set(node.dataset.id, node);
        }
      });

      visibleTasks.forEach(function (task, index) {
        let li = existingById.get(task.id);
        if (li) {
          existingById.delete(task.id);
          syncTaskElement(li, task, editingTaskId);
        } else {
          li = createTaskElement(task, editingTaskId);
          if (task.id === lastAddedTaskId) {
            li.classList.add('is-entering');
            li.addEventListener(
              'animationend',
              function () {
                li.classList.remove('is-entering');
              },
              { once: true }
            );
          }
        }

        const currentAtIndex = elements.todoList.children[index];
        if (currentAtIndex !== li) {
          elements.todoList.insertBefore(li, currentAtIndex || null);
        }
      });

      existingById.forEach(function (staleNode) {
        staleNode.remove();
      });
    }

    function findItemElementById(taskId) {
      return Array.from(elements.todoList.children).find(function (node) {
        return node.dataset && node.dataset.id === taskId;
      }) || null;
    }

    function focusEditInput(taskId) {
      const li = findItemElementById(taskId);
      if (!li) {
        return;
      }
      const input = li.querySelector('.todo-edit-input');
      if (input) {
        input.focus();
        const length = input.value.length;
        if (typeof input.setSelectionRange === 'function') {
          input.setSelectionRange(length, length);
        }
      }
    }

    function focusEditButton(taskId) {
      const li = findItemElementById(taskId);
      if (!li) {
        return;
      }
      const editBtn = li.querySelector('.edit-btn');
      if (editBtn) {
        editBtn.focus();
      }
    }

    function markEditInputInvalid(taskId) {
      const li = findItemElementById(taskId);
      const input = li ? li.querySelector('.todo-edit-input') : null;
      if (input) {
        input.classList.add('is-invalid');
        input.focus();
      }
    }

    function render(viewModel) {
      updateToolbar(viewModel.stats, viewModel.activeFilter);
      reconcileList(viewModel.visibleTasks, viewModel.editingTaskId, viewModel.lastAddedTaskId);
      updateEmptyState(viewModel.visibleTasks, viewModel.stats.total, viewModel.activeFilter);
    }

    return {
      applyTheme: applyTheme,
      setFeedback: setFeedback,
      updateFilterIndicator: updateFilterIndicator,
      enableIndicatorTransitions: enableIndicatorTransitions,
      focusEditInput: focusEditInput,
      focusEditButton: focusEditButton,
      markEditInputInvalid: markEditInputInvalid,
      render: render
    };
  }

  global.TodoRenderer = {
    create: create
  };
})(window);