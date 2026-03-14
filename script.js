/* ═══════════════════════════════════════════════════
    DEVPALETTE — JAVASCRIPT SYSTEM
    Architecture: Color Engine → DOM Layer → Animations
 ═══════════════════════════════════════════════════ */

'use strict';

// ──────────────────────────────────────────────────
// 1. UTILITY — Color Math
// ──────────────────────────────────────────────────

/**
 * Convert hex string to HSL object
 * @param {string} hex - e.g. "#00b4d8"
 * @returns {{ h: number, s: number, l: number }}
 */
function hexToHsl(hex) {
    hex = hex.replace('#', '');
    if (hex.length === 3) hex = hex.split('').map(c => c + c).join('');
    const r = parseInt(hex.slice(0, 2), 16) / 255;
    const g = parseInt(hex.slice(2, 4), 16) / 255;
    const b = parseInt(hex.slice(4, 6), 16) / 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    let h = 0, s = 0, l = (max + min) / 2;
    if (max !== min) {
        const d = max - min;
        s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
        switch (max) {
            case r: h = ((g - b) / d + (g < b ? 6 : 0)) / 6; break;
            case g: h = ((b - r) / d + 2) / 6; break;
            case b: h = ((r - g) / d + 4) / 6; break;
        }
    }
    return { h: Math.round(h * 360), s: Math.round(s * 100), l: Math.round(l * 100) };
}

/**
 * Clamp number between min and max
 */
const clamp = (val, min, max) => Math.min(Math.max(val, min), max);

/**
 * Shift hue by degrees, wrapping at 360
 */
const shiftHue = (h, deg) => (h + deg + 360) % 360;

/**
 * Produce HSL string
 */
const hsl = (h, s, l) => `hsl(${h}, ${s}%, ${l}%)`;

/**
 * Determine if a color is "dark" enough to need light text
 * Using WCAG relative luminance (simplified)
 */
function relativeLuminance(h, s, l) {
    // approximate: light colors have high L
    return l / 100;
}

// ──────────────────────────────────────────────────
// 2. SMART PALETTE ENGINE
// ──────────────────────────────────────────────────

/**
 * Generate a full UI palette from a single base color.
 * Strategy:
 *  - Primary BG: desaturate & darken base → rich dark background
 *  - Secondary: slightly lighter surface layer
 *  - Surface: mid-depth layer
 *  - Accent: base hue at high saturation, medium-high lightness
 *  - Accent dim: toned down accent for hover states
 *  - Success: shifted to green hue zone (~140°), complementing base
 *  - Warning: shifted to amber (~38°)
 *  - Error: shifted to red (~5°)
 *  - Text colors: near-white with base hue tint
 *  - Borders: subtle dark rings with hue influence
 *  - Button bg/text: accent color + contrast-aware text
 *
 * @param {string} hex - Base color hex
 * @returns {Object} palette map of CSS variable values
 */
// Current UI mode — 'dark' (default) or 'light'
let currentMode = 'dark';

function generatePalette(hex, mode) {
    mode = mode || currentMode;
    const { h, s } = hexToHsl(hex);

    // How saturated the base is
    const isMuted = s < 25;
    const baseSat = isMuted ? 30 : s;

    // Accent — vivid version of base (same for both modes)
    const accentS = clamp(baseSat * 1.05, 70, 95);
    const accentL = 55;
    const accentDimS = clamp(accentS * 0.72, 45, 72);
    const hoverL = 66;

    // Semantic colors — fixed hue zones
    const successH = 145;
    const successS = clamp(55 + baseSat * 0.1, 50, 72);
    const warningH = 38;
    const warningS = clamp(82 + baseSat * 0.08, 78, 95);
    const errorH = 3;
    const errorS = clamp(70 + baseSat * 0.08, 65, 85);

    if (mode === 'light') {
        // ── LIGHT MODE ──────────────────────────────
        const bgS    = clamp(baseSat * 0.12, 4, 14); // very low sat, near-white
        const bgL    = 97;
        const secL   = 93;
        const surL   = 88;

        const textMainS  = clamp(baseSat * 0.3, 6, 20);
        const textMutedS = clamp(baseSat * 0.25, 5, 16);

        const borderS      = clamp(bgS * 1.5, 6, 18);
        const borderBrightS = clamp(accentDimS * 0.6, 18, 45);
        const borderBrightL = 72;

        // Accent-dim adjusted for light surfaces
        const accentDimL_light = 42;

        // Button text always dark on light-mode accent
        const btnTextL = 8;

        return {
            '--primary-bg':   hsl(h, bgS, bgL),
            '--secondary':    hsl(h, bgS, secL),
            '--surface':      hsl(h, bgS, surL),
            '--accent':       hsl(h, accentS, accentL),
            '--accent-dim':   hsl(h, accentDimS, accentDimL_light),
            '--success':      hsl(successH, successS, 40),
            '--warning':      hsl(warningH, warningS, 44),
            '--error':        hsl(errorH, errorS, 50),
            '--text-main':    hsl(h, textMainS, 10),
            '--text-muted':   hsl(h, textMutedS, 42),
            '--border':       hsl(h, borderS, 82),
            '--border-bright':hsl(h, borderBrightS, borderBrightL),
            '--hover':        hsl(h, accentS, hoverL),
            '--btn-bg':       hsl(h, accentS, accentL),
            '--btn-text':     hsl(h, 14, btnTextL),
        };
    }

    // ── DARK MODE (default) ──────────────────────────
    const bgS = clamp(baseSat * 0.22, 6, 22);
    const bgL = 9;
    const secondaryL = 14;
    const surfaceL = 18;
    const accentDimL = 38;

    const textMainS  = clamp(bgS * 0.6, 8, 28);
    const textMutedS = clamp(bgS * 0.55, 8, 22);

    const borderS       = clamp(bgS * 0.85, 8, 20);
    const borderBrightS = clamp(accentDimS * 0.55, 20, 48);
    const borderBrightL = clamp(accentDimL - 4, 24, 42);

    const btnTextL = accentL > 55 ? 8 : 92;

    return {
        '--primary-bg':    hsl(h, bgS, bgL),
        '--secondary':     hsl(h, bgS, secondaryL),
        '--surface':       hsl(h, bgS, surfaceL),
        '--accent':        hsl(h, accentS, accentL),
        '--accent-dim':    hsl(h, accentDimS, accentDimL),
        '--success':       hsl(successH, successS, 48),
        '--warning':       hsl(warningH, warningS, 56),
        '--error':         hsl(errorH, errorS, 60),
        '--text-main':     hsl(h, textMainS, 92),
        '--text-muted':    hsl(h, textMutedS, 58),
        '--border':        hsl(h, borderS, 22),
        '--border-bright': hsl(h, borderBrightS, borderBrightL),
        '--hover':         hsl(h, accentS, hoverL),
        '--btn-bg':        hsl(h, accentS, accentL),
        '--btn-text':      hsl(h, 14, btnTextL),
    };
}

// Friendly token names for display
const TOKEN_META = [
    { key: '--primary-bg', name: 'Primary Background', varName: '--primary-bg' },
    { key: '--secondary', name: 'Secondary Surface', varName: '--secondary' },
    { key: '--surface', name: 'Surface Layer', varName: '--surface' },
    { key: '--accent', name: 'Accent', varName: '--accent' },
    { key: '--accent-dim', name: 'Accent Dim', varName: '--accent-dim' },
    { key: '--success', name: 'Success', varName: '--success' },
    { key: '--warning', name: 'Warning', varName: '--warning' },
    { key: '--error', name: 'Error', varName: '--error' },
    { key: '--text-main', name: 'Text Main', varName: '--text-main' },
    { key: '--text-muted', name: 'Text Muted', varName: '--text-muted' },
    { key: '--border', name: 'Border', varName: '--border' },
    { key: '--border-bright', name: 'Border Bright', varName: '--border-bright' },
    { key: '--hover', name: 'Hover State', varName: '--hover' },
    { key: '--btn-bg', name: 'Button Background', varName: '--btn-bg' },
    { key: '--btn-text', name: 'Button Text', varName: '--btn-text' },
];

// ──────────────────────────────────────────────────
// 3. DOM APPLICATOR — Apply palette to :root & preview
// ──────────────────────────────────────────────────

let currentPalette = {};

function applyPalette(palette) {
    currentPalette = palette;
    const root = document.documentElement;
    Object.entries(palette).forEach(([key, val]) => {
        root.style.setProperty(key, val);
    });

    // Update simulated alert backgrounds dynamically
    updateSimAlerts(palette);

    // Update hero glow color
    updateHeroGlow(palette['--accent']);

    // Re-render swatch grid & color list & css output
    renderPaletteGrid(palette);
    renderColorRows(palette);
    renderCssOutput(palette);
    updateParticleColor(palette['--accent']);
}

function updateSimAlerts(palette) {
    // Already done via CSS variables, but we update inline backgrounds
    // for the alert colors in the simulated site that use HSL references
    const successVal = palette['--success'];
    const warningVal = palette['--warning'];
    const errorVal = palette['--error'];
    const accentVal = palette['--accent'];

    const alertEls = document.querySelectorAll('.sim-alert');
    const colors = [successVal, warningVal, errorVal, accentVal];
    alertEls.forEach((el, i) => {
        if (colors[i]) {
            const hslStr = colors[i];
            el.style.borderLeftColor = hslStr;
            el.style.color = hslStr;
        }
    });
}

function updateHeroGlow(accentColor) {
    const glow = document.getElementById('hero-glow');
    if (glow) {
        glow.style.background = `radial-gradient(ellipse, ${accentColor.replace('hsl(', 'hsla(').replace(')', ', 0.14)')} 0%, transparent 70%)`;
    }
}

// ──────────────────────────────────────────────────
// 4. RENDER FUNCTIONS
// ──────────────────────────────────────────────────

function renderPaletteGrid(palette) {
    const grid = document.getElementById('palette-grid');
    grid.innerHTML = '';
    TOKEN_META.forEach(token => {
        const val = palette[token.key];
        if (!val) return;
        const chip = document.createElement('div');
        chip.className = 'color-chip';
        chip.setAttribute('role', 'listitem');
        chip.setAttribute('title', `Click to copy ${val}`);
        chip.innerHTML = `
      <div class="chip-swatch" style="background:${val}"></div>
      <div class="chip-info">
        <div class="chip-name">${token.name}</div>
        <div class="chip-value">${val}</div>
        <div class="chip-copy-badge">copy</div>
      </div>
    `;
        chip.addEventListener('click', () => copyToClipboard(val, token.name));
        grid.appendChild(chip);
    });
}

function renderColorRows(palette) {
    const rows = document.getElementById('color-rows');
    rows.innerHTML = '';
    TOKEN_META.forEach(token => {
        const val = palette[token.key];
        if (!val) return;
        const row = document.createElement('div');
        row.className = 'color-row';
        row.setAttribute('tabindex', '0');
        row.setAttribute('role', 'button');
        row.setAttribute('aria-label', `Copy ${token.name}: ${val}`);
        row.innerHTML = `
      <div class="color-row-dot" style="background:${val}"></div>
      <span class="color-row-name">${token.varName}</span>
      <span class="color-row-value">${val}</span>
      <button class="color-row-copy" tabindex="-1" aria-hidden="true">copy</button>
    `;
        row.addEventListener('click', () => copyToClipboard(val, token.varName));
        row.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') copyToClipboard(val, token.varName); });
        rows.appendChild(row);
    });
}

function renderCssOutput(palette) {
    const out = document.getElementById('css-output');
    const lines = TOKEN_META.map(t => {
        if (!palette[t.key]) return '';
        return `  <span class="tok-var">${t.key}</span><span class="tok-punct">:</span> <span class="tok-val">${palette[t.key]}</span><span class="tok-punct">;</span>`;
    }).filter(Boolean);

    out.innerHTML =
        `<span class="tok-selector">:root</span> <span class="tok-punct">{</span>\n` +
        lines.join('\n') +
        `\n<span class="tok-punct">}</span>`;
}

function buildCssString(palette) {
    const lines = TOKEN_META.map(t => palette[t.key] ? `  ${t.key}: ${palette[t.key]};` : '').filter(Boolean);
    return `:root {\n${lines.join('\n')}\n}`;
}

// ──────────────────────────────────────────────────
// 5. CLIPBOARD & TOAST
// ──────────────────────────────────────────────────

let toastTimeout = null;

function showToast(msg) {
    const toast = document.getElementById('toast');
    const toastMsg = document.getElementById('toast-msg');
    toastMsg.textContent = msg;
    toast.classList.add('show');
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => toast.classList.remove('show'), 2400);
}

function copyToClipboard(text, label = '') {
    // Try Modern API
    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(() => {
            showToast(label ? `Copied ${label}` : 'Copied!');
        }).catch(err => {
            console.error('Clipboard API failed, using fallback', err);
            fallbackCopy(text, label);
        });
    } else {
        fallbackCopy(text, label);
    }
}

function fallbackCopy(text, label) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    ta.style.top = '0';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    try {
        const successful = document.execCommand('copy');
        if (successful) showToast(label ? `Copied ${label}` : 'Copied!');
        else showToast('Copy failed');
    } catch (err) {
        console.error('Fallback copy failed', err);
        showToast('Copy failed');
    }
    document.body.removeChild(ta);
}

// ──────────────────────────────────────────────────
// 6. COLOR PICKER & INPUTS
// ──────────────────────────────────────────────────

let activeHex = '#00b4d8';

function setColor(hex) {
    hex = hex.trim();
    if (!/^#[0-9a-fA-F]{6}$/.test(hex)) return;
    activeHex = hex;

    // Update preset dot active state
    document.querySelectorAll('.preset-dot').forEach(dot => {
        dot.classList.toggle('active', dot.dataset.color.toLowerCase() === hex.toLowerCase());
    });

    applyPalette(generatePalette(hex));
}

document.querySelectorAll('.preset-dot').forEach(dot => {
    dot.addEventListener('click', () => {
        setColor(dot.dataset.color);
        // Sync all preset dots (inline and menu)
        document.querySelectorAll('.preset-dot').forEach(d => {
            d.classList.toggle('active', d.dataset.color === dot.dataset.color);
        });
    });
});

// Mode toggle buttons
document.querySelectorAll('.mode-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        const newMode = btn.dataset.mode;
        if (newMode === currentMode) return;
        currentMode = newMode;

        // Update ALL mode buttons (inline and menu)
        document.querySelectorAll('.mode-btn').forEach(b => {
            const isActive = b.dataset.mode === currentMode;
            b.classList.toggle('active', isActive);
            b.setAttribute('aria-pressed', isActive ? 'true' : 'false');
        });

        // Toggle body class
        document.body.classList.toggle('light-mode', currentMode === 'light');

        // Re-generate
        applyPalette(generatePalette(activeHex));
    });
});

// Copy buttons
document.getElementById('copy-root-btn').addEventListener('click', () => {
    copyToClipboard(buildCssString(currentPalette), ':root variables');
});
document.getElementById('copy-css-vars-btn').addEventListener('click', () => {
    copyToClipboard(buildCssString(currentPalette), ':root variables');
});
document.getElementById('copy-all-values').addEventListener('click', () => {
    const allVals = TOKEN_META.map(t => `${t.varName}: ${currentPalette[t.key]}`).filter(Boolean).join('\n');
    copyToClipboard(allVals, 'all color tokens');
});

document.getElementById('scroll-to-export').addEventListener('click', () => {
    document.getElementById('export-section').scrollIntoView({ behavior: 'smooth' });
});

// Mobile menu-specific listeners
document.getElementById('menu-copy-root-btn').addEventListener('click', () => {
    copyToClipboard(buildCssString(currentPalette), ':root variables');
});
document.getElementById('menu-scroll-to-export').addEventListener('click', () => {
    closeMenu();
    document.getElementById('export-section').scrollIntoView({ behavior: 'smooth' });
});

// Hamburger Toggle
const hamburger = document.getElementById('hamburger-btn');
const navMenu = document.getElementById('nav-menu');

function toggleMenu() {
    const isOpen = hamburger.classList.toggle('active');
    navMenu.classList.toggle('active');
    hamburger.setAttribute('aria-expanded', isOpen);
    navMenu.setAttribute('aria-hidden', !isOpen);
}

function closeMenu() {
    hamburger.classList.remove('active');
    navMenu.classList.remove('active');
    hamburger.setAttribute('aria-expanded', 'false');
    navMenu.setAttribute('aria-hidden', 'true');
}

hamburger.addEventListener('click', toggleMenu);

// Close menu on click outside
document.addEventListener('click', (e) => {
    if (!navMenu.contains(e.target) && !hamburger.contains(e.target) && navMenu.classList.contains('active')) {
        closeMenu();
    }
});

// ──────────────────────────────────────────────────
// 7. PARTICLE SYSTEM
// ──────────────────────────────────────────────────

const canvas = document.getElementById('particle-canvas');
const ctx = canvas.getContext('2d');
let particles = [];
let particleColor = { h: 195, s: 90, l: 55 };
let animId;

function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
}

function updateParticleColor(accentHsl) {
    // Parse HSL string
    const match = accentHsl.match(/hsl\((\d+),\s*(\d+)%,\s*(\d+)%\)/);
    if (match) {
        particleColor = { h: +match[1], s: +match[2], l: +match[3] };
    }
}

class Particle {
    constructor() { this.reset(); }
    reset() {
        this.x = Math.random() * canvas.width;
        this.y = Math.random() * canvas.height;
        this.vx = (Math.random() - 0.5) * 0.35;
        this.vy = (Math.random() - 0.5) * 0.35;
        this.r = Math.random() * 1.8 + 0.4;
        this.alpha = Math.random() * 0.5 + 0.15;
        this.life = 0;
        this.maxLife = Math.random() * 400 + 200;
    }
    update() {
        this.x += this.vx;
        this.y += this.vy;
        this.life++;
        if (this.life > this.maxLife || this.x < 0 || this.x > canvas.width || this.y < 0 || this.y > canvas.height) {
            this.reset();
        }
    }
    draw() {
        const { h, s, l } = particleColor;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.r, 0, Math.PI * 2);
        ctx.fillStyle = `hsla(${h}, ${s}%, ${l}%, ${this.alpha})`;
        ctx.fill();
    }
}

function initParticles(count = 110) {
    particles = [];
    for (let i = 0; i < count; i++) particles.push(new Particle());
}

function drawLines() {
    const maxDist = 110;
    for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
            const dx = particles[i].x - particles[j].x;
            const dy = particles[i].y - particles[j].y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            if (dist < maxDist) {
                const { h, s, l } = particleColor;
                const alpha = (1 - dist / maxDist) * 0.12;
                ctx.beginPath();
                ctx.moveTo(particles[i].x, particles[i].y);
                ctx.lineTo(particles[j].x, particles[j].y);
                ctx.strokeStyle = `hsla(${h}, ${s}%, ${l}%, ${alpha})`;
                ctx.lineWidth = 0.5;
                ctx.stroke();
            }
        }
    }
}

function animateParticles() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    particles.forEach(p => { p.update(); p.draw(); });
    drawLines();
    animId = requestAnimationFrame(animateParticles);
}

// ──────────────────────────────────────────────────
// 8. GSAP ANIMATIONS
// ──────────────────────────────────────────────────

function initGSAP() {
    gsap.registerPlugin(ScrollTrigger);

    // ── Hero entrance animations ──
    const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
    tl.to('.hero-eyebrow', { opacity: 1, y: 0, duration: 0.7, delay: 0.3 })
        .to('.hero-headline', { opacity: 1, y: 0, duration: 0.8 }, '-=0.4')
        .to('.hero-sub', { opacity: 1, y: 0, duration: 0.7 }, '-=0.5')
        .to('.hero-cta-row', { opacity: 1, y: 0, duration: 0.6 }, '-=0.4');

    // Set initial y offsets
    gsap.set(['.hero-eyebrow', '.hero-headline', '.hero-sub', '.hero-cta-row'], { y: 28 });

    // ── Palette grid stagger on scroll ──
    ScrollTrigger.create({
        trigger: '#palette-section',
        start: 'top 78%',
        onEnter: () => {
            gsap.fromTo('.color-chip',
                { opacity: 0, y: 36, scale: 0.94 },
                { opacity: 1, y: 0, scale: 1, duration: 0.55, stagger: 0.045, ease: 'back.out(1.3)' }
            );
        },
        once: true
    });

    // ── Browser chrome parallax ──
    ScrollTrigger.create({
        trigger: '#preview-section',
        start: 'top 80%',
        onEnter: () => {
            gsap.fromTo('.browser-chrome',
                { opacity: 0, y: 60, scale: 0.97 },
                { opacity: 1, y: 0, scale: 1, duration: 0.9, ease: 'power3.out' }
            );
        },
        once: true
    });

    // ── Export section slide in ──
    ScrollTrigger.create({
        trigger: '#export-section',
        start: 'top 80%',
        onEnter: () => {
            gsap.fromTo(['.color-list-panel', '.css-panel'],
                { opacity: 0, x: (i) => i === 0 ? -40 : 40 },
                { opacity: 1, x: 0, duration: 0.7, stagger: 0.12, ease: 'power3.out' }
            );
        },
        once: true
    });

    // ── Footer fade ──
    ScrollTrigger.create({
        trigger: '.main-footer',
        start: 'top 88%',
        onEnter: () => {
            gsap.fromTo('.main-footer',
                { opacity: 0 },
                { opacity: 1, duration: 0.8, ease: 'power2.out' }
            );
        },
        once: true
    });

    // ── Section label slide in ──
    document.querySelectorAll('.section-label').forEach(el => {
        gsap.fromTo(el,
            { opacity: 0, x: -16 },
            {
                opacity: 1, x: 0, duration: 0.5,
                scrollTrigger: { trigger: el, start: 'top 85%', once: true }
            }
        );
    });

    // ── Section titles ──
    document.querySelectorAll('.section-title').forEach(el => {
        gsap.fromTo(el,
            { opacity: 0, y: 20 },
            {
                opacity: 1, y: 0, duration: 0.65,
                scrollTrigger: { trigger: el, start: 'top 85%', once: true }
            }
        );
    });

    // ── Control strip accent border on scroll ──
    ScrollTrigger.create({
        trigger: '#app-wrapper',
        start: 'top -80',
        onEnter: () => {
            gsap.to('#control-strip', { borderBottomColor: 'var(--border-bright)', duration: 0.5 });
        },
        onLeaveBack: () => {
            gsap.to('#control-strip', { borderBottomColor: 'var(--border)', duration: 0.5 });
        }
    });

    // ── Smooth scroll for anchor links ──
    document.querySelectorAll('a[href^="#"]').forEach(link => {
        link.addEventListener('click', e => {
            e.preventDefault();
            const target = document.querySelector(link.getAttribute('href'));
            if (target) gsap.to(window, { scrollTo: target, duration: 1, ease: 'power3.inOut' });
        });
    });
}

// ──────────────────────────────────────────────────
// 9. INIT
// ──────────────────────────────────────────────────

function init() {
    // Canvas setup
    resizeCanvas();
    initParticles();
    animateParticles();
    window.addEventListener('resize', () => {
        resizeCanvas();
        particles.forEach(p => p.reset());
    });

    // Initial palette from default color
    setColor('#00b4d8');

    // GSAP
    initGSAP();

    // Keyboard shortcut: Ctrl+Shift+C = copy :root
    document.addEventListener('keydown', e => {
        if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === 'C') {
            e.preventDefault();
            copyToClipboard(buildCssString(currentPalette), ':root variables');
        }
    });
}

// Wait for GSAP + ScrollTrigger to load
window.addEventListener('load', init);