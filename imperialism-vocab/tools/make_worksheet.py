#!/usr/bin/env python3
"""Build the printable Imperialism vocabulary activity (student sheet + answer key).

Reads the terms from public/data.js (via node) so the definitions always match the app,
and writes two PDFs into public/printables/. Requires: python3, reportlab, node.

    python3 tools/make_worksheet.py
"""
import json
import pathlib
import random
import subprocess
from xml.sax.saxutils import escape

from reportlab.lib import colors
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import inch
from reportlab.pdfgen import canvas
from reportlab.platypus import (BaseDocTemplate, CondPageBreak, Flowable, Frame, KeepTogether,
                                PageBreak, PageTemplate, Paragraph, Spacer, Table, TableStyle)

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'public' / 'printables'
STUDENT_PDF = OUT / 'Imperialism-Vocabulary-Activity.pdf'
KEY_PDF = OUT / 'Imperialism-Vocabulary-Answer-Key.pdf'

NAVY = colors.HexColor('#1f3a68')
TINT = colors.HexColor('#e9edf5')
GRAY = colors.HexColor('#8a8f99')
MARGIN = 0.7 * inch
W = letter[0] - 2 * MARGIN  # usable width


# --------------------------------------------------------------------------- data
def load_vocab():
    js = "global.window={};require(process.argv[1]);console.log(JSON.stringify(window.VOCAB))"
    out = subprocess.check_output(['node', '-e', js, str(ROOT / 'public' / 'data.js')], text=True)
    return json.loads(out)


VOCAB = load_vocab()
BY_ID = {t['id']: t for t in VOCAB}
LETTERS = 'ABCDEFGHIJ'


def T(term_id):
    return BY_ID[term_id]['term']


def shuffled(seq, seed, avoid_fixed=False):
    """Deterministic shuffle so the PDF is the same every build. Optionally no item stays in place."""
    rnd = random.Random(seed)
    for _ in range(1000):
        out = list(seq)
        rnd.shuffle(out)
        if not avoid_fixed or all(a != b for a, b in zip(out, seq)):
            return out
    raise RuntimeError('could not shuffle')


# --------------------------------------------------------------------------- content
# Part 2: sentences with a blank. (term id, sentence). BLANK marks the missing term.
CLOZE = [
    ('neutrality', 'When war broke out in Europe in 1914, the United States declared ____ and did not join either side.'),
    ('isolationism', 'After World War I, many Americans supported ____, believing the nation should avoid foreign alliances and focus on problems at home.'),
    ('manifest-destiny', 'Pioneers headed west because of ____, the belief that Americans had a right to settle the continent from sea to sea.'),
    ('expansionism', 'The Louisiana Purchase is an example of ____, because it extended the boundaries of the United States.'),
    ('imperialism', 'After the Spanish-American War, the U.S. took control of the Philippines, Guam, and Puerto Rico. Critics called this ____ because a powerful country was controlling other regions.'),
    ('sphere-of-influence', 'In the late 1800s, Britain, France, Germany, Russia, and Japan each held a ____ in China where they had special trading rights.'),
    ('atrocity', 'Many Americans were shocked by each reported ____ in Cuba, such as forcing civilians into crowded camps.'),
    ('yellow-journalism', 'Newspapers owned by Pulitzer and Hearst used ____, printing exaggerated headlines about Cuba to sell more papers.'),
    ('monroe-doctrine', 'In 1823, President Monroe issued the ____, warning European nations not to interfere in Latin America.'),
    ('roosevelt-corollary', 'In 1904, the ____ added that the United States could intervene in Latin America to preserve law and order.'),
]

# Part 3: (term id, which scenario in data.js)
APPLY = [('manifest-destiny', 0), ('isolationism', 1), ('sphere-of-influence', 1),
         ('yellow-journalism', 1), ('imperialism', 1), ('roosevelt-corollary', 1)]

# Part 4: (statement, is_true, corrected statement for the key)
TRUE_FALSE = [
    ('The Monroe Doctrine warned European nations not to interfere in Latin America.', True, None),
    ('A neutral nation chooses a side at the start of a war.', False,
     'A neutral nation does not take sides in a conflict.'),
    ('The Louisiana Purchase is an example of expansionism.', True, None),
    ('Yellow journalism is careful, unbiased reporting that sticks to the facts.', False,
     'Yellow journalism is news reporting, often biased or untrue, that relies on sensational stories and headlines.'),
    ('In a sphere of influence, one nation’s political influence or interests are more or less paramount.', True, None),
    ('The Roosevelt Corollary promised that the United States would never get involved in Latin America.', False,
     'The Roosevelt Corollary said the United States had a right to intervene in Latin America to preserve law and order.'),
    ('Isolationism and neutrality mean exactly the same thing.', False,
     'Neutrality is not taking sides in a conflict. Isolationism is a broader policy of staying out of world affairs.'),
    ('Manifest Destiny was a belief held by many Americans in the 1800s.', True, None),
]

# Part 5: short-response prompts with sample answers for the key.
EXPLAIN = [
    ('Explain the difference between <b>neutrality</b> and <b>isolationism</b>. Give one example of either.',
     'Neutrality means not taking sides in a conflict (for example, the U.S. declaring itself neutral when '
     'World War I began in 1914). Isolationism is a broader policy of staying out of world affairs, such as '
     'avoiding foreign alliances after World War I.',
     ['Neutrality = not taking sides in a conflict', 'Isolationism = staying out of world affairs generally',
      'Any accurate example (1914 neutrality, League of Nations, avoiding alliances)']),
    ('How are the <b>Monroe Doctrine</b> and the <b>Roosevelt Corollary</b> connected? How are they different?',
     'Both are about U.S. policy toward Latin America. The Monroe Doctrine (1823) warned European nations not '
     'to interfere there. The Roosevelt Corollary (1904) added to it by claiming the United States had a right '
     'to intervene in Latin America to preserve law and order.',
     ['Monroe Doctrine: Europe, stay out (1823)', 'Roosevelt Corollary: adds that the U.S. may intervene (1904)',
      'The Corollary builds on, or adds to, the Doctrine']),
    ('Explain how <b>expansionism</b> and <b>imperialism</b> are different. Use an example for each.',
     'Expansionism is a policy of extending a nation’s boundaries, like the Louisiana Purchase. Imperialism is '
     'powerful countries seeking to control the economic and political affairs of other countries or regions, '
     'like the U.S. taking the Philippines after the Spanish-American War.',
     ['Expansionism = extending a nation’s own boundaries',
      'Imperialism = controlling the economic and political affairs of other countries or regions',
      'Any accurate example for each']),
]

# Part 6: word search. The hidden word is one word from each term.
SEARCH_WORDS = ['NEUTRALITY', 'ISOLATIONISM', 'DESTINY', 'EXPANSIONISM', 'IMPERIALISM',
                'SPHERE', 'ATROCITY', 'JOURNALISM', 'DOCTRINE', 'COROLLARY']
BONUS = [  # (prompt shown to student, answer)
    ('____ Destiny', 'Manifest'), ('Sphere of ____', 'Influence'), ('Yellow ____', 'Journalism'),
    ('____ Doctrine', 'Monroe'), ('____ Corollary', 'Roosevelt'),
]


def make_search(words, size=13, seed=3):
    rnd = random.Random(seed)
    dirs = [(0, 1), (1, 0), (1, 1), (-1, 1), (0, -1)]  # right, down, down-right, up-right, left
    grid = [[''] * size for _ in range(size)]
    placed = {}
    for w in sorted(words, key=len, reverse=True):
        for _ in range(2000):
            dr, dc = rnd.choice(dirs)
            r, c = rnd.randrange(size), rnd.randrange(size)
            er, ec = r + dr * (len(w) - 1), c + dc * (len(w) - 1)
            if not (0 <= er < size and 0 <= ec < size):
                continue
            cells = [(r + dr * i, c + dc * i) for i in range(len(w))]
            if all(grid[a][b] in ('', w[i]) for i, (a, b) in enumerate(cells)):
                for i, (a, b) in enumerate(cells):
                    grid[a][b] = w[i]
                placed[w] = cells
                break
        else:
            raise RuntimeError('could not place ' + w)
    for r in range(size):
        for c in range(size):
            if not grid[r][c]:
                grid[r][c] = rnd.choice('ABCDEFGHIJKLMNOPQRSTUVWXYZ')
    return grid, placed


# --------------------------------------------------------------------------- styles
def style(name, **kw):
    base = dict(fontName='Helvetica', fontSize=10.5, leading=14, textColor=colors.black)
    base.update(kw)
    return ParagraphStyle(name, **base)


ST_TITLE = style('title', fontName='Times-Bold', fontSize=26, leading=30, textColor=NAVY)
ST_SUB = style('sub', fontSize=11, leading=14, textColor=colors.HexColor('#444444'))
ST_SEC = style('sec', fontName='Helvetica-Bold', fontSize=12.5, leading=15)
ST_DIR = style('dir', fontSize=10, leading=13, textColor=colors.HexColor('#333333'))
ST_BODY = style('body')
ST_DEF = style('def', fontSize=9.8, leading=12.4)
ST_SENT = style('sent', leading=17.5)
ST_SMALL = style('small', fontSize=8.5, leading=11, textColor=colors.HexColor('#555555'))
ST_BANK = style('bank', fontName='Helvetica-Bold', fontSize=10, leading=13, alignment=1)
ST_CELL_C = style('cellc', alignment=1)


class BlankLine(Flowable):
    """A writing line that fills whatever width it is given."""

    def __init__(self, height=19):
        super().__init__()
        self.h = height

    def wrap(self, aw, ah):
        self.aw = aw
        return aw, self.h

    def draw(self):
        self.canv.setStrokeColor(GRAY)
        self.canv.setLineWidth(0.6)
        self.canv.line(0, 3, self.aw, 3)


def P(text, st=ST_BODY):
    return Paragraph(text, st)


def section(num, title, directions):
    bar = Table([[P('<b>Part %d</b>' % num, ST_SEC), P('<b>%s</b>' % escape(title), ST_SEC)]],
                colWidths=[0.8 * inch, W - 0.8 * inch])
    bar.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, -1), TINT), ('LINEBEFORE', (0, 0), (0, 0), 4, NAVY),
        ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'), ('TOPPADDING', (0, 0), (-1, -1), 6),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 6), ('LEFTPADDING', (0, 0), (0, 0), 10)]))
    return [CondPageBreak(2.4 * inch), bar, Spacer(1, 5), P(directions, ST_DIR), Spacer(1, 7)]


def hairlines(n_rows, extra=None):
    cmds = [('VALIGN', (0, 0), (-1, -1), 'TOP'), ('TOPPADDING', (0, 0), (-1, -1), 5),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 6), ('LINEBELOW', (0, 0), (-1, -1), 0.4, colors.HexColor('#c9ccd3'))]
    return TableStyle(cmds + (extra or []))


def footer_canvas(label):
    class NumberedCanvas(canvas.Canvas):
        def __init__(self, *a, **k):
            super().__init__(*a, **k)
            self._saved = []

        def showPage(self):
            self._saved.append(dict(self.__dict__))
            self._startPage()

        def save(self):
            total = len(self._saved)
            for state in self._saved:
                self.__dict__.update(state)
                self.setFont('Helvetica', 8.5)
                self.setFillColor(colors.HexColor('#666666'))
                self.drawString(MARGIN, 0.45 * inch, label)
                self.drawRightString(letter[0] - MARGIN, 0.45 * inch, 'Page %d of %d' % (self._pageNumber, total))
                super().showPage()
            super().save()
    return NumberedCanvas


def build(path, story, footer, title):
    OUT.mkdir(parents=True, exist_ok=True)
    doc = BaseDocTemplate(str(path), pagesize=letter, leftMargin=MARGIN, rightMargin=MARGIN,
                          topMargin=0.65 * inch, bottomMargin=0.75 * inch,
                          title=title, author='Imperialism Vocabulary study app', subject='Imperialism vocabulary')
    frame = Frame(MARGIN, 0.75 * inch, W, letter[1] - 0.65 * inch - 0.75 * inch, id='f',
                  leftPadding=0, rightPadding=0, topPadding=0, bottomPadding=0)
    doc.addPageTemplates([PageTemplate(id='p', frames=[frame])])
    doc.build(story, canvasmaker=footer_canvas(footer))


# --------------------------------------------------------------------------- shared layout
def title_block(title, subtitle, with_fields=True):
    out = [P(title, ST_TITLE), Spacer(1, 2), P(subtitle, ST_SUB), Spacer(1, 10)]
    if with_fields:
        t = Table([[P('Name: ______________________________', ST_BODY), P('Date: ______________', ST_BODY),
                    P('Period: ________', ST_BODY)]], colWidths=[W * 0.5, W * 0.28, W * 0.22])
        t.setStyle(TableStyle([('LEFTPADDING', (0, 0), (-1, -1), 0), ('BOTTOMPADDING', (0, 0), (-1, -1), 8)]))
        out += [t, Spacer(1, 6)]
    return out


def grid_table(grid, placed=None):
    cell = 0.315 * inch
    hit = set()
    for cells in (placed or {}).values():
        hit.update(cells)
    t = Table(grid, colWidths=[cell] * len(grid[0]), rowHeights=[cell] * len(grid))
    cmds = [('FONT', (0, 0), (-1, -1), 'Courier-Bold', 13), ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
            ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'), ('BOX', (0, 0), (-1, -1), 1, colors.black),
            ('TOPPADDING', (0, 0), (-1, -1), 1), ('BOTTOMPADDING', (0, 0), (-1, -1), 4)]
    for r, c in hit:
        cmds.append(('BACKGROUND', (c, r), (c, r), colors.HexColor('#cfd8ea')))
    t.setStyle(TableStyle(cmds))
    return t


def word_list_table(words):
    rows = [[P(w, ST_BANK) for w in words[i:i + 5]] for i in range(0, len(words), 5)]
    t = Table(rows, colWidths=[W / 5] * 5)
    t.setStyle(TableStyle([('BOX', (0, 0), (-1, -1), 0.8, colors.black), ('INNERGRID', (0, 0), (-1, -1), 0.3, GRAY),
                           ('TOPPADDING', (0, 0), (-1, -1), 6), ('BOTTOMPADDING', (0, 0), (-1, -1), 7),
                           ('VALIGN', (0, 0), (-1, -1), 'MIDDLE')]))
    return t


# --------------------------------------------------------------------------- student sheet
def fix_line():
    t = Table([[P('If false, fix it:', ST_SMALL), BlankLine(15)]], colWidths=[0.85 * inch, W - 1.07 * inch - 0.85 * inch])
    t.setStyle(TableStyle([('LEFTPADDING', (0, 0), (-1, -1), 0), ('TOPPADDING', (0, 0), (-1, -1), 0),
                           ('BOTTOMPADDING', (0, 0), (-1, -1), 0), ('VALIGN', (0, 0), (-1, -1), 'BOTTOM')]))
    return t


def student_story():
    s = title_block('Imperialism Vocabulary Activity', 'U.S. History · Show what you know about the ten key terms.')
    ids = [t['id'] for t in VOCAB]

    # Part 1: match it
    defs_order = shuffled(list(range(len(VOCAB))), seed=11, avoid_fixed=True)  # row i shows definition defs_order[i]
    s += section(1, 'Match It', 'Write the letter of the correct definition on the line next to each term.')
    rows = []
    for i, t in enumerate(VOCAB):
        d = VOCAB[defs_order[i]]
        rows.append([P('<b>____</b>&nbsp;&nbsp;<b>%d.</b> %s' % (i + 1, escape(t['term']))),
                     P('<b>%s.</b> %s' % (LETTERS[i], escape(d['def'])), ST_DEF)])
    tbl = Table(rows, colWidths=[2.55 * inch, W - 2.55 * inch])
    tbl.setStyle(hairlines(len(rows), [('LEFTPADDING', (1, 0), (1, -1), 14), ('LINEBEFORE', (1, 0), (1, -1), 0.4, GRAY)]))
    s.append(tbl)

    # Part 2: word bank + cloze
    s += section(2, 'Word Bank', 'Choose the best term from the word bank to complete each sentence. Use each term once.')
    bank = shuffled([t['term'] for t in VOCAB], seed=4)
    bank_rows = [[P(x, ST_BANK) for x in bank[i:i + 5]] for i in range(0, 10, 5)]
    bt = Table(bank_rows, colWidths=[W / 5] * 5)
    bt.setStyle(TableStyle([('BOX', (0, 0), (-1, -1), 1, colors.black), ('INNERGRID', (0, 0), (-1, -1), 0.3, GRAY),
                            ('BACKGROUND', (0, 0), (-1, -1), colors.HexColor('#f5f6f9')), ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
                            ('TOPPADDING', (0, 0), (-1, -1), 8), ('BOTTOMPADDING', (0, 0), (-1, -1), 9)]))
    s += [bt, Spacer(1, 10)]
    cloze_order = shuffled(list(range(len(CLOZE))), seed=5)
    for n, idx in enumerate(cloze_order, 1):
        _, sentence = CLOZE[idx]
        text = escape(sentence).replace('____', '<u>&nbsp;' * 1 + '&nbsp;' * 38 + '</u>')
        row = Table([[P('<b>%d.</b>' % n), P(text, ST_SENT)]], colWidths=[0.32 * inch, W - 0.32 * inch])
        row.setStyle(TableStyle([('VALIGN', (0, 0), (-1, -1), 'TOP'), ('LEFTPADDING', (0, 0), (-1, -1), 0),
                                 ('TOPPADDING', (0, 0), (-1, -1), 1), ('BOTTOMPADDING', (0, 0), (-1, -1), 3)]))
        s.append(row)

    # Part 3: apply it
    s += section(3, 'Apply It', 'Read each situation from history. Write the vocabulary term it shows.')
    apply_order = shuffled(APPLY, seed=8)
    for n, (tid, k) in enumerate(apply_order, 1):
        text = BY_ID[tid]['scenarios'][k]
        answer = Table([[P('<b>Term:</b>'), BlankLine(16)]], colWidths=[0.6 * inch, 3.6 * inch])
        answer.setStyle(TableStyle([('LEFTPADDING', (0, 0), (-1, -1), 0), ('TOPPADDING', (0, 0), (-1, -1), 0),
                                    ('BOTTOMPADDING', (0, 0), (-1, -1), 0), ('VALIGN', (0, 0), (-1, -1), 'BOTTOM')]))
        answer.hAlign = 'LEFT'
        box = Table([[P('<b>%d.</b>' % n), [P(escape(text)), Spacer(1, 4), answer]]],
                    colWidths=[0.32 * inch, W - 0.32 * inch])
        box.setStyle(TableStyle([('VALIGN', (0, 0), (-1, -1), 'TOP'), ('LEFTPADDING', (0, 0), (-1, -1), 0),
                                 ('TOPPADDING', (0, 0), (-1, -1), 3), ('BOTTOMPADDING', (0, 0), (-1, -1), 4),
                                 ('LINEBELOW', (0, 0), (-1, -1), 0.4, colors.HexColor('#c9ccd3'))]))
        s.append(KeepTogether(box))

    # Part 4: true or false
    s += section(4, 'True or False', 'Circle T if the statement is true or F if it is false. If it is false, rewrite it so it is true.')
    for n, (statement, truth, _) in enumerate(TRUE_FALSE, 1):
        row = Table([[P('<font name="Helvetica-Bold" size="12">T&nbsp;&nbsp;&nbsp;F</font>', ST_CELL_C), P('<b>%d.</b>' % n),
                      [P(escape(statement)), fix_line()]]],
                    colWidths=[0.75 * inch, 0.32 * inch, W - 1.07 * inch])
        row.setStyle(TableStyle([('VALIGN', (0, 0), (-1, -1), 'TOP'), ('TOPPADDING', (0, 0), (-1, -1), 4),
                                 ('BOTTOMPADDING', (0, 0), (-1, -1), 3), ('LEFTPADDING', (0, 0), (1, -1), 0),
                                 ('LINEBELOW', (0, 0), (-1, -1), 0.4, colors.HexColor('#c9ccd3'))]))
        s.append(KeepTogether(row))

    # Part 5: explain
    s += section(5, 'Explain It', 'Answer in complete sentences. Use the vocabulary terms in your answers.')
    for n, (prompt, _, _) in enumerate(EXPLAIN, 1):
        s.append(KeepTogether([P('<b>%d.</b>&nbsp;%s' % (n, prompt)), Spacer(1, 2)] + [BlankLine(21) for _ in range(3)] + [Spacer(1, 6)]))

    # Part 6: word search
    grid, _placed = make_search(SEARCH_WORDS)
    s.append(PageBreak())
    s += section(6, 'Word Search', 'Find the ten hidden words. Each one is part of a vocabulary term. Words can run across, down, diagonally, or backward.')
    gt = grid_table(grid)
    gt.hAlign = 'CENTER'
    s += [gt, Spacer(1, 10), word_list_table(SEARCH_WORDS), Spacer(1, 10)]
    blank = '<u>' + '&nbsp;' * 14 + '</u>'
    cells = [P(escape(p).replace('____', blank)) for p, _ in BONUS] + ['']
    bonus = Table([cells[:3], cells[3:]], colWidths=[W / 3] * 3)
    bonus.setStyle(TableStyle([('VALIGN', (0, 0), (-1, -1), 'MIDDLE'), ('LEFTPADDING', (0, 0), (-1, -1), 2),
                               ('TOPPADDING', (0, 0), (-1, -1), 4), ('BOTTOMPADDING', (0, 0), (-1, -1), 4)]))
    s += [P('<b>Bonus:</b> Write the missing word to complete each full term.'), Spacer(1, 2), bonus]

    # Part 7: self-check
    s += section(7, 'How Well Do You Know It?', 'Check one box for each term. Study the ones you marked “need to review.”')
    half = (len(VOCAB) + 1) // 2
    head = [P('<b>Term</b>'), P('<b>Got it</b>', ST_CELL_C), P('<b>Review</b>', ST_CELL_C)]
    rows = [head + [''] + head]
    for i in range(half):
        rows.append([P(escape(VOCAB[i]['term'])), '', '', '', P(escape(VOCAB[i + half]['term'])), '', ''])
    ct = Table(rows, colWidths=[1.85 * inch, 0.7 * inch, 0.85 * inch, 0.2 * inch, 1.85 * inch, 0.7 * inch, 0.85 * inch],
               rowHeights=[22] + [23] * half)
    box_cmds = []
    for c0, c1 in ((0, 2), (4, 6)):
        box_cmds += [('BOX', (c0, 0), (c1, -1), 0.7, colors.black), ('INNERGRID', (c0, 0), (c1, -1), 0.5, colors.black),
                     ('BACKGROUND', (c0, 0), (c1, 0), TINT)]
    ct.setStyle(TableStyle(box_cmds + [('VALIGN', (0, 0), (-1, -1), 'MIDDLE')]))
    s.append(ct)
    return s


# --------------------------------------------------------------------------- answer key
def key_story():
    s = title_block('Answer Key', 'Imperialism Vocabulary Activity · For teachers and checking your work', with_fields=False)

    def two_col(items):
        half = (len(items) + 1) // 2
        left, right = items[:half], items[half:]
        rows = []
        for i in range(half):
            rows.append([P(left[i]), P(right[i]) if i < len(right) else ''])
        t = Table(rows, colWidths=[W / 2, W / 2])
        t.setStyle(TableStyle([('VALIGN', (0, 0), (-1, -1), 'TOP'), ('LEFTPADDING', (0, 0), (-1, -1), 0),
                               ('TOPPADDING', (0, 0), (-1, -1), 2), ('BOTTOMPADDING', (0, 0), (-1, -1), 2)]))
        return t

    defs_order = shuffled(list(range(len(VOCAB))), seed=11, avoid_fixed=True)
    # Row i of the student sheet shows definition letter LETTERS[i] belonging to term defs_order[i].
    # So the correct letter for term j is the letter of the row where defs_order[row] == j.
    letter_for_term = {defs_order[row]: LETTERS[row] for row in range(len(VOCAB))}
    s += section(1, 'Match It', 'Correct letter for each term.')
    s.append(two_col(['<b>%d.</b> %s = <b>%s</b>' % (i + 1, escape(t['term']), letter_for_term[i])
                      for i, t in enumerate(VOCAB)]))

    cloze_order = shuffled(list(range(len(CLOZE))), seed=5)
    s += section(2, 'Word Bank', 'Answers by sentence number.')
    s.append(two_col(['<b>%d.</b> %s' % (n, escape(T(CLOZE[idx][0]))) for n, idx in enumerate(cloze_order, 1)]))

    apply_order = shuffled(APPLY, seed=8)
    s += section(3, 'Apply It', 'Answers by situation number.')
    s.append(two_col(['<b>%d.</b> %s' % (n, escape(T(tid))) for n, (tid, _) in enumerate(apply_order, 1)]))

    s += section(4, 'True or False', 'Accept any correction that is accurate.')
    for n, (statement, truth, fix) in enumerate(TRUE_FALSE, 1):
        if truth:
            s.append(P('<b>%d. True.</b>' % n))
        else:
            s.append(P('<b>%d. False.</b> Fix: %s' % (n, escape(fix))))
        s.append(Spacer(1, 3))

    s += section(5, 'Explain It', 'Sample responses. Accept any accurate answer that covers the key points.')
    for n, (prompt, sample, points) in enumerate(EXPLAIN, 1):
        s.append(KeepTogether([P('<b>%d.</b> %s' % (n, prompt)), Spacer(1, 2), P('<i>Sample:</i> ' + escape(sample), ST_DEF),
                               Spacer(1, 2), P('<i>Key points:</i> ' + '; '.join(escape(p) for p in points), ST_SMALL), Spacer(1, 8)]))

    grid, placed = make_search(SEARCH_WORDS)
    s += section(6, 'Word Search', 'Shaded letters mark the hidden words. Bonus answers are listed below the grid.')
    gt = grid_table(grid, placed)
    gt.hAlign = 'CENTER'
    s += [gt, Spacer(1, 8), P('<b>Bonus:</b> ' + ' &nbsp;|&nbsp; '.join(escape(p).replace('____', '<b>%s</b>' % a)
                                                                       for p, a in BONUS))]
    return s


def main():
    build(STUDENT_PDF, student_story(), 'Imperialism Vocabulary Activity', 'Imperialism Vocabulary Activity')
    build(KEY_PDF, key_story(), 'Imperialism Vocabulary Activity · Answer Key', 'Imperialism Vocabulary Answer Key')
    print('wrote', STUDENT_PDF.relative_to(ROOT), 'and', KEY_PDF.relative_to(ROOT))


if __name__ == '__main__':
    main()
