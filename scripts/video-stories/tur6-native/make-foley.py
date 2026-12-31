"""Generate original non-musical radio-studio sound FX (no speech or music).
Run in scripts/video-stories: python3 tur6-native/make-foley.py
"""
import math, random, wave, struct, pathlib, array
RATE=44100
root=pathlib.Path(__file__).resolve().parent.parent/'sfx'
root.mkdir(exist_ok=True)
rng=random.Random(6061)
def wav(name,d,fn):
    n=int(RATE*d); a=array.array('h')
    for i in range(n):
        t=i/RATE; taper=min(1,t/.009,(d-t)/.025)
        a.append(int(32767*max(-.94,min(.94,fn(t)*taper))))
    with wave.open(str(root/(name+'.wav')),'wb') as f:
        f.setnchannels(1);f.setsampwidth(2);f.setframerate(RATE);f.writeframes(a.tobytes())
def click(t):
    return .42*math.exp(-70*t)*math.sin(2*math.pi*1100*t)+.15*rng.uniform(-1,1)*math.exp(-120*t)
def swoosh(t):
    env=math.sin(math.pi*min(1,t/.55))**2
    return .13*rng.uniform(-1,1)*env+.07*math.sin(2*math.pi*(170*t+160*t*t))*env
def static(t):
    return .19*rng.uniform(-1,1)*(.55+.45*math.sin(t*44)**2)
def door(t):
    return .35*math.exp(-13*t)*math.sin(2*math.pi*110*t)+.11*rng.uniform(-1,1)*math.exp(-18*t)
def cat(t):
    e=math.sin(math.pi*t/.68)**.7
    ph=2*math.pi*(440*t+140*t*t-200*t**3)
    return .17*e*(math.sin(ph)+.38*math.sin(2*ph)+.12*math.sin(3*ph))
def error(t):
    return .15*math.sin(2*math.pi*(470*t-240*t*t))*math.exp(-3*t)
def success(t):
    return .11*math.sin(2*math.pi*(900*t+170*t*t))*math.exp(-7*t)
for name,d,fn in [('t6-click',.16,click),('t6-whoosh',.55,swoosh),('t6-static',.4,static),('t6-door',.45,door),('t6-cat',.68,cat),('t6-error',.45,error),('t6-success',.34,success)]:
    wav(name,d,fn)
# Room tone and equipment noise, no musical notes.
last=0.
def room(t):
    global last
    last=.985*last+.015*rng.uniform(-1,1)
    return .047*last+.003*rng.uniform(-1,1)
wav('t6-room',10,room)
print(root)
