#!/usr/bin/env python3
"""Build the double-sided Imperialism review packet from public/data.js.
Each worksheet is a front page; its answer key is the page behind it (print double-sided, flip on the long edge).

    python3 tools/make_review_packet.py     (needs python3, reportlab, node)
"""
import json, pathlib, random, re, subprocess
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import inch
from reportlab.lib import colors
from reportlab.platypus import (BaseDocTemplate, PageTemplate, Frame, Paragraph, Spacer, PageBreak, Table, TableStyle, KeepTogether)
ROOT=pathlib.Path(__file__).resolve().parent.parent
_js="global.window={};require(process.argv[1]);console.log(JSON.stringify({vocab:window.VOCAB,unit:window.UNIT}))"
D=json.loads(subprocess.check_output(['node','-e',_js,str(ROOT/'public'/'data.js')],text=True))
V=D['vocab']; U=D['unit']; rnd=random.Random(1898)
NAVY=colors.HexColor('#22305a'); GOLD=colors.HexColor('#9a6b1a'); PAPER=colors.HexColor('#f6efe0'); GREY=colors.HexColor('#555555'); LINE=colors.HexColor('#b9b2a0'); KEYBG=colors.HexColor('#eef2f8')
base=dict(fontName='Times-Roman',fontSize=10.5,leading=13.5,textColor=colors.black)
S=lambda n,**k: ParagraphStyle(n,**{**base,**k})
body=S('b'); small=S('s',fontSize=9.5,leading=12,textColor=GREY); sm=S('sm',fontSize=9.5,leading=11.5)
h1=S('h1',fontName='Times-Bold',fontSize=20,leading=24,textColor=NAVY,spaceAfter=2)
h2=S('h2',fontName='Times-Bold',fontSize=13,leading=16,textColor=NAVY,spaceBefore=8,spaceAfter=3)
q=S('q',leftIndent=20,firstLineIndent=-20,spaceAfter=3)
ch=S('ch',leftIndent=38,firstLineIndent=-14,leading=12.5,spaceAfter=0,fontSize=10)
bul=S('bul',leftIndent=16,bulletIndent=4,spaceAfter=3)
esc=lambda t:t.replace('&','&amp;').replace('<','&lt;').replace('>','&gt;')
def rich(t): return re.sub(r'\*\*(.+?)\*\*',r'<b>\1</b>',esc(t))
state={'side':'front','name':''}
def footer(c,doc):
    c.saveState(); c.setFont('Times-Roman',9); c.setFillColor(GREY)
    c.drawString(.75*inch,.5*inch,'Imperialism Review Packet')
    c.drawRightString(letter[0]-.75*inch,.5*inch,'Sheet %d %s'%((doc.page+1)//2,'(front)' if doc.page%2 else '(answer key, back)'))
    c.setStrokeColor(LINE); c.line(.75*inch,.68*inch,letter[0]-.75*inch,.68*inch)
    if doc.page%2==0:
        c.setFillColor(KEYBG); c.setStrokeColor(NAVY); c.setLineWidth(1.5); c.line(.75*inch,letter[1]-.5*inch,letter[0]-.75*inch,letter[1]-.5*inch)
    c.restoreState()
doc=BaseDocTemplate(str(ROOT/'public'/'printables'/'Imperialism-Review-Packet.pdf'),pagesize=letter,leftMargin=.75*inch,rightMargin=.75*inch,topMargin=.7*inch,bottomMargin=.85*inch,
    title='Imperialism Review Packet',author='Imperialism Vocab')
doc.addPageTemplates([PageTemplate(id='p',frames=[Frame(doc.leftMargin,doc.bottomMargin,doc.width,doc.height,id='f',leftPadding=0,rightPadding=0,topPadding=0,bottomPadding=0)],onPage=footer)])
E=[]
def rule():
    t=Table([['']],colWidths=[doc.width],rowHeights=[3]); t.setStyle(TableStyle([('LINEABOVE',(0,0),(-1,0),1.2,GOLD)])); return t
def lines(n,gap=21):
    t=Table([['']]*n,colWidths=[doc.width],rowHeights=[gap]*n); t.setStyle(TableStyle([('LINEBELOW',(0,0),(-1,-1),.6,LINE)])); return t
def front(num,title,sub):
    E.extend([Paragraph('Sheet %d: %s'%(num,title),h1),rule(),Spacer(1,3),Paragraph('Name: ______________________________      Date: ______________',body),Spacer(1,2),Paragraph(sub,small)])
def back(num,title):
    E.extend([PageBreak(),Paragraph('Answer key: Sheet %d, %s'%(num,title),h1),rule(),Spacer(1,6)])
def key_box(flow):
    t=Table([[flow]],colWidths=[doc.width]); t.setStyle(TableStyle([('BACKGROUND',(0,0),(-1,-1),KEYBG),('BOX',(0,0),(-1,-1),.6,NAVY),('LEFTPADDING',(0,0),(-1,-1),10),('RIGHTPADDING',(0,0),(-1,-1),10),('TOPPADDING',(0,0),(-1,-1),8),('BOTTOMPADDING',(0,0),(-1,-1),8)])); return t
def mc_block(i,text,opts,ans):
    L='ABCD'; return KeepTogether([Paragraph('%d. %s'%(i,esc(text)),q)]+[Paragraph('%s. %s'%(L[j],esc(o)),ch) for j,o in enumerate(opts)]+[Spacer(1,4)])
def shuffled(c):
    o=list(enumerate(c)); rnd.shuffle(o); return [x[1] for x in o],'ABCD'[[x[0] for x in o].index(0)]

# 1 vocabulary matching
n=1; front(n,'Vocabulary matching','Write the letter of the class definition next to each term.')
order=list(range(10)); rnd.shuffle(order); L='ABCDEFGHIJ'
rows=[[Paragraph('____ %d. %s'%(i+1,esc(V[i]['term'])),body),Paragraph('<b>%s.</b> %s'%(L[j],esc(V[k]['def'])),sm)] for i,(j,k) in enumerate(zip(range(10),order))]
t=Table(rows,colWidths=[doc.width*.34,doc.width*.66]); t.setStyle(TableStyle([('VALIGN',(0,0),(-1,-1),'TOP'),('TOPPADDING',(0,0),(-1,-1),6),('BOTTOMPADDING',(0,0),(-1,-1),6),('LINEBELOW',(0,0),(-1,-1),.3,LINE)])); E+=[Spacer(1,6),t]
back(n,'Vocabulary matching')
pos={k:L[j] for j,k in enumerate(order)}
E.append(key_box([Paragraph('%d. <b>%s</b> = %s. %s'%(i+1,esc(V[i]['term']),pos[i],esc(V[i]['def'])),S('k',fontSize=10,leading=12.5,spaceAfter=5)) for i in range(10)]))

# 2 fill the gap
n=2; E.append(PageBreak()); front(n,'Fill the gap','Choose the phrase that completes each sentence. Use each phrase from the word bank once or more if it fits.')
cl=U['cloze'][:]; 
bank=sorted({x['c'][0] for x in cl},key=str.lower)
E+=[Spacer(1,4),Paragraph('Word bank: <b>%s</b>'%esc('  •  '.join(bank)),S('w',backColor=PAPER,borderPadding=5,spaceAfter=10,fontSize=10,leading=13))]
for i,x in enumerate(cl,1): E.append(Paragraph('%d. %s'%(i,esc(x['s']).replace('______','____________________')),q))
back(n,'Fill the gap')
E.append(key_box([Paragraph('%d. <b>%s</b>. %s'%(i,esc(x['c'][0]),esc(x['why'])),S('k',fontSize=10,leading=12.5,spaceAfter=5)) for i,x in enumerate(cl,1)]))

# 3 multiple choice
n=3; E.append(PageBreak()); front(n,'Multiple choice','Circle the best answer.')
mc=[x for x in U['questions'] if not x.get('tf')][:]; rnd.shuffle(mc); mc=mc[:7]
keys=[]
for i,x in enumerate(mc,1):
    o,a=shuffled(x['c']); keys.append(a); E.append(mc_block(i,x['q'],o,a))
back(n,'Multiple choice')
E.append(key_box([Paragraph('%d. <b>%s</b>. %s'%(i,keys[i-1],esc(x['why'])),S('k',fontSize=10,leading=12.5,spaceAfter=5)) for i,x in enumerate(mc,1)]))

# 4 true/false + look-alikes
n=4; E.append(PageBreak()); front(n,'True or false, and look-alikes','Part A: write T or F. If false, fix the statement.')
tf=[x for x in U['questions'] if x.get('tf')]
for i,x in enumerate(tf,1): E+= [Paragraph('____ %d. %s'%(i,esc(x['q'])),q),Spacer(1,2)]
E+=[Paragraph('Part B: Look-alikes. Write the term each statement describes.',h2)]
items=[]
for g in U['sorts']:
    its=g['items'][:]; rnd.shuffle(its)
    for it in its[:2]: items.append((g,it))
rnd.shuffle(items); ab=[]
for i,(g,it) in enumerate(items,1):
    E.append(Paragraph('%d. (%s or %s) %s'%(i,esc(g['a']),esc(g['b']),esc(it['s'])),q)); E.append(Paragraph('Answer: ____________________________',S('ans',leftIndent=20,spaceAfter=4,fontSize=10)))
    ab.append(g['a'] if it['k']=='a' else g['b'])
back(n,'True or false, and look-alikes')
fl=[Paragraph('<b>Part A</b>',body)]+[Paragraph('%d. <b>%s</b>. %s'%(i,'True' if x['c'][0] else 'False',esc(x['why'])),S('k',fontSize=10,leading=12.5,spaceAfter=4)) for i,x in enumerate(tf,1)]
fl+=[Spacer(1,6),Paragraph('<b>Part B</b>',body)]+[Paragraph('%d. <b>%s</b>. %s'%(i,esc(ab[i-1]),esc(it['why'])),S('k',fontSize=10,leading=12.5,spaceAfter=4)) for i,(g,it) in enumerate(items,1)]
E.append(key_box(fl))

# 5 timeline + cause and effect
n=5; E.append(PageBreak()); front(n,'Timeline and cause and effect','Part A: number the events 1 to 4, earliest first, using the dates in your study guide.')
ev=U['timeline'][:]; order=list(range(len(ev))); rnd.shuffle(order)
for i in order: E.append(Paragraph('____ &nbsp;%s'%esc(ev[i]['e']),q))
E+=[Paragraph('Part B: Cause and effect. Circle the best answer.',h2)]
cs=U['cause'][:]; ck=[]
for i,x in enumerate(cs,1):
    o,a=shuffled(x['c']); ck.append(a)
    E.append(KeepTogether([Paragraph('%d. %s <i>%s</i>'%(i,esc(x['cause']),esc(x['ask'])),q)]+[Paragraph('%s. %s'%('ABCD'[j],esc(t)),ch) for j,t in enumerate(o)]+[Spacer(1,3)]))
back(n,'Timeline and cause and effect')
fl=[Paragraph('<b>Part A. Correct order</b>',body)]+[Paragraph('%d. %s: %s'%(i+1,esc(e['y']),esc(e['e'])),S('k',fontSize=10,leading=12.5,spaceAfter=3)) for i,e in enumerate(ev)]
fl+=[Spacer(1,6),Paragraph('<b>Part B</b>',body)]+[Paragraph('%d. <b>%s</b>. %s'%(i,ck[i-1],esc(x['why'])),S('k',fontSize=10,leading=12.5,spaceAfter=4)) for i,x in enumerate(cs,1)]
E.append(key_box(fl))

# 6 essay
n=6; E.append(PageBreak()); front(n,'Essay','Plan first, then write. Use your vocabulary words.')
es=U['essay']
E+=[Spacer(1,4),Paragraph(rich(es['lead']),body)]+[Paragraph(rich(p),bul,bulletText='•') for p in es['points']]+[Paragraph(esc(es['note']).replace('information in bold','information in <b>bold</b>'),small),Spacer(1,6)]
E+=[Paragraph('Plan: main idea, then what you will say about each point',h2),lines(4,20),Spacer(1,6),Paragraph('Draft',h2),lines(13,21)]
back(n,'Essay')
fl=[Paragraph('<b>Ideas to include, from the study guide</b>',body),Spacer(1,4)]
fl+=[Paragraph(rich(p),bul,bulletText='•') for p in es['points']]
fl+=[Paragraph('How the United States became a world power due to imperialism.',bul,bulletText='•'),Paragraph('Expansionism: the guide lists Alaska (bought from Russia in 1867), Hawaii and Samoa, and the Spanish-American War of 1898.',bul,bulletText='•'),
     Paragraph('The Monroe Doctrine and the Roosevelt Corollary in Latin America, and the Panama Canal (1914).',bul,bulletText='•'),
     Paragraph('The guide does not list specific alliances, so use what your class discussed.',bul,bulletText='•'),
     Paragraph('Vocabulary words used correctly: '+esc(', '.join(v['term'] for v in V))+'.',bul,bulletText='•')]
E.append(key_box(fl))
doc.build(E)
import subprocess as sp
print('pages',sp.check_output(['python3','-c','import pypdf,sys;print(len(pypdf.PdfReader(sys.argv[1]).pages))',str(doc.filename)],text=True).strip())
