---
doc_id: todo-doc-03-ui-shader
title: Модульный CSS, morph-анимации, темы и WebGL-шейдер
domain: frontend-ui
tags: [css, srp, responsive, mobile, morph, layout-stability, dark-theme, webgl, glsl, shader]
source_files: [css/tokens.css, css/base.css, css/controls.css, css/tasks.css, js/morph.js, js/shader-bg.js, index.html]
last_updated: 2026-12-03
---

# Модульный CSS, morph-анимации, темы и WebGL-шейдер фона

## Декомпозиция стилей (SRP)
Стили разделены на четыре файла в строгом порядке подключения в `index.html`:
1. `css/tokens.css` — палитры светлой/тёмной тем, радиусы и кривые переходов.
2. `css/base.css` — сброс стилей, `.shader-bg`, верхнее позиционирование `.app-shell`, карточка `.todo-card`, шапка, переключатель темы, `prefers-reduced-motion`.
3. `css/controls.css` — форма ввода `.todo-form`, панель фильтров, скользящий индикатор `.filter-indicator` и адаптивная 3-колоночная сетка вкладок.
4. `css/tasks.css` — контейнер `.list-container`, morph-анимации, `.todo-item`, чекбокс, кнопки действий, инлайн-редактирование и `.empty-state`.

## Стабильное вертикальное позиционирование карточки
- Контейнер `.app-shell` всегда использует `align-items: flex-start` (без вертикального центрирования).
- Верхний отступ фиксирован: `max(20px, env(safe-area-inset-top))` на мобильных экранах и `clamp(44px, 9dvh, 88px)` на десктопных экранах (`min-width: 560px` и `min-height: 640px`).

## Morph-анимации (`js/morph.js` + `css/tasks.css` + `css/controls.css`)
- **Высота контейнера (`.list-container.is-morphing`):** `TodoMorph.createController()` измеряет высоту до и после перерисовки и анимирует `height` за `210ms` (`cubic-bezier(0.22, 1, 0.36, 1)`), перехватывая повторные клики на лету.
- **Смена содержимого вкладки (`.list-container.is-tab-entering`):** мягкий переход контента при смене фильтра (`180ms`, `opacity: 0.28 -> 1`, `translateY(4px -> 0)`).
- **Скользящий индикатор вкладки (`#filter-indicator`):** плавно перемещается через `translate3d` под активную вкладку и пересчитывается при `resize`.
- При `prefers-reduced-motion: reduce` анимации морфинга автоматически отключаются.

## Адаптивность, темы и WebGL-шейдер
- Поддержаны `100dvh`, `env(safe-area-inset-*)`, `font-size: 1rem` (16px в полях ввода против автозума iOS) и `overflow-wrap: anywhere`.
- Тема переключается через `data-theme="light" | "dark"` на `<html>` с учётом `prefers-color-scheme: dark`.
- `js/shader-bg.js` рендерит фоновые интерференционные волны на `<canvas id="shader-bg">`, ограничивает DPR до `1.5`, ставится на паузу при `document.hidden` и откатывается к `--bg-fallback` при отсутствии WebGL.