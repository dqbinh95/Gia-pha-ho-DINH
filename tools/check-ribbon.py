"""Run after ribbon-test.cjs. Check the actual PDF, independent of the app."""
from pathlib import Path
from pypdf import PdfReader
from xml.etree import ElementTree as ET
import json,re
root=Path("output/8-doi")
proof={}
for tag in ("mot-hang-A0","hai-hang-A0"):
    pdf=PdfReader(root/(tag+".pdf"),strict=True)
    assert len(pdf.pages)==1
    page=pdf.pages[0]
    assert abs(float(page.trimbox.width)*25.4/72-1189)<.001
    assert abs(float(page.trimbox.height)*25.4/72-841)<.001
    res=page['/Resources']
    assert len(res['/XObject'])==0 and len(res['/Font'])==3
    for ref in res['/Font'].values():
        f=ref.get_object()
        assert '/ToUnicode' in f and '/FontFile2' in f['/DescendantFonts'][0].get_object()['/FontDescriptor']
    content=page.get_contents().get_data()
    assert b' l\n' in content and b' re\n' in content
    names=[];levels={}
    def visit(txt,cm,tm,font,size):
        if font is None:return
        if 'PrintP600' in str(font['/BaseFont']) and txt.strip():
            names.append(abs(size*cm[0]))
        level=re.search(r'Đời (\d+)',txt)
        if level:levels.setdefault(int(level[1]),[]).append((cm[4]+tm[4]*cm[0],cm[5]+tm[5]*cm[3]))
    text=page.extract_text(visitor_text=visit)
    assert all(word in text for word in ['Đinh Nguyên An','Chưa rõ thông tin','Hiệu Thanh Sơn','Đinh Hải Đăng'])
    assert set(levels)==set(range(1,12))
    assert abs(levels[1][0][1]-levels[2][0][1])<.01
    assert (levels[1][0][1]-levels[8][0][1]>1)==(tag=='hai-hang-A0')
    assert levels[8][0][1]>levels[9][0][1]>levels[10][0][1]
    assert min(names)>10
    proof[tag]=dict(fonts=3,images=0,mm=[1189,841],minNamePt=round(min(names),2),generationLabels=sum(map(len,levels.values())))
svg=ET.parse(root/'gia-pha.svg').getroot()
assert svg.get('viewBox')=='0 0 1189 841'
assert len([x for x in svg.findall('.//{*}text') if (x.text or '').startswith('Đời ')])==19
assert json.loads((root/'gia-pha.json').read_text(encoding='utf8'))['data']['state'][2]['ribbon']['active']
print(proof)
(root/'kiem-tra-pdf.json').write_text(json.dumps(proof,indent=2),encoding='utf8')
