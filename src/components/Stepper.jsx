import { Children, useLayoutEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import "./Stepper.css";

const stepVariants = {
  enter: (direction) => ({
    x: direction >= 0 ? "12%" : "-12%",
    opacity: 0,
  }),
  center: {
    x: 0,
    opacity: 1,
  },
  exit: (direction) => ({
    x: direction >= 0 ? "-8%" : "8%",
    opacity: 0,
  }),
};

export default function Stepper({
  children,
  initialStep = 1,
  onStepChange = () => {},
  onBeforeNext = () => true,
  onFinalStepCompleted = () => true,
  backButtonText = "Volver",
  nextButtonText = "Continuar",
  completeButtonText = "Completar",
  disableStepIndicators = false,
  stepLabels = [],
  backButtonProps = {},
  nextButtonProps = {},
  className = "",
}) {
  const [currentStep, setCurrentStep] = useState(initialStep);
  const [direction, setDirection] = useState(0);
  const [transitioning, setTransitioning] = useState(false);
  const steps = Children.toArray(children);
  const totalSteps = steps.length;
  const isCompleted = currentStep > totalSteps;
  const isLastStep = currentStep === totalSteps;

  const updateStep = (nextStep) => {
    setCurrentStep(nextStep);
    if (nextStep <= totalSteps) onStepChange(nextStep);
  };

  const handleBack = () => {
    if (currentStep <= 1 || transitioning) return;
    setDirection(-1);
    updateStep(currentStep - 1);
  };

  const handleNext = async () => {
    if (transitioning || isLastStep) return;
    setTransitioning(true);
    try {
      const canContinue = await onBeforeNext(currentStep);
      if (canContinue === false) return;
      setDirection(1);
      updateStep(currentStep + 1);
    } finally {
      setTransitioning(false);
    }
  };

  const handleComplete = async () => {
    if (transitioning) return;
    setTransitioning(true);
    try {
      const completed = await onFinalStepCompleted();
      if (completed === false) return;
      setDirection(1);
      updateStep(totalSteps + 1);
    } finally {
      setTransitioning(false);
    }
  };

  const goToStep = (nextStep) => {
    if (disableStepIndicators || transitioning || nextStep === currentStep || nextStep > currentStep) return;
    setDirection(-1);
    updateStep(nextStep);
  };

  const resolvedNextText = typeof nextButtonText === "function" ? nextButtonText(currentStep) : nextButtonText;
  const navigationDisabled = transitioning || nextButtonProps.disabled;

  return (
    <div className={`checkout-stepper ${className}`.trim()}>
      <div className="checkout-stepper__progress" role="group" aria-label={`Paso ${Math.min(currentStep, totalSteps)} de ${totalSteps}`}>
        {steps.map((_, index) => {
          const stepNumber = index + 1;
          const status = currentStep === stepNumber ? "active" : currentStep > stepNumber ? "complete" : "inactive";
          return (
            <div className="checkout-stepper__progress-part" key={stepNumber}>
              <StepIndicator
                step={stepNumber}
                label={stepLabels[index]}
                status={status}
                disabled={disableStepIndicators || transitioning || stepNumber > currentStep}
                onClick={() => goToStep(stepNumber)}
              />
              {stepNumber < totalSteps ? <StepConnector complete={currentStep > stepNumber} /> : null}
            </div>
          );
        })}
      </div>

      <StepContent currentStep={currentStep} direction={direction} completed={isCompleted}>
        {steps[currentStep - 1]}
      </StepContent>

      {!isCompleted ? (
        <div className={`checkout-stepper__footer ${currentStep === 1 ? "is-first" : ""}`}>
          {currentStep > 1 ? (
            <button
              {...backButtonProps}
              className={`checkout-stepper__back ${backButtonProps.className || ""}`.trim()}
              type="button"
              onClick={handleBack}
              disabled={transitioning || backButtonProps.disabled}
            >
              {backButtonText}
            </button>
          ) : null}
          <button
            {...nextButtonProps}
            className={`checkout-stepper__next ${nextButtonProps.className || ""}`.trim()}
            type="button"
            onClick={isLastStep ? handleComplete : handleNext}
            disabled={navigationDisabled}
          >
            {isLastStep ? completeButtonText : resolvedNextText}
            <span aria-hidden="true">→</span>
          </button>
        </div>
      ) : null}
    </div>
  );
}

function StepContent({ currentStep, direction, completed, children }) {
  const [height, setHeight] = useState(0);

  return (
    <motion.div
      className="checkout-stepper__content"
      animate={{ height: completed ? 0 : height }}
      transition={{ type: "spring", stiffness: 260, damping: 30 }}
    >
      <AnimatePresence initial={false} mode="sync" custom={direction}>
        {!completed ? (
          <SlideTransition key={currentStep} direction={direction} onHeightChange={setHeight}>
            {children}
          </SlideTransition>
        ) : null}
      </AnimatePresence>
    </motion.div>
  );
}

function SlideTransition({ children, direction, onHeightChange }) {
  const contentRef = useRef(null);

  useLayoutEffect(() => {
    const element = contentRef.current;
    if (!element) return undefined;
    const updateHeight = () => onHeightChange(element.offsetHeight);
    updateHeight();
    const observer = new ResizeObserver(updateHeight);
    observer.observe(element);
    return () => observer.disconnect();
  }, [children, onHeightChange]);

  return (
    <motion.div
      ref={contentRef}
      className="checkout-stepper__slide"
      custom={direction}
      variants={stepVariants}
      initial="enter"
      animate="center"
      exit="exit"
      transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

function StepIndicator({ step, label, status, disabled, onClick }) {
  return (
    <button
      className={`checkout-stepper__indicator is-${status}`}
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-current={status === "active" ? "step" : undefined}
      aria-label={`${label || `Paso ${step}`}${status === "complete" ? ", completado" : ""}`}
    >
      <motion.span
        className="checkout-stepper__circle"
        animate={status}
        initial={false}
        variants={{
          inactive: { scale: 1, backgroundColor: "#dce8e8", color: "#56747c" },
          active: { scale: 1.06, backgroundColor: "#b7483f", color: "#ffffff" },
          complete: { scale: 1, backgroundColor: "#0a586d", color: "#ffffff" },
        }}
        transition={{ duration: 0.25 }}
      >
        {status === "complete" ? <CheckIcon /> : step}
      </motion.span>
      {label ? <span className="checkout-stepper__label">{label}</span> : null}
    </button>
  );
}

function StepConnector({ complete }) {
  return (
    <span className="checkout-stepper__connector" aria-hidden="true">
      <motion.span
        animate={{ scaleX: complete ? 1 : 0 }}
        initial={false}
        transition={{ duration: 0.35 }}
      />
    </span>
  );
}

function CheckIcon() {
  return (
    <svg className="checkout-stepper__check" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
      <motion.path
        d="M5 12.5 9.2 17 19 7"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.3 }}
      />
    </svg>
  );
}

export function Step({ children, className = "" }) {
  return <section className={`checkout-step ${className}`.trim()}>{children}</section>;
}
