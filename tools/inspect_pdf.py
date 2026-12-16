"""Read generated documents, never infer print properties from a screenshot."""
from pathlib import Path
from pypdf import PdfReader
from PIL import Image
import json,io,math,re
from xml.etree import ElementTree as ET
from fontTools.ttLib import TTFont
import pymupdf as fitz

fixtures={'A4':(297,210),'A3':(420,297),'A2':(594,420),'A1':(841,594),'A0':(1189,841),'1.5 m':(1500,1000),'2 m':(2000,1200),'3 m':(3000,1500)}
def check(file,w,h,bleed=0,photo=False,outline=False,pages=1):
    pdf=PdfReader(file,strict=True)
    assert len(pdf.pages)==pages
    for page in pdf.pages:
        for box,extra in [(page.mediabox,bleed),(page.trimbox,0),(page.bleedbox,bleed)]:
            assert abs(float(box.width)*25.4/72-(w+2*extra))<.001
            assert abs(float(box.height)*25.4/72-(h+2*extra))<.001
            assert abs(float(box.left)*25.4/72-(bleed-extra))<.001
        font=page['/Resources']['/Font']
        assert len(font)==(0 if outline else 3)
        for f in font.values():
            f=f.get_object()
            desc=f['/DescendantFonts'][0].get_object()['/FontDescriptor']
            assert '/ToUnicode' in f
            tt=TTFont(io.BytesIO(desc['/FontFile2'].get_data()))
            assert tt['OS/2'].usWeightClass=={'/DinhPrintC600':600,'/DinhPrintP600':600,'/DinhPrintE500':500}[str(f['/BaseFont'])]
            assert all(ord(c) in tt.getBestCmap() for c in 'Đđăâêôơưắậềỡự')
        assert len(page['/Resources']['/XObject'])==int(photo)
        stream=page.get_contents().get_data()
        assert b' re' in stream and b' l' in stream and b' W n' in stream
        if outline: assert b' Tj' not in stream and b' c' in stream
        elif 'large' not in file: assert 'Đinh Hải Đăng' in page.extract_text()
    print(file,w,h,'bleed',bleed,'pages',pages,'images',int(photo),'fonts',list(font))
for name,(w,h) in fixtures.items():
    check('tmp/'+name+'-0.pdf',w,h)
    check('tmp/'+name+'-1.pdf',h,w,5)
for name,w,h in [('A0',1189,841),('2000mm',2000,1200),('3000mm',3000,1500)]:
    check('output/pdf/'+name+'.pdf',w,h)
for alt in ['trang-nghiem','tinh-gian','thu-tich']:
    check('output/pdf/'+alt+'.pdf',1189,841)
check('output/pdf/outline.pdf',1189,841,outline=True)
check('output/pdf/ghep-A4.pdf',297,210,3,pages=4)
check('tmp/photo.pdf',1189,841,photo=True)
check('tmp/large.pdf',1189,841)
a=fitz.open('output/pdf/A0.pdf')
p=a[0]
assert not p.get_images()
assert len(p.get_drawings())>50
assert len(p.search_for('Đinh Hải Đăng'))==1
box=p.search_for('Đinh Hải Đăng')[0]
p.get_pixmap(matrix=fitz.Matrix(8,8),clip=box+(-12,-12,12,12)).save('output/800pct.png')
p.get_pixmap(matrix=fitz.Matrix(.45,.45)).save('output/print.png')
svg=ET.parse('output/gia-pha.svg').getroot()
assert svg.attrib['width']=='1189mm' and svg.attrib['viewBox']=='0 0 1189 841'
texts=svg.findall('.//{*}text')
spans=[s for b in p.get_text('dict')['blocks'] for line in b['lines'] for s in line['spans']]
assert len(texts)==len(spans)==37,(len(texts),len(spans))
for txt in texts:
    matches=[s for s in spans if ' '.join(s['text'].split())==' '.join(txt.text.split()) and s['font']==txt.attrib['font-family']]
    assert matches,txt.text
    assert any(abs(s['size']-float(txt.attrib['font-size'])*72/25.4*float(svg.find('.//{*}g[@clip-path]')[0].attrib['transform'][7:].split()[0]))<.01 for s in matches)
for span in spans:
    l,t,r,b=span['bbox']
    assert min(l,t,p.rect.width-r,p.rect.height-b)>19.99*72/25.4
print('A0',len(spans),'text spans;',len(p.get_drawings()),'paths; all within safety margin')
for dpi in (150,300,600):
    im=Image.open('output/A4-300.png' if dpi==300 else f'tmp/{dpi}.png')
    assert im.size==tuple(round(n*dpi/25.4) for n in [297,210])
    assert abs(im.info['dpi'][0]-dpi)<.05
    print('PNG',dpi,im.size,im.info['dpi'])
assert json.loads(Path('output/gia-pha.json').read_text(encoding='utf-8'))['data']['state'][0]==json.loads(Path('tmp/fixture.json').read_text(encoding='utf-8'))
print('Fixture unchanged. All output checks passed.')
