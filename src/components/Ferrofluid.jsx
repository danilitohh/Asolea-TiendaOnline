import { useEffect, useRef } from "react";
import { Mesh, Program, Renderer, Triangle } from "ogl";
import "./Ferrofluid.css";

const MAX_COLORS = 8;

const vertex = `
attribute vec2 position;
attribute vec2 uv;
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position, 0.0, 1.0);
}
`;

const fragment = `
precision highp float;

uniform vec3 iResolution;
uniform vec2 iMouse;
uniform float iTime;
uniform vec3 uColor0;
uniform vec3 uColor1;
uniform vec3 uColor2;
uniform vec3 uColor3;
uniform vec3 uColor4;
uniform vec3 uColor5;
uniform vec3 uColor6;
uniform vec3 uColor7;
uniform int uColorCount;
uniform vec2 uFlow;
uniform float uSpeed;
uniform float uScale;
uniform float uTurbulence;
uniform float uFluidity;
uniform float uRimWidth;
uniform float uSharpness;
uniform float uShimmer;
uniform float uGlow;
uniform float uOpacity;
uniform float uMouseEnabled;
uniform float uMouseStrength;
uniform float uMouseRadius;

varying vec2 vUv;

#define PI 3.14159265

vec3 palette(float h) {
  int count = uColorCount;
  if (count < 1) count = 1;
  int index = int(floor(clamp(h, 0.0, 0.999999) * float(count)));
  if (index <= 0) return uColor0;
  if (index == 1) return uColor1;
  if (index == 2) return uColor2;
  if (index == 3) return uColor3;
  if (index == 4) return uColor4;
  if (index == 5) return uColor5;
  if (index == 6) return uColor6;
  return uColor7;
}

float hash(vec3 point) {
  point = fract(point * 0.1031);
  point += dot(point, point.zyx + 33.33);
  return fract((point.x + point.y) * point.z);
}

float smoothMinimum(float a, float b, float amount) {
  float result = exp2(-a / amount) + exp2(-b / amount);
  return -amount * log2(result);
}

float sineMix(float a, float b, float weight) {
  return mix(a, b, (sin(weight * PI - PI / 2.0) + 1.0) / 2.0);
}

float valueNoise(vec2 point, float size, float seed) {
  vec2 cell = floor(point / size);
  vec2 relative = mod(point, size);
  float bottomLeft = hash(vec3(cell, seed));
  float bottomRight = hash(vec3(cell.x + 1.0, cell.y, seed));
  float topRight = hash(vec3(cell.x + 1.0, cell.y + 1.0, seed));
  float topLeft = hash(vec3(cell.x, cell.y + 1.0, seed));
  float bottom = sineMix(bottomLeft, bottomRight, relative.x / size);
  float top = sineMix(topLeft, topRight, relative.x / size);
  return sineMix(bottom, top, relative.y / size);
}

float layeredNoise(vec2 point, float size, float seed) {
  float offset = size / 2.0;
  float n0 = valueNoise(point, size, seed);
  float n1 = valueNoise(point + vec2(offset, offset), size, seed + 0.1);
  float n2 = valueNoise(point + vec2(-offset, offset), size, seed + 0.2);
  float n3 = valueNoise(point + vec2(offset, -offset), size, seed + 0.3);
  float n4 = valueNoise(point + vec2(-offset, -offset), size, seed + 0.4);
  return (2.0 * n0 + 1.5 * n1 + 1.25 * n2 + 1.125 * n3 + n4) / 7.0;
}

void main() {
  float referenceSize = 700.0 / max(uScale, 0.05);
  vec2 point = (vUv * iResolution.xy) / iResolution.y * referenceSize;
  float movement = 200.0 * uSpeed;
  vec2 perpendicular = vec2(-uFlow.y, uFlow.x);

  float distortionA = valueNoise(point + perpendicular * (iTime * movement), 60.0, 10.0) * 50.0 * uTurbulence;
  float distortionB = valueNoise(point - perpendicular * (iTime * movement), 120.0, 15.0) * 100.0 * uTurbulence;
  float peaksA = layeredNoise(point + distortionA + uFlow * (iTime * movement * 0.5), 40.0, 1.0);
  float peaksB = layeredNoise(point + distortionB - uFlow * (iTime * movement * 0.5), 40.0, 0.0);
  float surface = smoothMinimum(peaksA, peaksB, max(uFluidity, 0.001));

  float mouseGlow = 0.0;
  if (uMouseEnabled > 0.5) {
    vec2 mousePoint = iMouse / iResolution.y * referenceSize;
    float distanceToMouse = length(point - mousePoint) / referenceSize;
    float radius = max(uMouseRadius, 0.02);
    mouseGlow = exp(-distanceToMouse * distanceToMouse / (radius * radius)) * uMouseStrength;
  }

  float band = (uRimWidth - abs((surface - 0.4) * 2.0)) * 5.0;
  float light = clamp(band - valueNoise(point + uFlow * (iTime * movement * 0.5), 60.0, 12.0) * uShimmer, 0.0, 1.0);
  light = pow(light, uSharpness) * uGlow;
  light *= clamp(1.0 - mouseGlow, 0.0, 1.0);

  float heightMix = clamp(0.5 + (peaksA - peaksB) * 0.8, 0.0, 1.0);
  vec3 color = palette(heightMix) * light;
  float alpha = clamp(max(color.r, max(color.g, color.b)), 0.0, 1.0);
  gl_FragColor = vec4(color, alpha * uOpacity);
}
`;

function hexToRgb(hex) {
  const clean = hex.replace("#", "").padEnd(6, "0");
  return [
    Number.parseInt(clean.slice(0, 2), 16) / 255,
    Number.parseInt(clean.slice(2, 4), 16) / 255,
    Number.parseInt(clean.slice(4, 6), 16) / 255,
  ];
}

function prepareColors(input) {
  const base = (input?.length ? input : ["#4f46e5", "#06b6d4", "#e0f2fe"]).slice(0, MAX_COLORS);
  const values = Array.from({ length: MAX_COLORS }, (_, index) => hexToRgb(base[Math.min(index, base.length - 1)]));
  return { values, count: base.length };
}

function getFlowVector(direction) {
  if (direction === "up") return [0, 1];
  if (direction === "left") return [-1, 0];
  if (direction === "right") return [1, 0];
  return [0, -1];
}

function Ferrofluid({
  className = "",
  colors,
  backgroundColor = "#fff9f2",
  speed = 0.5,
  scale = 1.6,
  turbulence = 1,
  fluidity = 0.1,
  rimWidth = 0.2,
  sharpness = 2.5,
  shimmer = 1.5,
  glow = 2,
  flowDirection = "down",
  opacity = 1,
  mouseInteraction = true,
  mouseStrength = 1,
  mouseRadius = 0.35,
  mouseDampening = 0.15,
  dpr = 0.75,
}) {
  const containerRef = useRef(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;

    const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const supportsPointerEffect = window.matchMedia?.(
      "(hover: hover) and (pointer: fine) and (min-width: 761px)",
    ).matches;
    if (reduceMotion || !supportsPointerEffect) return undefined;

    let renderer;
    try {
      renderer = new Renderer({ dpr: Math.min(dpr, 1), alpha: true, antialias: false });
    } catch {
      return undefined;
    }

    const gl = renderer.gl;
    const canvas = gl.canvas;
    gl.clearColor(0, 0, 0, 0);
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    canvas.style.display = "block";
    container.appendChild(canvas);

    const { values, count } = prepareColors(colors);
    const uniforms = {
      iResolution: { value: [gl.drawingBufferWidth, gl.drawingBufferHeight, 1] },
      iMouse: { value: [gl.drawingBufferWidth * 0.5, gl.drawingBufferHeight * 0.5] },
      iTime: { value: 0 },
      uColor0: { value: values[0] },
      uColor1: { value: values[1] },
      uColor2: { value: values[2] },
      uColor3: { value: values[3] },
      uColor4: { value: values[4] },
      uColor5: { value: values[5] },
      uColor6: { value: values[6] },
      uColor7: { value: values[7] },
      uColorCount: { value: count },
      uFlow: { value: getFlowVector(flowDirection) },
      uSpeed: { value: speed },
      uScale: { value: scale },
      uTurbulence: { value: turbulence },
      uFluidity: { value: fluidity },
      uRimWidth: { value: rimWidth },
      uSharpness: { value: sharpness },
      uShimmer: { value: shimmer },
      uGlow: { value: glow },
      uOpacity: { value: opacity },
      uMouseEnabled: { value: mouseInteraction ? 1 : 0 },
      uMouseStrength: { value: mouseStrength },
      uMouseRadius: { value: mouseRadius },
    };

    const program = new Program(gl, { vertex, fragment, uniforms, transparent: true });
    const geometry = new Triangle(gl);
    const mesh = new Mesh(gl, { geometry, program });
    const mouseTarget = [uniforms.iMouse.value[0], uniforms.iMouse.value[1]];
    let width = 1;
    let height = 1;
    let previousTime = 0;
    let animationFrame = 0;
    let pageVisible = !document.hidden;

    const resize = () => {
      const rectangle = container.getBoundingClientRect();
      width = Math.max(1, rectangle.width);
      height = Math.max(1, rectangle.height);
      renderer.setSize(width, height);
      uniforms.iResolution.value = [gl.drawingBufferWidth, gl.drawingBufferHeight, 1];
    };

    const onPointerMove = (event) => {
      if (!mouseInteraction) return;
      const rectangle = container.getBoundingClientRect();
      const scaleFactor = renderer.dpr || 1;
      mouseTarget[0] = (event.clientX - rectangle.left) * scaleFactor;
      mouseTarget[1] = (rectangle.height - (event.clientY - rectangle.top)) * scaleFactor;
      if (mouseDampening <= 0) uniforms.iMouse.value = [...mouseTarget];
    };

    const onVisibilityChange = () => {
      pageVisible = !document.hidden;
      previousTime = 0;
    };

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(container);
    resize();
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.addEventListener("visibilitychange", onVisibilityChange);

    const loop = (time) => {
      animationFrame = window.requestAnimationFrame(loop);
      if (!pageVisible) return;

      const delta = previousTime ? Math.min(0.05, (time - previousTime) / 1000) : 0;
      previousTime = time;
      uniforms.iTime.value = time * 0.001;

      if (mouseDampening > 0) {
        const factor = 1 - Math.exp(-delta / Math.max(0.0001, mouseDampening));
        uniforms.iMouse.value[0] += (mouseTarget[0] - uniforms.iMouse.value[0]) * factor;
        uniforms.iMouse.value[1] += (mouseTarget[1] - uniforms.iMouse.value[1]) * factor;
      }

      renderer.render({ scene: mesh });
    };
    animationFrame = window.requestAnimationFrame(loop);

    return () => {
      window.cancelAnimationFrame(animationFrame);
      resizeObserver.disconnect();
      window.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      if (canvas.parentNode === container) container.removeChild(canvas);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    };
  }, [colors, dpr, flowDirection, fluidity, glow, mouseDampening, mouseInteraction, mouseRadius, mouseStrength, opacity, rimWidth, scale, sharpness, shimmer, speed, turbulence]);

  return (
    <div
      ref={containerRef}
      className={`ferrofluid-container ${className}`.trim()}
      style={{ backgroundColor }}
      aria-hidden="true"
    />
  );
}

export default Ferrofluid;
