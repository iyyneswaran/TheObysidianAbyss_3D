"""Original Forgotten Kingdom cast. Run in Blender's scripting workspace with ROOT set to the repository."""
import bpy, bmesh, math, json, random
from mathutils import Vector
from math import sin,cos,pi,tau
from pathlib import Path
root=Path(ROOT)
random.seed(831)
scene=bpy.data.scenes.new("Lethara | The last watch")
bpy.context.window.scene=scene
book={}
actors={}
ink="191528"; iron="434054"; slate="302640"; steel="86829b"; silver="c9d3e4"; gold="c38a49"; gilt="f9d886"; scarlet="902035"; silk="431331"; violet="602e83"; jade="227a86"; bone="ead6bd"
flame="ff5425!"; light="ffc560!"; spirit="43fff2!"; magic="ba65ff!"; moon="efffff!"
def xyz(v):return Vector((v[0],-v[2],v[1]))
def start(name,x,z=0):
    global actor,anchor
    actor=name
    anchor=bpy.data.objects.new(name,None)
    scene.collection.objects.link(anchor)
    anchor.location=xyz((x,0,z))
    actors[name]={}
def part(label,pivot=(0,0,0),parent=None):
    global key,V,F,C
    key=label
    V=[];F=[];C=[]
    actors[actor][key]=[pivot,parent,V,F,C]
def connect(n,rows,col,cap=True):
    k=len(V)
    for row in rows:V.extend(row);C.extend([col]*n)
    for i in range(len(rows)-1):
        for j in range(n):
            a=k+n*i+j;b=k+n*i+(j+1)%n
            F.append((a,b,b+n,a+n))
    if cap:
        F.append(tuple(range(k+n-1,k-1,-1)))
        F.append(tuple(range(len(V)-n,len(V))))
def lathe(col,levels,n=16,pleat=0):
    rows=[]
    for level in levels:
        x,y,z,rx,rz=level[:5]
        r=[]
        for i in range(n):
            a=i*tau/n;q=1+pleat*cos(a*8)
            r.append((x+rx*q*cos(a),y+(level[5]*cos(a*8) if len(level)>5 else 0),z+rz*q*sin(a)))
        rows.append(r)
    connect(n,rows,col)
def ball(c,x,y,z,a,b=None,d=None,n=12):
    b=b or a;d=d or a
    lathe(c,[(x,y+b*sin(t),z,a*cos(t),d*cos(t)) for t in [pi*(i/(n//2)-.5)*.988 for i in range(n//2+1)]],n)
def tube(col,pts,r,n=8):
    rows=[];ps=list(map(Vector,pts))
    for i,p in enumerate(ps):
        t=(ps[min(i+1,len(ps)-1)]-ps[max(i-1,0)]).normalized()
        if i==0:u=t.orthogonal().normalized()
        u=(u-u.dot(t)*t).normalized()
        v=t.cross(u);rr=r[i] if isinstance(r,list) else r
        rows.append([p+rr*(cos(a*tau/n)*u+sin(a*tau/n)*v) for a in range(n)])
    connect(n,rows,col)
def ring(c,x,y,z,a,b,w,n=32):
    tube(c,[(x+a*cos(i*tau/n),y+b*sin(i*tau/n),z) for i in range(n+1)],w,6)
def rim(c,x,y,z,a,b,w):
    tube(c,[(x+a*cos(i*tau/24),y,z+b*sin(i*tau/24)) for i in range(25)],w,6)
def spike(c,p,q,r,n=6):
    tube(c,[p,q],[r,.004],n)
def jewel(c,x,y,z,a,b,d):
    lathe(c,[(x,y-b,z,.001,.001),(x,y,z,a,d),(x,y+b,z,.001,.001)],6)
def plate(c,points,z,w):
    connect(len(points),[[(x,y,z+d) for x,y in points] for d in [-w,w]],c)
def lid(x,y,z,a,glow):
    ball("95836e",x,y,z,a,.59*a,.46*a,16)
    cornea(x,y,z+.374*a,.587*a,.497*a,.224*a)
    for s in [-1,1]:
        tube(gold,[(x-a,y,z),(x-a*.4,y+a*.56*s,z+a*.2),(x,y+a*.62*s,z+a*.19),(x+a*.4,y+a*.56*s,z+a*.2),(x+a,y,z)],.086*a,5)
def brocade(col,edge,x,z,high,low,top,bottom,turn=0,full=1,pleat=.09):
    # Cut on the bias. Stagger the broken hem, then narrow towards the sewn edge.
    strips=58 if full>.85 else 36
    k=len(V)
    for j in range(9):
        v=j/8
        for i in range(strips+1):
            t=i/strips
            a=turn+tau*(t-.5)*full
            f=sin(13*a+1.14*v)+.4*sin(a*25-v)+.36*cos(34*a+v*.76)
            d=(top+(bottom-top)*v**.74)*(1+pleat*(.22+v*.86)*f)
            h=high+(low-high)*v+v**4*(.12*cos(8*a)-.21*abs(sin(6.5*a))**12+.04*sin(37*a))
            V.append((x+d*sin(a+.16*v),h,z+.886*d*cos(a+.16*v)-.116*v**3))
            C.append(edge if (i in [1,strips-1] and full<1) or j==8 else col)
            if i*j:
                b=k+j*(strips+1)+i
                F.append((b-strips-2,b-strips-1,b,b-1))
def robe(col,edge,h,w,flame):
    brocade(col,edge,0,0,h*.56,.32,w*.47,w*1.1,.14,.88)
    brocade(ink,edge,0,-.21,h*.76,.39,w*.59,w*1.27,pi,.49,.15)
    lathe(col,[(0,.12,0,w,w*.83,.08),(0,.29,0,w*.97,w*.8,.06),(0,h*.39,0,w*.67,w*.61),(0,h*.61,0,w*.39,w*.38),(0,h*.694,0,w*.47,w*.397),(0,h*.745,0,w*.488,w*.327),(0,h*.778,0,w*.316,w*.259),(0,h*.809,0,w*.221,w*.174)],48,.052)
    for s in [-1,1]:
        for i in [1,2,3,4]:
            a=s*i*.33
            tube(edge,[(r*w*sin(a),y,r*w*.86*cos(a)+.044) for r,y in [(1.02,.25),(.72,.39*h),(.42,h*.57)]],[.035,.017,.008],5)
    for i in range(12):
        a=tau*i/12
        tube(edge,[(w*.98*sin(a),.24,w*.88*cos(a)),(w*1.07*sin(a+.26),.09,w*.9*cos(a+.26)),(w*.98*sin(a+.524),.24,w*.88*cos(a+.524))],.027,5)
    for y,r in [(h*.54,.481),(h*.583,.456)]:rim(edge,0,y,0,w*r,w*r*.921,.009*h)
    lathe(welt,[(0,h*.542,0,w*.49,w*.448),(0,h*.583,0,w*.468,w*.431)],32)
    lathe(ink,[(0,h*.696,0,w*.41,w*.364),(0,h*.762,0,w*.342,w*.254),(0,h*.842,0,w*.198,w*.149)],25)
    for s in [-1,1]:
        for j in range(3):
            d=j*.028
            lace(bronze,[(s*w*.45,h*.751,0),(s*w*.396,h*(.704-d),w*.282),(s*w*.212,h*(.687-d),w*.403),(0,h*(.649-d),w*.495)],w*.013)
    ring(etch,0,h*.585,w*.525,w*.127,w*.191,w*.035,16)
    jewel(flame,0,h*.585,w*.555,w*.093,w*.16,w*.066)
def hand(x,y,z,c=iron):
    ball(c,x,y,z,.14,.19,.16,10)
    for j in range(4):
        f=x+(j-1.5)*.069
        tube(c,[(f,y,z+.08),(f,y-.14,z+.16),(f,y-.27,z+.11)],[.047,.042,.021],6)
def herald(s):
    return "L" if s<0 else "R"

exec(compile((root/"tools"/"atelier.py").read_text(encoding="utf8"),"atelier.py","exec"))
exec(compile((root/"tools"/"visages.py").read_text(encoding="utf8"),"visages.py","exec"))
raiment("Traveller",-4,"sage")
raiment("Watchman",0,"watch")
raiment("Regent",4,"regent")

# Interchangeable hoods are cut to the same neck socket. Space the
# samples out in the source scene, then store local vertices.
start("Crests",0,9)
for j,style in enumerate(("ranger","seer","watch","diadem","stag","mercy")):
    x=(j-2.5)*.8
    part(style,(x,1,0))
    mask(x,1.154,.016,1,style,pupil,dyed)
    if style=="diadem":
        for i in range(-4,5):
            a=.248*i
            p=.09+.104*(1-abs(i)/5)
            tube(etch,[(x+.139*sin(a),1.227,.201*cos(a)),(x+.162*sin(a),1.253,.226*cos(a)),(x+.201*sin(a),1.194+p,.218*cos(a))],[.013,.018,.002])
        jewel(pupil,x,1.276,.231,.015,.026,.011)
face_forward("Crests")
exec(compile((root/"tools"/"companions.py").read_text(encoding="utf8"),"companions.py","exec"))

# The small flying sentries wear broken ornamental death masks. The
# flames and ribbons are animated independently in the runtime.
start("Lanterns",3,9)
for j in [0,1]:
    x=j*.8
    part("Seeker" if j else "Wisp",(x,1,0))
    mask(x,1,.005,1.23,"watch" if j else "wraith",pupil,"33263b")
    for s in [-1,1]:
        tube(etch,[(x+s*.103,1.072,0),(x+s*.189,1.164,-.036),(x+s*.237,1.333,-.136)],[.035,.022,.002],7)
        for i in range(3):
            tube(blueSteel,[(x+s*(.065+.05*i),.856,.078),(x+s*(.082+.071*i),.721,.063),(x+s*(.065+.073*i),.519+.066*i,-.093)],[.064,.041,.001])
face_forward("Lanterns")

start("Headsman",-8)
part("chest",(0,1.31,0))
lathe(iron,[(0,1.21,0,.57,.48),(0,1.57,0,.54,.4),(0,2.43,0,.88,.55),(0,2.76,0,.84,.47),(0,2.9,0,.38,.36)])
for j in range(5):
    y=1.48+j*.245;r=.54+j*.078
    lathe(slate if j%2 else iron,[(0,y,0,r,.45+j*.03),(0,y+.275,0,r+.087,.48+j*.03)])
    rim(steel,0,y,0,r,.45+j*.03,.04)
    for s in [-1,1]:
        tube(gold,[(0,y-.08,.5+j*.03),(.36*s,y+.11,.47+j*.03),(s*r,y+.21,.12)],.034)
for s in [-1,1]:
    for j in range(13):
        t=j/12
        x=s*(.74-.701*t); y=2.828-.627*t-.043*sin(pi*t)
        z=.586+.156*t+.041*sin(pi*t)
        def link(a):
            u=.058*sin(a);v=.087*cos(a)
            if j%2:return (x+s*.66*v-.262*s*u,y+.736*v+.22*u,z+u)
            return (x+s*(.66*v-.736*u),y+.736*v+.66*u,z+.016*sin(a))
        tube(bronze if j%2 else etch,[link(i*tau/16) for i in range(17)],.015,6)
ring(bronze,0,2.134,.744,.095,.117,.026,21)
jewel(flame,0,2.134,.743,.033,.064,.022)
brocade("502630",iron,0,0,1.67,.67,.607,.84,pi,.78,.116)
brocade("321e22",steel,0,-.41,2.84,.37,.84,1.26,pi,.51,.11)
brocade("764132",gold,0,.16,1.53,.52,.51,.66,.16,.19)
# A broken skirt of scalloped, riveted tassets.
for j in range(9):
    a=(j-4)*.334
    def tasset(u,v):
        q=a+(u-.5)*.373
        d=.62+.149*v+.028*sin(pi*u)+.016*(j%2)
        return d*sin(q),1.545-.526*v+.087*v**4*(1-sin(pi*u))+.032*sin(j*1.77),d*.902*cos(q)+.048
    fabric_grid(6,5,tasset,etch if j%2 else blueSteel)
    lace(bronze,[tasset(i/6,1) for i in range(7)],.012)
    for u in [.19,.81]:stud(gold,tasset(u,.14),.026)
for s in [-1,1]:
    for j in range(6):
        y=1.78+.174*j
        ball(gold,s*(.35+j*.05),y,.417+j*.021,.032,n=6)
    baldric(hideBrown,[(s*.57,2.84,.49),(s*.22,2.54,.67),(-.12*s,2.26,.634),(-.51*s,1.79,.369)],.077,.012)
rim(gold,0,1.54,0,.62,.53,.078)
jewel(flame,0,1.53,.59,.106,.18,.08)
pelt(0,2.769,-.121,3.26,280)
lathe(welt,[(0,2.53,0,.489,.435),(0,2.97,0,.431,.406),(0,3.13,0,.361,.317)],26)
for j in range(4):
    def scarf(u,v):
        a=tau*u
        r=.627-.054*j-.052*v+.026*sin(a*8)
        return r*sin(a),2.61+.097*j+.124*v+.078*sin(2*a-.62*j)-.113*max(cos(a),0),.129+r*.88*cos(a)
    fabric_grid(32,3,scarf,scarlet if j in [1,2] else "502630",True)
    lace(welt,[scarf(i/32,0) for i in range(33)],.014)
part("hood",(0,2.76,0),"chest")
executioner()
for s in [-1,1]:
    part("leg"+herald(s),(s*.34,1.32,0))
    tube(iron,[(s*.33,1.49,0),(s*.46,.85,0),(s*.48,.21,.06)],[.29,.25,.19],10)
    lathe("36292a",[(s*.48,.023,.161,.275,.47),(s*.48,.14,.21,.279,.5),(s*.48,.237,.191,.251,.451),(s*.48,.358,.037,.213,.246)],14)
    for j in range(3):
        y=.21+j*.196
        lathe(steel,[(s*.48,y,.091,.244,.311),(s*.48,y+.19,.086,.273,.275)],10)
        spike(iron,(s*.48,y+.09,.384),(s*.48,y+.289,.374),.073)
    ball(iron,s*.456,.817,.202,.267,.259,.176)
    for j in range(3):rim(steel,s*.48,.33+j*.17,.04,.237,.237,.038)
    jewel(gold,s*.46,.86,.28,.18,.24,.095)
    part("arm"+herald(s),(s*.85,2.66,0),"chest")
    tube(iron,[(s*.76,2.67,0),(s*1.16,2.09,.04),(s*1.32,1.6,.52)],[.355,.259,.189],12)
    for j in range(4):
        x=s*(.91+j*.052);y=2.937-j*.139
        lathe(iron if j<2 else slate,[(x,y-.132,0,.431,.487),(x,y-.058,0,.433,.499),(x,y+.131,0,.321,.39),(x,y+.21,0,.147,.18)],18)
        rim(gold if j in [0,3] else steel,x,y-.122,0,.433,.495,.024)
        for i in range(6):
            a=i*pi/5
            ball(gold,x+.428*cos(a),y-.046,.498*sin(a),.028,n=6)
    for j in range(3):
        tube(steel,[(s*(.81+.133*j),3.06,0),(s*(.85+.227*j),3.24-.023*j,-.03),(s*(1.04+.287*j),3.65-.148*j,-.27)],[.086,.065,.006],6)
    for j in range(4):
        ball(steel if j==0 else slate,s*(1.22+.036*j),1.96-j*.11,.18+.102*j,.25,.164,.237)
    palm(s*1.33,1.49,.565,s,hideBrown,3.03,True)
    if s==1:
        part("blade",(1.348,1.515,.67),"armR")
        tube(ink,[(1.26,.44,.67),(1.59,3.92,.67)],.083,12)
        for j in range(7):rim(gold,1.26+.048*j,.44+.503*j,.67,.097,.097,.028)
        # Single crescent blade with a hammered cutting bevel and hooked poll.
        profile=[(.01,3.38),(.31,3.25),(.56,3.057),(.864,2.732),(1.103,3.195),(1.19,3.54),(1.167,3.83),(.994,4.14),(.88,4.39),(.487,4.04),(.03,3.923)]
        for m,w,c in [(1,.043,silver),(.88,.087,iron),(.72,.112,slate)]:
            plate(c,[(1.56+m*u,3.62+(y-3.62)*m) for u,y in profile],.67,w)
        tube(gold,[(1.56+.768*u,3.62+.768*(y-3.62),.776) for u,y in profile],.016)
        tube(flame,[(1.56+.658*u,3.62+.658*(y-3.62),.801) for u,y in profile[2:9]],.009)
        tube(iron,[(1.58,3.64,.675),(1.05,3.62,.67),(.762,3.38,.665)],[.184,.122,.006])
        for j in range(8):rim(steel,1.568,3.337+j*.083,.67,.168,.168,.047)
        jewel(flame,1.56,3.64,.867,.047,.131,.05)
        spike(steel,(1.61,3.954,.677),(1.68,4.49,.657),.125)
    else:
        for i in range(7):ring(gold,-1.34,1.36-i*.119,.62,.071,.101,.022,10)
        ball(slate,-1.34,.5,.62,.232,.32,.232)
        rim(flame,-1.34,.41,.62,.254,.254,.04)

for queen in [True,False]:
    start("Queen" if queen else "Magus", -2 if queen else 4)
    glow=light if queen else magic
    cloth=silk if queen else violet
    part("mantle")
    robe(cloth,gold,4,1.16,glow)
    brocade("7c4d3e" if queen else "494876",bronze,0,.068,2.37,.399,.608,1.36,.0,.124,.072)
    pelt(0,2.95,-.154,2.46,155)
    lathe(ink,[(0,2.894,0,.493,.452),(0,3.29,0,.279,.296),(0,3.523,0,.25,.258)])
    for j in range(3):
        def cowl(u,v):
            a=u*tau
            f=.683-.083*j-.099*v
            return f*sin(a),2.951+.111*j+.135*v-.34*max(cos(a),0)**5+.052*sin(a*3),.033+.825*f*cos(a)
        fabric_grid(32,3,cowl,etch if j in [0,2] else lacquer,True)
        lace(bronze,[cowl(i/32,0) for i in range(33)],.015)
    for s in [-1,1]:
        baldric(hideBrown,[(.46*s,2.965,.317),(.34*s,2.742,.542),(.155*s,2.441,.563),(-.21*s,2.241,.51)],.051,.011)
    for i in range(5):
        for s in [-1,1]:
            tube(gilt,[(s*.63,2.95-i*.084,0),(s*.48,2.91-i*.104,.33),(0,2.69-i*.112,.51)],.022,5)
    part("mask",(0,3.02,0),"mantle")
    mask(0,3.448,.066,2.21,"queen" if queen else "seer",glow,cloth)
    part("wheel",(0,3.19,-.52),"mantle")
    for n in [1.32,1.64]:
        ring(gold,0,3.19,-.52,n,n,.046,48)
    for i in range(20 if queen else 12):
        a=i*tau/(20 if queen else 12);x,y=sin(a),cos(a)
        # Petal-like sockets with hand-bent, pointed tips.
        tx,ty=y,-x
        outer=2.02+.173*(i%2)
        tube(bronze,[(x*r+tx*t,3.19+y*r+ty*t,-.53+z) for r,t,z in [(1.36,0,0),(1.59,0,.04),(1.74,.009,.014),(outer-.09,.056,-.019),(outer,.071,-.083)]],[.034,.087,.065,.026,.001],9)
        for sign in [-1,1]:
            tube(gold,[(x*r+tx*sign*t,3.19+y*r+ty*sign*t,-.461+z) for r,t,z in [(1.314,0,0),(1.445,.17,.033),(1.555,.183,.034),(1.726,.091,0),(1.835,0,-.013)]],[.015,.023,.017,.012,.005],6)
        ring(etch,x*1.48,3.19+y*1.48,-.48,.159,.165,.016,18)
        if queen:lid(1.48*x,3.19+1.48*y,-.44,.179,light)
        else:
            jewel(magic,1.48*x,3.19+1.48*y,-.415,.052,.087,.042)
            ring(bronze,x*1.48,3.19+y*1.48,-.457,.096,.123,.018,15)
    for s in [-1,1]:
        part("arm"+herald(s),(s*.54,2.92,0),"mantle")
        tube(cloth,[(s*.53,2.94,0),(s*.93,2.51,.06),(s*1.23,2.46,.55)],[.235,.222,.342],14)
        for j in range(4):
            if not queen:spike(etch if j==0 else iron,(s*(.61+j*.085),2.91-.1*j,0),(s*(1.1+.112*j),3.46-.19*j,-.31),.174)
            spike(cloth,(s*(1.04+j*.08),2.42,.361),(s*(1.31+j*.076),.8+.218*j,-.24),.137)
        if queen:
            # Radiating, engraved fins above a fitted velvet sleeve.
            for j in range(6):
                def winglet(u,v):
                    a=(u-.5)*pi
                    r=(.179+.098*v)*cos(a)
                    d=.35*v-.043*v*j
                    return s*(.472+.197*v+.081*j+r),2.987-.073*j+d+.113*r-.194*sin(a)**2+.077*v*v,.331*sin(a)*(1-.972*v**3)-.189*v+.117*cos(v*pi)
                fabric_grid(16,6,winglet,etch if not j%2 else blueSteel)
                for edge in [0,1]:
                    lace(bronze,[winglet(edge,i/6) for i in range(7)],.008)
                lace(gilt,[winglet(i/16,0) for i in range(17)],.008)
                stud(steel,winglet(.87,.2),.019)
        else:
            mail(s,s*.57,2.89,0,2.19,"watch")
        tube(welt,[(s*1.13,2.48,.33),(s*1.225,2.553,.57),(s*1.27,2.545,.793)],[.163,.155,.105],14)
        # A lined bell sleeve and fitted, segmented wrist guard.
        for j in range(3):
            z=.508+j*.075;x=s*(1.191+.029*j)
            tube(etch if j==0 else blueSteel,[(x,2.51,z),(x+.026*s,2.541,z+.077)],[.285-.046*j,.278-.047*j],18)
            ring(gold,x,2.519,z+.064,.29-.046*j,.291-.046*j,.012,18)
        palm(s*1.27,2.49,.777,s,hideBrown if not queen else lacquer,2.43,not queen and s==1)
        if not queen and s==1:
            tube(gold,[(1.21,.24,.85),(1.33,3.67,.85)],.045)
            ring(gold,1.33,3.98,.85,.3,.44,.036)
            jewel(magic,1.33,4,.85,.18,.32,.164)
        else:
            for j in range(3):
                ring(gilt,s*1.28,2.93,.72,.195+.061*j,.223+.062*j,.012,16)
            if queen:lid(s*1.28,2.93,.79,.171,flame)
            else:
                for j in range(5):
                    a=tau*j/5
                    tube(gold,[(s*1.28+.221*sin(a),2.93+.221*cos(a),.725),(s*1.28+.152*sin(a),2.93+.152*cos(a),.857),(s*1.28+.062*sin(a+.45),2.93+.062*cos(a+.45),.882)],[.008,.018,.004],6)
                ball(magic,s*1.28,2.93,.79,.083,n=18)
    if queen:
        # The two eye trains hang from the mantle, never the wand arm.
        part("veil",(0,2.82,-.28),"mantle")
        for s in [-1,1]:
            for i in range(5):
                x=s*(.97+.115*i)
                y=2.17-i*.285
                tube(scarlet,[(s*.34,2.82,-.28),(x*1.49,y+.57,-.63),(x*1.52,y-.22,-.3),(x,y,.311)],[.148,.103,.073,.048])
                lid(x,y,.36,.168,flame)

start("Ferrier",8)
part("cloak")
robe(jade,gilt,2.28,.619,spirit)
mask(0,2.036,.014,1.41,"sage",spirit,jade)
for s in [-1,1]:
    part("arm"+herald(s),(.32*s,1.69,0),"cloak")
    tube(iron,[(.31*s,1.68,0),(.61*s,1.32,.14),(.61*s,1.43,.458)],[.171,.131,.092])
    palm(.61*s,1.45,.486,s,hideBrown,1.52,True)
    if s==1:
        ring(gold,.62,1.306,.526,.119,.15,.024)
        jewel(spirit,.62,1.016,.526,.14,.231,.139)
        for h in [.81,1.23]:rim(gold,.62,h,.526,.133,.133,.042)
        for q in [-1,1]:tube(gold,[(.62+q*.143,.8,.526),(.62+q*.143,1.24,.526)],.016)
    else:
        tube(gold,[(-.61,.06,.57),(-.61,2.53,.57)],.038)
        ring(spirit,-.61,2.67,.57,.092,.16,.016)

start("Wraith",11)
part("shroud")
robe(slate,steel,2.45,.63,spirit)
mask(0,2.098,.012,1.45,"wraith",spirit,slate)
pelt(0,1.769,-.031,1.52,54)
for s in [-1,1]:
    part("arm"+herald(s),(s*.36,1.75,0),"shroud")
    tube(iron,[(s*.3,1.74,0),(s*.615,1.49,.27),(s*.61,1.32,.67)],[.159,.125,.096])
    mail(s,s*.345,1.733,0,1.45,"watch")
    for j in range(5):
        t=j*.19
        a=Vector((s*.615,1.49,.27));b=Vector((s*.61,1.32,.67))
        tube(etch if j%2 else blueSteel,[a.lerp(b,t),a.lerp(b,t+.217)],[.152-.035*t,.139-.045*t],12)
        tube(bronze,[a.lerp(b,t),a.lerp(b,t+.028)],[.155-.035*t,.155-.035*t],12)
    brocade(slate,bronze,s*.587,.21,1.557,.54,.156,.236,pi,.58,.145)
    palm(s*.61,1.32,.72,s,bone,1.42)
    for i in range(3):
        x=s*.61+.042*(i-1)
        tube(etch,[(x,1.239,.779),(x,1.139,.852),(x+.036*(i-1),1.041,.913),(x+.071*(i-1),1.009,1.094)],[.024,.022,.019,.002])
        tube(spirit,[(x,1.19,.825),(x,1.149,.872),(x+.036*(i-1),1.05,.93)],.006,4)

start("Dragon",0,-12)
hide="3e253d"; scales="514058"; wing="7d1535"
part("trunk")
tube(hide,[(0,1,-3),(0,1.13,-1.3),(0,1.61,.36),(0,1.58,1.46),(0,1.39,2.5)],[.46,1.06,1.48,1.36,.56],20)
for j in range(11):
    z=-2.4+.448*j
    h=2.84-.202*(z-.47)**2
    spike(iron,(0,h-.16,z),(0,h+.87,-.65+z),.36)
    for s in [-1,1]:
        x=s*(1.32-.117*(z-.29)**2)
        spike(scales,(x*.83,h-.576,z+.52),(x*1.33,h-.37,z-.5),.42)
        spike(flame,(x*.94,h-.793,z+.25),(x*1.24,h-.71,z-.42),.114)
for j in range(6):
    z=-2.61-j*1.12;y=1+.17*j
    part("tail"+str(j),(0,y,z),"trunk" if j==0 else "tail"+str(j-1))
    tube(hide,[(0,y,z+.21),(0,y+.06,z-.52),(0,y+.17,z-1.23)],[.57-j*.08,.54-j*.08,.48-j*.08],12)
    spike(scales,(0,y+.37,z-.322),(0,y+1.06,z-.893),.253)
    if j==5:jewel(flame,0,y+.134,z-1.28,.33,.76,.23)
for s in [-1,1]:
    part("paw"+herald(s),(s*.67,1.28,0),"trunk")
    for z in [-1.38,1.38]:
        # Powerful folded hock and separate hooked claws with scale sheaths.
        tube(hide,[(s*.73,1.69,z),(s*1.23,.937,z-.35),(s*1.41,.61,z-.43),(s*1.247,.077,z+.065),(s*1.16,-.371,z+.386)],[.634,.482,.382,.29,.248],14)
        for j in range(5):
            a=j*.109
            x=s*(1.258-.34*a)
            tube(scales,[(x,.264-a,z-.054+a),(x+.157*s,.186-a,z+.311+a),(x+.223*s,.322-a,z+.441+a)],[.191,.13,.012],7)
        ball(hide,s*1.166,-.326,z+.377,.352,.219,.336,10)
        for i in range(3):
            x=s*(1.18+.221*(i-1))
            ball(scales,x,-.429,z+.547,.142,.154,.216,10)
            tube(bone,[(x,-.427,z+.599),(x,-.479,z+.764),(x,-.612,z+.866),(x,-.783,z+.857),(x,-.846,z+.73)],[.115,.091,.066,.031,.002],7)
        tube(bone,[(s*1.46,.594,z-.467),(s*1.685,.644,z-.896),(s*1.694,.826,z-1.103)],[.147,.104,.002])
    part("wing"+herald(s),(s*.81,2.24,.64),"trunk")
    shoulder=(s*.78,2.19,.732);elbow=(s*3.06,3.48,-.34);wrist=(s*5.1,5.18,1.25)
    tube(scales,[shoulder,elbow,wrist],[.52,.321,.195],12)
    for j in range(9):
        u=j/9;P=Vector(elbow).lerp(Vector(wrist),u)
        tube(hide,[P,P+Vector((-.091*s,.179,.117)),P+Vector((-.253*s,.418+.172*cos(u*pi),.03))],[.183,.155,.005],7)
    for j in range(7):
        a=j*.107
        tube(scales,[(s*(4.951+a),5.13-.19*a,1.25),(s*(5.133+a),5.286-.14*a,1.19),(s*(5.369+a),5.541-.244*a,.874)],[.142,.091,.001],6)
    tube(flame,[(s*.93,2.22,1.14),(s*3.12,3.48,-.08),(s*5.1,5.18,1.4)],[.07,.054,.04])
    spike(bone,wrist,(s*5.12,6,1.55),.164)
    tips=[(s*11.31,3.15,.06),(s*10.71,.98,-2.47),(s*8.29,.78,-4.11),(s*5.68,.62,-4.92),(s*3.32,.35,-4.63),(s*1.42,1.13,-2.03),elbow]
    def ray(i,t):
        p=Vector(wrist).lerp(Vector(tips[i]),t)
        p.y+=sin(t*pi)*(.52 if i<5 else 0)
        return p
    for j in range(6):
        if j<5:
            pts=[ray(j,k/8) for k in range(9)]
            tube(gold if j==0 else scales,pts,[.163-.017*i for i in range(9)])
            spike(bone,pts[-2],pts[-1]+(pts[-1]-pts[-2])*.46,.066)
        rows=[]
        for a in range(1,12):
            t=a/11;row=[]
            for b in range(9):
                u=b/8;p=ray(j,t).lerp(ray(j+1,t),u)
                bend=sin(u*pi)*t
                p.y-=bend*.38*sin(t*pi)
                p+= (Vector(wrist)-p)*bend**5*.22
                row.append(p)
            rows.append(row)
        # A pleated, scalloped, two-sided membrane.
        k=len(V)
        # A continuous membrane with modeled wing fingers.
        for a,row in enumerate(rows):
            V.extend(row);C.extend([wing]*9)
        for a in range(10):
            for b in range(8):
                i=k+a*9+b;F.append((i,i+1,i+10,i+9))
        if j<5:
            for b in [2,5,7]:
                tube(scarlet,[rows[a][b]+Vector((0,-.028,.019)) for a in range(2,11)],.017,4)
    tube(wing,[shoulder,elbow,tips[-2]],[.42,.27,.03])
part("neck",(0,1.89,1.55),"trunk")
tube(hide,[(0,1.78,1.28),(0,2.15,2.16),(0,3.12,2.71),(0,3.44,3.49)],[1.11,.95,.67,.6],16)
for j in range(7):
    y=1.58+j*.249;z=2.27+j*.166
    for s in [-1,1]:
        for layer in [0,1]:
            def scaleFront(u,v):
                a=.8*u
                w=(.964-.058*j)*(1+.12*v)
                return (s*w*sin(a*1.86),y+.147*(1-cos(a*2))-.233*v+.044*layer-.186*(1-u)**3+.033*sin(a*7),z+(w*.906+.067*v-.028*layer)*cos(a*1.92)-.282)
            fabric_grid(16,5,scaleFront,scales if layer else hide)
        lace(scales,[scaleFront(i/16,1) for i in range(17)],.021)
        for i in range(4):
            a=i*.21
            base=Vector(scaleFront(a+.1,.6))
            tube(scales,[base,base+Vector((s*.143,-.055,.093)),base+Vector((s*.177,-.161,.058))],[.12,.083,.001],7)
        spike(iron,(s*.536,y+.26,z-.316),(s*1.04,y+.74,z-.9),.238)
part("skull",(0,3.48,3.35),"neck")
ball(hide,0,3.51,3.8,.85,.69,.94,16)
# A tapering muzzle with a bony keel, flared nares and uneven teeth.
nose=[(3.82,3.47,.628,.634),(4.133,3.512,.523,.557),(4.394,3.451,.499,.467),(4.669,3.391,.452,.389),(4.953,3.326,.42,.304),(5.119,3.362,.414,.296),(5.36,3.371,.438,.287),(5.577,3.311,.398,.238),(5.72,3.244,.272,.174),(5.793,3.163,.128,.078)]
connect(28,[[(w*sin(i*tau/28)*(1+.053*sin(i*2.65)),y+h*cos(i*tau/28),z) for i in range(28)] for z,y,w,h in nose],scales)
for s in [-1,1]:
    for j in range(3):
        pts=[(s*.49,3.92-.18*j,3.6),(s*(.98+j*.27),4.32-j*.36,3.18),(s*(1.28+.34*j),4.49-j*.43,2.39),(s*(1.31+j*.45),5.35-j*.71,1.55)]
        # Sweep and taper the horns continuously through the four handles.
        p0,p1,p2,p3=map(Vector,pts)
        curve=[];radii=[]
        for k in range(17):
            t=k/16
            q=(1-t)**3*p0+3*(1-t)**2*t*p1+3*(1-t)*t*t*p2+t**3*p3
            curve.append(q)
            radii.append(.29*(1-t**1.27)**1.31+.002)
        tube(scales,curve,radii,12)
        for i in range(2,13):
            tube(scales,[curve[i],curve[i].lerp(curve[i+1],.59)],[radii[i]*1.113,radii[i]*.98],12)
    ball(void,s*.526,3.693,4.402,.259,.184,.159,16)
    cornea(s*.532,3.676,4.502,.18,.115,.102)
    for upper in [-1,1]:
        lidRim=[(s*(.532+.18*cos(i*pi/18)),3.676+upper*.117*sin(i*pi/18),4.539+.015*sin(i*pi/18)) for i in range(19)]
        lace(hide,lidRim,.022,7)
    stud(moon,(s*.482,3.719,4.603),.012)
    tube(scales,[(s*.225,3.72,4.61),(s*.459,3.782,4.586),(s*.761,3.923,4.28),(s*1.175,4.162,3.459)],[.077,.114,.183,.008])
    tube(hide,[(s*.354,3.638,4.529),(s*.593,3.527,4.533),(s*.842,3.618,4.138)],[.034,.071,.058])
    for j in range(5):
        z=4.364+.194*j
        x=s*(.419-.011*j)
        tube(scales,[(x*.69,3.42,z+.108),(x*1.11,3.4,z),(x*1.254,3.513,z-.231)],[.146,.122,.004],7)
        tube(lacquer,[(x*.817,3.154,z+.127),(x,3.146,z),(x*1.121,3.24,z-.256)],[.064,.079,.014])
    # Nostrils sit inside a raised rim on the dorsal surface of the nose.
    ball(ink,s*.237,3.515,5.556,.102,.065,.119,12)
    lace(hide,[(s*(.237+.121*cos(i*tau/19)),3.514+.044*sin(i*tau/19),5.549-.147*sin(i*tau/19)) for i in range(20)],.028,7)
    tube(etch,[(s*.264,3.437,5.389),(s*.333,3.627,5.251),(s*.427,3.805,5.003)],[.121,.076,.002])
    for i in range(11):
        x=s*(.443-.017*i-.007*max(0,i-8)**2)
        z=4.109+i*.148
        d=.214+.087*abs(sin(i*1.7))+(.146 if i in [3,8] else 0)
        tube(bone,[(x,3.112,z),(x*1.055,3.117-d*.31,z+.014),(x*1.065,3.117-d*.64,z+.005),(x*.943,3.117-d,z-.068)],[.068,.059,.033,.002],9)
for j in range(8):
    z=4.185+.17*j;y=4.012-.055*j
    tube(scales,[(0,y-.254,z),(0,y,z+.086),(0,y+.198-.011*j,z-.163)],[.191,.127,.008],7)
jewel(flame,0,4.059,4.193,.197,.368,.19)
# Staggered brow scutes, swept cheek shields, and gum lines.
for s in [-1,1]:
    for j in range(7):
        a=j*.252
        z=4.341-.213*j
        x=s*(.477+.31*sin(a+.16))
        tube(scales,[(x*.75,3.61+.21*sin(a),z),(x,3.827+.25*sin(a),z-.125),(x*1.295,4.019+.322*sin(a),z-.559)],[.19,.163,.007],7)
        tube(hide,[(x*.92,3.51,z),(x*1.28,3.28,z-.194),(x*1.48,3.135,z-.571)],[.174,.137,.007],7)
    tube("592c27",[(s*.487,3.166,4.04),(s*.397,3.015,4.722),(s*.271,3.016,5.418)],[.092,.072,.052],8)
part("jaw",(0,3.12,3.88),"skull")
tube(hide,[(0,3.03,3.85),(0,2.72,4.49),(0,2.63,5.46)],[.482,.367,.26],12)
tube("592c27",[(0,3.18,3.97),(0,2.948,4.56),(0,2.83,5.37)],[.312,.282,.136])
tube("632739",[(0,3.012,4.14),(0,2.962,4.49),(0,2.911,4.959),(0,2.834,5.38)],[.235,.179,.137,.041],12)
for j in range(6):
    z=4.055+.169*j
    tube("592c27",[(-.252,2.938,z),(0,3.027,z+.055),(.252,2.938,z)],[.037,.047,.037],7)
for j in range(6):
    z=4.17+.243*j
    for s in [-1,1]:
        tube(scales,[(s*.207,2.706,z),(s*.365,2.551,z-.101),(s*.412,2.248+.093*sin(j),z-.267)],[.122,.111,.004],7)
for s in [-1,1]:
    for i in range(5):spike(bone,(s*.314,2.719,4.31+i*.225),(s*.324,3.016,4.37+i*.229),.06)

# A taller, human proportioned silhouette while keeping all attachment pivots coincident.
for actorName,scale in [('Headsman',(.831,1.095,.93)),('Ferrier',(.84,1,.9)),('Queen',(.93,1.04,1)),('Magus',(.89,1.08,1)),('Wraith',(.86,1.08,1))]:
    def size(v):
        x,y,z=v
        if actorName=='Headsman':
            y+=.36*min(1,max(0,y/1.35))
        return (x*scale[0],y*scale[1],z*scale[2])
    for label,rec in actors[actorName].items():
        rec[0]=size(rec[0])
        rec[2]=list(map(size,rec[2]))

# Author one mesh for each articulated segment. Preserve pivot hierarchy and PBR surfaces in the .blend.
raw={};total=0
exec(compile((root/"tools"/"swatches.py").read_text(encoding="utf8"),"swatches.py","exec"))
def material(c):
    if c in book:return book[c]
    m=bpy.data.materials.new("Lethara "+c);m.use_nodes=True
    bs=next(n for n in m.node_tree.nodes if n.type=="BSDF_PRINCIPLED")
    col=tuple((int(c[i:i+2],16)/255)**2.2 for i in [0,2,4])+(1.,)
    bs.inputs["Base Color"].default_value=col
    bs.inputs["Metallic"].default_value=.78 if c in [iron,gold,silver,gilt,steel,cold,blueSteel,etch,edgeSteel,bronze] else .03
    bs.inputs["Roughness"].default_value=.33 if c in [iron,gold,silver,gilt,steel,cold,blueSteel,etch,edgeSteel,bronze] else .62
    if c.endswith("!"):
        bs.inputs["Emission Color"].default_value=col
        bs.inputs["Emission Strength"].default_value=3.
    outfit(m,bs,c,col)
    m.diffuse_color=col
    book[c]=m
    return m
for name,parts in actors.items():
    raw[name]=[]
    objects={None:scene.objects[name]}
    for label,(pos,parent,verts,faces,colors) in parts.items():
        ident=name+"_"+label
        vertices=[xyz(v)-xyz(pos) for v in verts]
        m=bpy.data.meshes.new(ident)
        m.from_pydata(vertices,[],faces);m.update()
        slots=list(dict.fromkeys(colors))
        for c in slots:m.materials.append(material(c))
        for face in m.polygons:
            face.material_index=slots.index(colors[face.vertices[0]])
            face.use_smooth=len(face.vertices)==4
        bm=bmesh.new();bm.from_mesh(m)
        bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
        bm.to_mesh(m);bm.free();m.update()
        stamp=uvdata.get((name,label))
        if stamp:
            uvs=m.uv_layers.new(name="Likeness")
            for loop in m.loops:
                value=stamp.get(loop.vertex_index)
                if value:uvs.data[loop.index].uv=value[:2]
        o=bpy.data.objects.new(ident,m)
        scene.collection.objects.link(o)
        o.parent=objects[parent];objects[label]=o
        o["joint"]=label
        base=xyz(parts[parent][0]) if parent else Vector((0,0,0))
        o.location=xyz(pos)-base
        m.calc_loop_triangles()
        tris=[v for tri in m.loop_triangles for v in tri.vertices]
        total+=len(tris)//3
        def web(p):return [round(p.x,5),round(p.z,5),round(-p.y,5)]
        raw[name].append(dict(label=label,parent=parent,p=web(o.location),v=[web(v.co)+web(v.normal)+[colors[v.index]] for v in m.vertices],ix=tris))
    print(name,sum(len(a['ix'])//3 for a in raw[name]),"triangles")
exec(compile((root/"tools"/"occlusion.py").read_text(encoding="utf8"),"occlusion.py","exec"))
for n,chunks in raw.items():
    for piece in chunks:
        stamp=uvdata.get((n,piece['label']))
        if not stamp:continue
        for i,t in stamp.items():
            piece['v'][i].extend([round(x,6) for x in t])
        # The web shader moves the same weighted vertices. Keep an editable
        # shape key on the full resolution rig for Blender playback.
        if any(v[2] for v in stamp.values()):
            o=scene.objects[n+'_'+piece['label']]
            o.shape_key_add(name='Basis')
            lidKey=o.shape_key_add(name='Blink')
            for i,t in stamp.items():
                lidKey.data[i].co.z+=t[2]*(2.21 if n in ('Queen','Magus') else 1.41 if n=='Ferrier' else 1.)
            frame=22+len(stamp)%29
            for f,val in [(-2,0),(0,1),(1,.89),(3,0)]:
                lidKey.value=val
                lidKey.keyframe_insert(data_path="value",frame=frame+f)
exec(compile((root/"tools"/"motion.py").read_text(encoding="utf8"),"motion.py","exec"))
exec(compile((root/"tools"/"regent_motion.py").read_text(encoding="utf8"),"regent_motion.py","exec"))
bpy.context.view_layer.update()
(root/".cache"/"kingdom-geometry.json").write_text(json.dumps(raw,separators=(',',':')))
bpy.data.libraries.write(str(root/"tools"/"ForgottenKingdom.blend"),{scene},compress=True)
print(total,"triangles")
