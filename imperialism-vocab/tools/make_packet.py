#!/usr/bin/env python3
"""Build the printable Imperialism unit study packet from public/data.js.

    python3 tools/make_packet.py     (needs python3, reportlab, node)
"""
import json, pathlib, random, re, subprocess
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import inch
from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER
from reportlab.platypus import (BaseDocTemplate, PageTemplate, Frame, Paragraph, Spacer, PageBreak,
                                Table, TableStyle, KeepTogether, CondPageBreak)
ROOT=pathlib.Path(__file__).resolve().parent.parent
_js="global.window={};require(process.argv[1]);console.log(JSON.stringify({vocab:window.VOCAB,unit:window.UNIT}))"
D=json.loads(subprocess.check_output(['node','-e',_js,str(ROOT/'public'/'data.js')],text=True))
V=D['vocab']; U=D['unit']
NAVY=colors.HexColor('#22305a'); GOLD=colors.HexColor('#9a6b1a'); PAPER=colors.HexColor('#f6efe0'); GREY=colors.HexColor('#555555'); LINE=colors.HexColor('#b9b2a0')
base=dict(fontName='Times-Roman',fontSize=11,leading=15,textColor=colors.black)
S=lambda n,**k: ParagraphStyle(n,**{**base,**k})
cardp=S('cp',fontSize=10,leading=12.5)
body=S('b'); small=S('s',fontSize=9.5,leading=12.5,textColor=GREY)
h1=S('h1',fontName='Times-Bold',fontSize=22,leading=26,textColor=NAVY,spaceAfter=4)
h2=S('h2',fontName='Times-Bold',fontSize=15,leading=19,textColor=NAVY,spaceBefore=10,spaceAfter=4)
term=S('t',fontName='Times-Bold',fontSize=14,leading=17,textColor=NAVY)
lab=S('l',fontName='Times-Bold',fontSize=9,leading=12,textColor=GOLD)
bul=S('bul',leftIndent=16,bulletIndent=4,spaceAfter=4)
q=S('q',leftIndent=20,firstLineIndent=-20,spaceAfter=3)
ch=S('ch',leftIndent=40,firstLineIndent=-16,leading=14,spaceAfter=1)
esc=lambda t:t.replace('&','&amp;').replace('<','&lt;').replace('>','&gt;')
def rich(t): return re.sub(r'\*\*(.+?)\*\*',r'<b>\1</b>',esc(t))

def footer(c,doc):
    c.saveState(); c.setFont('Times-Roman',9); c.setFillColor(GREY)
    c.drawString(0.75*inch,0.5*inch,'Imperialism Unit Exam Study Packet')
    c.drawRightString(letter[0]-0.75*inch,0.5*inch,'Page %d'%doc.page)
    c.setStrokeColor(LINE); c.line(0.75*inch,0.68*inch,letter[0]-0.75*inch,0.68*inch); c.restoreState()
doc=BaseDocTemplate(str(ROOT/'public'/'printables'/'Imperialism-Study-Packet.pdf'),pagesize=letter,leftMargin=.75*inch,rightMargin=.75*inch,topMargin=.7*inch,bottomMargin=.9*inch,
    title='Imperialism Unit Exam Study Packet',author='Imperialism Vocab')
doc.addPageTemplates([PageTemplate(id='p',frames=[Frame(doc.leftMargin,doc.bottomMargin,doc.width,doc.height,id='f')],onPage=footer)])
E=[]
def rule(): 
    t=Table([['']],colWidths=[doc.width],rowHeights=[3]); t.setStyle(TableStyle([('LINEABOVE',(0,0),(-1,0),1.2,GOLD)])); return t
def lines(n,gap=22):
    t=Table([['']]*n,colWidths=[doc.width],rowHeights=[gap]*n); t.setStyle(TableStyle([('LINEBELOW',(0,0),(-1,-1),.6,LINE)])); return t

# ---------- cover ----------
E+= [Spacer(1,1.2*inch),Paragraph('U.S. HISTORY',S('e',fontName='Times-Bold',fontSize=11,textColor=GOLD)),
     Paragraph('Imperialism<br/>Unit Exam Study Packet',S('cv',fontName='Times-Bold',fontSize=34,leading=40,textColor=NAVY,spaceAfter=10)),rule(),Spacer(1,10),
     Paragraph('Everything for the test in one place: the ten vocabulary words with the class definitions, the unit facts from the study guide, an essay planner, and practice questions with an answer key.',S('c',fontSize=13,leading=18)),Spacer(1,20)]
parts=[['1','Vocabulary: the 10 terms'],['2','Unit facts from the study guide'],['3','Timeline'],['4','Essay planner'],['5','Practice: matching, fill-in, multiple choice, true/false, essay'],['6','Answer key']]
t=Table([[Paragraph('<b>%s</b>'%a,body),Paragraph(b,body)] for a,b in parts],colWidths=[.4*inch,5.5*inch]); t.setStyle(TableStyle([('LINEBELOW',(0,0),(-1,-1),.5,LINE),('TOPPADDING',(0,0),(-1,-1),6),('BOTTOMPADDING',(0,0),(-1,-1),6)])); E.append(t)
E+=[Spacer(1,26),Paragraph('How to use it',h2),
    Paragraph('1. Read sections 1 to 3 once, then cover the definitions and say each one out loud.',bul),
    Paragraph('2. Words in <b>bold</b> were bold on the teacher’s guide. Learn those first. They will be on the test.',bul),
    Paragraph('3. Plan the essay in section 4, then try the practice in section 5 without looking. Check yourself against the answer key.',bul),
    Paragraph('4. Practice more online with flashcards, games and quizzes on the Imperialism Vocab site.',bul),PageBreak()]

# ---------- vocab ----------
E+=[Paragraph('1. Vocabulary',h1),rule(),Spacer(1,4),Paragraph('Definitions are the class definitions from the teacher’s study guide.',small),Spacer(1,6)]
for i,t_ in enumerate(V,1):
    rows=[[Paragraph('%d. %s'%(i,esc(t_['term'])),term),Paragraph(esc(t_['say']),S('sy',fontName='Times-Italic',fontSize=10,textColor=GREY,alignment=2))],
          [Paragraph('<font color="#9a6b1a"><b>CLASS DEFINITION</b></font><br/>%s'%esc(t_['def']),cardp),''],
          [Paragraph('<font color="#9a6b1a"><b>IN PLAIN WORDS</b></font><br/>%s%s'%(esc(t_['plain']),(' '+esc(t_['classNote'])) if t_.get('classNote') else ''),cardp),'']]
    rows+= [[Paragraph('<font color="#9a6b1a"><b>EXAMPLE</b></font><br/>%s'%esc(t_['example']),cardp),''],
            [Paragraph('<font color="#9a6b1a"><b>MEMORY TIP</b></font><br/>%s'%esc(t_['tip']),cardp),''],
            [Paragraph('<font color="#9a6b1a"><b>DON’T MIX IT UP</b></font><br/>%s'%esc(t_['contrast']),cardp),'']]
    tb=Table(rows,colWidths=[doc.width*0.72,doc.width*0.28])
    st=[('SPAN',(0,r),(1,r)) for r in range(1,len(rows))]+[('BACKGROUND',(0,0),(-1,0),PAPER),('BOX',(0,0),(-1,-1),.8,LINE),('LINEBELOW',(0,0),(-1,0),.8,GOLD),
        ('TOPPADDING',(0,0),(-1,-1),2.5),('BOTTOMPADDING',(0,0),(-1,-1),2.5),('LEFTPADDING',(0,0),(-1,-1),8),('VALIGN',(0,0),(-1,-1),'TOP')]
    tb.setStyle(TableStyle(st)); E+=[KeepTogether([tb,Spacer(1,6)])]
E.append(PageBreak())

# ---------- unit ----------
E+=[Paragraph('2. Unit facts from the study guide',h1),rule(),Spacer(1,4),Paragraph('Words in <b>bold</b> were bold on the teacher’s guide.',small)]
for s in U['sections']:
    block=[Paragraph(esc(s['title']),h2)]
    if s.get('intro'): block.append(Paragraph(esc(s['intro']),body))
    for b in s.get('bullets',[]): block.append(Paragraph(rich(b),bul,bulletText='•'))
    for p in s.get('paras',[]): block+= [Paragraph(rich(p),S('pp',spaceAfter=5))]
    E.append(KeepTogether(block))
E+=[Spacer(1,8),KeepTogether([Paragraph(esc(U['essay']['title']),h2),Paragraph(rich(U['essay']['lead']),body)]+[Paragraph(rich(b),bul,bulletText='•') for b in U['essay']['points']]+[Paragraph('<b>%s</b>'%esc(U['essay']['note']),body)])]

# ---------- timeline ----------
E+=[CondPageBreak(3.2*inch),Paragraph('3. Timeline',h1),rule(),Spacer(1,6)]
TL=[('1823','Monroe Doctrine: Europe cannot interfere in the Western Hemisphere.'),('1867','The U.S. buys Alaska from Russia for 7 million dollars.'),('1890s','The U.S. annexes Hawaii and gains territory in Samoa.'),
    ('1898','Spanish-American War (April to July, four months). The Maine sinks; yellow journalism stirs up support. The U.S. acquires the Philippines and Puerto Rico.'),
    ('1904','Roosevelt Corollary: the U.S. claims the right to use military force to keep order in Latin America.'),('1914','The Panama Canal is completed. World War I begins and the U.S. is neutral.')]
t=Table([[Paragraph('<b>%s</b>'%a,S('tl',fontName='Times-Bold',textColor=NAVY,fontSize=12)),Paragraph(esc(b),body)] for a,b in TL],colWidths=[.9*inch,doc.width-.9*inch])
t.setStyle(TableStyle([('LINEBELOW',(0,0),(-1,-1),.5,LINE),('VALIGN',(0,0),(-1,-1),'TOP'),('TOPPADDING',(0,0),(-1,-1),5),('BOTTOMPADDING',(0,0),(-1,-1),5)])); E+=[t,PageBreak()]

# ---------- essay planner ----------
E+=[Paragraph('4. Essay planner',h1),rule(),Spacer(1,6),
    Paragraph('<b>Prompt:</b> Explain how the United States became a world power due to imperialism. Discuss expansionism and how America grew after the Monroe Doctrine. Discuss alliances with other countries and how these alliances help or hurt the United States.',S('pr',fontSize=12,leading=16,backColor=PAPER,borderPadding=8,spaceAfter=12)),Spacer(1,6),
    Paragraph('Words to use',h2),
    Paragraph('imperialism • expansionism • Monroe Doctrine • Roosevelt Corollary • Manifest Destiny • sphere of influence • markets for foreign trade • Western culture • Alaska • Hawaii • Samoa • Spanish-American War • Maine • yellow journalism • Philippines • Puerto Rico • Panama Canal • neutrality • isolationism • alliances',S('wb',fontName='Times-Italic')),Spacer(1,8)]
for title,hint,n in [('Introduction and main idea (thesis)','One sentence: how did imperialism make the U.S. a world power?',2),
                     ('Body 1: Expansionism and the Monroe Doctrine','How did America grow? (Alaska, Hawaii, Samoa). What did the Monroe Doctrine say?',3),
                     ('Body 2: The Spanish-American War and Latin America','Causes, results (Philippines, Puerto Rico), Roosevelt Corollary, Panama Canal.',3),
                     ('Body 3: Alliances: help or hurt?','Pick a side and give a reason. Remember neutrality and isolationism.',3),
                     ('Conclusion','Restate your main idea in new words.',2)]:
    E+=[KeepTogether([Paragraph('<b>%s</b>'%esc(title),S('pt',textColor=NAVY,spaceBefore=4)),Paragraph(esc(hint),small),lines(n,19)]),Spacer(1,4)]
E.append(PageBreak())

# ---------- practice ----------
rnd=random.Random(1898)
E+=[Paragraph('5. Practice',h1),rule(),Spacer(1,6),Paragraph('Name: ______________________________      Date: ______________',body),Spacer(1,8)]
# A matching
E.append(Paragraph('A. Matching: write the letter of the definition next to each term.',h2))
order=list(range(10)); rnd.shuffle(order)
letters='ABCDEFGHIJ'
terms_col=[Paragraph('____ %d. %s'%(i+1,esc(t_['term'])),body) for i,t_ in enumerate(V)]
defs_col=[Paragraph('<b>%s.</b> %s'%(letters[j],esc(V[k]['def'] if len(V[k]['def'])<95 else V[k]['plain'])),S('dd',fontSize=10,leading=12.5)) for j,k in enumerate(order)]
# long official defs are shortened to the plain-words version for matching so the page stays readable
key_match={V[k]['term']:letters[j] for j,k in enumerate(order)}
t=Table([[terms_col[i],defs_col[i]] for i in range(10)],colWidths=[doc.width*0.36,doc.width*0.64]); t.setStyle(TableStyle([('VALIGN',(0,0),(-1,-1),'TOP'),('TOPPADDING',(0,0),(-1,-1),4),('BOTTOMPADDING',(0,0),(-1,-1),4),('LINEBELOW',(0,0),(-1,-1),.3,LINE)])); E+=[t,Spacer(1,6)]
# B fill-in
fills=[('In 1898 the U.S. fought the ____________ War.','Spanish-American','Spanish-American'),
       ('The U.S. bought ____________ from Russia in 1867.','Alaska','Alaska'),
       ('Exaggerated or untrue newspaper stories are called ____________ ____________.','yellow journalism','yellow journalism'),
       ('The ____________ ____________ says Europe cannot interfere in the Western Hemisphere.','Monroe Doctrine','Monroe Doctrine'),
       ('The ____________ ____________ gave the U.S. the right to use military force to keep order in Latin America.','Roosevelt Corollary','Roosevelt Corollary'),
       ('The ____________ Canal, finished in 1914, let ships pass between the Atlantic and Pacific Oceans.','Panama','Panama')]
wb=['Alaska','Monroe Doctrine','Panama','Roosevelt Corollary','Spanish-American','yellow journalism']; rnd.shuffle(wb)
E+=[CondPageBreak(3*inch),Paragraph('B. Fill in the blank. Use the word bank.',h2),Paragraph('Word bank: <b>%s</b>'%esc('  •  '.join(wb)),S('w',backColor=PAPER,borderPadding=5,spaceAfter=8))]
for i,(s_,a,_) in enumerate(fills,1): E.append(Paragraph('%d. %s'%(i,esc(s_)),q))
# C multiple choice
mc=[x for x in U['questions'] if not x.get('tf')]; rnd.shuffle(mc); mc=mc[:10]
E+=[CondPageBreak(2.5*inch),Paragraph('C. Multiple choice. Circle the best answer.',h2)]
key_mc=[]
for i,x in enumerate(mc,1):
    opts=list(enumerate(x['c'])); rnd.shuffle(opts)
    key_mc.append('ABCD'[[o[0] for o in opts].index(0)])
    E.append(KeepTogether([Paragraph('%d. %s'%(i,esc(x['q'])),q)]+[Paragraph('%s. %s'%('ABCD'[j],esc(o[1])),ch) for j,o in enumerate(opts)]+[Spacer(1,5)]))
# D true/false
tf=[x for x in U['questions'] if x.get('tf')]
E+=[CondPageBreak(2*inch),Paragraph('D. True or false. Write T or F. If false, fix the statement.',h2)]
for i,x in enumerate(tf,1): E.append(Paragraph('____ %d. %s'%(i,esc(x['q'])),q))
# E essay
E+=[CondPageBreak(3*inch),Paragraph('E. Essay',h2),Paragraph('Explain how the United States became a world power due to imperialism. Discuss expansionism and how America grew after the Monroe Doctrine, and how alliances with other countries can help or hurt the United States. Use your vocabulary words. (Use the planner in section 4 first.)',body),Spacer(1,6),lines(8,22),PageBreak()]

# ---------- key ----------
E+=[Paragraph('6. Answer key',h1),rule(),Spacer(1,6)]
E.append(Paragraph('A. Matching',h2)); E.append(Paragraph(', '.join('%d. %s = %s'%(i+1,t_['term'],key_match[t_['term']]) for i,t_ in enumerate(V)),body))
E.append(Paragraph('B. Fill in the blank',h2)); E.append(Paragraph(esc('   '.join('%d. %s'%(i+1,f[1]) for i,f in enumerate(fills))),body))
E.append(Paragraph('C. Multiple choice',h2)); E.append(Paragraph('   '.join('%d. %s'%(i+1,k) for i,k in enumerate(key_mc)),body))
for i,x in enumerate(mc,1): E.append(Paragraph('%d. %s'%(i,esc(x['why'])),small))
E.append(Paragraph('D. True or false',h2))
for i,x in enumerate(tf,1): E.append(Paragraph('%d. <b>%s</b>. %s'%(i,'True' if x['c'][0] else 'False',esc(x['why'])),body))
E.append(Paragraph('E. Essay: ideas to include',h2))
for b in ['A clear main idea: imperialism helped the U.S. become a world power.','Expansionism: Alaska (1867), Hawaii and Samoa (1890s); the Monroe Doctrine warned Europe to stay out of the Western Hemisphere.','Spanish-American War (1898): the Maine, yellow journalism, helping Cuba; the U.S. acquired the Philippines and Puerto Rico.','Latin America: Roosevelt Corollary, Panama Canal (1914), Wilson sending troops to Mexico.','Alliances: at least one way they help (trade, protection, partners) and one way they hurt (being pulled into wars, losing independence).','Vocabulary used correctly.']:
    E.append(Paragraph(esc(b),bul,bulletText='•'))
doc.build(E); print('built')
