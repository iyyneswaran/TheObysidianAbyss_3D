"""Author local angles for rigid FK joints. One stride per second at 24fps.
The web runtime retimes the same curves to match each actor's velocity."""
# Hip, knee, foot pitch, counter-swing, pelvis rise. Foot angle is in
# character space and converted to a local ankle rotation on both sides.
walk=[
 (.55,-.16,.21,-.32,.003),
 (.41,-.34,.0,-.23,-.021),
 (.12,-.19,.0,-.04,.004),
 (-.091,-.08,.0,.136,.021),
 (-.324,-.095,-.05,.294,.004),
 (-.391,-.31,-.55,.35,-.018),
 (-.245,-.674,-.73,.218,.006),
 (.036,-.987,-.582,.015,.017),
 (.393,-.84,-.225,-.144,.014),
 (.63,-.419,.08,-.28,.012)]
run=[
 (.85,-.472,.104,-.72,.052),
 (.65,-.798,0,-.57,-.037),
 (.29,-.516,-.121,-.19,.016),
 (-.205,-.485,-.703,.31,.088),
 (-.384,-.85,-1.126,.59,.109),
 (-.247,-1.244,-1.38,.72,.052),
 (.095,-1.68,-1.16,.59,-.037),
 (.58,-1.67,-.678,.19,.016),
 (1.023,-1.229,-.252,-.28,.088),
 (1.075,-.692,.131,-.61,.109)]
# Windup, release and recovery in the casting arm and spine.
cast=[(.19,.49,-.044),(-.17,1.15,.14),(.194,1.52,.224),(.962,.735,.028),(1.514,.238,-.46),(1.421,.129,-.442),(1.262,.216,-.354),(1.012,.295,-.225),(.643,.452,-.148),(.32,.51,-.07),(.19,.49,-.044)]
def sample(seq,t,loop=True):
    n=len(seq)
    x=t*(n if loop else n-1);i=int(x);u=x-i
    def val(j):return seq[j%n] if loop else seq[min(n-1,max(0,j))]
    return [round(b+.5*u*(c-a+u*(2*a-5*b+4*c-d+u*(3*(b-c)+d-a))),6) for a,b,c,d in zip(val(i-1),val(i),val(i+1),val(i+2))]
def clip(seq,loop=True):
    return [sample(seq,i/24,loop) for i in range(25)]
tracks={'walk':clip(walk),'run':clip(run),'cast':clip(cast,False)}
(root/'.cache'/'motion.json').write_text(json.dumps(tracks,separators=(',',':')))
scene.frame_start=1; scene.frame_end=75
for idx,key in enumerate(['walk','run','cast']):
    startframe=1+idx*25
    scene.timeline_markers.new(key,frame=startframe)
    for f in range(25):
        for name in ['Traveller','Watchman','Regent']:
            def pose(joint,x):
                o=scene.objects[name+"_"+joint]
                o.rotation_euler.x=x
                o.keyframe_insert(data_path="rotation_euler",index=0,frame=startframe+f)
            for s in ['L','R']:
                h,k,a,r,dy=tracks[key][(f+(12 if s=='R' else 0))%24] if idx<2 else (.14,-.24,0,.04,0)
                pose("Hip"+s,h);pose("Knee"+s,k);pose("Foot"+s,a-h-k)
                q,e,tw=tracks["cast"][f] if idx==2 else (.151+r,.48+.41*idx,-.066-.14*idx)
                pose("Shoulder"+s,q if s=='R' else -.161+.127*r)
                pose("Elbow"+s,e if s=='R' else 1.142)
                if s=='L':pose("FocusL",-.981-.127*r)
            o=scene.objects[name+"_Mantle"]
            o.rotation_euler.z=tw if idx==2 else r*.18
            o.keyframe_insert(data_path="rotation_euler",index=2,frame=startframe+f)
            o=scene.objects[name];o.location.z=dy
            o.keyframe_insert(data_path="location",index=2,frame=startframe+f)
scene.frame_set(1)
