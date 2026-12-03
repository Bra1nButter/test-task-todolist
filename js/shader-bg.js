(function (global) {
  'use strict';

  const canvas = document.getElementById('shader-bg');
  if (!canvas) {
    global.TodoShaderBg = { setTheme: function () {} };
    return;
  }

  const gl =
    canvas.getContext('webgl', {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: 'low-power'
    }) ||
    canvas.getContext('experimental-webgl');

  if (!gl) {
    document.documentElement.classList.add('no-webgl');
    global.TodoShaderBg = { setTheme: function () {} };
    return;
  }

  const VERTEX_SHADER_SRC = `
    attribute vec2 a_position;
    varying vec2 v_uv;
    void main() {
      v_uv = a_position * 0.5 + 0.5;
      gl_Position = vec4(a_position, 0.0, 1.0);
    }
  `;

  const FRAGMENT_SHADER_SRC = `
    precision mediump float;
    varying vec2 v_uv;

    uniform float u_time;
    uniform vec2 u_resolution;
    uniform float u_themeMix;

    float wave(vec2 p, float t, vec2 dir, float freq) {
      return sin(dot(p, dir) * freq + t);
    }

    void main() {
      vec2 aspect = vec2(u_resolution.x / max(u_resolution.y, 1.0), 1.0);
      vec2 p = (v_uv - 0.5) * aspect;

      float t = u_time * 0.22;
      float w1 = wave(p, t, vec2(1.0, 0.6), 3.1);
      float w2 = wave(p, -t * 0.85, vec2(-0.5, 1.0), 2.7);
      float w3 = wave(p + vec2(w1 * 0.14, w2 * 0.14), t * 0.6, vec2(0.8, -0.7), 3.6);

      float blendA = smoothstep(-1.0, 1.0, w1 * 0.5 + w3 * 0.5);
      float blendB = smoothstep(-1.0, 1.0, w2 * 0.6 + w3 * 0.4);

      // Light palette: soft alabaster, mist blue, gentle lavender
      vec3 lightBase = vec3(0.945, 0.960, 0.992);
      vec3 lightMid  = vec3(0.875, 0.915, 0.995);
      vec3 lightGlow = vec3(0.910, 0.885, 0.992);
      vec3 lightColor = mix(lightBase, lightMid, blendA);
      lightColor = mix(lightColor, lightGlow, blendB * 0.55);

      // Dark palette: deep midnight slate, subtle indigo, soft aurora
      vec3 darkBase = vec3(0.043, 0.063, 0.125);
      vec3 darkMid  = vec3(0.090, 0.145, 0.275);
      vec3 darkGlow = vec3(0.145, 0.115, 0.305);
      vec3 darkColor = mix(darkBase, darkMid, blendA);
      darkColor = mix(darkColor, darkGlow, blendB * 0.60);

      vec3 finalColor = mix(lightColor, darkColor, u_themeMix);

      // Subtle vignette to keep focus on center card
      float dist = length(v_uv - 0.5);
      finalColor *= 1.0 - dist * (0.06 + 0.12 * u_themeMix);

      gl_FragColor = vec4(finalColor, 1.0);
    }
  `;

  function compileShader(type, source) {
    const shader = gl.createShader(type);
    if (!shader) {
      return null;
    }
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      gl.deleteShader(shader);
      return null;
    }
    return shader;
  }

  const vertexShader = compileShader(gl.VERTEX_SHADER, VERTEX_SHADER_SRC);
  const fragmentShader = compileShader(gl.FRAGMENT_SHADER, FRAGMENT_SHADER_SRC);

  if (!vertexShader || !fragmentShader) {
    document.documentElement.classList.add('no-webgl');
    global.TodoShaderBg = { setTheme: function () {} };
    return;
  }

  const program = gl.createProgram();
  gl.attachShader(program, vertexShader);
  gl.attachShader(program, fragmentShader);
  gl.linkProgram(program);

  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    document.documentElement.classList.add('no-webgl');
    global.TodoShaderBg = { setTheme: function () {} };
    return;
  }

  gl.useProgram(program);

  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
    gl.STATIC_DRAW
  );

  const posLocation = gl.getAttribLocation(program, 'a_position');
  gl.enableVertexAttribArray(posLocation);
  gl.vertexAttribPointer(posLocation, 2, gl.FLOAT, false, 0, 0);

  const uTime = gl.getUniformLocation(program, 'u_time');
  const uResolution = gl.getUniformLocation(program, 'u_resolution');
  const uThemeMix = gl.getUniformLocation(program, 'u_themeMix');

  const motionQuery = global.matchMedia ? global.matchMedia('(prefers-reduced-motion: reduce)') : null;
  let reducedMotion = motionQuery ? motionQuery.matches : false;

  let targetThemeMix = document.documentElement.getAttribute('data-theme') === 'dark' ? 1.0 : 0.0;
  let currentThemeMix = targetThemeMix;
  let rafId = null;
  let startTime = performance.now();

  function resizeCanvas() {
    const dpr = Math.min(global.devicePixelRatio || 1, 1.5);
    const width = Math.max(1, Math.floor(global.innerWidth * dpr));
    const height = Math.max(1, Math.floor(global.innerHeight * dpr));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
      gl.viewport(0, 0, width, height);
    }
  }

  function drawFrame(now) {
    const elapsedSeconds = reducedMotion ? 1.2 : (now - startTime) * 0.001;
    if (reducedMotion) {
      currentThemeMix = targetThemeMix;
    } else {
      currentThemeMix += (targetThemeMix - currentThemeMix) * 0.08;
    }

    gl.uniform1f(uTime, elapsedSeconds);
    gl.uniform2f(uResolution, canvas.width, canvas.height);
    gl.uniform1f(uThemeMix, currentThemeMix);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }

  function loop(now) {
    drawFrame(now);
    if (!reducedMotion && !document.hidden) {
      rafId = global.requestAnimationFrame(loop);
    } else {
      rafId = null;
    }
  }

  function startLoop() {
    if (rafId !== null) {
      return;
    }
    if (reducedMotion) {
      drawFrame(performance.now());
    } else if (!document.hidden) {
      rafId = global.requestAnimationFrame(loop);
    }
  }

  function stopLoop() {
    if (rafId !== null) {
      global.cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  global.addEventListener('resize', function () {
    resizeCanvas();
    if (reducedMotion) {
      drawFrame(performance.now());
    }
  });

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) {
      stopLoop();
    } else {
      startLoop();
    }
  });

  if (motionQuery && typeof motionQuery.addEventListener === 'function') {
    motionQuery.addEventListener('change', function (event) {
      reducedMotion = event.matches;
      stopLoop();
      startLoop();
    });
  }

  resizeCanvas();
  startLoop();

  global.TodoShaderBg = {
    setTheme: function (theme) {
      targetThemeMix = theme === 'dark' ? 1.0 : 0.0;
      if (reducedMotion) {
        drawFrame(performance.now());
      }
    }
  };
})(window);