"""Offline stereo score renderer. Run with Python, numpy, scipy and FFmpeg.
Only the final gapless Vorbis tracks ship in the web build.
"""
from pathlib import Path
from functools import lru_cache
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
import subprocess

OUT = Path(__file__).resolve().parents[1] / "public" / "music"
OUT.mkdir(exist_ok=True)
SR = 32000
rng = np.random.default_rng(7262)
tau = 2 * np.pi


def band(x, low, high):
    return sosfilt(butter(2, [low, high], btype='band', fs=SR, output='sos'), x)


@lru_cache(225)
def voice(tone, key, span):
    """Sample a bowed, plucked, vocal or percussion voice with a release tail."""
    f = 440 * 2**((key-69)/12)
    length = span / 100
    t = np.arange(int((length+1.65)*SR), dtype='f') / SR
    x = tau*f*t
    attack, release = .018, .25
    if tone in ('bell', 'harp'):
        ratios = [1, 2.001, 3.002, 4.012, 5.033, 7.019] if tone=='harp' else [1, 2, 2.71, 4.14, 5.4, 8.73]
        weights = [1, .49, .19, .14, .12, .08] if tone=='harp' else [1, .45, .15, .085, .1, .03]
        s = sum(v*np.sin(r*x+.28)*np.exp(-(1.0 if tone=='harp' else .46)*r*t)
                for r, v in zip(ratios,weights))
        s *= .78+.22*np.cos(t*6.2)
        attack, release = .004, .9
    elif tone in ('drum', 'frame'):
        pitch = 1 if tone=='drum' else 1.86
        x = tau*pitch*(f*t-1.51*np.exp(-t*24))
        s = (np.sin(x)+.38*np.sin(1.54*x)+.22*np.sin(2.22*x))*np.exp(-t*4.6*pitch)
        s += band(rng.normal(size=len(x)), 135, 4800)*np.exp(-t*31)*1.25
        attack = .002
    elif tone == 'wash':
        s = band(rng.normal(size=len(x)), 1600, 9100)*.5
        attack, release = length, 1.12
    else:
        choir = tone=='choir'
        attack, release = {'choir':(.57,.96),'strings':(.26,.76),'cello':(.125,.32),
                            'reed':(.09,.45),'spicc':(.022,.12)}[tone]
        s = np.zeros_like(x)
        for cents in ([-8, -2, 3.5, 9] if choir or tone=='strings' else [0]):
            phi = rng.uniform(0,tau)
            ph = x*2**(cents/1200) + (f*.00061)*np.sin(t*tau*rng.uniform(4.6,5.55)+phi)*np.minimum(1,t*2.6)
            ph += .18*np.sin(t*4+phi)
            wave = np.zeros_like(x)
            for n in range(1,min(17,int(12000/f))):
                hz = f*n
                if choir:
                    a = (.32/n + .63*np.exp(-((hz-595)/200)**2)
                        + .21*np.exp(-((hz-1080)/155)**2)+.06*np.exp(-((hz-2490)/180)**2))
                elif tone=='reed':
                    a = [1,.25,.35,.08,.07,.035,.014][n-1] if n<8 else 0
                else:
                    a = (1+.6*np.exp(-((hz-750)/280)**2))/n**1.13
                if a:
                    wave += a*np.sin(ph*n+phi+n*.41)
            s += wave
        s *= .81+.19*np.sin(t*3.1+phi)
        if tone=='spicc':
            s *= np.exp(-t*3.5)
        s += .05*band(rng.normal(size=len(t)),600,4200)
        s *= .67/max(.04,np.std(s))
    envelope = np.sin(np.minimum(1,t/attack)*np.pi/2)**1.5
    envelope *= np.exp(-np.maximum(t-length,0)*5/release)
    envelope *= np.minimum(1,(t[-1]-t)*130)
    return (s*envelope).astype('f')


# 32 bars, in four phrases. The two exploration pieces share a descending answer.
harmony = {
    'd':(38,53,57,62), 'b':(34,53,58,62), 'f':(41,53,57,60),
    'c':(36,52,55,60), 'g':(31,50,55,58), 'a':(33,52,57,61),
    's':(33,52,57,62), 'e':(39,51,55,58), 'm':(33,52,57,60)
}
lament = [
    [69,0,0,65,67,69],[70,0,0,69,0,65],[64,0,0,60,0,64],[65,0,0,0,0,0],
    [62,0,65,67,0,69],[70,0,0,74,0,72],[69,0,67,65,0,64],[61,0,0,0,0,0],
    [74,0,72,69,0,65],[67,0,0,0,65,64],[65,0,0,69,0,72],[74,0,0,0,0,0],
    [70,0,69,67,0,65],[64,0,0,67,69,70],[69,0,0,67,0,65],[64,0,0,61,0,0]
]
depths = [
    [62,0,0,0,0,69],[70,69,0,65,0,0],[67,0,0,63,0,62],[64,0,0,0,0,0],
    [65,0,69,74,0,0],[72,0,70,67,0,0],[65,0,0,62,0,0],[61,0,0,0,0,0],
    [70,0,0,67,0,62],[63,0,0,67,0,70],[74,0,0,0,72,70],[69,0,0,0,0,0],
    [65,0,0,62,0,65],[67,0,0,69,0,70],[69,0,0,0,0,64],[61,0,0,0,0,0]
]
def score(name,bpm,progression,transpose=0):
    unit = 30/bpm
    size = round(len(progression)*6*unit*SR)
    dry = np.zeros((size,2),'f')
    def play(what, beat, key, beats, vol, pan=0):
        i = round(SR*beat*unit+rng.uniform(-.011,.011)*SR) % size
        y = voice(what, key+transpose, round(beats*unit*100))
        y = y[:,None] * (vol*rng.uniform(.91,1.08)*np.sqrt([1-pan,1+pan])).astype('f')
        end = min(size-i,len(y))
        dry[i:i+end] += y[:end]
        if end < len(y):
            dry[:len(y)-end] += y[end:]
    battle = name=='iron-procession'
    deep = name=='lanterns-below'
    for bar,ch in enumerate(progression):
        beat = bar*6
        root,a,b,c = harmony[ch]
        big = 8<=bar<24
        play('cello',beat,root,5.83,.4 if not battle else .53,-.09)
        for n,k in enumerate([a,b,c]):
            play('strings',beat-.34,k,6,.17 if not big else .24,[-.56,.36,.67][n])
            if big or deep:
                play('choir',beat-.6,k+(12 if n==0 else 0),6,.17 if big else .10,[.42,-.27,-.61][n])
        if bar%8==7:
            play('wash',beat+3,40,3,.095 if battle else .042,.1)
        if bar%4==0 or battle:
            play('drum',beat,root if root<36 else root-5,3,1 if battle else .49)
        if battle:
            for j in ([1.5,3,4,5.5] if bar%2 else [2,3,4.5]):
                play('frame' if j!=3 else 'drum',beat+j,34,1,.55 if j!=3 else .8,.15)
            for j,k in enumerate([root+12,b,a,root+12,c,b]):
                play('spicc',beat+j,k,.64,.55 if j%3==0 else .36,-.27)
                if big:
                    play('spicc',beat+j+.5,b+12,.35,.16,.4)
            play('cello',beat,c,2.5,.31,.27)
        else:
            for j,k in enumerate([a-12,b,c,a+12,c,b] if not deep else [root+12,a,c,b,a+12,b]):
                if j<4 or big or bar%2:
                    play('harp',beat+j,k,3.5,.27 if j in (0,3) else .16,(-.58 if j%2 else .36))
        line = (depths if deep else lament)[bar%16]
        if bar>=24 and bar%2 and not battle:
            line = [line[0],0,0,0,0,0]
        for j,n in enumerate(line):
            if not n:
                continue
            length = next((q-j for q in range(j+1,6) if line[q]),6-j)
            play('cello' if battle else ('bell' if deep or bar<8 else 'reed'),beat+j,n, length-.09,
                 .44 if battle else .34,.12)
            if (big and j==0) or (bar%4==0 and j==0):
                play('bell',beat+j,n+12,4,.124,-.31)
            if bar>=16 and not battle:
                play('reed' if deep else 'cello',beat+j,n-12,length-.1,.21,-.23)
    # Diffuse stereo hall and early reflections. Wrap all tails across the loop.
    mono = dry.mean(axis=1)
    for side in range(2):
        t = np.arange(SR*4)/SR
        ir = band(rng.normal(size=len(t)),210,4900)*np.exp(-t*1.95)*(t>.048)
        ir /= np.linalg.norm(ir)
        wet = fftconvolve(mono,ir.astype('f'))
        wet[:len(wet)-size] += wet[size:]
        dry[:,side] += .37*wet[:size]+.14*np.roll(mono, int(SR*unit*(1.5+side*.75)))
    dry = np.tanh(dry*.174/np.std(dry))*.84
    subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(SR),'-ac','2','-i','pipe:0',
                    '-c:a','libvorbis','-q:a','4',str(OUT/(name+'.ogg'))],
                   input=dry.astype('<f4').tobytes(),check=True)
    print(name,round(size/SR,2),'seconds',flush=True)


if __name__ == "__main__":
    score('ashes-of-dawn',72,'dbcfgbsa'+'bcfdgcsa'+'dbcfgbsa'+'bcfdgcsa')
    score('iron-procession',112,'dbcdgbsa'+'bcfdgcsa'+'dbcdgbsa'+'bcfdgcsa',-2)
    score('lanterns-below',66,'dbemdcba'+'gebddcsa'+'dbemdcba'+'gebddcsa',3)
