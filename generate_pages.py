"""Gera as páginas de serviço e a 404 a partir do cabeçalho, rodapé e modais do index.html.

Rode de novo sempre que mudar o nav, o rodapé ou os modais da home:
    python generate_pages.py
"""
import html
import json
import re
from pathlib import Path

ROOT = Path(__file__).parent
BASE = 'https://eluminaia.vercel.app'
WA = ('https://wa.me/558181587312?text=Ol%C3%A1!%20Quero%20iniciar%20um%20diagn%C3%B3stico%20'
      'para%20entender%20como%20a%20Elumina%20pode%20ajudar%20no%20meu%20projeto.')

index = (ROOT / 'index.html').read_text(encoding='utf-8')


def cut(s, start, end, include_end=True):
    i = s.index(start)
    j = s.index(end, i)
    return s[i:j + (len(end) if include_end else 0)]


header = cut(index, '    <header class="nav-pill-wrap">', '</header>')
for anchor in ('solucoes', 'aplicacoes', 'metodo'):
    header = header.replace(f'href="#{anchor}"', f'href="index.html#{anchor}"')
header = header.replace('<a href="#" class="nav-logo"', '<a href="index.html" class="nav-logo"')
footer = cut(index, '    <footer class="footer">', '</footer>')
modals = cut(index, '    <!-- Privacy Modal -->', '    <script src="script.js', include_end=False).rstrip()
versions = dict(re.findall(r'(site\.css|site\.js|features\.js|script\.js)\?v=([\w-]+)', index))

FONTS = ('https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,400..600'
         '&family=Schibsted+Grotesk:wght@400..600&family=IBM+Plex+Mono:wght@400;500&display=swap')


def head(title, description, path, extra='', robots=''):
    url = f'{BASE}/{path}'
    t, d = html.escape(title), html.escape(description)
    return f'''<!DOCTYPE html>
<html lang="pt-BR">

<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
    <meta name="theme-color" content="#05070d">
{robots}    <link rel="icon" type="image/png" href="assets/favicon.png?v=2">
    <title>{t}</title>
    <meta name="description" content="{d}">
    <link rel="canonical" href="{url}">
    <meta property="og:type" content="website">
    <meta property="og:url" content="{url}">
    <meta property="og:title" content="{t}">
    <meta property="og:description" content="{d}">
    <meta property="og:image" content="{BASE}/assets/og-image.png?v=3">
    <meta property="twitter:card" content="summary_large_image">
    <meta property="twitter:title" content="{t}">
    <meta property="twitter:description" content="{d}">
    <meta property="twitter:image" content="{BASE}/assets/og-image.png?v=3">
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="{FONTS}" rel="stylesheet">
    <link rel="stylesheet" href="site.css?v={versions['site.css']}">
    <script defer src="https://unpkg.com/lucide@1.28.0/dist/umd/lucide.min.js"></script>
{extra}</head>

<body class="nv">
    <a class="skip-link" href="#conteudo">Ir para o conteúdo</a>

{header}
'''


def tail():
    return f'''
{footer}

{modals}

    <script src="script.js?v={versions['script.js']}"></script>
    <script src="site.js?v={versions['site.js']}"></script>
    <script src="features.js?v={versions['features.js']}"></script>
</body>

</html>
'''


METHOD = '''        <section class="section method" data-progress>
            <div class="wrap">
                <header class="section-head reveal">
                    <h2>Como o projeto<br><span class="dim">acontece</span></h2>
                    <p>As mesmas quatro etapas para qualquer frente: entender antes de construir e acompanhar depois de entregar.</p>
                </header>
                <div class="method-bar" aria-hidden="true"><span></span></div>
                <ol class="method-steps">
                    <li><span class="big-num">01</span><h3>Diagnóstico</h3><p>Entendemos a ideia, o desafio, as pessoas envolvidas e o que precisa mudar.</p></li>
                    <li><span class="big-num">02</span><h3>Arquitetura</h3><p>Definimos a estrutura da solução, as integrações e o papel da tecnologia e das pessoas.</p></li>
                    <li><span class="big-num">03</span><h3>Implementação</h3><p>Construímos por etapas e testamos com situações reais de uso.</p></li>
                    <li><span class="big-num">04</span><h3>Evolução</h3><p>Acompanhamos o uso e ajustamos fluxos, regras e recursos.</p></li>
                </ol>
            </div>
        </section>
'''


def service_page(p):
    items = '\n'.join(f'''                    <li class="reveal spot">
                        <span class="mono">{i:02d}</span>
                        <h3>{html.escape(t)}</h3>
                        <p>{html.escape(d)}</p>
                        <i data-lucide="arrow-up-right"></i>
                    </li>''' for i, (t, d) in enumerate(p['items'], 1))
    faq = '\n'.join(f'''                    <div class="faq-item">
                        <button class="faq-button"><span>{html.escape(q)}</span><i data-lucide="plus" class="faq-icon"></i></button>
                        <div class="faq-answer hidden"><p>{html.escape(a)}</p></div>
                    </div>''' for q, a in p['faq'])
    others = '\n'.join(f'                    <a class="btn btn-ghost" href="{o["path"]}">{html.escape(o["short"])} <i data-lucide="arrow-right"></i></a>'
                       for o in PAGES if o is not p)
    ld = json.dumps({
        '@context': 'https://schema.org', '@type': 'Service', 'name': p['tag'],
        'description': p['description'], 'url': f'{BASE}/{p["path"]}', 'areaServed': 'BR',
        'provider': {'@type': 'Organization', 'name': 'Elumina IA', 'url': f'{BASE}/'}
    }, ensure_ascii=False, indent=8)
    extra = f'    <script type="application/ld+json">\n    {ld}\n    </script>\n'

    return head(p['title'], p['description'], p['path'], extra) + f'''
    <main id="conteudo">
        <section class="page-hero">
            <canvas class="beams beams-soft" aria-hidden="true"></canvas>
            <div class="wrap">
                <span class="tag fade-in">{html.escape(p['tag'])}</span>
                <h1 data-split>{html.escape(p['h1'])}</h1>
                <p class="fade-in" style="--d: 0.5s">{html.escape(p['lead'])}</p>
                <div class="hero-actions fade-in" style="--d: 0.65s">
                    <a class="btn btn-primary" data-magnetic data-diagnostico href="{WA}" target="_blank" rel="noopener noreferrer">
                        Fazer diagnóstico gratuito <i data-lucide="arrow-up-right"></i>
                    </a>
                </div>
            </div>
        </section>

        <section class="section">
            <div class="wrap">
                <header class="section-head reveal">
                    <h2>{p['what_h2']}</h2>
                    <p>{html.escape(p['what_p'])}</p>
                </header>
                <ol class="index-list reveal-group">
{items}
                </ol>
            </div>
        </section>

        <section id="sobre" class="section manifesto section-alt">
            <div class="wrap">
                <span class="tag reveal">{html.escape(p['manifesto_tag'])}</span>
                <p class="scrub" data-scrub>{html.escape(p['manifesto'])}</p>
            </div>
        </section>

{METHOD}
        <section class="section section-alt">
            <div class="wrap faq-grid">
                <header class="section-head reveal">
                    <h2>Perguntas<br><span class="dim">frequentes</span></h2>
                    <p>Ficou outra dúvida? O diagnóstico gratuito é o melhor lugar para ela.</p>
                </header>
                <div class="faq-list">
{faq}
                </div>
            </div>
        </section>

        <section class="final">
            <canvas class="beams beams-soft" aria-hidden="true"></canvas>
            <div class="wrap final-inner reveal">
                <h2>{html.escape(p['cta'])}</h2>
                <p>Conte o que acontece hoje. A conversa começa pelo problema, não pela ferramenta.</p>
                <a class="btn btn-primary btn-lg" data-magnetic data-diagnostico href="{WA}" target="_blank" rel="noopener noreferrer">
                    Fazer diagnóstico gratuito <i data-lucide="arrow-up-right"></i>
                </a>
                <div class="other-services">
                    <span class="mono">Outras frentes</span>
{others}
                </div>
            </div>
        </section>
    </main>
''' + tail()


PAGES = [
    {
        'path': 'agentes-de-ia.html', 'short': 'Agentes de IA',
        'title': 'Agentes de IA e automações | Elumina IA',
        'description': 'Agentes de IA para atendimento, qualificação, consulta e rotinas internas, com regras claras e pessoas no controle das decisões importantes.',
        'tag': 'Agentes de IA e automações',
        'h1': 'Agentes que atendem, consultam e chamam a equipe na hora certa',
        'lead': 'Soluções que interpretam informações, executam tarefas e dão continuidade aos processos, sempre com regras definidas junto com você.',
        'what_h2': 'O que um agente<br><span class="dim">pode assumir</span>',
        'what_p': 'O agente trabalha com as informações e as regras do seu negócio. O que foge disso vai para uma pessoa.',
        'items': [
            ('Atendimento e suporte', 'Recebe mensagens, responde dúvidas frequentes com base nas informações da empresa e organiza o que precisa de retorno.'),
            ('Qualificação de contatos', 'Faz as perguntas certas antes da conversa comercial e entrega para a equipe um resumo de quem está chegando.'),
            ('Consulta a informações internas', 'Busca dados em planilhas, sistemas e documentos para responder sem que alguém precise procurar manualmente.'),
            ('Rotinas repetitivas', 'Agendamentos, lembretes, confirmações e atualizações de cadastro que hoje tomam tempo da equipe.'),
        ],
        'manifesto_tag': 'Pessoas continuam no controle',
        'manifesto': 'Um bom agente sabe o que pode resolver sozinho e o que precisa de uma pessoa. Desenhamos esse limite junto com você, para que a tecnologia cuide do repetitivo e a equipe fique com o que exige análise, decisão ou relacionamento.',
        'faq': [
            ('O agente responde qualquer coisa?', 'Não. Ele trabalha com as informações e as regras definidas no projeto. Quando a conversa sai desse escopo ou pede uma decisão, ele encaminha para a equipe.'),
            ('Funciona com o meu WhatsApp atual?', 'Em muitos projetos, sim. Avaliamos o número utilizado, a estrutura disponível e a forma adequada de integração, para preservar a continuidade do canal sempre que for tecnicamente possível.'),
            ('Preciso trocar os sistemas que já uso?', 'Não necessariamente. Sempre que possível, o agente se conecta ao que a empresa já usa. Essa viabilidade é analisada no diagnóstico.'),
            ('Preciso saber programar?', 'Não. A Elumina cuida da estratégia técnica, da arquitetura e da implementação. O que ficar com a sua equipe é desenhado para ser claro e vem com orientação.'),
        ],
        'cta': 'Que parte do atendimento ou da rotina você quer que um agente assuma?',
    },
    {
        'path': 'sistemas-sob-medida.html', 'short': 'Sistemas sob medida',
        'title': 'Sistemas e projetos sob medida | Elumina IA',
        'description': 'Sistemas internos, plataformas web, portais e painéis criados para as regras e etapas reais do seu negócio, construídos por etapas.',
        'tag': 'Sistemas e projetos sob medida',
        'h1': 'Ferramentas feitas para o jeito que o seu negócio funciona',
        'lead': 'Aplicações que transformam uma necessidade específica em uma ferramenta útil, clara e preparada para evoluir.',
        'what_h2': 'O que dá para<br><span class="dim">construir</span>',
        'what_p': 'Quando nenhuma ferramenta pronta encaixa no processo, construímos a que encaixa.',
        'items': [
            ('Sistemas internos', 'Ferramentas para organizar cadastros, pedidos, aprovações e etapas que hoje vivem em planilhas e mensagens.'),
            ('Plataformas e portais web', 'Áreas para clientes, parceiros ou equipes acessarem informações e fazerem solicitações sem depender de atendimento.'),
            ('Painéis de acompanhamento', 'Visões que reúnem as informações importantes em um só lugar para apoiar decisões do dia a dia.'),
            ('Ferramentas operacionais', 'Soluções pontuais para uma etapa específica do processo, desenhadas a partir de como o trabalho acontece de verdade.'),
        ],
        'manifesto_tag': 'O processo vem antes da tela',
        'manifesto': 'Antes de desenhar qualquer tela, entendemos as regras, as exceções e quem participa de cada etapa. Assim o sistema nasce do processo real, começa pelo que traz mais valor e cresce conforme o uso mostra o próximo passo.',
        'faq': [
            ('Quanto tempo leva para ficar pronto?', 'Depende do escopo, da complexidade e das integrações envolvidas. O diagnóstico inicial organiza as prioridades e define um caminho realista antes da implementação.'),
            ('Dá para começar pequeno?', 'Sim. A construção acontece por etapas, começando pelo que resolve o problema mais importante, e evolui a partir do uso real.'),
            ('O sistema conversa com o que já usamos?', 'Depende do que cada plataforma oferece. Alguns sistemas têm integração direta; outros exigem APIs, conectores ou uma ponte personalizada. Isso é analisado antes do escopo.'),
            ('E depois da entrega?', 'O acompanhamento faz parte do método: observamos o uso e ajustamos fluxos, regras e recursos conforme o projeto amadurece.'),
        ],
        'cta': 'Que ferramenta faria falta se a sua operação pudesse ter uma sob medida?',
    },
    {
        'path': 'integracoes.html', 'short': 'Integrações',
        'title': 'Integrações e experiências digitais | Elumina IA',
        'description': 'Integrações entre plataformas, bancos de dados e APIs, além de sites, landing pages e jornadas digitais coerentes com cada projeto.',
        'tag': 'Integrações e experiências digitais',
        'h1': 'Ferramentas, dados e canais trabalhando juntos',
        'lead': 'Conectamos o que a empresa já usa e criamos experiências digitais que reduzem etapas e retrabalho.',
        'what_h2': 'O que dá para<br><span class="dim">conectar e criar</span>',
        'what_p': 'Informação que precisa ser copiada de um lugar para outro é sinal de que falta uma conexão.',
        'items': [
            ('Integração entre plataformas', 'CRM, agenda, planilhas, sistemas de gestão e canais de atendimento trocando informação sem cópia manual.'),
            ('Bancos de dados e APIs', 'Pontes entre sistemas existentes, inclusive quando não há integração pronta entre eles.'),
            ('Sites e landing pages', 'Sites institucionais e páginas de campanha responsivos, pensados para o objetivo de cada projeto.'),
            ('Jornadas digitais', 'Fluxos que levam o cliente do primeiro contato até a ação com menos etapas desnecessárias.'),
        ],
        'manifesto_tag': 'Sem novas ilhas de informação',
        'manifesto': 'Cada nova ferramenta deveria simplificar o trabalho, não criar mais um lugar para conferir. Por isso toda solução é desenhada para se conectar ao que já existe, com dados que circulam sozinhos e etapas que acontecem na ordem certa.',
        'faq': [
            ('Integra com o sistema que a empresa já usa?', 'Depende do que cada plataforma oferece. Alguns sistemas têm integração direta; outros exigem APIs, conectores ou uma ponte personalizada. Essa viabilidade é analisada antes do escopo.'),
            ('Vocês também fazem sites?', 'Sim. Desenvolvemos sites institucionais, landing pages e produtos digitais responsivos, escolhendo a tecnologia pelo que o projeto precisa.'),
            ('E se uma das ferramentas mudar depois?', 'As integrações são desenhadas para serem observáveis e ajustáveis. No acompanhamento, adaptamos as conexões quando uma ferramenta muda.'),
        ],
        'cta': 'Quais ferramentas da sua empresa deveriam estar conversando?',
    },
]

NOT_FOUND = head('Página não encontrada | Elumina IA', 'Esta página não existe ou mudou de endereço.', '404.html',
                 # <base href="/">: a 404 é servida em qualquer caminho (ex.: /pasta/x), e sem
                 # ela os caminhos relativos de CSS, JS e imagens apontariam para /pasta/.
                 robots='    <base href="/">\n    <meta name="robots" content="noindex">\n') + f'''
    <main id="conteudo">
        <section class="page-hero page-404">
            <canvas class="beams" aria-hidden="true"></canvas>
            <div class="wrap">
                <span class="tag fade-in">Erro 404</span>
                <h1 data-split>Esta página saiu do fluxo</h1>
                <p class="fade-in" style="--d: 0.5s">O endereço não existe ou mudou de lugar. Escolha um caminho para continuar.</p>
                <div class="hero-actions fade-in" style="--d: 0.65s">
                    <a class="btn btn-primary" href="index.html">Ir para a página inicial <i data-lucide="arrow-right"></i></a>
                    <a class="btn btn-ghost" href="blog.html">Ler o blog</a>
                </div>
            </div>
        </section>
    </main>
''' + tail()

if __name__ == '__main__':
    for p in PAGES:
        (ROOT / p['path']).write_text(service_page(p), encoding='utf-8')
        print('gerado', p['path'])
    (ROOT / '404.html').write_text(NOT_FOUND, encoding='utf-8')
    print('gerado 404.html')
