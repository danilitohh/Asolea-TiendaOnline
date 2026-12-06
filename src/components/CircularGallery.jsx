import { Camera, Mesh, Plane, Program, Renderer, Texture, Transform } from "ogl";
import { useEffect, useMemo, useRef, useState } from "react";
import "./CircularGallery.css";

const vertex = `
precision highp float;
attribute vec3 position;
attribute vec2 uv;
uniform mat4 modelViewMatrix;
uniform mat4 projectionMatrix;
uniform float uTime;
uniform float uSpeed;
varying vec2 vUv;
void main() {
  vUv = uv;
  vec3 point = position;
  point.z = (sin(point.x * 4.0 + uTime) * 1.5 + cos(point.y * 2.0 + uTime) * 1.5) * (0.1 + uSpeed * 0.5);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(point, 1.0);
}
`;

const fragment = `
precision highp float;
uniform vec2 uImageSizes;
uniform vec2 uPlaneSizes;
uniform sampler2D tMap;
uniform float uBorderRadius;
varying vec2 vUv;

float roundedBox(vec2 point, vec2 size, float radius) {
  vec2 distance = abs(point) - size;
  return length(max(distance, vec2(0.0))) + min(max(distance.x, distance.y), 0.0) - radius;
}

void main() {
  vec2 ratio = vec2(
    min((uPlaneSizes.x / uPlaneSizes.y) / (uImageSizes.x / uImageSizes.y), 1.0),
    min((uPlaneSizes.y / uPlaneSizes.x) / (uImageSizes.y / uImageSizes.x), 1.0)
  );
  vec2 imageUv = vec2(
    vUv.x * ratio.x + (1.0 - ratio.x) * 0.5,
    vUv.y * ratio.y + (1.0 - ratio.y) * 0.5
  );
  vec4 color = texture2D(tMap, imageUv);
  float distance = roundedBox(vUv - 0.5, vec2(0.5 - uBorderRadius), uBorderRadius);
  float alpha = 1.0 - smoothstep(-0.002, 0.002, distance);
  gl_FragColor = vec4(color.rgb, color.a * alpha);
}
`;

const textVertex = `
attribute vec3 position;
attribute vec2 uv;
uniform mat4 modelViewMatrix;
uniform mat4 projectionMatrix;
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const textFragment = `
precision highp float;
uniform sampler2D tMap;
varying vec2 vUv;
void main() {
  vec4 color = texture2D(tMap, vUv);
  if (color.a < 0.1) discard;
  gl_FragColor = color;
}
`;

function lerp(start, end, amount) {
  return start + (end - start) * amount;
}

function hexToCanvasFontSize(font) {
  return Number.parseInt(font.match(/(\d+)px/)?.[1] || "28", 10);
}

function createTextTexture(gl, text, font, color) {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  context.font = font;
  const width = Math.ceil(context.measureText(text).width) + 36;
  const height = Math.ceil(hexToCanvasFontSize(font) * 1.35) + 20;
  canvas.width = width;
  canvas.height = height;
  context.font = font;
  context.fillStyle = color;
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText(text, width / 2, height / 2);
  const texture = new Texture(gl, { generateMipmaps: false });
  texture.image = canvas;
  return { texture, width, height };
}

class GalleryMedia {
  constructor({ gl, geometry, scene, item, index, length, originalIndex, screen, viewport, bend, borderRadius, textColor, font }) {
    this.gl = gl;
    this.item = item;
    this.index = index;
    this.length = length;
    this.originalIndex = originalIndex;
    this.screen = screen;
    this.viewport = viewport;
    this.bend = bend;
    this.extra = 0;

    const texture = new Texture(gl, { generateMipmaps: false, minFilter: gl.LINEAR, magFilter: gl.LINEAR });
    const image = new window.Image();
    image.crossOrigin = "anonymous";
    image.onload = () => {
      texture.image = image;
      this.program.uniforms.uImageSizes.value = [image.naturalWidth || 1, image.naturalHeight || 1];
    };
    image.src = item.image;

    this.program = new Program(gl, {
      vertex,
      fragment,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        tMap: { value: texture },
        uPlaneSizes: { value: [1, 1] },
        uImageSizes: { value: [1, 1] },
        uSpeed: { value: 0 },
        uTime: { value: Math.random() * 100 },
        uBorderRadius: { value: borderRadius },
      },
    });
    this.plane = new Mesh(gl, { geometry, program: this.program });
    this.plane.setParent(scene);

    const titleData = createTextTexture(gl, item.text, font, textColor);
    const titleProgram = new Program(gl, {
      vertex: textVertex,
      fragment: textFragment,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      uniforms: { tMap: { value: titleData.texture } },
    });
    this.title = new Mesh(gl, { geometry: new Plane(gl), program: titleProgram });
    this.titleAspect = titleData.width / titleData.height;
    this.title.setParent(this.plane);
    this.onResize();
  }

  onResize({ screen, viewport } = {}) {
    if (screen) this.screen = screen;
    if (viewport) this.viewport = viewport;
    const scale = this.screen.height / 1500;
    this.plane.scale.y = (this.viewport.height * (900 * scale)) / this.screen.height;
    this.plane.scale.x = (this.viewport.width * (700 * scale)) / this.screen.width;
    this.program.uniforms.uPlaneSizes.value = [this.plane.scale.x, this.plane.scale.y];
    const titleHeight = this.plane.scale.y * 0.14;
    this.title.scale.set(titleHeight * this.titleAspect, titleHeight, 1);
    this.title.position.y = -this.plane.scale.y * 0.5 - titleHeight * 0.7;
    this.padding = Math.max(1.2, this.viewport.width * 0.075);
    this.width = this.plane.scale.x + this.padding;
    this.widthTotal = this.width * this.length;
    this.x = this.width * this.index;
  }

  update(scroll, direction) {
    this.plane.position.x = this.x - scroll.current - this.extra;
    const x = this.plane.position.x;
    const halfViewport = this.viewport.width / 2;
    if (this.bend === 0) {
      this.plane.position.y = 0;
      this.plane.rotation.z = 0;
    } else {
      const absoluteBend = Math.abs(this.bend);
      const radius = (halfViewport * halfViewport + absoluteBend * absoluteBend) / (2 * absoluteBend);
      const effectiveX = Math.min(Math.abs(x), halfViewport);
      const arc = radius - Math.sqrt(Math.max(0, radius * radius - effectiveX * effectiveX));
      this.plane.position.y = this.bend > 0 ? -arc : arc;
      this.plane.rotation.z = (this.bend > 0 ? -1 : 1) * Math.sign(x) * Math.asin(effectiveX / radius);
    }

    const speed = scroll.current - scroll.last;
    this.program.uniforms.uTime.value += 0.035;
    this.program.uniforms.uSpeed.value = speed;
    const planeOffset = this.plane.scale.x / 2;
    const before = this.plane.position.x + planeOffset < -halfViewport;
    const after = this.plane.position.x - planeOffset > halfViewport;
    if (direction === "right" && before) this.extra -= this.widthTotal;
    if (direction === "left" && after) this.extra += this.widthTotal;
  }
}

class GalleryEngine {
  constructor(container, options) {
    this.container = container;
    this.items = options.items;
    this.bend = options.bend;
    this.scrollSpeed = options.scrollSpeed;
    this.autoplay = options.autoplay;
    this.autoplayDelay = options.autoplayDelay;
    this.autoplayResumeDelay = options.autoplayResumeDelay;
    this.onActiveChange = options.onActiveChange;
    this.onSelect = options.onSelect;
    this.scroll = { ease: options.scrollEase, current: 0, target: 0, last: 0 };
    this.activeIndex = -1;
    this.dragDistance = 0;
    this.autoplayTimer = null;
    this.autoplayResumeTimer = null;
    this.autoplayPaused = false;

    this.renderer = new Renderer({ alpha: true, antialias: true, dpr: Math.min(window.devicePixelRatio || 1, 1.25) });
    this.gl = this.renderer.gl;
    this.gl.clearColor(0, 0, 0, 0);
    this.canvas = this.gl.canvas;
    this.canvas.style.width = "100%";
    this.canvas.style.height = "100%";
    this.container.appendChild(this.canvas);
    this.camera = new Camera(this.gl);
    this.camera.fov = 45;
    this.camera.position.z = 20;
    this.scene = new Transform();
    this.geometry = new Plane(this.gl, { heightSegments: 24, widthSegments: 40 });
    this.onResize();

    const repeatedItems = this.items.concat(this.items);
    this.medias = repeatedItems.map((item, index) => new GalleryMedia({
      gl: this.gl,
      geometry: this.geometry,
      scene: this.scene,
      item,
      index,
      length: repeatedItems.length,
      originalIndex: index % this.items.length,
      screen: this.screen,
      viewport: this.viewport,
      bend: this.bend,
      borderRadius: options.borderRadius,
      textColor: options.textColor,
      font: options.font,
    }));
    const startingOffset = this.medias[0].width * this.items.length;
    this.scroll.current = startingOffset;
    this.scroll.target = startingOffset;
    this.scroll.last = startingOffset;

    this.bindEvents();
    this.update();
    this.startAutoplay();
  }

  onResize = () => {
    this.screen = { width: Math.max(1, this.container.clientWidth), height: Math.max(1, this.container.clientHeight) };
    this.renderer.setSize(this.screen.width, this.screen.height);
    this.camera.perspective({ aspect: this.screen.width / this.screen.height });
    const fov = (this.camera.fov * Math.PI) / 180;
    const height = 2 * Math.tan(fov / 2) * this.camera.position.z;
    this.viewport = { width: height * this.camera.aspect, height };
    this.medias?.forEach((media) => media.onResize({ screen: this.screen, viewport: this.viewport }));
  };

  onWheel = (event) => {
    this.pauseAutoplay();
    const delta = event.deltaX || event.deltaY;
    this.scroll.target += Math.sign(delta) * this.scrollSpeed * 0.45;
    this.scheduleSnap();
    this.resumeAutoplaySoon();
  };

  onPointerDown = (event) => {
    this.pauseAutoplay();
    this.isDown = true;
    this.startX = event.clientX;
    this.dragStart = this.scroll.current;
    this.dragDistance = 0;
    this.container.setPointerCapture?.(event.pointerId);
  };

  onPointerMove = (event) => {
    if (!this.isDown) return;
    this.dragDistance = event.clientX - this.startX;
    this.scroll.target = this.dragStart - this.dragDistance * this.scrollSpeed * 0.018;
  };

  onPointerUp = () => {
    if (!this.isDown) return;
    this.isDown = false;
    if (Math.abs(this.dragDistance) < 6) this.selectActive();
    this.snap();
    this.resumeAutoplaySoon();
  };

  onKeyDown = (event) => {
    if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
      this.pauseAutoplay();
      event.preventDefault();
      this.scroll.target += (event.key === "ArrowRight" ? 1 : -1) * this.scrollSpeed * 2.4;
      this.scheduleSnap();
      this.resumeAutoplaySoon();
    }
    if (event.key === "Enter" || event.key === " ") {
      this.pauseAutoplay();
      event.preventDefault();
      this.selectActive();
      this.resumeAutoplaySoon();
    }
  };

  onPointerEnter = (event) => {
    if (event.pointerType !== "touch") this.pauseAutoplay();
  };

  onPointerLeave = (event) => {
    if (event.pointerType !== "touch") this.resumeAutoplaySoon();
  };

  onMouseEnter = () => {
    this.pauseAutoplay();
  };

  onMouseLeave = () => {
    this.resumeAutoplaySoon();
  };

  onFocusIn = () => {
    this.pauseAutoplay();
  };

  onFocusOut = (event) => {
    if (!event.relatedTarget || !this.container.contains(event.relatedTarget)) this.resumeAutoplaySoon();
  };

  startAutoplay() {
    if (!this.autoplay || this.autoplayPaused || this.autoplayTimer) return;
    this.autoplayTimer = window.setTimeout(() => {
      this.autoplayTimer = null;
      const width = this.medias?.[0]?.width;
      if (width) this.scroll.target += width;
      this.startAutoplay();
    }, this.autoplayDelay);
  }

  pauseAutoplay() {
    this.autoplayPaused = true;
    window.clearTimeout(this.autoplayTimer);
    this.autoplayTimer = null;
    window.clearTimeout(this.autoplayResumeTimer);
    this.autoplayResumeTimer = null;
  }

  resumeAutoplaySoon() {
    if (!this.autoplay) return;
    window.clearTimeout(this.autoplayResumeTimer);
    this.autoplayResumeTimer = window.setTimeout(() => {
      this.autoplayResumeTimer = null;
      this.autoplayPaused = false;
      this.startAutoplay();
    }, this.autoplayResumeDelay);
  }

  scheduleSnap() {
    window.clearTimeout(this.snapTimer);
    this.snapTimer = window.setTimeout(() => this.snap(), 160);
  }

  snap() {
    const width = this.medias?.[0]?.width;
    if (!width) return;
    this.scroll.target = Math.round(this.scroll.target / width) * width;
  }

  getActiveMedia() {
    return this.medias.reduce((nearest, media) => (!nearest || Math.abs(media.plane.position.x) < Math.abs(nearest.plane.position.x) ? media : nearest), null);
  }

  selectActive() {
    const active = this.getActiveMedia();
    if (active) this.onSelect?.(active.originalIndex);
  }

  update = () => {
    this.scroll.current = lerp(this.scroll.current, this.scroll.target, this.scroll.ease);
    const direction = this.scroll.current > this.scroll.last ? "right" : "left";
    this.medias.forEach((media) => media.update(this.scroll, direction));
    const active = this.getActiveMedia();
    if (active && active.originalIndex !== this.activeIndex) {
      this.activeIndex = active.originalIndex;
      this.onActiveChange?.(this.activeIndex);
    }
    this.renderer.render({ scene: this.scene, camera: this.camera });
    this.scroll.last = this.scroll.current;
    this.frame = window.requestAnimationFrame(this.update);
  };

  bindEvents() {
    this.resizeObserver = new ResizeObserver(this.onResize);
    this.resizeObserver.observe(this.container);
    this.container.addEventListener("wheel", this.onWheel, { passive: true });
    this.container.addEventListener("pointerdown", this.onPointerDown);
    this.container.addEventListener("pointermove", this.onPointerMove);
    this.container.addEventListener("pointerup", this.onPointerUp);
    this.container.addEventListener("pointercancel", this.onPointerUp);
    this.container.addEventListener("pointerenter", this.onPointerEnter);
    this.container.addEventListener("pointerleave", this.onPointerLeave);
    this.container.addEventListener("mouseenter", this.onMouseEnter);
    this.container.addEventListener("mouseleave", this.onMouseLeave);
    this.container.addEventListener("focusin", this.onFocusIn);
    this.container.addEventListener("focusout", this.onFocusOut);
    this.container.addEventListener("keydown", this.onKeyDown);
  }

  destroy() {
    window.cancelAnimationFrame(this.frame);
    window.clearTimeout(this.snapTimer);
    window.clearTimeout(this.autoplayTimer);
    window.clearTimeout(this.autoplayResumeTimer);
    this.resizeObserver.disconnect();
    this.container.removeEventListener("wheel", this.onWheel);
    this.container.removeEventListener("pointerdown", this.onPointerDown);
    this.container.removeEventListener("pointermove", this.onPointerMove);
    this.container.removeEventListener("pointerup", this.onPointerUp);
    this.container.removeEventListener("pointercancel", this.onPointerUp);
    this.container.removeEventListener("pointerenter", this.onPointerEnter);
    this.container.removeEventListener("pointerleave", this.onPointerLeave);
    this.container.removeEventListener("mouseenter", this.onMouseEnter);
    this.container.removeEventListener("mouseleave", this.onMouseLeave);
    this.container.removeEventListener("focusin", this.onFocusIn);
    this.container.removeEventListener("focusout", this.onFocusOut);
    this.container.removeEventListener("keydown", this.onKeyDown);
    if (this.canvas.parentNode === this.container) this.container.removeChild(this.canvas);
    this.gl.getExtension("WEBGL_lose_context")?.loseContext();
  }
}

export default function CircularGallery({
  items = [],
  bend = 2.5,
  textColor = "#ffffff",
  borderRadius = 0.06,
  font = "600 28px Fraunces",
  scrollSpeed = 2,
  scrollEase = 0.055,
  autoplay = true,
  autoplayDelay = 3600,
  autoplayResumeDelay = 5000,
  onItemClick,
}) {
  const containerRef = useRef(null);
  const clickRef = useRef(onItemClick);
  const [activeIndex, setActiveIndex] = useState(0);
  const [fallback, setFallback] = useState(false);
  const itemsKey = useMemo(() => items.map((item) => `${item.id || ""}:${item.text}:${item.image}`).join("|"), [items]);
  clickRef.current = onItemClick;

  useEffect(() => {
    const container = containerRef.current;
    if (!container || !items.length) return undefined;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      setFallback(true);
      return undefined;
    }
    let engine;
    try {
      engine = new GalleryEngine(container, {
        items,
        bend,
        textColor,
        borderRadius,
        font,
        scrollSpeed,
        scrollEase,
        autoplay,
        autoplayDelay,
        autoplayResumeDelay,
        onActiveChange: setActiveIndex,
        onSelect: (index) => clickRef.current?.(items[index]),
      });
    } catch {
      setFallback(true);
    }
    return () => engine?.destroy();
  }, [itemsKey, bend, textColor, borderRadius, font, scrollSpeed, scrollEase, autoplay, autoplayDelay, autoplayResumeDelay]);

  if (!items.length) return null;

  if (fallback) {
    return (
      <div className="circular-gallery circular-gallery--fallback" aria-label="Nueva colección">
        {items.map((item) => (
          <button type="button" onClick={() => onItemClick?.(item)} key={item.id || item.text}>
            <img src={item.image} alt="" loading="lazy" />
            <span>{item.text}</span>
          </button>
        ))}
      </div>
    );
  }

  const activeItem = items[activeIndex] || items[0];
  return (
    <div className="circular-gallery-shell">
      <div
        className="circular-gallery"
        ref={containerRef}
        tabIndex={0}
        role="region"
        aria-label="Galería de la nueva colección. Arrastra o usa las flechas izquierda y derecha para explorar."
      />
      <button className="circular-gallery__action" type="button" onClick={() => onItemClick?.(activeItem)}>
        Ver {activeItem.text}<span aria-hidden="true">→</span>
      </button>
    </div>
  );
}
