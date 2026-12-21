import { useEffect, useRef } from "react";

// A soft, flowing aurora band drawn with a small WebGL fragment shader.
// No libraries: one full-screen triangle, value noise and a few uniforms.
//
// Cost control: renders at a fraction of device pixels (the band is blurry anyway),
// only animates while on screen and the tab is visible, and draws a single still
// frame under prefers-reduced-motion.

export type AuroraColors = {
  /** Bright core of the band. */
  core: [number, number, number];
  /** Brand colour at the band's edges. */
  edge: [number, number, number];
  /** Violet the band's colour cycles through. */
  accent: [number, number, number];
  /** Warm end of the cycle. */
  rose: [number, number, number];
};

type Props = {
  colors: AuroraColors;
  /** Band centre, measured from the bottom of the canvas (0–1). */
  bandHeight?: number;
  /** Overall strength, 0–1. */
  intensity?: number;
  /** Animation speed multiplier. */
  speed?: number;
  className?: string;
};

const VERTEX = `
attribute vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`;

const FRAGMENT = `
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform float uBand;
uniform float uIntensity;
uniform vec3 uCore;
uniform vec3 uEdge;
uniform vec3 uAccent;
uniform vec3 uRose;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p = p * 2.03 + vec2(1.7, 9.2);
    a *= 0.5;
  }
  return v;
}

// One ribbon of light: a wavy centre line, a gaussian falloff around it and
// curtain-like vertical streaks along it.
float ribbon(vec2 uv, float t, float seed, float width) {
  float x = uv.x;
  // The band's centre line flows sideways and swells slowly, rather than bobbing.
  float wave = fbm(vec2(x * 0.9 - t * 0.09 + seed, t * 0.04 + seed)) - 0.5;
  float centre = uBand + wave * 0.14;
  float w = width * (0.8 + 0.4 * fbm(vec2(x * 1.4 - t * 0.06, seed)));
  float d = uv.y - centre;
  // Mostly a wide, soft haze, with a gentle denser middle.
  float glow = exp(-(d * d) / (w * w)) * 0.45 + exp(-(d * d) / (w * w * 6.0)) * 0.55;
  // Faint curtain streaks that drift sideways with the band.
  float streaks = fbm(vec2(x * 5.0 - t * 0.12 + seed, uv.y * 0.8));
  return glow * (0.8 + 0.35 * streaks);
}

void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  // Keep noise features round on wide canvases.
  uv.x *= uRes.x / uRes.y * 0.5;
  float t = uTime;

  float a = ribbon(uv, t, 0.0, 0.1);
  float b = ribbon(uv, t * 0.7, 4.3, 0.07) * 0.5;
  float light = clamp(a + b, 0.0, 1.6);

  // The band's hue cycles slowly through blue, violet and rose, shifted along x
  // so each side shows a different moment of the cycle.
  float h = 0.5 + 0.5 * sin(t * 0.18 + uv.x * 1.3 + fbm(vec2(uv.x, t * 0.05)) * 2.0);
  vec3 hue = mix(uEdge, uAccent, smoothstep(0.0, 0.5, h));
  hue = mix(hue, uRose, smoothstep(0.5, 1.0, h));
  // Only the densest light whitens toward the core colour.
  vec3 colour = mix(hue, uCore, smoothstep(0.9, 1.5, light) * 0.25);

  float alpha = clamp(light * uIntensity, 0.0, 1.0);
  gl_FragColor = vec4(colour * alpha, alpha);
}
`;

// Fraction of device pixels to render; the band has no sharp detail.
const RESOLUTION = 0.5;

function compile(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  return gl.getShaderParameter(shader, gl.COMPILE_STATUS) ? shader : null;
}

export function AuroraCanvas({
  colors,
  bandHeight = 0.5,
  intensity = 1,
  speed = 1,
  className,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // Read by the render loop, so changing a prop (e.g. the theme's colours) doesn't
  // rebuild the WebGL context.
  const settings = useRef({ colors, bandHeight, intensity, speed });
  settings.current = { colors, bandHeight, intensity, speed };

  useEffect(() => {
    const canvas = canvasRef.current;
    const gl = canvas?.getContext("webgl", { premultipliedAlpha: true, antialias: false });
    if (!canvas || !gl) return;

    const vs = compile(gl, gl.VERTEX_SHADER, VERTEX);
    const fs = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT);
    const program = gl.createProgram();
    if (!vs || !fs || !program) return;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
    gl.useProgram(program);

    // One triangle that covers the whole viewport.
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const aPos = gl.getAttribLocation(program, "aPos");
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    const u = {
      res: gl.getUniformLocation(program, "uRes"),
      time: gl.getUniformLocation(program, "uTime"),
      band: gl.getUniformLocation(program, "uBand"),
      intensity: gl.getUniformLocation(program, "uIntensity"),
      core: gl.getUniformLocation(program, "uCore"),
      edge: gl.getUniformLocation(program, "uEdge"),
      accent: gl.getUniformLocation(program, "uAccent"),
      rose: gl.getUniformLocation(program, "uRose"),
    };

    const resize = () => {
      const scale = Math.min(window.devicePixelRatio || 1, 2) * RESOLUTION;
      canvas.width = Math.max(1, Math.round(canvas.clientWidth * scale));
      canvas.height = Math.max(1, Math.round(canvas.clientHeight * scale));
      gl.viewport(0, 0, canvas.width, canvas.height);
    };
    resize();

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let elapsed = 0;
    let last = performance.now();
    let raf = 0;
    let onScreen = true;

    const draw = () => {
      const s = settings.current;
      gl.uniform2f(u.res, canvas.width, canvas.height);
      gl.uniform1f(u.time, elapsed);
      gl.uniform1f(u.band, s.bandHeight);
      gl.uniform1f(u.intensity, s.intensity);
      gl.uniform3fv(u.core, s.colors.core);
      gl.uniform3fv(u.edge, s.colors.edge);
      gl.uniform3fv(u.accent, s.colors.accent);
      gl.uniform3fv(u.rose, s.colors.rose);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    const frame = (now: number) => {
      // Cap the step so returning to the tab doesn't jump the animation.
      elapsed += (Math.min(now - last, 50) / 1000) * settings.current.speed;
      last = now;
      draw();
      raf = requestAnimationFrame(frame);
    };

    const start = () => {
      if (reduced || raf || !onScreen || document.hidden) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };
    const stop = () => {
      cancelAnimationFrame(raf);
      raf = 0;
    };

    const visibility = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      if (onScreen) start();
      else stop();
    });
    visibility.observe(canvas);
    const onVisibility = () => (document.hidden ? stop() : start());
    document.addEventListener("visibilitychange", onVisibility);
    const sizeObserver = new ResizeObserver(() => {
      resize();
      draw();
    });
    sizeObserver.observe(canvas);

    // Reduced motion: one still frame, partway into the animation so the band has shape.
    elapsed = reduced ? 12 : 0;
    draw();
    start();

    return () => {
      stop();
      visibility.disconnect();
      sizeObserver.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, []);

  return <canvas ref={canvasRef} className={className} />;
}
