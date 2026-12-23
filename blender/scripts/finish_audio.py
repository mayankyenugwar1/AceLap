"""Render AceLap's four-bar finish cue with the WAV encoder bundled with Audacity 4."""
import math,ctypes as c,random
from pathlib import Path
lib=c.CDLL(r'C:\Program Files\Audacity 4\bin\sndfile.dll')
class Info(c.Structure):
    _fields_=[('frames',c.c_int64)]+[(k,c.c_int) for k in ['rate','channels','format','sections','seekable']]
rate=32000
pcm=[0.]*int(rate*5.7)
def note(t,key,length,volume,bass=False):
    freq=440*2**((key-69)/12)
    start=int(t*rate)
    for i in range(min(len(pcm)-start,int(length*rate))):
        x=i/rate
        a=math.tau*freq*x
        env=min(x/.012,1)*math.exp(-3.5*x/length)*min(1,(length-x)*60)
        pcm[start+i]+=volume*env*(math.sin(a)+.31*math.sin(a*2.004)+.18*math.sin(a*(3 if bass else 4.01)))
for bar,chord in enumerate([(38,57,62,66),(34,58,62,65),(41,57,60,65),(36,55,60,64),(38,57,62,66)]):
    t=.12+bar*.96
    for i,key in enumerate(chord):note(t+.017*i,key,1.55,.22 if not i else .092,i==0)
    if bar<4:
        for j in range(4):note(t+.24*j,chord[[1,3,2,3][j]]+12,.48,.062)
    else:note(t,86,1.58,.11)
    for i in range(7500):
        x=i/rate
        pcm[int(rate*t)+i]+=.37*math.exp(-23*x)*math.sin(math.tau*(48*x+2*(1-math.exp(-42*x))))
rng=random.Random(51)
v=0
for i in range(rate):
    v=.64*v+.36*rng.uniform(-1,1)
    pcm[i]+=v*.2*math.exp(-6*i/rate)
info=Info(0,rate,1,0x10002,0,0)
lib.sf_open.restype=c.c_void_p
f=c.c_void_p(lib.sf_open(b'assets/audio/finish.wav',0x20,c.byref(info)))
assert f.value
scale=.88/max(map(abs,pcm))
buf=(c.c_float*len(pcm))(*(x*scale for x in pcm))
assert lib.sf_write_float(f,buf,c.c_int64(len(pcm)))==len(pcm)
assert lib.sf_close(f)==0
