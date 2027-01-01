"""Sanctuary hats and Kael's wrought hammer. Local origins match Cowl and FocusL."""
def guild_hat(x,y,z,scholar):
    velvet='32436a' if scholar else '583d32'
    trim=edgeSteel if scholar else bronze
    gem=spirit if scholar else light
    def brim(u,v):
        a=tau*u
        r=(.141+.206*v)*(1+.042*sin(3*a))
        h=.086+(.035*cos(a)+.04*sin(2*a+1)+.016*cos(5*a))*v**2
        return (x+r*sin(a),y+h-.014*sin(pi*v)+.034*cos(a)*v,z+r*.884*cos(a))
    fabric_grid(56,6,brim,velvet,True)
    lace(welt,[brim(i/56,1) for i in range(57)],.008)
    lace(trim,[brim(i/56,.972) for i in range(57)],.003)
    def crown(u,t):
        a=tau*u
        r=(.18*(1-t**1.34)+.001)*(1+.049*sin(a*9+t*6)+.05*cos(t*26+.77*sin(3*a)))
        return (x+r*sin(a)+(.12 if scholar else -.17)*t**2,
                y+.087+(.387 if scholar else .321)*t+.019*cos(2*a+t*6)*(1-t)-.104*t**7,
                z+r*.938*cos(a)-.173*t**3)
    fabric_grid(42,16,crown,velvet,True)
    for k in [.068,.118,.214]:
        lace(trim,[crown(i/42,k) for i in range(43)],.0046)
    for j in range(-3,4):
        cx,cy,cz=crown(j/19,.126)
        if not scholar:
            ring(bronze,cx,cy-.026,cz+.009,.016,.025,.003,10)
            ball(gold,cx,cy-.026,cz+.009,.012,.018,.005,8)
        else:
            a=tau*j/7
            tube(edgeSteel,[(x,y+.116,z+.182),(x+.067*sin(a),y+.116+.067*cos(a),z+.196)],[.012,.001],6)
    jewel(gem,x,y+.12,z+.192,.016,.03,.011)

start("Artisans",0,11)
for j,merchant in enumerate(("Mira","Ilyra","Kael")):
    x=(j-1)*1.19
    part(merchant,(x,1,0))
    mask(x,1.154,.016,1,merchant,pupil,dyed)
    if j<2:guild_hat(x,1.154,.016,j==1)

part("Sunforge",(2.39,.65,0))
x=2.39
tube(welt,[(x,.406,0),(x,1.225,0)],[.029,.033],12)
for j in range(16):
    y=.438+j*.034
    binding(bronze if j%5==0 else hideBrown,x,y,0,.03,.03,.006,12)
ball(etch,x,.415,0,.052,.066,.052,12)
def hammer(t,rw,rh):
    return [(x+t,1.147+rh*a,rw*b) for a,b in [(-.69,-1),(.69,-1),(1,-.71),(1,.71),(.69,1),(-.69,1),(-1,.71),(-1,-.71)]]
connect(8,[hammer(a,b,b*1.07) for a,b in [(-.285,.099),(-.263,.121),(-.216,.121),(-.174,.095),(-.098,.091),(-.083,.123),(.083,.123),(.115,.087),(.198,.084),(.268,.025),(.297,.003)]],blueSteel)
for d,r in [(-.251,.126),(-.195,.112),(-.089,.128),(.079,.128),(.139,.09)]:
    connect(8,[hammer(d+a,r+b,(r+b)*1.07) for a,b in [(-.012,-.004),(0,.004),(.012,0)]],bronze)
for s in [-1,1]:
    ring(bronze,x,1.147,s*.126,.079,.079,.011,18)
    for j in range(8):
        a=tau*j/8
        tube(gilt,[(x,1.147,s*.125),(x+.074*sin(a),1.147+.074*cos(a),s*.134)],[.015,.002],6)
    jewel(flame,x,1.147,s*.139,.019,.033,.013)
face_forward("Artisans")
