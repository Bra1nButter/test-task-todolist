(function (global) {
  'use strict';

  const motionQuery = global.matchMedia ? global.matchMedia('(prefers-reduced-motion: reduce)') : null;

  function prefersReducedMotion() {
    return Boolean(motionQuery && motionQuery.matches);
  }

  function createController(container) {
    let morphTimeoutId = null;
    let morphTransitionHandler = null;

    function clear() {
      if (morphTimeoutId !== null) {
        global.clearTimeout(morphTimeoutId);
        morphTimeoutId = null;
      }
      if (morphTransitionHandler && container) {
        container.removeEventListener('transitionend', morphTransitionHandler);
        morphTransitionHandler = null;
      }
      if (container) {
        container.classList.remove('is-morphing');
        container.style.height = '';
        container.style.overflow = '';
      }
    }

    function run(updateFn, animateContent) {
      if (!container || prefersReducedMotion()) {
        updateFn();
        return;
      }

      const startHeight = container.getBoundingClientRect().height;
      clear();

      updateFn();

      const endHeight = container.getBoundingClientRect().height;

      if (animateContent) {
        container.classList.remove('is-tab-entering');
        void container.offsetWidth;
        container.classList.add('is-tab-entering');
        container.addEventListener(
          'animationend',
          function () {
            container.classList.remove('is-tab-entering');
          },
          { once: true }
        );
      }

      if (Math.abs(endHeight - startHeight) > 0.5) {
        container.style.overflow = 'hidden';
        container.style.height = startHeight + 'px';
        void container.offsetHeight;

        container.classList.add('is-morphing');
        container.style.height = endHeight + 'px';

        morphTransitionHandler = function (event) {
          if (event.target === container && event.propertyName === 'height') {
            clear();
          }
        };
        container.addEventListener('transitionend', morphTransitionHandler);

        morphTimeoutId = global.setTimeout(function () {
          clear();
        }, 260);
      }
    }

    return {
      run: run,
      clear: clear
    };
  }

  global.TodoMorph = {
    createController: createController,
    prefersReducedMotion: prefersReducedMotion
  };
})(window);