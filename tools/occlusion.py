"""Blender offline vertex occlusion for the web export.
Build one BVH per costume in the bind pose, including the layers over
each joint. Keep moving limbs from darkening each other across a pose
by using short rays. Thin, double-sided cloth samples both hemispheres.
"""
from mathutils.bvhtree import BVHTree

def bake_contact(name,parts):
    radius=.17 if name in ["Headsman","Queen","Magus"] else .47 if name=="Dragon" else .075
    offsets={}
    positions=[]
    triangles=[]
    for p in parts:
        offset=Vector(p['p'])+offsets.get(p['parent'],Vector((0,0,0)))
        offsets[p['label']]=offset
        start=len(positions)
        positions.extend(Vector(v[:3])+offset for v in p['v'])
        ind=p['ix']
        triangles.extend((start+a,start+b,start+c) for a,b,c in zip(ind[::3],ind[1::3],ind[2::3]))
    tree=BVHTree.FromPolygons(positions,triangles,all_triangles=True)
    # One deterministic, low-discrepancy sphere, oriented to each surface.
    directions=[]
    for i in range(16):
        z=(2*i+1)/32
        r=math.sqrt(1-z*z)
        a=i*2.39996323
        directions.append(Vector((r*math.cos(a),r*math.sin(a),z)))
    start=0
    for p in parts:
        for i,v in enumerate(p['v']):
            n=Vector(v[3:6])
            origin=positions[start+i]
            total=0
            for ray in directions:
                d=ray if ray.dot(n)>0 else -ray
                h=tree.ray_cast(origin+d*.0016,d,radius)[3]
                if h!=None:total+=1-h/radius
            v.append(round(max(.14,1-total*.057),4))
        start+=len(p['v'])

for name,parts in raw.items():bake_contact(name,parts)
