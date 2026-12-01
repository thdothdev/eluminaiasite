/* Elumina IA — diagnóstico interativo, demonstração do agente e botão flutuante.
   JS puro. Sem JS, os botões continuam levando direto ao WhatsApp. */
(function () {
    'use strict';

    const WA_NUMBER = '558181587312';
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const icons = () => { if (window.lucide) window.lucide.createIcons(); };

    /* ══ Diagnóstico interativo ═══════════════════════════════════════ */
    const STEPS = [
        {
            key: 'negocio', type: 'single', title: 'Em que tipo de negócio você atua?',
            options: ['Comércio e varejo', 'Serviços e consultoria', 'Saúde e bem-estar', 'Educação', 'Indústria e logística', 'Imobiliário', 'Outro']
        },
        {
            key: 'trava', type: 'multi', title: 'O que mais trava a operação hoje?', hint: 'Pode marcar mais de uma',
            options: ['Atendimento lento ou mensagens demais', 'Tarefas repetitivas feitas à mão', 'Sistemas que não conversam entre si', 'Informação espalhada em planilhas', 'Falta uma ferramenta feita para o nosso processo', 'Ainda não sei, quero entender as possibilidades']
        },
        {
            key: 'ferramentas', type: 'multi', title: 'Quais ferramentas vocês já usam?', hint: 'Pode marcar mais de uma',
            options: ['WhatsApp', 'Planilhas', 'CRM', 'Sistema de gestão (ERP)', 'Agenda online', 'E-mail', 'Nenhuma em especial']
        },
        {
            key: 'volume', type: 'single', title: 'Quantos atendimentos ou pedidos vocês têm por mês?', hint: 'Uma estimativa já ajuda',
            options: ['Até 100', 'De 100 a 500', 'De 500 a 2.000', 'Mais de 2.000', 'Não sei dizer']
        },
        {
            key: 'faturamento', type: 'single', title: 'Qual é o faturamento mensal aproximado?', hint: 'Serve só para dimensionar a solução',
            options: ['Até R$ 50 mil', 'De R$ 50 mil a R$ 200 mil', 'De R$ 200 mil a R$ 1 milhão', 'Acima de R$ 1 milhão', 'Prefiro não informar']
        },
        { key: 'detalhe', type: 'text', title: 'Quer contar mais alguma coisa?', hint: 'Opcional. Ajuda a chegar na conversa com contexto' }
    ];

    const LABELS = { negocio: 'Negócio', trava: 'O que trava hoje', ferramentas: 'Ferramentas', volume: 'Atendimentos ou pedidos por mês', faturamento: 'Faturamento mensal' };

    let dlg = null, step = 0;
    const answers = {};

    function buildDialog() {
        dlg = document.createElement('dialog');
        dlg.className = 'diag';
        dlg.setAttribute('aria-labelledby', 'diag-title');
        dlg.innerHTML = `
            <div class="diag-panel">
                <header class="diag-head">
                    <div>
                        <span class="tag">Diagnóstico gratuito</span>
                        <p class="diag-count mono" aria-live="polite"></p>
                    </div>
                    <button type="button" class="modal-close" data-diag-close aria-label="Fechar diagnóstico"><i data-lucide="x"></i></button>
                </header>
                <div class="diag-progress" aria-hidden="true"><span></span></div>
                <form class="diag-body" novalidate></form>
                <footer class="diag-foot">
                    <button type="button" class="btn btn-ghost" data-diag-back>Voltar</button>
                    <button type="button" class="btn btn-primary" data-diag-next>Continuar <i data-lucide="arrow-right"></i></button>
                </footer>
            </div>`;
        document.body.appendChild(dlg);
        dlg.querySelector('[data-diag-close]').addEventListener('click', () => dlg.close());
        dlg.querySelector('[data-diag-back]').addEventListener('click', () => go(step - 1));
        dlg.querySelector('[data-diag-next]').addEventListener('click', () => go(step + 1));
        dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
        dlg.addEventListener('close', () => document.documentElement.classList.remove('diag-open'));
        dlg.querySelector('form').addEventListener('submit', e => { e.preventDefault(); go(step + 1); });
    }

    function valid(i) {
        const s = STEPS[i];
        if (!s || s.type === 'text') return true;
        const v = answers[s.key];
        return s.type === 'multi' ? Array.isArray(v) && v.length > 0 : !!v;
    }

    function render() {
        const form = dlg.querySelector('form');
        const next = dlg.querySelector('[data-diag-next]');
        const back = dlg.querySelector('[data-diag-back]');
        const total = STEPS.length;
        const done = step >= total;

        dlg.querySelector('.diag-count').textContent = done ? 'Pronto' : `${step + 1} de ${total}`;
        dlg.querySelector('.diag-progress span').style.transform = `scaleX(${Math.min(step, total) / total})`;
        back.hidden = step === 0;

        if (done) {
            form.innerHTML = `
                <h2 id="diag-title">Seu diagnóstico está pronto para enviar</h2>
                <p class="diag-sub">Confira o resumo. Ao enviar, o WhatsApp abre com a mensagem já escrita para a Elumina. O diagnóstico é gratuito e sem compromisso.</p>
                <dl class="diag-summary">${summaryRows().map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`;
            next.innerHTML = 'Enviar pelo WhatsApp <i data-lucide="arrow-up-right"></i>';
            next.disabled = false;
            icons();
            return;
        }

        const s = STEPS[step];
        let fields = '';
        if (s.type === 'text') {
            fields = `
                <label class="diag-field"><span>Seu nome</span>
                    <input type="text" name="nome" autocomplete="name" maxlength="80" value="${esc(answers.nome || '')}"></label>
                <label class="diag-field"><span>O que você quer criar, melhorar ou conectar</span>
                    <textarea name="detalhe" rows="4" maxlength="600">${esc(answers.detalhe || '')}</textarea></label>`;
        } else {
            const type = s.type === 'multi' ? 'checkbox' : 'radio';
            const cur = answers[s.key];
            fields = `<div class="diag-options" role="group" aria-labelledby="diag-title">` + s.options.map(o => {
                const on = s.type === 'multi' ? (cur || []).includes(o) : cur === o;
                return `<label class="diag-option"><input type="${type}" name="${s.key}" value="${esc(o)}"${on ? ' checked' : ''}><span>${esc(o)}</span></label>`;
            }).join('') + `</div>`;
        }
        form.innerHTML = `<h2 id="diag-title">${esc(s.title)}</h2>${s.hint ? `<p class="diag-sub">${esc(s.hint)}</p>` : ''}${fields}`;
        next.innerHTML = step === total - 1 ? 'Ver resumo <i data-lucide="arrow-right"></i>' : 'Continuar <i data-lucide="arrow-right"></i>';
        next.disabled = !valid(step);

        form.querySelectorAll('input, textarea').forEach(el => {
            el.addEventListener('input', () => {
                if (s.type === 'text') {
                    answers[el.name] = el.value.trim();
                } else if (s.type === 'multi') {
                    answers[s.key] = [...form.querySelectorAll(`input[name="${s.key}"]:checked`)].map(i => i.value);
                } else {
                    answers[s.key] = el.value;
                    // resposta única: avança sozinho, com uma pausa curta para o clique ser visto
                    setTimeout(() => { if (STEPS[step] === s) go(step + 1); }, reduce ? 0 : 260);
                }
                next.disabled = !valid(step);
            });
        });
        icons();
        const first = form.querySelector('input, textarea');
        if (first && window.matchMedia('(pointer: fine)').matches) first.focus({ preventScroll: true });
    }

    function summaryRows() {
        const rows = [];
        if (answers.nome) rows.push(['Nome', answers.nome]);
        ['negocio', 'trava', 'ferramentas', 'volume', 'faturamento'].forEach(k => {
            const v = answers[k];
            if (v && (!Array.isArray(v) || v.length)) rows.push([LABELS[k], Array.isArray(v) ? v.join('; ') : v]);
        });
        if (answers.detalhe) rows.push(['Quero resolver', answers.detalhe]);
        return rows;
    }

    function send() {
        const text = ['Olá! Fiz o diagnóstico inicial no site da Elumina.', '']
            .concat(summaryRows().map(([k, v]) => `${k}: ${v}`)).join('\n');
        window.open(`https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
        dlg.close();
    }

    function go(i) {
        if (i > step && !valid(step)) return;
        if (i > STEPS.length) { send(); return; }
        step = Math.max(0, i);
        render();
    }

    function openDiagnosis(e) {
        if (typeof HTMLDialogElement !== 'function') return; // navegador antigo: segue o link do WhatsApp
        e.preventDefault();
        if (!dlg) buildDialog();
        if (step > STEPS.length - 1 && !summaryRows().length) step = 0;
        render();
        document.documentElement.classList.add('diag-open');
        dlg.showModal();
        if (typeof window.closeMobileMenu === 'function') window.closeMobileMenu();
    }

    function initDiagnosis() {
        document.querySelectorAll('[data-diagnostico]').forEach(a => a.addEventListener('click', openDiagnosis));
        if (location.hash === '#diagnostico') {
            const a = document.querySelector('[data-diagnostico]');
            if (a) openDiagnosis({ preventDefault() {} });
        }
    }

    /* ══ Demonstração do agente ══════════════════════════════════════ */
    const SCENARIOS = {
        agenda: [
            ['in', 'Oi! Queria marcar um horário pra quinta à tarde'],
            ['sys', 'agenda consultada'],
            ['out', 'Olá! Tenho quinta às 14h ou às 16h30. Qual fica melhor pra você?'],
            ['in', '16h30'],
            ['sys', 'horário reservado'],
            ['out', 'Pronto, reservei quinta às 16h30. Mando um lembrete na véspera por aqui.'],
            ['event', 'Agenda atualizada e lembrete programado']
        ],
        duvida: [
            ['in', 'Vocês entregam no fim de semana?'],
            ['sys', 'base de informações consultada'],
            ['out', 'Entregamos aos sábados até 13h. Aos domingos não há entrega. Quer que eu veja o prazo para o seu CEP?'],
            ['in', 'Quero sim, 50030-000'],
            ['sys', 'prazo calculado pela região'],
            ['out', 'Para esse CEP o prazo é de 2 dias úteis. Posso seguir com o seu pedido?'],
            ['event', 'Conversa registrada no histórico do cliente']
        ],
        orcamento: [
            ['in', 'Preciso de um orçamento para 200 unidades'],
            ['sys', 'regras de orçamento consultadas'],
            ['out', 'Consigo adiantar isso. Qual modelo e para qual cidade?'],
            ['in', 'Modelo padrão, entrega em Recife'],
            ['sys', 'pedido resumido no CRM'],
            ['out', 'Anotei: 200 unidades do modelo padrão para Recife. Como envolve condição especial, vou passar para a equipe comercial.'],
            ['event', 'Equipe comercial avisada com o resumo do pedido']
        ]
    };

    function initDemo() {
        const root = document.querySelector('[data-demo]');
        if (!root) return;
        const feed = root.querySelector('.demo-feed');
        // as abas ficam no cabeçalho da seção, fora do "celular"
        const tabs = [...(root.closest('section') || document).querySelectorAll('[data-scenario]')];
        const replay = root.querySelector('[data-demo-replay]');
        let timer = 0, current = 'agenda', started = false;

        const bubble = ([kind, text]) => {
            const el = document.createElement('div');
            el.className = `demo-msg demo-${kind}`;
            if (kind === 'sys') el.innerHTML = `<span class="mono">→ ${esc(text)}</span>`;
            else if (kind === 'event') el.innerHTML = `<span class="demo-dot" aria-hidden="true"></span>${esc(text)}`;
            else el.textContent = text;
            return el;
        };

        function play(name) {
            clearTimeout(timer);
            current = name;
            tabs.forEach(t => t.setAttribute('aria-selected', String(t.dataset.scenario === name)));
            feed.innerHTML = '';
            replay.hidden = true;
            const script = SCENARIOS[name];
            if (reduce) { script.forEach(m => feed.appendChild(bubble(m))); replay.hidden = false; return; }
            let i = 0;
            const nextMsg = () => {
                if (i >= script.length) { replay.hidden = false; return; }
                const m = script[i++];
                if (m[0] === 'out') {
                    const typing = document.createElement('div');
                    typing.className = 'demo-msg demo-out demo-typing';
                    typing.innerHTML = '<span></span><span></span><span></span>';
                    typing.setAttribute('aria-hidden', 'true');
                    feed.appendChild(typing);
                    timer = setTimeout(() => { typing.replaceWith(bubble(m)); timer = setTimeout(nextMsg, 700); }, 1100);
                } else {
                    feed.appendChild(bubble(m));
                    timer = setTimeout(nextMsg, m[0] === 'sys' ? 450 : 900);
                }
            };
            nextMsg();
        }

        tabs.forEach(t => t.addEventListener('click', () => play(t.dataset.scenario)));
        replay.addEventListener('click', () => play(current));
        new IntersectionObserver(([entry]) => {
            if (entry.isIntersecting && !started) { started = true; play(current); }
        }, { threshold: 0.35 }).observe(root);
    }

    /* ══ Botão flutuante de WhatsApp ═════════════════════════════════ */
    function initFloat() {
        const a = document.createElement('a');
        a.className = 'wa-float';
        a.href = `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent('Olá! Vim pelo site da Elumina e quero conversar.')}`;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        a.setAttribute('aria-label', 'Conversar no WhatsApp');
        a.innerHTML = '<i data-lucide="message-circle"></i><span>Fale conosco</span>';
        document.body.appendChild(a);
        icons();

        const finalCta = document.querySelector('.final');
        let finalVisible = false;
        if (finalCta) new IntersectionObserver(([e]) => { finalVisible = e.isIntersecting; sync(); }).observe(finalCta);
        function sync() {
            const past = window.scrollY > window.innerHeight * 0.6;
            a.classList.toggle('is-shown', past && !finalVisible);
        }
        window.addEventListener('scroll', sync, { passive: true });
        sync();
    }

    initDiagnosis();
    initDemo();
    initFloat();
})();
