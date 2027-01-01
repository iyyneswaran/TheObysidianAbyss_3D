"""Shared patterns for Blender. Executed by kingdom.py after its mesh helpers.
All patterns use metres with +Y vertical, +Z facing the observer. Only the
adventurers are reflected at the rig boundary to match the game's -Z gait.
"""
dyed="344562"
brocadeBlue="32436a"
etch="62616a"
bronze="957148"
hideBrown="583d32"
welt="36261f"
linen="897661"
cold="718397"
blueSteel="394758"
edgeSteel="999fa5"
lacquer="242734"
pupil="89dffa!"
void="100f13"
fur="605449"

def fabric_grid(u,v,fn,col,closed=False):
    base=len(V)
    stride=u if closed else u+1
    for j in range(v+1):
        for i in range(stride):
            V.append(fn(i/u,j/v))
            C.append(col(i,j) if callable(col) else col)
    for j in range(v):
        for i in range(u):
            a=base+i+j*stride
            b=base+(i+1)%stride+j*stride
            F.append((a,b,b+stride,a+stride))
def lace(c,seq,r=.006,n=5):
    tube(c,list(seq),r,n)
def binding(c,x,y,z,a,b,w,n=18):
    lace(c,((x+a*sin(tau*i/n),y,z+b*cos(tau*i/n)) for i in range(n+1)),w)
def stud(c,p,r):
    x,y,z=p
    ball(c,x,y,z,r,n=6)
def buckle(x,y,z,w,h,r,c=bronze):
    lace(c,[(x+s*w,y+t*h,z) for s,t in [(-1,-1),(1,-1),(1,1),(-1,1),(-1,-1)]],r)
    lace(c,[(x-w,y,z),(x+w*.41,y,z+.002)],r*.63)
def baldric(c,path,w,th):
    for i in range(2):
        seq=[]
        for j,(x,y,z) in enumerate(path):
            before=Vector(path[max(0,j-1)])
            after=Vector(path[min(j+1,len(path)-1)])
            d=(after-before).normalized()
            side=Vector((d.y,-d.x,0)).normalized()*w
            a=Vector((x,y,z))
            seq.append(a+side*(1 if i else -1))
        if i: b=seq
        else:a0=seq
    fabric_grid(3,len(path)-1,lambda u,t:a0[round(t*(len(path)-1))].lerp(b[round(t*(len(path)-1))],u),c)
    for seq in [a0,b]:lace(welt,seq,th)
    for j in range(1,len(path)-1,2):stud(bronze,path[j],th*1.85)

def mask(cx,cy,cz,k,kind,glow,coating=dyed):
    # The hood follows the brow, cheekbone and jaw. The channel between the
    # turned facing and face plate is intentionally open.
    def P(x,y,z):return (cx+k*x,cy+k*y,cz+k*z)
    def L(c,pts,r,n=6):
        tube(c,[P(*v) for v in pts], [v*k for v in r] if isinstance(r,list) else k*r,n)
    def M(c,vals,n=20):
        lathe(c,[(*P(x,y,z),a*k,b*k) for x,y,z,a,b in vals],n)
    helmet=kind in ('watch','regent','stag')
    visor=actor=='Crests' and helmet
    # Recess the backing behind the jaw so the profile is visible in motion.
    if not visor:
        scan={'Watchman':8,'Regent':8,'Wraith':8,'Lanterns':8,'Ferrier':12,
              'Queen':6,'Magus':7}.get(actor,{'sage':0,'diadem':1,'mercy':2,'seer':3,'ranger':4,'Mira':9,'Ilyra':10,'Kael':11}.get(kind,0))
        M(lacquer,[(0,-.24,-.025,.113,.105),(0,-.123,-.021,.09,.093),(0,-.064,-.024,.098,.096),(0,.04,-.016,.101,.092),(0,.115,-.027,.073,.09),(0,.14,-.031,.028,.047)],28)
        face(P,scan,glow,helmet)
    else:
        face(P,13 if kind=='watch' else 14,glow,helmet)
        # Closed wool aventail. The chin remains socketed while looking around.
        M(lacquer,[(0,-.26,-.007,.118,.113),(0,-.197,-.012,.158,.145),(0,-.133,-.011,.112,.113),(0,-.067,0,.112,.107),(0,.032,-.01,.108,.105)],26)
        M(iron if helmet else void,[(0,.031,.012,.112,.114),(0,.081,.005,.117,.126),(0,.126,-.007,.092,.121),(0,.154,-.009,.028,.043)])
        # Curved visor with cheek lames, recessed eye sockets and a respirator grille.
        for side in [-1,1]:
            def cheek(u,v):
                x=(.002+.106*u)*side*(1-.27*v*v)
                z=.161-.073*u*u+.008*sin(pi*v)+.002*sin(u*42)*sin(v*pi)
                return P(x,-.011+.009*u-v*(.117-.051*u),z-.012*v)
            fabric_grid(14,7,cheek,bronze if kind=="queen" else etch if kind in ("seer","ranger","diadem") else blueSteel)
            lace(etch,[cheek(i/14,.039) for i in range(15)],.0039*k)
            lace(bronze,[cheek(i/14,.99) for i in range(15)],.0038*k)
            for j in range(3):
                stud(gold,cheek(.86,.15+.28*j),.0038*k)
            L(bronze,[(0,.012,.156),(side*.05,.03,.144),(side*.103,.039,.096)],.007)
            L(etch,[(0,.032,.149),(side*.021,.043,.143),(side*.067,.054,.126),(side*.108,.032,.079)],[.015,.018,.017,.014],8)
            L(bronze,[(side*.086,.022,.105),(side*.12,.054,.061),(side*.099,.126,-.052)],[.007,.016,.003])
            if kind in ("queen","seer","regent","wraith"):
                for j in range(3):
                    x=(.056+.019*j)*side
                    L(gold if kind=="queen" else cold,[(x,-.007,.144-.011*j),(x*1.09,-.064,.135-.013*j),(x*1.18,-.161+.018*j,.123-.013*j)],[.007,.009,.0005])
            L(cold,[(side*.1,.022,.096),(side*.101,-.027,.101),(side*.072,-.096,.104),(side*.024,-.116,.136)],.008)
            if kind not in ("queen","seer","regent","wraith"):
                for j in range(5):
                    u=.13+j*.135
                    lace(void,[cheek(u,v) for v in [.18,.38,.61,.76]],k*.0036,5)
            else:
                for j in range(3):lace(void,[cheek(u,.25+j*.2) for u in [.13,.25,.42]],.0028*k,4)
        L(cold,[(0,.072,.121),(0,.027,.15),(0,-.047,.178),(0,-.097,.154),(0,-.129,.145)],[.013,.014,.011,.01,.004])
    if helmet:
        for j in range(4):
            y=-.236+j*(.022 if visor else .017)
            M(blueSteel if j!=0 else etch,[(0,y,-.014,.181-.017*j,.168-.014*j),(0,y+.036,-.019,.162-.016*j,.159-.015*j)],22)
            binding(bronze,*P(0,y,-.014),(.181-.017*j)*k,(.168-.014*j)*k,.005*k,22)
        for s in [-1,1]:
            for z in [-.064,.027]:
                stud(gold,P(s*.112,.001,z),.011*k)
        M(blueSteel,[(0,-.092,-.031,.124,.061),(0,.05,-.022,.131,.069),(0,.061,-.006,.131,.145),(0,.105,-.013,.115,.136),(0,.139,-.021,.086,.103),(0,.161,-.035,.052,.063),(0,.17,-.051,.009,.015)],32)
        # Lamellar cheek and ear protection bridges the visor to the backplate.
        for s in [-1,1]:
            def splint(u,v):
                a=.729+u*1.823
                r=.13+.007*sin(3*pi*v)-.014*v
                return P(s*r*sin(a),.061-v*(.164+.036*u)+.011*v*sin(pi*u),.004+.134*cos(a))
            fabric_grid(14,5,splint,etch)
            for u in [0,.47,1]:
                lace(bronze,[splint(u,i/6) for i in range(7)],.0031*k)
                stud(gold,splint(u,.2),.005*k)
            lace(cold,[splint(i/14,1) for i in range(15)],.004*k)
        if not visor:
            for s in [-1,1]:
                L(etch,[(s*.109,.061,.077),(s*.098,-.018,.077),(s*.094,-.086,.097),(s*.077,-.133,.133)],[.029,.023,.017,.002])
                L(bronze,[(s*.107,.054,.113),(s*.083,.014,.099),(s*.08,-.086,.116)],[.005,.008,.003])
        M(etch,[(0,.044,0,.137,.154),(0,.078,0,.131,.149)])
        for j in range(-7,8):
            a=j*.36
            stud(gold,P(.131*sin(a),.062,.149*cos(a)),.006*k)
        if kind=='stag':
            for s in [-1,1]:
                L(bronze,[(s*.094,.036,.051),(s*.169,.081,.002),(s*.19,.148,-.093),(s*.235,.256,-.161),(s*.201,.343,-.244)],[.013,.041,.022,.013,.001])
                L(etch,[(s*.161,.086,0),(s*.206,.181,.064),(s*.207,.246,.05)],[.022,.014,.001])
                L(etch,[(s*.187,.148,-.085),(s*.132,.208,-.087),(s*.121,.261,-.104)],[.013,.014,.001])
        if kind=='regent':
            for j in range(11):
                a=j*tau/11
                r=.115
                L(etch,[(r*sin(a),.069,r*cos(a)),(1.25*r*sin(a),.157,1.33*r*cos(a)),(1.72*r*sin(a),.255+.078*cos(a*5),1.63*r*cos(a)-.05)],[.031,.021,.002])
        else:
            L(bronze,[(0,.021,.155),(0,.105,.111),(0,.168,.027),(0,.164,-.097),(0,.065,-.153)],[.012,.025,.014,.021,.007])
        return
    # Eight sections of the hood from under the chin up over the crown.
    contours=[(-.224,.215,.197,-.027,.23),(-.15,.179,.189,-.021,.55),(-.092,.151,.185,-.009,.78),(.008,.127,.194,-.006,.84),(.063,.132,.218,-.019,.64),(.107,.139,.22,-.039,.28),(.133,.125,.211,-.047,0),(.164,.073,.127,-.071,0),(.18,.0001,.0001,-.116,0)]
    def arch(u,t):
        # Catmull-Rom along the crown removes the faceted profile.
        f=t*8;i=min(7,int(f));t0=f-i
        def row(j):return contours[min(8,max(0,j))]
        y,rx,rz,z,o=[b+.5*t0*(c-a+t0*(2*a-5*b+4*c-d+t0*(3*(b-c)+d-a))) for a,b,c,d in zip(row(i-1),row(i),row(i+1),row(i+2))]
        a=o+(tau-2*o)*u
        wrinkle=1+.044*sin(9*a+3*t)+.024*cos(a*17-t*3)+.016*sin(a*4-t*9)
        return P(rx*sin(a)*wrinkle,y+.016*sin(4*a+2*t)*(1-t)+.021*cos(a)*t,z+rz*cos(a)*wrinkle)
    if kind in ('Mira','Ilyra'):
        # Silver waves beneath the brim replace the hood.
        for j in range(26):
            a=.913+j*.178
            phase=sin(j*9.4)
            for t in range(10):
                f=t/9
                r=.124+.008*phase+.021*f+.014*sin(11*f+phase)
                for m in range(4):
                    d=a+.15*(m/1.5-1)*(1-.89*f**4)+.098*sin(f*8+phase)
                    h=r+.017*sin(m*pi/3)
                    V.append(P(h*sin(d),.093-.28*f+.026*f*phase,h*cos(d)))
                    C.append(tresses[7 if kind=='Mira' else 1])
                    mark(len(V)-1,.04+.34*(j%7)/7+.09*m/3,.54+.412*f)
                    if t and m:
                        b=len(V)-1
                        F.append((b-5,b-4,b,b-1))
        for s in [-1,1]:
            ring(bronze,*P(s*.119,-.077,.104),.016,.025,.0026,13)
            stud(gold,P(s*.119,-.082,.107),.012)
        M(coating,[(0,-.235,-.006,.215,.205),(0,-.176,0,.183,.156),(0,-.134,0,.112,.111)],28)
        return
    fabric_grid(44,19,arch,coating)
    # Sew a lining from the hem to the cheeks and neck. Leave room to turn.
    for side in [0,1]:
        def lining(u,v):
            a=abs(side-.003)
            p=Vector(arch(a,.11+.64*v))
            edge=Vector(P((1-2*side)*(.081+.005*sin(v*14))*(1-v**9),-.184+.294*v,.066+.027*v))
            return p.lerp(edge,u)
        fabric_grid(5,14,lining,void)
    for u in [0,1]:
        def edging(i,f):
            x,y,z=arch(abs(u-f),i/16)
            return (x,y,z+.005*k)
        fabric_grid(6,24,lambda m,v:edging(v*12,.051*m),etch)
        for f in [.002,.051]:
            lace(bronze,[edging(j/2,f) for j in range(25)],.0032*k,6)
        lace(gold,[edging(j*.25,.008+.035*(j%2)) for j in range(48)],.00135*k,4)
        lace(coating,[arch(abs(u-.077),j/16) for j in range(15)],.007*k,5)
    lace(welt,[arch(.5,j/16) for j in range(16)],.0036*k,4)
    # Crushed folds wrapping around the base of the hood.
    def fold(u,t):
        a=u*tau
        r=.144+.071*t+.009*sin(a*4+t*5)+.012*cos(6*t*pi+.94*sin(a*3))+.004*sin(a*12-t)
        drop=max(0,cos(a))**4
        return P(.97*r*sin(a),-.083-.154*t+.016*sin(a+t*2)+.008*sin(a*4+t)-drop*(.032+.014*sin(a*7+t)),.007+r*.93*cos(a))
    fabric_grid(44,16,fold,coating,True)
    for t in [.87,.98]:
        lace(bronze,[fold(i/44,t) for i in range(45)],.0032*k,5)
    for s in [-1,1]:
        L(bronze,[(s*.078,-.192,.155),(s*.129,-.184,.112),(s*.162,-.173,.065),(s*.181,-.164,0)],[.003,.006,.004,.002])
        if kind in ('queen','mercy','diadem'):
            for j in range(3):
                h=.052-.012*j
                L(bronze,[(s*(.108+.01*j),h,.134-j*.012),(s*(.109+.012*j),-.018,.143-j*.012),(s*(.111+.015*j),-.116-.021*j,.147-j*.013)],.0018,4)
                stud(gilt,P(s*(.111+.015*j),-.116-.021*j,.147-j*.013),k*.005)
    if kind in ('wraith','seer'):
        for s in [-1,1]:
            L(etch,[(s*.116,.002,-.017),(s*.159,.128,-.089),(s*.181,.247,-.148),(s*.163,.314,-.205)],[.044,.034,.018,.002])
            L(bronze,[(s*.101,.04,.108),(s*.13,.074,.033),(s*.143,.193,-.074)],[.015,.011,.003])
    if kind=='queen':
        for j in range(13):
            a=j*tau/13
            L(bronze,[(.148*sin(a),.086,.154*cos(a)),(.163*sin(a),.156,.173*cos(a)),(.217*sin(a),.236+.075*cos(a*6),.203*cos(a))],[.023,.017,.001])
        lid(cx,cy+.123*k,cz+.184*k,.054*k,glow)
    if kind=='seer':
        jewel(glow,*P(0,.121,.192),.012*k,.032*k,.007*k)
    if kind=='mercy':
        # A filigree fan and inset brow gem at the temple.
        L(bronze,[(-.115,.061,.115),(-.083,.099,.162),(0,.085,.191),(.083,.099,.162),(.115,.061,.115)],.006)
        jewel(glow,*P(0,.085,.194),.009*k,.024*k,.008*k)
        for s in [-1,1]:
            for j in range(5):
                L(etch if j%2 else bronze,[(s*.124,-.027,.084),(s*.152,.051,-.002),(s*(.179+.006*j),.072+.042*j,-.205+.027*j)],[.012,.026,.001])
    if kind=='ranger':
        for s in [-1,1]:
            for j in range(3):
                L(bronze,[(s*.122,-.058,-.046),(s*.143,.009,-.085),(s*(.189+.018*j),.052+.051*j,-.213-.033*j)],[.009,.021,.001])

def mail(s,x0,y0,z0,k,style):
    # Forged overlapping shoulder lames, rolled edge and a row of flush rivets.
    def q(j,u,t):
        a=(u-.5)*pi*1.62
        r=(.155+.004*j)*(.73+.27*sin(t*pi*.69))*(1+.028*cos(7*a))
        x=x0+s*k*(.024+j*.017+r*cos(a))
        y=y0+k*(.117-.052*j-.08*t+.023*cos(a*2)-.024*t*cos(a*3))
        z=z0+k*1.015*r*sin(a)
        return x,y,z
    for j in range(3):
        fabric_grid(18,3,lambda u,t:q(j,u,t),etch if not j else blueSteel)
        lace(bronze if j!=1 else cold,[q(j,i/18,1) for i in range(19)],.006*k)
        for i in range(2,18,4):stud(bronze,q(j,i/18,.61),.008*k)
    ball(blueSteel,x0+s*k*.018,y0+k*.046,z0,k*.144,k*.104,k*.144,n=18)
    lace(bronze,[q(0,i/18,.19) for i in range(19)],.004*k)
    for j in [-1,0,1]:
        lace(bronze if j==0 else etch,[q(0,.5+j*.117,v/5) for v in range(6)],.004*k)
    if style=='regent':
        for j in range(3):
            X=x0+s*k*(.049+.054*j)
            tube(etch,[(X,y0+k*.1,z0),(X+s*.083*k,y0+.247*k,z0-.042*k),(X+s*.17*k,y0+(.47-j*.09)*k,z0-.176*k)],[.054*k,.034*k,.002*k],7)

def pelt(cx,cy,cz,k,qty=97):
    # Taper curved tufts into the fur and vary the direction of the nap.
    rng=random.Random(338)
    for i in range(qty):
        a=(i*.618034%1)*4.82+.731
        r=.227+rng.uniform(-.039,.039)
        x=cx+.992*k*r*sin(a);z=cz+k*.862*r*cos(a)
        y=cy+k*(.027*cos(a*2)+rng.uniform(-.04,.011))
        d=rng.uniform(.052,.124)*k
        bend=rng.uniform(-.036,.036)*k
        width=rng.uniform(.007,.019)*k
        col=rng.choice(["463a33","584942","685950","655343","827261"])
        def tuft(u,v):
            t=2*u-1
            spread=bend*v+width*t*(1-v*.983)
            depth=d*sin(v*pi*.55)*.83+.006*k*(1-t*t)
            return (x+depth*sin(a)+spread*cos(a),y+.031*k*sin(v*pi)-.94*d*v,z+depth*cos(a)-spread*sin(a))
        fabric_grid(2,4,tuft,col)
def palm(x,y,z,s,c=hideBrown,k=1,grip=False):
    def w(a,b,d):return x+s*a*k,y+b*k,z+d*k
    ball(c,x,y,z,.051*k,.061*k,.041*k,n=10)
    for j in range(4):
        a=(j-1.54)*.022
        length=(.054,.064,.071,.059)[j]*k
        t=y-.034*k
        pts=[w(a,-.019,.014),w(a,-.052,.033),w(a,-.068,.017),w(a,-.061,-.019)] if grip else [w(a,-.026,.024),w(a*1.14,-.068,.036),(x+s*a*1.27*k,t-length,z+.051*k),(x+s*a*1.12*k,t-length-.006*k,z+.019*k)]
        tube(c,pts,[.014*k,.013*k,.011*k,.008*k],6)
        stud(cold,pts[1],.011*k)
    tube(c,[w(-.036,.038,.014),w(-.061,-.009,.055),w(-.037,-.039,.051)],[.023*k,.016*k,.009*k],7)
    for j in range(3):
        lathe(blueSteel if j!=2 else etch,[(x,y+(.028+j*.023)*k,z,.061*k,.052*k),(x,y+(.057+j*.023)*k,z,.057*k,.05*k)],10)

def raiment(name,X,style):
    start(name,X,6)
    mage=style=='sage';king=style=='regent'
    cloth=dyed if mage else "502730" if king else "373137"
    # Contoured breastplate. Back and front have different thickness.
    part("Mantle",(0,1,0))
    lathe(welt,[(0,.84,0,.194,.142),(0,.978,0,.175,.133),(0,1.157,0,.164,.118),(0,1.387,0,.23,.147),(0,1.495,0,.119,.106)],20)
    def chest(u,v):
        a=u*tau
        r=(.169+.064*sin(1.9*v))*(1-.21*v**8)
        z=(.128+.047*sin(pi*v*.916))*(1+.087*abs(cos(a))**14)
        return r*sin(a),1.07+v*.383+.056*abs(sin(a))*(1-v)**4-.059*abs(cos(a))**6*v**4,z*cos(a)
    fabric_grid(32,8,chest,lambda i,j:etch if i in [0,1,2,30,31] or j==6 else blueSteel,True)
    for i in [0,2,30,4,28]:
        lace(bronze if i!=0 else edgeSteel,[chest(i/32,j/8) for j in range(9)],.005)
    for j in range(3):
        y=1.039+j*.044
        lathe(blueSteel,[(0,y,0,.198,.148),(0,y+.059,0,.181,.137)],20)
        binding(cold,0,y,0,.197,.149,.005)
    # Neck, raised gorget and padded collar socket the moving head
    lathe(lacquer,[(0,1.29,0,.172,.13),(0,1.44,0,.204,.159),(0,1.525,0,.125,.116),(0,1.62,0,.088,.078)],24)
    for j in range(3):
        def gorget(u,v):
            a=u*tau
            r=.207-.016*j-.025*v
            return (r*sin(a),1.46+.035*j+.046*v-(.12-.031*j)*max(0,cos(a))**5,.905*r*cos(a))
        fabric_grid(28,3,gorget,etch if j==0 else blueSteel,True)
        lace(bronze,[gorget(i/28,0) for i in range(29)],.005)
    # Quilted skirt with overlapping tabard panels, fitted belt and pouches
    for j in range(2):
        def skirt(u,v):
            a=.28+u*(tau-.56) if not j else -.64+u*.97
            r=(.183+(.086+.011*j)*v**.72+.024*j)*(1+.06*sin(a*13-v)+.021*sin(a*28+v))
            y=.946-v*(.327+.068*j)+(.035*cos(6*a)+.023*sin(3*a)+.021*sin(21*a))*v**4
            return (r*sin(a),y,.822*r*cos(a)-.044*v)
        fabric_grid(34 if not j else 12,6,skirt,cloth if not j else brocadeBlue if mage else etch)
        lace(bronze,[skirt(i/28,1) for i in range(29)],.005)
    lathe(hideBrown,[(0,.947,0,.212,.162),(0,1.036,0,.199,.152)],22)
    for y in [.948,1.032]:binding(bronze,0,y,0,.212,.161,.007)
    buckle(.0,.989,.167,.048,.034,.008)
    baldric(hideBrown,[(-.184,1.46,.101),(-.122,1.374,.163),(-.051,1.303,.196),(.02,1.22,.192),(.078,1.16,.178),(.127,1.075,.132),(.177,1.004,.087)],.031,.005)
    for s in [-1,1]:
        x=.211*s
        lathe(hideBrown,[(x,.808,0,.044,.053),(x,.829,0,.062,.08),(x,.874,0,.063,.086),(x,.951,0,.061,.076),(x,.976,0,.055,.067)],12)
        lathe(welt,[(x,.902,0,.07,.092),(x,.946,0,.072,.084),(x,.964,0,.069,.079),(x,.984,0,.034,.044)],12)
        baldric(hideBrown,[(x,.964,.08),(x,.919,.095),(x,.848,.086)],.014,.002)
        binding(welt,x,.918,0,.07,.089,.009,12)
        buckle(x,.91,.089,.021,.021,.004)
        stud(gilt,(s*.147,1.413,.14),.023)
    if king:pelt(0,1.514,-.012,1.26,126)
    elif mage:
        # Pleats connect the upper cloak to the gorget behind the shoulders.
        def yoke(u,t):
            a=1.81+u*2.67
            r=.198+.062*t+.009*sin(13*a+3*t)
            return (r*sin(a),1.52-.133*t-.028*sin((a-1)*2)+.008*cos(11*a),-.064+(.185+.141*t)*cos(a))
        fabric_grid(32,7,yoke,cloth)
        lace(bronze,[yoke(i/32,1) for i in range(33)],.0038)
        for j in [-1,1]:
            x=.163*j
            ring(bronze,x,1.437,-.281,.042,.046,.006,18)
            ball(etch,x,1.437,-.284,.041,.044,.016,14)
            stud(gilt,(x,1.437,-.298),.012)
    part("Cowl",(0,1.52,0),"Mantle")
    mask(0,1.674,.016,1.0 if mage else 1.025,style,pupil if mage else flame,cloth)
    part("Train",(0,1.45,-.201),"Mantle")
    def cape(u,v):
        a=(u-.5)*2
        return a*(.244+.187*v),1.46-v*1.293+.041*v**4*sin(a*18),-.201-.55*v+.039*sin(a*14+v*2)
    fabric_grid(32,9,cape,cloth)
    for s in [-1,1]:
        lr=herald(s)
        x=.124*s
        part("Hip"+lr,(x,.93,0))
        lathe(welt,[(x,.449,0,.081,.083),(x,.618,0,.102,.111),(x,.827,0,.116,.114),(x,.926,0,.11,.097)],14)
        for j in range(3):
            y=.586+.079*j
            lathe(etch if j==2 else blueSteel,[(x,y,0,.115,.128),(x,y+.098,0,.109,.124)],12)
            binding(cold,x,y,0,.115,.128,.005,12)
        part("Knee"+lr,(x,.47,0),"Hip"+lr)
        # Flexible knee backing, with a pointed poleyn and flanking fan.
        ball(welt,x,.462,0,.088,.102,.089)
        lathe(blueSteel,[(x,.371,.067,.041,.052),(x,.432,.079,.084,.064),(x,.486,.08,.094,.086),(x,.545,.067,.069,.06),(x,.587,.058,.022,.04)],14)
        for j in range(2):
            binding(bronze,x,.41+.115*j,.071,.081,.072,.005,14)
        tube(etch,[(x,.381,.122),(x,.475,.167),(x,.56,.123)],[.003,.014,.004])
        stud(gold,(x+s*.089,.473,.108),.012)
        lathe(blueSteel,[(x,.09,0,.067,.066),(x,.184,0,.061,.068),(x,.31,-.013,.081,.093),(x,.416,0,.083,.091)],12)
        for y in [.16,.342,.403]:binding(bronze,x,y,0,.074 if y<.2 else .083,.079 if y<.2 else .086,.006,14)
        tube(etch,[(x,.133,.071),(x,.205,.077),(x,.303,.083),(x,.388,.096)],[.005,.011,.017,.008])
        lathe(welt,[(x,.055,0,.068,.063),(x,.129,0,.072,.071),(x,.186,0,.053,.063)],14)
        part("Foot"+lr,(x,.093,0),"Knee"+lr)
        lathe(hideBrown,[(x,.015,.043,.081,.136),(x,.056,.044,.077,.137),(x,.119,.016,.071,.091),(x,.17,0,.071,.069)],16)
        lathe(welt,[(x,.002,.057,.084,.161),(x,.034,.057,.085,.161)],18)
        ball(blueSteel,x,.049,.144,.077,.037,.07,n=14)
        for j in range(4):
            z=.163-j*.043
            def toe(u,v):
                a=(u-.5)*pi
                return (x+.085*sin(a)*(1-.19*v),.024+(.045+.017*j)*cos(a)+.014*v,z+.031*(1-2*v)+.011*cos(a))
            fabric_grid(11,3,toe,blueSteel if j else etch)
            lace(cold,[toe(i/11,0) for i in range(12)],.004)
        binding(bronze,x,.136,0,.073,.083,.005,14)
        x=.238*s
        part("Shoulder"+lr,(x,1.4,0),"Mantle")
        lathe(welt,[(x,1.035,0,.07,.066),(x,1.283,0,.071,.073),(x,1.434,0,.088,.085)],12)
        def sleeve(u,v):
            a=u*tau
            f=.096+.006*sin(v*8*pi+.97*cos(a*4))+.003*sin(a*9+6*v)-.008*v
            return x+f*sin(a),1.35-v*.238+.011*sin(a*4+v),f*cos(a)
        fabric_grid(18,13,sleeve,cloth,True)
        for j in range(2):
            y=1.115+j*.118
            lathe(welt,[(x,y,0,.092,.097),(x,y+.026,0,.099,.097)],16)
            binding(bronze,x,y,0,.094,.097,.0038)
            stud(bronze,(x+.049*s,y+.013,.083),.006)
        mail(s,x,1.386,0,(.76 if s<0 else .91) if mage else 1.03,style)
        part("Elbow"+lr,(x,1.07,0),"Shoulder"+lr)
        ball(lacquer,x,1.061,0,.084,.093,.086,n=12)
        ball(blueSteel,x+.017*s,1.069,-.044,.084,.087,.072,n=12)
        stud(bronze,(x+.093*s,1.067,-.049),.012)
        lathe(hideBrown,[(x,.692,0,.061,.061),(x,.941,0,.09,.083),(x,1.06,0,.067,.078)],12)
        for j in range(4):
            y=.763+.06*j; r=.078+j*.005
            lathe(etch if j==2 else blueSteel,[(x,y,0,r,r),(x,y+.078,0,r-.006,r-.006)],12)
            binding(bronze if j in [0,3] else cold,x,y,0,r,r,.005,12)
        palm(x,.668,0,s,hideBrown,1.05,s<0 or not mage)
        if mage and s>0:continue
        part("Focus"+lr,(x,.65,0),"Elbow"+lr)
        if mage or king and s<0:
            tube(welt,[(x,-.038,0),(x,1.47,0)],.024,9)
            for j in range(9):binding(bronze,x,.441+j*.06,0,.027,.027,.004,10)
            for j in range(5):
                a=j*tau/5
                tube(etch,[(x+.025*sin(a),1.303,.025*cos(a)),(x+.138*sin(a),1.566,.138*cos(a)),(x+.105*sin(a),1.744,.105*cos(a)),(x+.026*sin(a),1.873,.026*cos(a))],[.019,.036,.017,.002],7)
            jewel(pupil if mage else flame,x,1.677,0,.071,.14,.071)
        elif king:
            jewel(magic,x,.399,0,.105,.153,.105)
            ring(bronze,x,.399,0,.155,.173,.021)
        elif s>0:
            for c,w,d in [(edgeSteel,.048,.014),(blueSteel,.036,.019)]:
                connect(4,[[(x+w*m*b,y,d*n*b) for m,n in [(1,0),(0,1),(-1,0),(0,-1)]] for y,b in [(.779,.83),(.877,1),(1.84,.72),(2.021,.015)]],c)
            tube(hideBrown,[(x,.421,0),(x,.812,0)],.03)
            tube(etch,[(x-.19,.844,0),(x,.799,0),(x+.19,.844,0)],[.013,.041,.013])
            ball(bronze,x,.435,0,.045)
        else:
            for j in [0,1]:
                ring(bronze if j else cold,x,.678,.167,.326-.067*j,.418-.067*j,.014)
            ball(etch,x,.678,.154,.325,.415,.071,18)
            ball(cold,x,.673,.221,.114,.128,.076)
    face_forward(name)

def face_forward(name):
    for rec in actors[name].values():
        def reflect(p):return (p[0],p[1],-p[2])
        rec[0]=reflect(rec[0]);rec[2]=[reflect(p) for p in rec[2]]
        rec[3]=[tuple(reversed(f)) for f in rec[3]]
