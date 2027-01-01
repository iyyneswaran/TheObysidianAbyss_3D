"""Lethara masonry kit, metres, authored with Y up and fronts on +Z.
Run inside a clean Blender session with ROOT set to the project directory.
"""
import bpy, math, os, random, struct, json
from mathutils import Vector
from math import pi, cos, sin, sqrt, atan2
from pathlib import Path
root = Path(ROOT)
stage = root/'.cache'
stage.mkdir(exist_ok=True)
scene = bpy.context.scene
scene.name = 'Lethara · The submerged capital'
for o in list(scene.objects):
    if o.get('lethara') or (not bpy.data.filepath and o.name in ('Cube','Light','Camera')):
        bpy.data.objects.remove(o, do_unlink=True)
scene.render.fps=24
tau=pi*2
V=Vector
stone=0
wood=6
iron=7
lit=8
cut=9
basalt=10
slate=12
bronze=14
dark=15
aqua=16
ember=17
pave=18
silk=19
swatches={stone:('Battered granite',(.23,.22,.21)),wood:('Old oak',(.114,.066,.04)),iron:('Wrought iron',(.07,.066,.06)),lit:('Honey glass',(1,.41,.087)),cut:('Carved limestone',(.36,.335,.3)),basalt:('Schist',(.08,.092,.11)),slate:('Slate',(.068,.077,.095)),bronze:('Patinated bronze',(.4,.205,.065)),dark:('Recess',(.009,.01,.013)),aqua:('Sea glass',(.075,.43,.51)),ember:('Coal',(1,.17,.013)),pave:('Flagstone',(.16,.17,.19)),silk:('Oxblood',(.26,.02,.02))}
materials={}
for key,(name,col) in swatches.items():
    mat=bpy.data.materials.get('Lethara / '+name) or bpy.data.materials.new('Lethara / '+name)
    mat.use_nodes=True
    shader=next(n for n in mat.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
    shader.inputs['Base Color'].default_value=(*col,1)
    shader.inputs['Roughness'].default_value=.34 if key in (iron,bronze) else .73
    shader.inputs['Metallic'].default_value=.83 if key in (iron,bronze) else 0
    if key in (aqua,lit,ember):
        shader.inputs['Emission Color'].default_value=(*col,1)
        shader.inputs['Emission Strength'].default_value=1.85
    mat.diffuse_color=(*col,1)
    materials[key]=mat

out=bytearray()
catalog=[]
def begin(name,detail=True):
    global points, polys, kinds, tag, rng, full
    points=[]; polys=[]; kinds=[]
    tag=name; rng=random.Random(992);full=detail
def face(k,p,shade=.5):
    # Mesh face normals and boundaries survive material packing.
    start=len(points)
    for x,y,z in p: points.append((x,-z,y))
    polys.append(tuple(range(start,start+len(p))))
    kinds.append((k,max(1,min(255,round(shade*255)))))
def finish(offset):
    mesh=bpy.data.meshes.new(tag)
    mesh.from_pydata(points,[],polys)
    mesh.validate(verbose=False)
    assert len(mesh.polygons)==len(polys),tag
    keys=list(set(k for k,_ in kinds))
    for k in keys: mesh.materials.append(materials[k])
    for poly,(k,_) in zip(mesh.polygons,kinds): poly.material_index=keys.index(k)
    mesh.update()
    model=bpy.data.objects.new(tag,mesh)
    model['lethara']=True
    model.location=offset
    scene.collection.objects.link(model)
    mesh.calc_loop_triangles()
    verts={};ix=[];buf=bytearray()
    # Flat planes share their normal, allowing the packer to reuse vertices.
    for tri in mesh.loop_triangles:
        k,c=kinds[tri.polygon_index]
        nx,ny,nz=tri.normal
        normal=[max(-127,min(127,round(q*127))) for q in (nx,nz,-ny)]
        if normal==[0,0,0]: continue
        for vi in tri.vertices:
            x,y,z=mesh.vertices[vi].co
            b=struct.pack('<fffbbbbBBBB',x,z,-y,*normal,0,k,c,0,255)
            if b not in verts:
                verts[b]=len(verts);buf.extend(b)
            ix.append(verts[b])
    assert ix and len(ix)%3==0
    catalog.append((tag,len(out),len(verts),len(ix)))
    out.extend(buf);out.extend(struct.pack('<%dI'%len(ix),*ix))
    print(tag,len(ix)//3,'triangles')
def prism(k,path,front,back,c=.5,cap=True):
    # Counterclockwise in the elevation; turn clockwise input around.
    if sum(x*path[(i+1)%len(path)][1]-y*path[(i+1)%len(path)][0] for i,(x,y) in enumerate(path))<0: path=path[::-1]
    a=[(x,y,front) for x,y in path];b=[(x,y,back) for x,y in path]
    face(k,a,c)
    if cap:face(k,b[::-1],c)
    if abs(front-back)<.00001:return
    for i in range(len(a)):
        face(k,[a[i-1],b[i-1],b[i],a[i]],c*.91)
def box(k,x,y,z,w,h,d,c=.5,ch=0):
    a,b=w*.5,h*.5
    p=[(-a,-b),(a,-b),(a,b),(-a,b)] if ch==0 else [(-a+ch,-b),(a-ch,-b),(a,-b+ch),(a,b-ch),(a-ch,b),(-a+ch,b),(-a,b-ch),(-a,-b+ch)]
    prism(k,[(x+u,y+v) for u,v in p],z+d*.5,z-d*.5,c)
def lathe(k,x,y,z,profile,n=10,c=.5,flute=0):
    prev=None
    for h,r in profile:
        ring=[(x+(r+(i%2)*flute)*sin(tau*i/n),y+h,z+(r+(i%2)*flute)*cos(tau*i/n)) for i in range(n)]
        if prev:
            for j in range(n):
                pts=[prev[j-1],prev[j],ring[j],ring[j-1]]
                if pts[0]==pts[1]: pts.pop(0)
                if pts[-1]==pts[-2]: pts.pop(-1)
                face(k,pts,c*(1-.08*(j%2)))
        prev=ring
def pipe(k,path,r,c=.5,n=5,closed=False):
    path=list(map(V,path))
    last=None;first=None
    for i,p in enumerate(path):
        t=(path[(i+1)%len(path) if closed else min(i+1,len(path)-1)]-path[i-1 if closed else max(0,i-1)]).normalized()
        right=t.cross(V((0,0,1) if abs(t.z)<.92 else (1,0,0))).normalized()
        normal=t.cross(right)
        ring=[p+r*(right*cos(tau*j/n)+normal*sin(tau*j/n)) for j in range(n)]
        if not first:first=ring
        if last:
            for j in range(n):face(k,[last[j-1],last[j],ring[j],ring[j-1]],c)
        last=ring
    if closed:
        for j in range(n):face(k,[last[j-1],last[j],first[j],first[j-1]],c)
def bar(k,x1,y1,x2,y2,z,width,depth,c=.5):
    dx,dy=x2-x1,y2-y1
    scale=width*.5/math.hypot(dx,dy)
    a,b=-dy*scale,dx*scale
    prism(k,[(x1-a,y1-b),(x2-a,y2-b),(x2+a,y2+b),(x1+a,y1+b)],z+depth*.5,z-depth*.5,c)
def circle(k,x,y,z,r,w,c=.5,n=18):
    pipe(k,[(x+r*sin(tau*i/n),y+r*cos(tau*i/n),z) for i in range(n)],w,c,4,True)
def arc(x,y,r,h,m=9):
    # Two circular arcs meet in a cusp.
    rc=(h*h+r*r)/(2*r)
    end=math.atan2(h,rc-r)
    half=[(rc*cos(end*i/m)+r-rc,rc*sin(end*i/m)) for i in range(m+1)]
    return [(x-a,y+b) for a,b in half]+[(x+a,y+b) for a,b in half[-2::-1]]
def arch(x,y,z,r,h,w,d,k=cut,N=9,c=.56,seams=False):
    inner=arc(x,y,r,h,N)
    outer=arc(x,y,r+w,h+1.175*w,N)
    for j in range(2*N):
        a,b=inner[j:j+2];e,f=outer[j:j+2]
        if seams:
            b=tuple(q*.974+p*.026 for p,q in zip(a,b));f=tuple(q*.974+p*.026 for p,q in zip(e,f))
            shade=c*rng.uniform(.73,1.19)
        else:shade=c
        if seams:prism(k,[a,b,f,e],z+d/2,z-d/2,shade)
        else:
            for t in [-1,1]:
                p=[(u,v,z+t*d/2) for u,v in (a,b,f,e)]
                face(k,p if t>0 else p[::-1],c)
            for p,q in ((a,b),(f,e)):face(k,[(p[0],p[1],z+d/2),(p[0],p[1],z-d/2),(q[0],q[1],z-d/2),(q[0],q[1],z+d/2)],c*.81)
def finial(x,y,z,r,h,k=cut):
    lathe(k,x,y,z,[(0,r),(.07*h,r),(.09*h,.72*r),(.19*h,.67*r),(.22*h,r),(.25*h,.77*r),(.81*h,.17*r),(.86*h,.39*r),(.92*h,.16*r),(h,0)],6 if full else 4)
def lights(x,y,z,r,h,glazing=lit,surround=cut):
    rise=1.42*r
    edge=y+h-rise
    outline=[(x-r,y)]+arc(x,edge,r,rise,6 if full else 3)+[(x+r,y)]
    # Recess and leaded pane behind the stone tracery.
    prism(glazing,outline,z,z,.54,False)
    rail=.13*r
    for s in [-1,1]:
        box(surround,x+s*(r+rail),.5*(y+edge),z+.055,rail*2,edge-y,.21,.5)
    arch(x,edge,z+.057,r,rise,2*rail,.22,surround,6 if full else 3)
    box(surround,x,y-.057,z+.11,2.84*r,.143,.35,.56)
    if full:
        box(iron,x,(edge+y)*.5,z+.082,.068*r,edge-y,.084)
        for t in [.33,.65]:box(iron,x,y+(edge-y)*t,z+.055,r*2,.04,.056)
        for s in [-1,1]:
            path=arc(x+s*r*.493,edge-.22*r,.464*r,.78*r,4)
            pipe(surround,[(a,b,z+.115) for a,b in path],r*.063,.6,4)
        circle(surround,x,edge+.712*r,z+.111,r*.261,r*.064,.62,10)
def rose(x,y,z,r,n=12):
    circle(cut,x,y,z,r,.076*r,.65,48)
    circle(bronze,x,y,z+.09,r*.92,.026*r,.63,48)
    circle(cut,x,y,z+.082,r*.35,.042*r,.64,32)
    circle(bronze,x,y,z+.13,r*.27,.038*r,.71,32)
    for i in range(n):
        a=tau*i/n
        dx,dy=sin(a),cos(a)
        def radial(p,q):return (x+r*(p*dx+q*dy),y+r*(p*dy-q*dx),z+.06)
        path=[radial(.35+.48*sin(pi*t/12),.118*sin(tau*t/12)) for t in range(12)]
        pipe(cut,path,.024*r,.71,4,True)
        if full:
            circle(bronze,x+dx*r*.828,y+dy*r*.828,z+.15,.075*r,.021*r,.8,10)
            pipe(bronze,[radial(.05,0),radial(.23,0)],.019*r,.71,4)
        if r>2:
            a2=a+tau/n
            face(aqua if i%3 else lit,[(x,y,z-.12),(x+r*.91*sin(a2),y+r*.91*cos(a2),z-.12),(x+r*.91*dx,y+r*.91*dy,z-.12)],.16)
def pier(x,z,h,r):
    lathe(cut,x,0,z,[(0,r),(.23,r),(.32,r*.88),(.71,r*.84),(.77,r*.92),(.91,r*.79),(h-.93,r*.7),(h-.75,r*.91),(h-.47,r),(h-.32,r*.91),(h-.24,r*1.06),(h,r*1.06),(h,0)],12 if full else 8,.46)
    if full:
        for j in range(8):
            a=j*tau/8
            lathe(cut,x+sin(a)*r*.692,0,z+cos(a)*r*.692,[(.73,.19*r),(1.02,.16*r),(h-1.46,.133*r),(h-1.11,.22*r),(h-.94,.153*r)],6,rng.uniform(.44,.65))
            if j%2==0:
                ux=sin(a)*r;uz=cos(a)*r
                pipe(bronze,[(x+ux*m,h-b,z+uz*m) for b,m in [(1.38,.78),(1.24,.92),(.93,1.09),(.74,1.02),(.64,.91)]],.056,.66,5)
        for b in [1.04,h-1.45,h-1.3]:
            lathe(bronze,x,b,z,[(-.045,.854*r),(0,.923*r),(.043,.849*r)],12,.55)
def habitation(ruin):
    # Heavy masonry plinth, jettied storeys, attic truss and a broken slate slope.
    box(stone,0,1.575,0,5.96,3.15,6.1,.47)
    box(stone,0,4.55,0,6.16,2.94,6.24,.61)
    prism(stone,[(-3.08,5.95),(0,9.52),(3.08,5.95)],3.126,-3.126,.61)
    for s in [-1,1]:
        for v in [-1,1]:
            box(cut,s*2.84,1.57,v*2.96,.43,3.14,.39,.34)
            box(wood,s*3.06,4.57,3.09*v,.232,3.09,.242)
        for h in [3.04,5.97]:
            box(wood,0,h,3.166*s,6.47,.21,.216)
            box(wood,3.16*s,h,0,.21,.21,6.45)
        for i in range(14 if full else 1):
            count=14 if full else 1
            q=i/count
            if ruin and s==1 and .34<q<.66:continue
            h=5.69+4.0*q
            x=s*3.43*(1-q)
            v=3.43*(1/count+.009)
            bottom=-3.57
            top=3.58-(rng.uniform(.83,2.26) if ruin and s==1 and q<.72 else 0)
            bar(slate,x,h,x-s*v,h+v*1.162,(top+bottom)/2,.14,top-bottom,rng.uniform(.37,.65))
        if full:
            for j in range(-4,5):
                bar(wood,0,9.47,3.51*s,5.41,j*.86,.176,.18)
            for j in range(-3,4):
                box(wood,s*3.094,2.878,j*.95,.62,.213,.24,.42)
            for j in range(-3,4):
                if j in [-2,2]:continue
                box(wood,s*3.146,4.5,j*.897,.163,2.9,.154)
            for j in [-1,1]:
                for k in range(2):
                    # Front and side windows face the street. Rotate their vertices in Blender space.
                    start=len(points)
                    lights(1.718*j,.815+3.05*k,3.055+.077*k,.462,1.796,lit if (k==1 or j==s) else dark)
                    for i in range(start,len(points)):
                        x,z,y=points[i]
                        points[i]=(-s*z,s*x,y)
        bar(wood,0,9.71,s*3.468,5.656,3.57,.227,.213)
        bar(wood,0,6.27,s*2.68,7.11,3.214,.148,.163)
        bar(wood,s*.68,3.24,s*2.99,5.84,3.189,.155,.161)
        lights(s*1.813,3.8,3.28,.49,1.88,lit if s>0 or not ruin else dark,wood)
        lights(s*1.937,.927,3.08,.418,1.62,dark)
    box(wood,0,6.21,3.195,.208,6.29,.17)
    box(wood,0,7.23,3.218,3.89,.15,.144)
    box(wood,0,9.73,0,.21,.193,7.51)
    box(stone,-1.93,7.3,-1.68,.814,5.31,.83,.44)
    box(cut,-1.93,9.89,-1.68,1.044,.32,1.04,.49)
    if not ruin:lights(0,7.38,3.35,.365,1.355,lit)
    # Recessed oak gate and braced canopy.
    lights(0,.12,3.084,.898,2.86,dark)
    for i in range(9):
        x=(i-4)*.19;h=2.71-.83*(abs(x)/.89)**1.4
        box(wood,x,h/2,3.183,.181,h,.14,rng.uniform(.33,.63))
    for y in [.416,1.47]:box(iron,0,y,3.301,1.69,.089,.064)
    if full:
        circle(bronze,.41,1.21,3.361,.131,.026,.75,10)
        for s in [-1,1]:
            bar(wood,s*1.13,2.965,s*1.27,3.42,3.37,.17,.626)
        box(slate,0,3.269,3.351,3.27,.155,.863)
        for s in [-1,1]:
            box(wood,s*.93,4.54,3.224,.17,2.92,.19)
            for y in [1.96,5.17]:
                for j in [-1,1]:
                    box(wood,s*1.81+j*.676,y-.525,3.33,.265,1.29,.07,.49)
    box(cut,0,.089,3.414,2.66,.178,.522,.49,.046)
def portal():
    for s in [-1,1]:
        pier(s*7,0,7.6,1.3)
        finial(s*7.,9.11,0,.71,5.75)
        finial(s*7.,8.65,1,.293,2.56)
        box(stone,s*7,8.38,0,2.02,1.74,2.17,.42)
        for x in [5.71,8.33]:
            finial(s*x,7.5,0,.391,3.47)
        if full:
            for i in range(6):
                f=i/6
                xx=s*(6.94-f*5.35)
                # Slender lancets under the angled gable cornice.
                yy=10.03+f*8.07
                finial(xx,yy-.83,.12,.206,1.72)
            for v in [-1,1]:
                for j in range(3):
                    pipe(bronze,[(x,y,1.28*v) for x,y in arc(s*(6.23+.784*j),8.53,.35,.618,6)],.052,.58,4)
    arch(0,7.6,0,6.12,8.12,1.78,1.86,stone,17,.44,True)
    for v in [-1,1]:
        for rad,w,k in [(6.08,.171,cut),(6.412,.08,bronze),(7.142,.22,cut),(7.788,.19,cut)]:
            pts=[(x,y,v*.996) for x,y in arc(0,7.6,rad,8.12+(rad-6.12)*1.175,18)]
            pipe(k,pts,w,.61,6 if full else 4)
        if full:
            for x,y in arc(0,7.6,6.826,8.95,17)[1:-1]:
                circle(bronze,x,y,v*.978,.202,.043,.57,8)
    finial(0,17.71,0,.543,3.688,bronze)
def belfry():
    # Crown rises on an octagonal drum with recessed panes on all eight sides.
    lathe(stone,0,0,0,[(-4,4.23),(.32,4.14),(1.27,3.8),(10,3.8),(10.54,4.24),(11.13,4.24),(11.83,3.88),(17.78,3.88),(18.44,4.39),(18.71,4.3),(19.36,3.51)],16,.44)
    lathe(slate,0,0,0,[(19.32,4.16),(20.06,3.43),(26,.938),(30,.118)],16,.43)
    lathe(bronze,0,0,0,[(26.1,1.04),(26.39,1.02),(26.51,.84),(30.93,.054),(31.63,0)],12,.73)
    for i in range(8):
        a=i*pi/4
        x,z=3.88*sin(a),3.88*cos(a)
        lathe(cut,x,0,z,[(-2,.61),(14,.47),(18,.54),(19,.51)],6,.46)
        finial(x,19,z,.665,5.03,slate)
        start=len(points)
        if full: lights(0,12.14,3.875,.68,5.31,lit if i%3==1 else dark)
        else:prism(lit if i%3==1 else dark,[(-.47,12.5),(-.47,16.25),(0,17.3),(.47,16.25),(.47,12.5)],3.989,3.989,.21,False)
        if full:lights(0,6,3.788,.349,2.54,dark)
        for j in range(start,len(points)):
            u,v,h=points[j]
            points[j]=(u*cos(a+pi/8)-v*sin(a+pi/8),u*sin(a+pi/8)+v*cos(a+pi/8),h)
def cathedral():
    # A rose gable and two vaulted aisles, the terminus of the dragon court.
    prism(stone,[(-10,-4),(-10,17),(0,27),(10,17),(10,-4)],0,-5,.43)
    rose(0,15,.4,5.58)
    arch(0,4,.084,3.04,4.37,.65,1.29,cut,13,.58,True)
    for s in [-1,1]:
        pier(3.42*s,0,4.01,.673)
        bar(cut,0,27.51,s*10.51,17.08,0,.761,1.38)
        for i in range(4):
            lights(s*(4.98+i*1.245),1.06,.072,.392,6.64,lit if i%2 else dark)
        for x in (7.22,9.71):
            pier(s*x,.258,18.25,1.15)
            finial(s*x,18.14,.191,1.13,7+(x<9)*2.56)
        arch(s*11.97,5.46,-.5,2.41,4.97,.731,1.77)
        arch(s*11.97,10.6,-.5,2.41,4.97,.731,1.77)
    finial(0,27.63,0,.74,4.52)
    for x in [-1.43,0,1.43]:lights(x,.04,.09,.646,6.53-abs(x),dark,wood)
def pavement():
    # Course endpoints meet each four metre boundary. Short alternating
    # key stones prevent continuous grooves across multiple courses.
    for row in range(6):
        bottom=row*4/6-2;top=bottom+4/6
        ends=[-2]+[-2+(i-(row%2)*.44)*.8+rng.uniform(-.139,.139) for i in range(1,5+row%2)]+[2]
        for start,end in zip(ends,ends[1:]):
            x=.5*(start+end);z=.5*(top+bottom)
            a=.5*(end-start)-.008;b=.5*(top-bottom)-.009
            q=[rng.uniform(.014,.127) for _ in range(4)]
            h=rng.uniform(.001,.016); shade=rng.uniform(.28,.68)
            ring=[(-a+q[0],-b),(-a,-b+q[0]),(-a,b-q[1]),(-a+q[1],b),(a-q[2],b),(a,b-q[2]),(a,-b+q[3]),(a-q[3],-b)]
            edge=[(x+u,-.036,z+v) for u,v in ring]
            up=[(x+u*rng.uniform(.88,.966),h+rng.uniform(-.004,.004),z+v*rng.uniform(.865,.977)) for u,v in ring]
            face(pave,up,shade)
            for i in range(8): face(pave,[up[i-1],edge[i-1],edge[i],up[i]],shade*.692)
def aqueduct():
    pier(-5.,0,10.58,1.23)
    arch(0,10.58,0,4.21,5.52,1.14,2.,stone,6)
    for s in [-1,1]:
        bar(stone,s*4.65,10.44,s*4.65,17.44,0,1,1.97)
        prism(stone,[(s*4.39,11.5),(s*4.39,17.32),(s*.06,17.32),(s*2.9,14.8)],.88,-.88,.45)
    box(cut,0,17.48,0,10,.77,2.28,.55)
def lamp():
    lathe(cut,0,0,0,[(0,.56),(.1,.58),(.18,.441),(.26,.421),(.304,.48),(.39,.34),(.49,.29),(.784,.222),(.87,.312),(.997,.361),(1.068,.254)],12,.447)
    lathe(bronze,0,0,0,[(1.022,.284),(1.08,.411),(1.15,.385),(1.36,.628),(1.46,.681),(1.5,.631),(1.465,.515)],16,.61)
    lathe(ember,0,0,0,[(1.42,.581),(1.54,.27),(1.56,0)],12,.55)
    for j in range(8):
        a=j*tau/8;dx=sin(a);dz=cos(a)
        pipe(iron,[(dx*r,h,dz*r) for r,h in [(.296,.63),(.43,1.136),(.66,1.382),(.704,1.617),(.537,1.846)]],.035,.48,4)
        if full:
            lathe(bronze,dx*.54,1.79,dz*.54,[(0,.058),(.087,.086),(.232,0)],5,.71)
            pipe(bronze,[(dx*r,h,dz*r) for r,h in [(.386,.258),(.351,.47),(.365,.686),(.425,.851),(.312,.941)]],.027,.65,4)
def ridge():
    # A distant watch spire with quatrefoil turrets and metal roof.
    lathe(stone,0,0,0,[(-3,3.5),(13,3.34),(13.49,3.839),(15,3.839),(16,3.16)],8,.42)
    lathe(slate,0,0,0,[(15.34,3.96),(16.58,3.02),(26,.03)],8,.44)
    for i in range(4):
        a=i*tau/4
        x=sin(a)*3.63; z=cos(a)*3.63
        lathe(cut,x,11,z,[(0,.567),(5,.561),(8.42,0)],4,.5)
        if i%2==0:
            for off in [-1.,0.,1.]:
                u=-sin(a)*3.42+cos(a)*off;v=cos(a)*3.42+sin(a)*off
                box(lit,u,11.1,v,.27,1.67,.161,.39)
for fine in [True,False]:
    suffix='' if fine else 'Far'
    for j,(name,fn) in enumerate([('GabledHall',lambda:habitation(False)),('BurntHall',lambda:habitation(True)),('BellTower',belfry),('Cathedral',cathedral),('Tribunal',portal),('Pier',lambda:pier(0,0,7.4,1.14)),('Brazier',lamp)]):
        begin(name+suffix,fine);fn();finish(((j-3)*25,0 if fine else 29,0))
begin('Rib')
arch(0,0,0,2.212,3.33,.764,1.031,stone,10,.49,True)
for s in [-1,1]:
    for r in [2.152,2.58,2.938]:
        pipe(bronze if r==2.58 else cut,[(x,y,s*.544) for x,y in arc(0,0,r,3.33+1.17*(r-2.21),12)],.079,.6,5)
    for i in range(4):
        finial(s*(1.15+i*.472),4.17-i*.63,0,.16,.863)
finish((0,-14,0))
begin('Paving');pavement();finish((-10,-14,0))
begin('Aqueduct',False);aqueduct();finish((-24,-14,0))
begin('Spire',False);ridge();finish((17,-14,0))
begin('Tracery');rose(0,0,0,4.74);finish((-43,-14,6))
scene['units']='metres'
scene['instructions']='South row: reusable details. Centre: playable modules. North: simplified meshes.'
(stage/'belfry.bin').write_bytes(out)
(stage/'belfry.json').write_text(json.dumps(catalog))
bpy.context.view_layer.update()
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(root/'tools'/'Lethara.blend'),copy=True)
print('Architecture ready',len(catalog),len(out))
