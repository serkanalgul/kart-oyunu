# python3 tests/msheet.py <etiket> <genişlik kırp y0 y1> → shots/m-<etiket>-A.jpg, -B.jpg
import sys,os
from PIL import Image
t,y0,y1=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); d=os.path.join(os.path.dirname(__file__),'../shots/')
for n,ids in (('A',['zipir','pofuduk','nine','marti']),('B',['riza','mirnav','ferit','golyat'])):
    im=[Image.open(f'{d}m-{t}-{i}.jpg') for i in ids]; w=im[0].width; o=Image.new('RGB',(w,(y1-y0)*4))
    for k,x in enumerate(im): o.paste(x.crop((0,y0,w,y1)),(0,(y1-y0)*k))
    o.save(f'{d}m-{t}-{n}.jpg',quality=88)
