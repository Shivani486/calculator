// --- Canvas Particle System (GPU-friendly, requestAnimationFrame) ---
(function initParticleBackground() {
    const canvas = document.getElementById("bg-canvas");
    const ctx = canvas.getContext("2d");
  
    let particles = [];
    let width = window.innerWidth;
    let height = window.innerHeight;
  
    function resize() {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * window.devicePixelRatio;
      canvas.height = height * window.devicePixelRatio;
      ctx.setTransform(window.devicePixelRatio, 0, 0, window.devicePixelRatio, 0, 0);
    }
  
    window.addEventListener("resize", resize);
    resize();
  
    function createParticles(count) {
      particles = [];
      for (let i = 0; i < count; i++) {
        particles.push({
          x: Math.random() * width,
          y: Math.random() * height,
          radius: Math.random() * 2 + 0.5,
          speedY: Math.random() * 0.5 + 0.1,
          alpha: Math.random() * 0.8 + 0.2,
          hue: 190 + Math.random() * 80
        });
      }
    }
  
    createParticles(140);
  
    function animate() {
      ctx.clearRect(0, 0, width, height);
  
      for (const p of particles) {
        p.y -= p.speedY;
        if (p.y < -10) {
          p.y = height + 10;
          p.x = Math.random() * width;
        }
  
        const gradient = ctx.createRadialGradient(
          p.x,
          p.y,
          0,
          p.x,
          p.y,
          p.radius * 4
        );
        gradient.addColorStop(0, `hsla(${p.hue}, 85%, 70%, ${p.alpha})`);
        gradient.addColorStop(1, "hsla(210, 100%, 6%, 0)");
  
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius * 4, 0, Math.PI * 2);
        ctx.fill();
      }
  
      requestAnimationFrame(animate);
    }
  
    requestAnimationFrame(animate);
  })();
  
  // --- Parallax tilt for the calculator card ---
  (function initParallax() {
    const card = document.getElementById("calculator-card");
    if (!card) return;
  
    const maxRotateX = 16;
    const maxRotateY = 16;
  
    function handleMove(e) {
      const rect = card.getBoundingClientRect();
      const x = e.clientX ?? (e.touches && e.touches[0].clientX);
      const y = e.clientY ?? (e.touches && e.touches[0].clientY);
      if (x == null || y == null) return;
  
      const relativeX = (x - rect.left) / rect.width; // 0 → 1
      const relativeY = (y - rect.top) / rect.height;
  
      const rotateY = (relativeX - 0.5) * 2 * maxRotateY;
      const rotateX = (0.5 - relativeY) * 2 * maxRotateX;
  
      card.style.transform = `
        rotateX(${rotateX.toFixed(2)}deg)
        rotateY(${rotateY.toFixed(2)}deg)
        translateZ(26px)
      `;
    }
  
    function resetTilt() {
      card.style.transform = `
        rotateX(16deg)
        rotateY(-18deg)
        translateZ(0)
      `;
    }
  
    card.addEventListener("pointermove", handleMove);
    card.addEventListener("pointerleave", resetTilt);
  })();
  
  // --- Calculator Logic (robust, no rubbish values) ---
  
  const OPERATOR_CONFIG = {
    add: {
      symbol: "+",
      fn: (a, b) => a + b
    },
    subtract: {
      symbol: "−",
      fn: (a, b) => a - b
    },
    multiply: {
      symbol: "×",
      fn: (a, b) => a * b
    },
    divide: {
      symbol: "÷",
      fn: (a, b) => (b === 0 ? Infinity : a / b)
    }
  };
  
  class Calculator {
    constructor(displayEl, historyEl) {
      this.displayEl = displayEl;
      this.historyEl = historyEl;
  
      this.displayValue = "0";         // string shown on screen
      this.firstOperand = null;        // number
      this.waitingForSecondOperand = false;
      this.operator = null;            // 'add' | 'subtract' | 'multiply' | 'divide' | null
      this.justEvaluated = false;
  
      this.updateDisplay();
    }
  
    reset() {
      this.displayValue = "0";
      this.firstOperand = null;
      this.waitingForSecondOperand = false;
      this.operator = null;
      this.justEvaluated = false;
      this.displayEl.classList.remove("error");
      if (this.historyEl) this.historyEl.textContent = "";
      this.updateDisplay();
    }
  
    setError() {
      this.displayValue = "Error";
      this.firstOperand = null;
      this.operator = null;
      this.waitingForSecondOperand = false;
      this.justEvaluated = false;
      this.displayEl.classList.add("error");
      if (this.historyEl) this.historyEl.textContent = "";
      this.displayEl.textContent = this.displayValue;
    }
  
    updateDisplay() {
      this.displayEl.textContent = this.displayValue;
      if (this.displayValue === "Error") {
        this.displayEl.classList.add("error");
      } else {
        this.displayEl.classList.remove("error");
      }
  
      if (this.historyEl) {
        if (this.firstOperand != null && this.operator) {
          const symbol = OPERATOR_CONFIG[this.operator]?.symbol ?? "";
          this.historyEl.textContent = `${this.formatNumber(this.firstOperand)} ${symbol}`;
        } else {
          this.historyEl.textContent = "";
        }
      }
    }
  
    formatNumber(num) {
      if (!Number.isFinite(num)) return "Error";
  
      if (Math.abs(num) > 1e12 || (Math.abs(num) !== 0 && Math.abs(num) < 1e-9)) {
        return num.toExponential(6);
      }
      const rounded = Math.round(num * 1e9) / 1e9;
      return String(rounded);
    }
  
    inputDigit(digit) {
      if (this.displayValue === "Error") {
        this.displayValue = digit;
        this.justEvaluated = false;
        this.updateDisplay();
        return;
      }
  
      if (this.waitingForSecondOperand) {
        this.displayValue = digit;
        this.waitingForSecondOperand = false;
        this.justEvaluated = false;
        this.updateDisplay();
        return;
      }
  
      if (this.displayValue === "0") {
        this.displayValue = digit;
      } else {
        this.displayValue += digit;
      }
      this.justEvaluated = false;
      this.updateDisplay();
    }
  
    inputDecimal() {
      if (this.displayValue === "Error") {
        this.displayValue = "0.";
        this.justEvaluated = false;
        this.waitingForSecondOperand = false;
        this.updateDisplay();
        return;
      }
  
      if (this.waitingForSecondOperand) {
        this.displayValue = "0.";
        this.waitingForSecondOperand = false;
        this.updateDisplay();
        return;
      }
  
      if (!this.displayValue.includes(".")) {
        this.displayValue += ".";
        this.updateDisplay();
      }
    }
  
    percent() {
      if (this.displayValue === "Error") return;
      const value = parseFloat(this.displayValue);
      if (isNaN(value)) return;
      const result = value / 100;
      this.displayValue = this.formatNumber(result);
      this.updateDisplay();
    }
  
    deleteDigit() {
      if (this.displayValue === "Error") {
        this.reset();
        return;
      }
  
      if (this.waitingForSecondOperand) {
        // If user pressed operator then Backspace, just keep current display.
        return;
      }
  
      if (this.displayValue.length <= 1 || (this.displayValue.length === 2 && this.displayValue.startsWith("-"))) {
        this.displayValue = "0";
      } else {
        this.displayValue = this.displayValue.slice(0, -1);
      }
      this.updateDisplay();
    }
  
    handleOperator(nextOperator) {
      if (!(nextOperator in OPERATOR_CONFIG)) return;
      if (this.displayValue === "Error") return;
  
      const inputValue = parseFloat(this.displayValue);
      if (isNaN(inputValue)) return;
  
      if (this.operator && this.waitingForSecondOperand) {
        // User changed operator before typing second operand
        this.operator = nextOperator;
        this.updateDisplay();
        return;
      }
  
      if (this.firstOperand == null) {
        this.firstOperand = inputValue;
      } else if (this.operator) {
        const currentOperator = this.operator;
        const fn = OPERATOR_CONFIG[currentOperator].fn;
        const result = fn(this.firstOperand, inputValue);
  
        if (!Number.isFinite(result)) {
          this.setError();
          return;
        }
  
        this.firstOperand = result;
        this.displayValue = this.formatNumber(result);
      }
  
      this.operator = nextOperator;
      this.waitingForSecondOperand = true;
      this.justEvaluated = false;
      this.updateDisplay();
    }
  
    handleEquals() {
      if (this.displayValue === "Error") return;
  
      const inputValue = parseFloat(this.displayValue);
      if (this.operator == null || this.firstOperand == null || isNaN(inputValue)) {
        // Nothing to compute
        return;
      }
  
      const fn = OPERATOR_CONFIG[this.operator].fn;
      const result = fn(this.firstOperand, inputValue);
  
      if (!Number.isFinite(result)) {
        this.setError();
        return;
      }
  
      this.displayValue = this.formatNumber(result);
      this.firstOperand = null;
      this.operator = null;
      this.waitingForSecondOperand = false;
      this.justEvaluated = true;
      if (this.historyEl) this.historyEl.textContent = "";
      this.updateDisplay();
    }
  }
  
  // --- UI Wiring, Ripple, Keyboard Support ---
  (function initCalculatorUI() {
    const displayEl = document.getElementById("display");
    const historyEl = document.getElementById("history");
    const keypad = document.getElementById("keypad");
    const calc = new Calculator(displayEl, historyEl);
  
    const operatorButtons = Array.from(
      keypad.querySelectorAll("[data-operator]")
    );
  
    function setActiveOperator(operatorKey) {
      operatorButtons.forEach((btn) => {
        if (btn.dataset.operator === operatorKey) {
          btn.classList.add("active-op");
        } else {
          btn.classList.remove("active-op");
        }
      });
    }
  
    function clearActiveOperator() {
      operatorButtons.forEach((btn) => btn.classList.remove("active-op"));
    }
  
    // Ripple effect on click
    function createRipple(e, btn) {
      const rect = btn.getBoundingClientRect();
      const ripple = document.createElement("span");
      ripple.classList.add("ripple");
  
      const size = Math.max(rect.width, rect.height);
      ripple.style.width = ripple.style.height = `${size}px`;
      const x = e.clientX - rect.left - size / 2;
      const y = e.clientY - rect.top - size / 2;
      ripple.style.left = `${x}px`;
      ripple.style.top = `${y}px`;
  
      btn.appendChild(ripple);
      ripple.addEventListener("animationend", () => {
        ripple.remove();
      });
    }
  
    keypad.addEventListener("click", (e) => {
      const btn = e.target.closest("button");
      if (!btn) return;
  
      createRipple(e, btn);
  
      if (btn.dataset.digit != null) {
        calc.inputDigit(btn.dataset.digit);
        return;
      }
  
      if (btn.dataset.decimal != null) {
        calc.inputDecimal();
        return;
      }
  
      if (btn.dataset.operator) {
        const op = btn.dataset.operator;
        calc.handleOperator(op);
        setActiveOperator(op);
        return;
      }
  
      const action = btn.dataset.action;
      switch (action) {
        case "clear":
          calc.reset();
          clearActiveOperator();
          break;
        case "delete":
          calc.deleteDigit();
          break;
        case "percent":
          calc.percent();
          break;
        case "equals":
          calc.handleEquals();
          clearActiveOperator();
          break;
        default:
          break;
      }
    });
  
    // Keyboard support
    window.addEventListener("keydown", (e) => {
      const key = e.key;
  
      if (/\d/.test(key)) {
        calc.inputDigit(key);
        clearActiveOperator();
        flashMatchingButton(`[data-digit="${key}"]`);
        return;
      }
  
      if (key === "." || key === ",") {
        calc.inputDecimal();
        clearActiveOperator();
        flashMatchingButton("[data-decimal]");
        return;
      }
  
      if (key === "+" || key === "-" || key === "*" || key === "/") {
        let op;
        if (key === "+") op = "add";
        if (key === "-") op = "subtract";
        if (key === "*") op = "multiply";
        if (key === "/") op = "divide";
        calc.handleOperator(op);
        setActiveOperator(op);
        flashMatchingButton(`[data-operator="${op}"]`);
        return;
      }
  
      if (key === "Enter" || key === "=") {
        calc.handleEquals();
        clearActiveOperator();
        flashMatchingButton("[data-action='equals']");
        e.preventDefault();
        return;
      }
  
      if (key === "Backspace") {
        calc.deleteDigit();
        flashMatchingButton("[data-action='delete']");
        return;
      }
  
      if (key === "Escape") {
        calc.reset();
        clearActiveOperator();
        flashMatchingButton("[data-action='clear']");
        return;
      }
  
      if (key === "%") {
        calc.percent();
        flashMatchingButton("[data-action='percent']");
        return;
      }
    });
  
    function flashMatchingButton(selector) {
      const btn = keypad.querySelector(selector);
      if (!btn) return;
      btn.classList.add("kbd-flash");
      setTimeout(() => btn.classList.remove("kbd-flash"), 120);
    }
  })();
  