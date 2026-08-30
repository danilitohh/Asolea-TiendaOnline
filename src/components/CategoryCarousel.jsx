import { useEffect, useMemo, useRef, useState } from "react";
import { motion, useMotionValue, useReducedMotion, useTransform } from "framer-motion";
import { ChevronLeft, ChevronRight } from "lucide-react";

import "./CategoryCarousel.css";

const GAP = 18;
const VELOCITY_THRESHOLD = 500;
const SPRING = { type: "spring", stiffness: 280, damping: 32, mass: 0.9 };

function CarouselCard({ item, index, itemWidth, offset, x, onSelect }) {
  const range = [-(index + 1) * offset, -index * offset, -(index - 1) * offset];
  const rotateY = useTransform(x, range, [42, 0, -42], { clamp: false });
  const scale = useTransform(x, range, [0.9, 1, 0.9], { clamp: true });
  const opacity = useTransform(x, range, [0.62, 1, 0.62], { clamp: true });

  return (
    <motion.article
      className="category-carousel__card"
      style={{ width: itemWidth, rotateY, scale, opacity }}
      aria-label={`${item.eyebrow}: ${item.title}`}
    >
      <img src={item.image} alt="" aria-hidden="true" draggable="false" loading="lazy" />
      <div className="category-carousel__shade" aria-hidden="true" />
      <div className="category-carousel__content">
        <span>{item.eyebrow}</span>
        <h3>{item.title}</h3>
        <button type="button" onClick={() => onSelect(item.filter)}>
          Explorar <ChevronRight aria-hidden="true" />
        </button>
      </div>
    </motion.article>
  );
}

export default function CategoryCarousel({
  items = [],
  activeFilter,
  onSelect,
  autoplay = true,
  autoplayDelay = 4200,
}) {
  const containerRef = useRef(null);
  const reduceMotion = useReducedMotion();
  const [containerWidth, setContainerWidth] = useState(960);
  const [position, setPosition] = useState(items.length > 1 ? 1 : 0);
  const [isHovered, setIsHovered] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [isJumping, setIsJumping] = useState(false);
  const x = useMotionValue(0);

  const itemWidth = Math.min(372, Math.max(252, containerWidth * (containerWidth < 620 ? 0.77 : 0.38)));
  const offset = itemWidth + GAP;
  const centerInset = Math.max(16, (containerWidth - itemWidth) / 2);
  const renderedItems = useMemo(() => {
    if (items.length <= 1) return items;
    return [items[items.length - 1], ...items, items[0]];
  }, [items]);

  const activeIndex = items.length ? (position - 1 + items.length) % items.length : 0;
  const transition = reduceMotion || isJumping ? { duration: 0 } : SPRING;

  useEffect(() => {
    if (!containerRef.current) return undefined;
    const observer = new ResizeObserver(([entry]) => setContainerWidth(entry.contentRect.width));
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const selectedIndex = items.findIndex((item) => item.filter === activeFilter);
    const baseIndex = selectedIndex >= 0 ? selectedIndex : 0;
    const start = items.length > 1 ? baseIndex + 1 : baseIndex;
    setPosition(start);
    x.set(-start * offset);
  }, [activeFilter, items, offset, x]);

  useEffect(() => {
    if (!autoplay || reduceMotion || items.length <= 1 || isHovered || isFocused) return undefined;
    const timer = window.setInterval(() => setPosition((current) => Math.min(current + 1, renderedItems.length - 1)), autoplayDelay);
    return () => window.clearInterval(timer);
  }, [autoplay, autoplayDelay, isFocused, isHovered, items.length, reduceMotion, renderedItems.length]);

  function move(direction) {
    if (items.length <= 1) return;
    setPosition((current) => Math.max(0, Math.min(current + direction, renderedItems.length - 1)));
  }

  function handleAnimationComplete() {
    if (items.length <= 1) return;
    const lastClone = renderedItems.length - 1;
    let target = null;
    if (position === lastClone) target = 1;
    if (position === 0) target = items.length;
    if (target === null) return;

    setIsJumping(true);
    setPosition(target);
    x.set(-target * offset);
    window.requestAnimationFrame(() => setIsJumping(false));
  }

  function handleDragEnd(_, info) {
    if (info.offset.x < -28 || info.velocity.x < -VELOCITY_THRESHOLD) move(1);
    else if (info.offset.x > 28 || info.velocity.x > VELOCITY_THRESHOLD) move(-1);
  }

  function handleKeyDown(event) {
    if (event.key === "ArrowRight") {
      event.preventDefault();
      move(1);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      move(-1);
    } else if ((event.key === "Enter" || event.key === " ") && items[activeIndex]) {
      event.preventDefault();
      onSelect(items[activeIndex].filter);
    }
  }

  if (!items.length) return null;

  return (
    <div
      ref={containerRef}
      className="category-carousel"
      role="region"
      aria-roledescription="carrusel"
      aria-label="Categorías de la tienda"
      tabIndex={0}
      onKeyDown={handleKeyDown}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onFocusCapture={() => setIsFocused(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setIsFocused(false);
      }}
    >
      <div className="category-carousel__viewport">
        <motion.div
          className="category-carousel__track"
          drag={items.length > 1 ? "x" : false}
          dragConstraints={{ left: -offset * Math.max(renderedItems.length - 1, 0), right: 0 }}
          dragElastic={0.12}
          style={{ x, gap: GAP, paddingInline: centerInset, perspectiveOrigin: `${position * offset + itemWidth / 2}px 50%` }}
          animate={{ x: -(position * offset) }}
          transition={transition}
          onDragEnd={handleDragEnd}
          onAnimationComplete={handleAnimationComplete}
        >
          {renderedItems.map((item, index) => (
            <CarouselCard
              key={`${item.filter}-${index}`}
              item={item}
              index={index}
              itemWidth={itemWidth}
              offset={offset}
              x={x}
              onSelect={onSelect}
            />
          ))}
        </motion.div>
      </div>

      <div className="category-carousel__controls">
        <button type="button" className="category-carousel__arrow" onClick={() => move(-1)} aria-label="Categoría anterior">
          <ChevronLeft aria-hidden="true" />
        </button>
        <div className="category-carousel__indicators" aria-label="Elegir categoría">
          {items.map((item, index) => (
            <button
              type="button"
              key={item.filter}
              className={index === activeIndex ? "is-active" : ""}
              aria-label={`Mostrar ${item.filter}`}
              aria-current={index === activeIndex ? "true" : undefined}
              onClick={() => setPosition(items.length > 1 ? index + 1 : index)}
            />
          ))}
        </div>
        <button type="button" className="category-carousel__arrow" onClick={() => move(1)} aria-label="Categoría siguiente">
          <ChevronRight aria-hidden="true" />
        </button>
      </div>

      <p className="category-carousel__hint">Desliza para descubrir · Elige una categoría para comprar</p>
      <span className="sr-only" aria-live="polite">{`Categoría ${activeIndex + 1} de ${items.length}: ${items[activeIndex]?.filter}`}</span>
    </div>
  );
}
