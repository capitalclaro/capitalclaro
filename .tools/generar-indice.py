#!/usr/bin/env python3
"""Genera search-index.json a partir de las páginas HTML del sitio.

Uso (desde la raíz del repositorio):  python3 .tools/generar-indice.py

El índice lo usan el buscador y el asistente (extras.js). Hay que volver a
ejecutarlo cada vez que se añada o cambie una guía, el diccionario o una
calculadora. Solo usa la biblioteca estándar de Python.
"""
import glob, json, re, os
from html.parser import HTMLParser

INCLUIR = {  # página -> (tipo, categoría)
    'fondo-emergencia': ('Guía', 'Ahorro y presupuesto'), 'crear-presupuesto': ('Guía', 'Ahorro y presupuesto'),
    'regla-50-30-20': ('Guía', 'Ahorro y presupuesto'), 'salir-de-deudas': ('Guía', 'Ahorro y presupuesto'),
    'que-es-invertir': ('Guía', 'Inversión y vivienda'), 'fondos-indexados-etf': ('Guía', 'Inversión y vivienda'),
    'hipoteca-que-puedo-permitirme': ('Guía', 'Inversión y vivienda'), 'interes-compuesto': ('Guía', 'Educación financiera'),
    'inflacion': ('Guía', 'Educación financiera'), 'punto-equilibrio': ('Guía', 'Emprendimiento y negocios'),
    'validar-idea-negocio': ('Guía', 'Emprendimiento y negocios'), 'marketing-contenidos': ('Guía', 'Emprendimiento y negocios'),
    'cuentas-remuneradas-depositos': ('Guía', 'Ahorro y presupuesto'),
    'gastos-hormiga': ('Guía', 'Ahorro y presupuesto'),
    'diversificacion': ('Guía', 'Inversión y vivienda'),
    'alquilar-o-comprar-vivienda': ('Guía', 'Inversión y vivienda'),
    'tin-tae-prestamo': ('Guía', 'Educación financiera'),
    'tarjetas-credito-debito-revolving': ('Guía', 'Educación financiera'),
    'flujo-de-caja': ('Guía', 'Emprendimiento y negocios'),
    'calcular-precio-negocio': ('Guía', 'Emprendimiento y negocios'),
    'diccionario-financiero': ('Diccionario', 'Diccionario'), 'herramientas': ('Información', 'Herramientas'),
    'calculadora-interes-compuesto': ('Herramienta', 'Calculadoras'), 'calculadora-objetivo-ahorro': ('Herramienta', 'Calculadoras'),
    'calculadora-presupuesto-50-30-20': ('Herramienta', 'Calculadoras'), 'calculadora-cuota-hipoteca': ('Herramienta', 'Calculadoras'),
    'calculadora-cuota-prestamo': ('Herramienta', 'Calculadoras'), 'calculadora-fondo-emergencia': ('Herramienta', 'Calculadoras'),
    'calculadora-punto-equilibrio': ('Herramienta', 'Calculadoras'),
    'como-trabajamos': ('Información', 'Transparencia'), 'sobre': ('Información', 'Sobre CapitalClaro'),
    'contacto': ('Información', 'Contacto'), 'descargo': ('Información', 'Aviso financiero'),
    'privacidad': ('Información', 'Privacidad'), 'cookies': ('Información', 'Cookies'),
}
VOID = {'meta', 'link', 'br', 'img', 'input', 'hr', 'source', 'path', 'circle', 'rect', 'ellipse', 'line', 'stop', 'use'}
SKIP_TAGS = {'script', 'style', 'svg', 'nav', 'header', 'footer', 'select', 'button', 'label'}
SKIP_CLS = {'article-box', 'article-meta', 'crumbs', 'byline', 'azbar', 'skip', 'back', 'res'}
BLOQUES = {'p', 'li', 'h2', 'h3'}
MAXC = 650

class P(HTMLParser):
    def __init__(s):
        super().__init__(convert_charrefs=True)
        s.stack = []; s.in_main = False; s.title = ''; s.desc = ''; s.in_title = False
        s.cur_h = ''; s.cur_a = ''; s.buf = None; s.blocks = []  # (heading, anchor, text)
    def skipping(s): return any(f for _, f in s.stack)
    def handle_starttag(s, tag, attrs):
        a = dict(attrs)
        if tag == 'title': s.in_title = True
        if tag == 'meta' and a.get('name') == 'description': s.desc = a.get('content', '')
        if tag == 'main': s.in_main = True
        if tag in VOID: return
        cls = set((a.get('class') or '').split())
        flag = tag in SKIP_TAGS or bool(cls & SKIP_CLS)
        s.stack.append((tag, flag))
        if s.in_main and not s.skipping():
            if a.get('id') and (tag == 'section' and 'term' in cls or tag == 'div' and 'tool' in cls): s.cur_a = a['id']
            if tag in BLOQUES: s.buf = [tag, []]
    def handle_endtag(s, tag):
        if tag == 'title': s.in_title = False
        if tag == 'main': s.in_main = False
        if tag in VOID: return
        if s.buf and s.buf[0] == tag:
            txt = re.sub(r'\s+', ' ', ''.join(s.buf[1])).strip()
            if txt:
                if tag in ('h2', 'h3'): s.cur_h = txt
                s.blocks.append((s.cur_h, s.cur_a, txt, tag))
            s.buf = None
        for i in range(len(s.stack) - 1, -1, -1):
            if s.stack[i][0] == tag: del s.stack[i:]; break
    def handle_data(s, d):
        if s.in_title: s.title += d
        if s.buf is not None and s.in_main and not s.skipping(): s.buf[1].append(d)

def trocear(txt):
    if len(txt) <= MAXC: return [txt]
    out, cur = [], ''
    for fr in re.split(r'(?<=[.!?])\s+', txt):
        if cur and len(cur) + len(fr) > MAXC: out.append(cur); cur = fr
        else: cur = (cur + ' ' + fr).strip()
    if cur: out.append(cur)
    return out

def main():
    paginas = []
    for slug, (tipo, cat) in INCLUIR.items():
        f = slug + '.html'
        if not os.path.exists(f): continue
        p = P(); p.feed(open(f, encoding='utf-8').read())
        titulo = re.sub(r'\s*[—-]\s*CapitalClaro\s*$', '', p.title.strip())
        chunks, cur = [], None
        for h, a, t, tag in p.blocks:
            if tag in ('h2', 'h3'):
                if tipo in ('Diccionario',) and tag == 'h3': cur = {'h': t, 'a': a, 'x': ''}; chunks.append(cur)
                elif tipo == 'Calculadora': cur = {'h': t, 'a': a, 'x': ''}; chunks.append(cur)
                else: cur = {'h': t, 'a': a, 'x': ''}; chunks.append(cur)
                continue
            if cur is None: cur = {'h': '', 'a': a, 'x': ''}; chunks.append(cur)
            if tipo in ('Diccionario', 'Calculadora'): cur['x'] = (cur['x'] + ' ' + t).strip()
            else:
                if len(cur['x']) + len(t) > MAXC and cur['x']:
                    cur = {'h': cur['h'], 'a': cur['a'], 'x': ''}; chunks.append(cur)
                cur['x'] = (cur['x'] + ' ' + t).strip()
        sec = []
        for c in chunks:
            for part in trocear(c['x']) if c['x'] else []:
                sec.append({'h': c['h'], 'a': c['a'], 'x': part})
        paginas.append({'u': f, 't': titulo, 'd': p.desc, 'c': cat, 'k': tipo, 's': sec})
    out = {'v': 1, 'pages': paginas}
    with open('search-index.json', 'w', encoding='utf-8') as fh:
        json.dump(out, fh, ensure_ascii=False, separators=(',', ':'))
    n = sum(len(p['s']) for p in paginas)
    print(f"{len(paginas)} páginas, {n} fragmentos, {os.path.getsize('search-index.json')//1024} KB")

if __name__ == '__main__': main()
