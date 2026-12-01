/* Elumina IA — efeitos da direção "Noturno cinematográfico".
   Tudo em JS puro, sem dependências. Com prefers-reduced-motion, cada efeito
   mostra o estado final e não anima. */
(function () {
    'use strict';

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const finePointer = window.matchMedia('(pointer: fine)').matches;
    const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

    /* ── Feixes: fios de luz em cobalto que ondulam e desviam do cursor ── */
    function beams(canvas) {
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        const host = canvas.parentElement;
        const soft = canvas.classList.contains('beams-soft');
        // ponto horizontal (0 a 1) onde os fios se juntam; no hero da home fica atrás do símbolo
        const focus = parseFloat(canvas.dataset.focus) || 0.62;
        const LINES = soft ? 18 : 30;
        let w = 0, h = 0, dpr = 1, raf = 0, visible = true, t = Math.random() * 100;
        const mouse = { x: -9999, y: -9999, tx: -9999, ty: -9999 };

        function resize() {
            const r = host.getBoundingClientRect();
            dpr = Math.min(window.devicePixelRatio || 1, 2);
            w = r.width; h = r.height;
            canvas.width = Math.round(w * dpr);
            canvas.height = Math.round(h * dpr);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        }

        function draw() {
            ctx.clearRect(0, 0, w, h);
            ctx.globalCompositeOperation = 'source-over'; // fundo claro: linhas desenhadas por cima, sem somar luz
            mouse.x += (mouse.tx - mouse.x) * 0.08;
            mouse.y += (mouse.ty - mouse.y) * 0.08;

            const cy = h * (soft ? 0.5 : 0.42);
            const spread = Math.min(h * 0.5, 420);
            const step = Math.max(6, w / 220);

            for (let i = 0; i < LINES; i++) {
                const k = i / (LINES - 1) - 0.5;              // -0.5 .. 0.5
                const alpha = 0.06 + 0.32 * Math.pow(1 - Math.abs(k) * 2, 1.6);
                ctx.strokeStyle = i % 5 === 0 ? `rgba(37,65,196,${alpha})` : `rgba(54,85,220,${alpha * 0.8})`;
                ctx.lineWidth = i % 7 === 0 ? 1.4 : 1;
                ctx.beginPath();
                for (let x = -20; x <= w + 20; x += step) {
                    const u = x / w;
                    // os fios se juntam no meio e abrem nas pontas
                    const env = 0.18 + 0.82 * Math.pow(Math.abs(u - focus) * 1.6, 1.2);
                    let y = cy + k * spread * env
                        + Math.sin(u * 5.2 + t * 0.6 + i * 0.18) * 26
                        + Math.sin(u * 11.0 - t * 0.9 + i * 0.07) * 9;
                    const dx = x - mouse.x, dy = y - mouse.y;
                    const d2 = dx * dx + dy * dy;
                    if (d2 < 90000) {
                        const f = Math.exp(-d2 / 14000);
                        y += (dy >= 0 ? 1 : -1) * 70 * f;
                    }
                    if (x === -20) ctx.moveTo(x, y); else ctx.lineTo(x, y);
                }
                ctx.stroke();
            }
            ctx.globalCompositeOperation = 'source-over';
        }

        function loop() {
            t += 0.012;
            draw();
            raf = visible ? requestAnimationFrame(loop) : 0;
        }

        resize();
        window.addEventListener('resize', () => { resize(); if (reduce) draw(); }, { passive: true });

        if (reduce) { draw(); return; }

        host.addEventListener('pointermove', e => {
            const r = canvas.getBoundingClientRect();
            mouse.tx = e.clientX - r.left;
            mouse.ty = e.clientY - r.top;
            if (mouse.x < -1000) { mouse.x = mouse.tx; mouse.y = mouse.ty; }
        });
        host.addEventListener('pointerleave', () => { mouse.tx = -9999; mouse.ty = -9999; });

        new IntersectionObserver(([entry]) => {
            visible = entry.isIntersecting && !document.hidden;
            if (visible && !raf) raf = requestAnimationFrame(loop);
        }).observe(host);
        document.addEventListener('visibilitychange', () => {
            visible = !document.hidden;
            if (visible && !raf) raf = requestAnimationFrame(loop);
        });
    }

    /* ── Título palavra a palavra ── */
    function splitWords(el) {
        el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim());
        if (reduce) return;
        let i = 0;
        const wrap = node => {
            const s = document.createElement('span');
            s.className = 'split-word';
            s.style.setProperty('--i', i++);
            s.setAttribute('aria-hidden', 'true');
            return s;
        };
        [...el.childNodes].forEach(node => {
            if (node.nodeType === Node.TEXT_NODE) {
                const frag = document.createDocumentFragment();
                node.textContent.split(/(\s+)/).forEach(part => {
                    if (!part) return;
                    if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
                    const s = wrap(); s.textContent = part; frag.appendChild(s);
                });
                node.replaceWith(frag);
            } else if (node.nodeType === Node.ELEMENT_NODE) {
                const s = wrap(); node.replaceWith(s); s.appendChild(node);
            }
        });
    }

    /* ── Holofote nos cards ── */
    function spotlights() {
        if (!finePointer) return;
        document.querySelectorAll('.spot').forEach(el => {
            el.addEventListener('pointermove', e => {
                const r = el.getBoundingClientRect();
                el.style.setProperty('--mx', `${e.clientX - r.left}px`);
                el.style.setProperty('--my', `${e.clientY - r.top}px`);
            });
        });
    }

    /* ── Botões magnéticos ── */
    function magnetic() {
        if (!finePointer || reduce) return;
        document.querySelectorAll('[data-magnetic]').forEach(el => {
            el.style.transition = 'transform 0.4s cubic-bezier(0.22, 1, 0.36, 1), background-color 0.2s ease';
            el.addEventListener('pointermove', e => {
                const r = el.getBoundingClientRect();
                const dx = e.clientX - (r.left + r.width / 2);
                const dy = e.clientY - (r.top + r.height / 2);
                el.style.transform = `translate(${clamp(dx * 0.22, -10, 10)}px, ${clamp(dy * 0.35, -8, 8)}px)`;
            });
            el.addEventListener('pointerleave', () => { el.style.transform = ''; });
        });
    }

    /* ── Console do agente: as etapas acendem em sequência ── */
    function consoleLog() {
        const log = document.querySelector('.console-log');
        if (!log) return;
        const items = [...log.children];
        if (reduce) { items.forEach(li => li.classList.add('is-on')); return; }
        let n = 0, timer = 0;
        const tick = () => {
            if (n < items.length) { items[n++].classList.add('is-on'); timer = setTimeout(tick, 750); }
            else { timer = setTimeout(() => { items.forEach(li => li.classList.remove('is-on')); n = 0; tick(); }, 2600); }
        };
        new IntersectionObserver(([entry]) => {
            if (entry.isIntersecting && !timer) tick();
            else if (!entry.isIntersecting && timer) { clearTimeout(timer); timer = 0; }
        }, { threshold: 0.4 }).observe(log);
    }

    /* ── Efeitos ligados à rolagem ── */
    function scrollEffects() {
        const stages = document.querySelector('.stages');
        const method = document.querySelector('.method');
        const scrub = document.querySelector('[data-scrub]');
        let words = [];

        if (scrub) {
            scrub.setAttribute('aria-label', scrub.textContent.trim());
            scrub.innerHTML = scrub.textContent.trim().split(/\s+/)
                .map(w => `<span class="w" aria-hidden="true">${w}</span>`).join(' ');
            words = [...scrub.querySelectorAll('.w')];
        }

        if (reduce) {
            stages?.querySelectorAll('.stage').forEach(s => s.classList.add('is-on'));
            stages?.style.setProperty('--p', 1);
            method?.style.setProperty('--p', 1);
            method?.querySelectorAll('.method-steps li').forEach(s => s.classList.add('is-on'));
            return;
        }

        let ticking = false;
        const update = () => {
            ticking = false;
            const vh = window.innerHeight;

            if (stages) {
                const track = stages.querySelector('.stages-track');
                const r = track.getBoundingClientRect();
                const p = clamp((vh * 0.6 - r.top) / r.height);
                stages.style.setProperty('--p', p.toFixed(3));
                stages.querySelectorAll('.stage').forEach(s => {
                    s.classList.toggle('is-on', s.getBoundingClientRect().top < vh * 0.62);
                });
            }

            if (method) {
                const r = method.getBoundingClientRect();
                const p = clamp((vh * 0.7 - r.top) / (r.height * 0.75));
                method.style.setProperty('--p', p.toFixed(3));
                method.querySelectorAll('.method-steps li').forEach((li, i) => {
                    li.classList.toggle('is-on', p >= (i + 0.6) / 4.2);
                });
            }

            if (words.length) {
                const r = scrub.getBoundingClientRect();
                const p = clamp((vh * 0.85 - r.top) / (r.height + vh * 0.3));
                const lit = p * words.length * 1.15;
                words.forEach((w, i) => w.style.setProperty('--o', (0.16 + 0.84 * clamp(lit - i)).toFixed(2)));
            }
        };
        const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
        window.addEventListener('scroll', onScroll, { passive: true });
        window.addEventListener('resize', onScroll, { passive: true });
        update();
    }

    /* Cards do blog vêm do script.js compartilhado como "01 / sinal · 30 de julho";
       nesta página mostramos só a data. */
    function blogMeta() {
        const grid = document.getElementById('home-blog-grid') || document.querySelector('#all-blog-grid .grid');
        if (!grid) return;
        const fix = () => grid.querySelectorAll('.insight-meta span').forEach(s => {
            const i = s.textContent.indexOf('·');
            if (i > -1) s.textContent = s.textContent.slice(i + 1).trim();
        });
        new MutationObserver(fix).observe(grid, { childList: true });
        fix();
    }

    /* ── Barra de leitura do artigo ── */
    function readProgress() {
        const bar = document.querySelector('.read-progress');
        const body = document.getElementById('article-container');
        if (!bar || !body) return;
        let ticking = false;
        const update = () => {
            ticking = false;
            const r = body.getBoundingClientRect();
            const total = r.height - window.innerHeight * 0.6;
            bar.style.setProperty('--read', total > 0 ? clamp(-r.top / total).toFixed(3) : 0);
        };
        window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
        update();
    }


    /* ── Símbolo 3D girando no hero ──
       90 quadros em 6 folhas de 5x3 (252x440 cada). Até as folhas carregarem, e
       com movimento reduzido, fica a imagem parada (simbolo.webp). */
    function initSymbol() {
        const fig = document.querySelector('[data-symbol]');
        if (!fig) return;
        const poster = fig.querySelector('.symbol-poster');
        const canvas = fig.querySelector('.symbol-frames');
        const glow = fig.querySelector('.symbol-glow');
        const ctx = canvas.getContext('2d');
        if (!ctx || reduce) return;

        const FRAMES = 90, PER_SHEET = 15, COLS = 5, W = 252, H = 440, TURN_MS = 6000;
        let sheets = null, loading = false, visible = false, raf = 0, last = -1, prev, elapsed = 0;

        function draw(time) {
            if (prev !== undefined) elapsed += time - prev;
            prev = time;
            const i = Math.floor((elapsed % TURN_MS) * FRAMES / TURN_MS);
            if (i !== last) {
                last = i;
                const tile = i % PER_SHEET;
                ctx.clearRect(0, 0, W, H);
                ctx.drawImage(sheets[Math.floor(i / PER_SHEET)], (tile % COLS) * W, Math.floor(tile / COLS) * H, W, H, 0, 0, W, H);
                // o brilho embaixo encolhe quando o símbolo fica de perfil
                glow.style.transform = `scaleX(${(0.5 + 0.5 * Math.abs(Math.cos(i * Math.PI / 45))).toFixed(3)})`;
                if (canvas.hidden) { canvas.hidden = false; poster.style.opacity = '0'; }
            }
            raf = requestAnimationFrame(draw);
        }

        function sync() {
            cancelAnimationFrame(raf);
            raf = 0;
            prev = undefined;
            if (!visible || document.hidden) return;
            if (sheets) { raf = requestAnimationFrame(draw); return; }
            if (loading) return;
            loading = true;
            Promise.all(Array.from({ length: FRAMES / PER_SHEET }, (_, k) => {
                const img = new Image();
                img.src = `assets/motion/volta-${k}.webp`;
                return img.decode().then(() => img);
            })).then(imgs => { sheets = imgs; sync(); }).catch(() => { loading = false; });
        }

        new IntersectionObserver(([e]) => { visible = e.isIntersecting; sync(); }).observe(fig);
        document.addEventListener('visibilitychange', sync);
    }

    /* ── Logo do menu: o 8 dá uma volta ao abrir a página e quando o mouse passa ── */
    function initBrandTurn() {
        const logo = document.querySelector('.nav-logo');
        if (!logo || reduce) return;
        const turn = () => {
            if (logo.classList.contains('is-turning')) return;
            logo.classList.add('is-turning');
        };
        logo.addEventListener('animationend', () => logo.classList.remove('is-turning'));
        logo.addEventListener('pointerenter', turn);
        setTimeout(turn, 600);
    }

    function init() {
        blogMeta();
        readProgress();
        initSymbol();
        initBrandTurn();
        document.querySelectorAll('canvas.beams').forEach(beams);
        document.querySelectorAll('[data-split]').forEach(splitWords);
        spotlights();
        magnetic();
        consoleLog();
        scrollEffects();
    }

    // carregado no fim do <body>: o DOM acima já existe, então roda já, sem piscar o título
    init();
})();
