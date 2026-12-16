"""Build static OFL subsets, metrics and vector paths from upright Google Fonts variable TTFs."""
from pathlib import Path
import json, io, base64, zlib
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.subset import Subsetter, Options
from fontTools.pens.basePen import BasePen

class PathPen(BasePen):
    def __init__(self, glyphs):
        super().__init__(glyphs)
        self.d=[]
    def emit(self, op, *points):
        self.d.append(op+' '.join(str(round(c,2)) for p in points for c in p))
    def _moveTo(self,p): self.emit('M',p)
    def _lineTo(self,p): self.emit('L',p)
    def _qCurveToOne(self,a,b): self.emit('Q',a,b)
    def _closePath(self): self.emit('Z')

out={}
for code, family in zip('CPEN',['cormorantgaramond','playfairdisplay','ebgaramond','notoserif']):
    src=TTFont('tmp/'+family+'.ttf')
    license=Path('print/'+family+'-OFL.txt').read_text(encoding='utf8')
    for wt in (500,600,700):
        key=code+str(wt)
        f=instantiateVariableFont(src,{a.axisTag:wt if a.axisTag=='wght' else a.defaultValue for a in src['fvar'].axes})
        chars=set(range(32,384))|set(range(0x1ea0,0x1efa))|set(map(ord,'ƠơƯư–—…“”‘’†‡•₫'))
        if code=='N': chars.update(range(384,0x500))
        sub=Subsetter(options=Options(hinting=False,layout_features=[]))
        sub.populate(unicodes=chars)
        sub.subset(f)
        name='DinhPrint'+key
        for rec in f['name'].names:
            if rec.nameID in (1,3,4,6,16): rec.string=name.encode(rec.getEncoding())
        u=f['head'].unitsPerEm
        g=f.getGlyphSet()
        mapping={}
        for cp,n in f.getBestCmap().items():
            pen=PathPen(g)
            g[n].draw(pen)
            mapping[cp]=[f.getGlyphID(n),round(g[n].width*1000/u,4),''.join(pen.d)]
        assert not [c for c in 'ĐđĂăÂâÊêÔôƠơƯưỵỸặềộỨỞ' if ord(c) not in mapping]
        buf=io.BytesIO()
        f.save(buf)
        out[key]=dict(name=name,units=u,map=mapping,data=base64.b64encode(buf.getvalue()).decode(),license=license)
        print(key,len(mapping))
encoded=base64.b64encode(zlib.compress(json.dumps(out,separators=(',',':')).encode(),9)).decode()
Path('print/fonts.js').write_text("const pressFontPack='"+encoded+"';\n",encoding='utf8')
