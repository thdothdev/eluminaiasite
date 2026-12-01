/* Servidor do sistema de carrosséis.
 *
 * Faz duas coisas:
 *   1. serve a pasta do carrossel (para não precisar de outro servidor);
 *   2. recebe um tema pela página e dispara o Claude Code em modo não
 *      interativo (`claude -p`) para escrever o deck dentro do index.html.
 *
 * É isto que torna o botão "Gerar agora" possível: a página sozinha não
 * alcança o Claude, mas este processo alcança.
 *
 * Rodar:  node servidor.js      → http://127.0.0.1:4319
 *
 * Sem dependências de propósito: o projeto não tem node_modules e não vale
 * criar um por causa disto.
 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

const PORTA = 4319;
const RAIZ = __dirname;
const ARQUIVO = path.join(RAIZ, 'index.html');

const TIPOS = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.png': 'image/png',
    '.svg': 'image/svg+xml',
    '.json': 'application/json; charset=utf-8'
};

/* uma geração por vez: duas edições simultâneas no mesmo arquivo se atropelam */
let emAndamento = null;

function montarPrompt({ tema, slides, obs }) {
    return `Você vai acrescentar um carrossel ao gerador da Elumina IA.

ARQUIVO: index.html (nesta pasta). Toda a estrutura e as convenções estão
documentadas nos comentários dele — leia antes de escrever.

TAREFA: acrescente uma nova entrada ao objeto DECKS com ${slides} slides sobre:
"${tema}"${obs ? `\n\nOBSERVAÇÕES DO AUTOR: ${obs}` : ''}

REGRAS (todas obrigatórias):
- A Elumina IA desenvolve sistemas personalizados para resolver problemas
  reais de empresas de diferentes setores. Automação, agentes de IA e
  integrações são possibilidades escolhidas conforme o processo.
- Fale com donos e gestores. Comece por um gargalo operacional concreto,
  explique sua consequência e mostre como diagnosticar ou resolver o fluxo.
  Se o tema trouxer um setor específico, adapte o exemplo a ele; caso
  contrário, não limite a mensagem a um nicho.
- Estruture o carrossel como uma história curta: cena concreta, pergunta ou
  tensão, o que acontece no caminho, descoberta e conclusão. A capa deve abrir
  uma curiosidade específica; cada slide avança o mesmo fio e o último responde
  ao gancho. Deixe o título da capa curto e destaque com {} apenas um trecho
  que caiba em uma linha. Adapte o ritmo ao número de slides, sem rótulos
  engessados.
- Não conte uma situação hipotética como se fosse um caso real, cliente ou
  experiência própria. Se precisar de um exemplo imaginado, deixe isso claro.
- Torne a história persuasiva pelo reconhecimento do problema: mostre o que
  acontece na rotina, o esforço que isso exige e a decisão que resolve a causa.
  Cada slide deve acrescentar algo novo. Corte abstrações e frases repetidas;
  não use urgência artificial nem prometa resultado.
- Nos slides finais, mostre a solução em uso: o que entra no fluxo, como a
  ação avança e o que a pessoa consegue ver ou fazer. Adapte ao tema e mostre
  responsabilidades e status quando fizer sentido. Se houver espaço, dedique
  mais de um slide a cenas diferentes da solução. Não termine só no diagnóstico.
- Fale primeiro do que precisa funcionar. Cite uma ferramenta específica
  somente quando ela for essencial para entender o assunto.
- NUNCA invente estatísticas, clientes, casos, pesquisas, resultados ou ROI.
  Trate retorno sobre investimento como algo a medir no contexto de cada
  empresa, sem promessa. Para comparações sem dados, use termos qualitativos.
- O último slide retoma a pergunta ou cena da capa e responde com uma mudança
  concreta na rotina. Evite apenas repetir a lista da solução ou usar um slogan.
  Feche por AUTORIDADE, sem pedir comentário, DM nem clique.
- Varie a sequência de blocos em relação aos decks que já existem no arquivo.
  Não repita o mesmo encadeamento de um deck existente. Dê respiro aos slides
  e use blocos visuais quando eles explicarem melhor a ideia que um parágrafo.
- Crie uma direção visual própria para o tema em TODOS os slides, inclusive os
  internos: varie composição, hierarquia, fundo e tratamento dos blocos.
  Trocar só a capa, a imagem final ou a cor não basta. Use CSS específico do
  novo deck com .slide[data-deck="chave"] e [data-slide="n"], sem afetar os outros.
- Mantenha a paleta da Elumina IA: navy #0a1020, cobalto #4f70ff, azul-claro
  #00a3ff, branco e fundos claros azulados. A identidade nova vem do layout,
  não de inserir uma cor de marca diferente.
- Use os blocos e os símbolos que já existem no arquivo, apenas quando forem
  pertinentes ao tema. Não use ícones de seguros em temas gerais. Prefira
  recompor os blocos existentes com CSS específico a criar blocos novos.
- Acrescente para o novo deck uma entrada em VISUAL_POR_DECK, escolhendo pele,
  cantos e moldura entre as opções documentadas para dar identidade própria.
- NÃO altere os decks existentes, as entradas existentes de VISUAL_POR_DECK,
  o objeto VISUAL, o valor de ATIVO nem o CSS global. Suas mudanças são as
  novas entradas em DECKS e VISUAL_POR_DECK e o CSS isolado do novo deck.
- Português do Brasil, tom sóbrio e concreto. Nada de linguagem de propaganda.

Ao terminar, responda apenas com a chave que você deu ao deck.`;
}

function gerar(pedido) {
    const id = Date.now().toString(36);
    const tarefa = { id, estado: 'gerando', tema: pedido.tema, saida: '', erro: '' };
    emAndamento = tarefa;

    /* argumentos em array e shell:false — o tema vem da página e nunca pode
       ser interpretado como comando */
    const proc = spawn('claude', [
        '-p', montarPrompt(pedido),
        '--permission-mode', 'acceptEdits',
        '--allowedTools', 'Read', 'Edit'
    ], { cwd: RAIZ, shell: false });

    proc.stdout.on('data', d => { tarefa.saida += d; });
    proc.stderr.on('data', d => { tarefa.erro += d; });

    proc.on('error', e => {
        tarefa.estado = 'falhou';
        tarefa.erro = 'não consegui iniciar o claude: ' + e.message;
        emAndamento = null;
    });

    proc.on('close', codigo => {
        tarefa.estado = codigo === 0 ? 'pronto' : 'falhou';
        if (codigo !== 0 && !tarefa.erro) tarefa.erro = 'claude saiu com código ' + codigo;
        emAndamento = null;
    });

    return tarefa;
}

function json(res, status, corpo) {
    res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify(corpo));
}

const servidor = http.createServer((req, res) => {
    const url = new URL(req.url, `http://${req.headers.host}`);

    if (url.pathname === '/api/gerar' && req.method === 'POST') {
        let corpo = '';
        req.on('data', c => {
            corpo += c;
            if (corpo.length > 8000) req.destroy();       // nada aqui é grande
        });
        req.on('end', () => {
            if (emAndamento) return json(res, 409, { erro: 'já tem uma geração rodando', tarefa: emAndamento });
            let p;
            try { p = JSON.parse(corpo); } catch (e) { return json(res, 400, { erro: 'json inválido' }); }
            const tema = String(p.tema || '').trim().slice(0, 300);
            if (!tema) return json(res, 400, { erro: 'tema vazio' });
            const slides = Math.min(20, Math.max(4, Number(p.slides) || 8));
            const tarefa = gerar({ tema, slides, obs: String(p.obs || '').slice(0, 600) });
            return json(res, 202, { id: tarefa.id, estado: tarefa.estado });
        });
        return;
    }

    if (url.pathname === '/api/status') {
        return json(res, 200, emAndamento
            ? { estado: emAndamento.estado, tema: emAndamento.tema }
            : { estado: 'livre' });
    }

    /* estático, preso à pasta do carrossel */
    let alvo = decodeURIComponent(url.pathname);
    if (alvo === '/' || alvo === '') alvo = '/index.html';
    const caminho = path.join(RAIZ, alvo);
    if (!caminho.startsWith(RAIZ)) { res.writeHead(403); return res.end('fora da pasta'); }

    fs.readFile(caminho, (err, dados) => {
        if (err) { res.writeHead(404); return res.end('não encontrado'); }
        res.writeHead(200, {
            'Content-Type': TIPOS[path.extname(caminho).toLowerCase()] || 'application/octet-stream',
            'Cache-Control': 'no-store'
        });
        res.end(dados);
    });
});

servidor.listen(PORTA, '127.0.0.1', () => {
    console.log(`\n  Sistema de carrosséis  →  http://127.0.0.1:${PORTA}\n`);
    console.log(`  arquivo: ${ARQUIVO}`);
    console.log('  Ctrl+C para parar\n');
});
