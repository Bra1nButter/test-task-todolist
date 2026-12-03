---
doc_id: todo-doc-00-index
title: Индекс RAG-документации проекта To-Do List
domain: overview
tags: [index, rag, navigation, vanilla-js, srp, todolist]
source_files: [index.html, css/tokens.css, css/base.css, css/controls.css, css/tasks.css, js/storage.js, js/store.js, js/morph.js, js/renderer.js, js/shader-bg.js, js/app.js]
last_updated: 2026-12-03
---

# Индекс документации проекта «Список задач» (To-Do List)

## Назначение базы знаний
Эта папка содержит RAG-ориентированную документацию проекта `test-task-todolist`. Каждый файл разбит на семантически независимые разделы с YAML-метаданными и явными ссылками на модули, ключи `localStorage` и файлы исходного кода.

## Карта документов

| Файл | ID документа | Область ответственности | Связанные исходники |
| --- | --- | --- | --- |
| `docs/00_INDEX.md` | `todo-doc-00-index` | Навигация и карта зависимостей проекта | Все файлы проекта |
| `docs/01_ARCHITECTURE.md` | `todo-doc-01-architecture` | Архитектура слоёв (SRP), порядок загрузки скриптов, реконсиляция DOM, защита от XSS | `index.html`, `js/store.js`, `js/morph.js`, `js/renderer.js`, `js/app.js` |
| `docs/02_DATA_AND_STORAGE.md` | `todo-doc-02-storage` | Схема объекта `Task`, ключи `localStorage`, валидация и конфиденциальность | `js/storage.js`, `js/store.js` |
| `docs/03_UI_THEME_AND_SHADER.md` | `todo-doc-03-ui-shader` | Модульный CSS, стабильное позиционирование, morph-анимации, темы и WebGL-шейдер | `css/tokens.css`, `css/base.css`, `css/controls.css`, `css/tasks.css`, `js/morph.js`, `js/shader-bg.js` |
| `docs/04_DEPLOYMENT_AND_AI_LOG.md` | `todo-doc-04-deploy-ai` | Git-процесс, деплой на GitHub Pages, чеклист проверки и AI-инструменты | `README.md`, `.gitignore` |

## Быстрый обзор стека
- **Разметка:** HTML5 (`index.html`), семантические теги, ARIA-атрибуты.
- **Стили (SRP):** CSS3 (`css/tokens.css`, `css/base.css`, `css/controls.css`, `css/tasks.css`).
- **Логика (SRP):** Vanilla ES6+ (`js/storage.js`, `js/store.js`, `js/morph.js`, `js/renderer.js`, `js/shader-bg.js`, `js/app.js`).
- **Графика фона:** Нативный WebGL 1.0 + встроенные GLSL-шейдеры (`#shader-bg`).