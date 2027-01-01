"""Facial profiles, eye motion weights and UVs in the cast's Y-up pattern space.
The y knots pass under the mandible, through the lips, nose and eyelids up
to the scalp. All landmark measurements refer to the source at 1254 pixels.
"""
from math import exp
# eye midpoint, half pupil distance, nose, mouth, chin, jaw breadth, nose projection
scans=[
 (214,145,62,232,282,378,1.01,1.04),
 (630,151,61,233,285,367,.934,.89),
 (1046,151,64,232,286,366,.968,.94),
 (216,550,66,632,692,800,1.053,.86),
 (631,553,63,648,701,784,.978,.87),
 (1049,545,65,630,687,831,1.12,1.13),
 (222,980,68,1070,1130,1216,.945,.97),
 (633,977,67,1073,1133,1248,1.,1.13),
 (1050,978,70,1059,1139,1237,.995,.92),
 # The keepers and the two open visors use the 1536 x 1024 sheet.
 (278,162,87,266,338,471,1.013,.953),
 (780,163,90,267,346,465,.964,.872),
 (1297,142,89,244,322,488,1.074,1.12),
 (278,670,88,782,867,981,.93,1.05),
 (775,660,90,767,856,1001,1.045,.866),
 (1294,670,89,782,865,990,.996,1.06)
]
# Reserved finish groups for the atlas, groom and cornea. UV coordinates
# stay on the source vertex when the head is reflected for the player rig.
skin='c99075'
allies='cc997a'
tresses=['32221d','deceac','281c1a','201815','1f1b22','827060','242033','c1b7a7']
iris='ce8921'
uvdata={}
def mark(i,u,v,blink=0):
    uvdata.setdefault((actor,key),{})[i]=(u,1-v,blink)

def lerp_keys(table,y):
    for a,b in zip(table,table[1:]):
        if y<=b[0]:
            t=max(0,(y-a[0])/(b[0]-a[0]))
            return tuple(x*(1-t)+z*t for x,z in zip(a[1:],b[1:]))
    return table[-1][1:]

def fall(v,r):
    return exp(-((v/r)**2))

def face(P,index,glow,helmet=False):
    cx,cy,sep,nose,lip,chin,jaw,bridge=scans[index]
    skull=index==8
    beard=index in (5,7)
    # Depth along the centre line and half-width at each height in mm.
    outline=[
        (-132,17,76),(-120,36,100),(-108,52,110),(-94,64,111),
        (-77,71,116),(-58,76,115),(-38,80,113),(-20,83,114),
        (0,84,111),(22,84,116),(46,85,112),(68,85,103),
        (86,81,93),(105,72,76),(123,53,49),(135,18,13)]
    # Inset the perimeter into the lining of the hood. Fold the UVs back
    # under the jaw and far temples, away from ears and the backdrop.
    corners=[(-132,28),(-119,49),(-103,79),(-82,105),(-53,118),
             (-25,124),(0,129),(34,129),(78,114),(135,105)]
    tile=512 if index>8 else 418
    forehead=int(cy/tile)*tile+6
    eyeUnit=tile/418
    landmarks=[(-132,chin-9),(-118,chin-4),(-76,lip+12),(-70,lip),
               (-42,nose),(-5,cy+8),(0,cy),(6,cy-10),(18,cy-31),
               (69,forehead+7),(135,forehead)]
    heights=[-132,-125,-119,-113,-108,-102,-95,-89,-83,-78,-74,-71,-69,-66,-62,-57,-51,-47,-44,-42,-39,-36,-32,-27,-22,-17,-12,-8,-5,-3,0,3,5,7,10,14,18,22,27,33,41,52,67,81,95,107,119,129,135]
    slit=index in (13,14)
    if slit:heights=[y for y in heights if -22<=y<=41]
    cols=40
    for j,y in enumerate(heights):
        width,depth=lerp_keys(outline,y)
        width*=jaw
        sy=lerp_keys(landmarks,y)[0]
        edge=lerp_keys(corners,y)[0]*(1.09 if skull or index in (5,6,7) else 1)*eyeUnit
        if skull:
            width*=1+.124*fall(y-46,47)-.18*fall(y+68,23)
            depth+=6*fall(y-55,32)
        for i in range(cols+1):
            a=(i/cols-.5)*pi
            x=width*sin(a)
            u=abs(x)
            # More frontal area for the orbits, sloping towards the temples.
            z=depth-(depth-19)*(1-cos(a)**.82)
            socket=abs(u-35)
            if skull:
                z-=29*exp(-((socket/19)**4+((y+1)/18)**4))
                z-=19*fall(u,10)*fall(y+32,22)
                z+=10*fall(u-56,17)*fall(y+23,12)
                z-=21*fall(u-48,11)*fall(y+52,19)
                z+=12*fall(u,34)*fall(y+69,18)
                z+=4*fall(u,33)*(fall(y+63,5)+fall(y+75,6))
                z+=12*fall(u-36,28)*fall(y-21,8)
            else:
                # Brow ridge, orbital hollow, eyeball, lower and upper eyelids.
                win=fall(u-35,21)
                z+=8.7*fall(y-16-1.8*sin(a*6),8.6)*win
                z-=8.1*fall(y,11)*win
                z+=6*fall(y,6.4)*fall(socket,14)
                z+=1.7*(fall(y-5,2.15)+fall(y+5,2.5))*win
                z+=7.8*fall(y+21,16)*fall(u-48,20)
                z-=4.5*fall(y+50,19)*fall(u-57,18)
                # Bridge, rounded tip, nasal wings, nostril rims and philtrum.
                z+=bridge*(17*fall(x,10.6)*fall(y+16,26)+21*fall(x,12)*fall(y+35,9.5))
                z+=11.2*fall(u-13,6.2)*fall(y+38,6.5)-5*fall(u-11,4)*fall(y+43,2.8)
                z+=3.2*fall(u-4,3.8)*fall(y+54,8)
                z+=5.6*fall(x,21)*(fall(y+66,3.6)+.89*fall(y+75,4.6))
                z-=2.8*fall(y+70,1.5)*fall(x,27)
                z+=5.4*fall(y+99,12)*fall(x,23)
                z-=2.4*fall(u-25-.32*(-y-66),4.5)*fall(y+56,15)
                if beard:z+=11*fall(y+94,32)
            Y=y-(8 if index==3 else 19 if beard else 0)*min(1,max(0,(-y-72)/45))
            advance=25 if slit else 10
            V.append(P(x*.001,(Y+(5 if slit else 0))*.001,(z+advance)*.001))
            C.append(skin if index<=8 else allies)
            # Lock both pupils to the eye geometry as the jaw width changes.
            t=min(1,u/35)
            px=sep*t+max(0,(u-35)/(max(width,36)-35))**.85*(edge-sep)
            px=px*fall(y,52)+edge*abs(sin(a))*(1-fall(y,52))
            side=1 if x>0 else -1
            blink=0
            if not skull and index!=5:
                lid=fall(socket,14)
                if -5<y<17:
                    blink=-.0092*min(1,(y+5)/10,(17-y)/12)*lid
            mark(len(V)-1,(cx+px*side)/(3*tile),sy/((2 if index>8 else 3)*tile),blink)
            if i and j:
                b=len(V)-1
                F.append((b-cols-2,b-cols-1,b,b-1))
    if slit:return
    if skull:
        for s in [-1,1]:
            ball(glow,*P(s*.035,.0,.091),.0045*facial_scale(),.006*facial_scale(),.004*facial_scale(),8)
    else:
        locks(P,index)
    # A fitted lining behind the scalp gives the hood a dark, rounded
    # reveal at grazing angles and closes the space under the mandible.
    if index!=5 and not helmet:
        def lining(u,t):
            a=tau*u
            w=.109+.017*sin(3*t)
            return P(w*sin(a),-.188+.312*t,-.013+(.071+.069*(1-t)**4)*cos(a))
        fabric_grid(38,5,lining,void,True)
        def band(u,v):
            a=(u-.5)*pi
            h=(.045 if index in (0,3,4,7) else .066)+.014*cos(2*a)+.009*sin(4*a+.1)+.035*v
            return P((.11+.002*v)*sin(a),h,(.14-.018*v)*cos(a)+.006*sin(a*2))
        if not skull:
            fabric_grid(32,5,band,welt if index in (0,3,4) else lacquer)
            lace(bronze,[band(i/32,0) for i in range(33)],.0021*facial_scale())
            for j in range(9):
                p=band((j+4)/16,.325)
                stud(bronze,p,.0025*facial_scale())
        def underhood(u,v):
            a=(u-.5)*1.45*pi
            y=.058+.018*cos(a*2)+.002*sin(a*13)+.067*v
            r=.126-.011*v+.004*sin(9*a+3*v)
            return P(r*sin(a),y,(r+.012)*cos(a)+.011)
        fabric_grid(34,7,underhood,void)
        lace(lacquer,[underhood(i/34,.01) for i in range(35)],.005*facial_scale(),6)
def facial_scale():
    return 2.76 if actor=='Headsman' else 2.21 if actor in ('Queen','Magus') else 1.45 if actor in ('Wraith','Ferrier') else 1.23 if actor=='Lanterns' else 1

def locks(P,index):
    # Concave strips groomed along cubic centre lines, tapered to a point.
    # Each carries a different part of the strand texture. No alpha sorting.
    rng=random.Random(1227+index)
    long=index in (1,2,6,7,9,10,12)
    def lock(controls,w,thin=False):
        pts=list(map(Vector,controls))
        u0=rng.uniform(.025,.375)
        v0=rng.uniform(.519,.68)
        n=10 if not thin else 6
        width=4 if not thin else 2
        seed=rng.uniform(0,6)
        for j in range(n+1):
            t=j/n
            p=pts[0]*(1-t)**3+3*pts[1]*t*(1-t)**2+3*pts[2]*(1-t)*t*t+pts[3]*t**3
            span=w*(.84+.21*sin(t*pi))*(1-.987*t**3)
            for i in range(width+1):
                u=i/width
                a=2*u-1
                x=p.x+span*a+.002*sin(t*7+seed)
                y=p.y+.003*a*cos(seed+t*4)
                z=p.z+span*(.47-.69*a*a+.21*sin(t*7+u+seed))
                V.append(P(x,y,z))
                C.append(tresses[{9:5,10:1,11:0,12:7}.get(index,index)])
                mark(len(V)-1,u0+.078*u,v0+.30*t)
                if j and i:
                    b=len(V)-1
                    F.append((b-width-2,b-width-1,b,b-1))
    for side in (-1,1):
        for j in range(0 if index==5 else 9 if long else 5):
            x=side*(.079+.0037*j)
            z=.089-.004*j
            end=-.197+rng.uniform(-.025,.051) if long else rng.uniform(-.083,-.016)
            curve=side*(.016+.01*sin(j))
            lock([(.048*side,.114,.086),(x+curve,.082,z+.055),
                  (x-curve*.54,-.036,z+.026),(x+curve*1.32,end,.135 if long else z)],
                 .015 if j<5 else .005,j>=5)
        if long:
            for j in range(3):
                lock([(.077*side,.058,.107),(.108*side,.025,.107),
                      (.057*side,-.045,.134+j*.003),((.08+j*.008)*side,-.16+j*.018,.15)],.0029,True)
        if index in (5,7):
            for j in range(16):
                a=(j+.46)/16
                length=rng.uniform(.021,.055)+(.066 if index==7 else .01)
                lock([(.071*side*a,-.091+.046*a,.112-.061*a*a),
                      (.076*side*a,-.092+.017*a,.139-.034*a*a),
                      (.071*side*a,-.103-length,.146-.024*a),
                      (.046*side*a,-.131-length+.034*a,.157-.021*a)],
                      .0082 if j%3 else .004,True)
        elif index in (0,1,2,4,6):
            for j in range(6):
                lock([(.041*side,.105,.113),(.068*side,.082,.124),
                      (.067*side,.079-j*.011,.124),(.084*side,-.023+j*.009,.104)],.012-j*.0016)
def cornea(x,y,z,w,h,depth,c=iris):
    # A curved, elliptical cornea with radial UVs on a separate iris tile.
    n=22
    for j in range(7):
        t=.002+.998*j/6
        for i in range(n):
            a=tau*i/n
            u=t*cos(a);v=t*sin(a)
            V.append((x+w*u,y+h*v*(1-.51*u*u),z+depth*(1-t*t)**.59))
            C.append(c)
            mark(len(V)-1,.75+.239*u,.75-.211*v)
        if j:
            for i in range(n):
                b=len(V)-2*n
                p=b+i;q=b+(i+1)%n
                F.append((p,q,q+n,p+n))

def executioner():
    # Twist woven strips at different angles around a scarred brow.
    def P(x,y,z):return (x*3.21,3.31+y*2.74,.298+2.89*z)
    face(P,5,flame)
    # Sewn leather cap over the wraps, with irregular folds and a dark neck seal.
    lathe(welt,[(0,2.65,.02,.582,.561),(0,3.11,.11,.473,.408),(0,3.42,.119,.408,.322),(0,3.65,.076,.328,.34),(0,3.742,.055,.209,.216)],36,.036)
    def cap(u,v):
        a=tau*u
        r=(1-v**2)**.52+.002
        diagonal=.018*sin(a*4+v*3)+.008*cos(11*a-4*v)
        return (.474*r*sin(a),3.436+.389*v+diagonal+.024*sin(3*a),.17+.628*r*cos(a)+diagonal-.093*v)
    fabric_grid(48,15,cap,'36292a',True)
    for v in [.015,.107,.249]:
        lace(bronze if v<.02 else welt,[cap(i/48,v) for i in range(49)],.012,6)
    for j in [-2,-1,0,1,2]:
        lace(welt,[cap(j/10,v/15) for v in range(1,16)],.009,5)
    for j in range(-6,7):
        stud(bronze,cap(j/24,.166),.013)
    for j in range(5):
        def wrap(u,v):
            a=u*tau
            r=1+.023*sin(a*5+j*1.3+v)+.017*sin(v*pi*3+a*2)
            return (.437*sin(a)*r,3.23+.053*j+.11*v+.039*sin(a+j*.94)+.013*cos(a*7),.18+(.586+j*.006)*cos(a)*r)
        fabric_grid(56,6,wrap,('54292b','70292b','902035','5e2422','43242c')[j],True)
        lace('381f1e',[wrap(i/56,.013) for i in range(57)],.006,5)
    for s in [-1,1]:
        def guard(u,v):
            a=s*(.7+u*1.55-.12*v)
            t=1-.18*v*v
            return (.45*sin(a)*t,3.361-.461*v+.11*u*v+.096*sin(u*pi*2)*v,.188+.576*cos(a)*t)
        fabric_grid(17,7,guard,etch)
        lace(bronze,[guard(0,i/7) for i in range(8)],.009)
        lace(welt,[guard(i/17,1) for i in range(18)],.017)
        for j in range(4):stud(bronze,guard(.09,.18+j*.225),.016)
        ring(bronze,s*.394,3.16,.32,.089,.138,.018,25)
        for j in range(5):
            ring(bronze,s*(.395+.026*sin(j)),3.055-.065*j,.254+j*.023,.029,.046,.007,9)
