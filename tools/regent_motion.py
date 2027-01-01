"""Attack and flight clips for the chapter cast, sampled by the web rigs.
The impact of the two-handed body turn lies on frame 19, 3/4 of the
1.19 second swing. The wrist leads the fall of the axe head.
"""
strike=[(0,0,0,0),(-.23,-.19,-.057,.11),(-.71,-.38,-.146,.29),
 (-1.036,-.36,-.164,.45),(-1.096,-.21,-.118,.39),(-.804,.474,.066,-.038),
 (.174,1.68,.334,-.79),(.073,.714,.144,-.35),(0,0,0,0)]
# Spreading the veil, opening both hands, then lowering the great sleeves.
invoke=[(0,0,0,0),(-.23,.16,-.14,-.021),(-.56,.368,-.248,-.064),
 (-.76,.481,-.292,-.119),(-.742,.507,-.224,-.075),(-.36,.213,-.114,.08),
 (-.18,.162,.138,.021),(0,0,0,0)]
# Asymmetric recovery and power strokes. Outboard flex uses this clock too.
flight=[(.33,.107,-.082),(.435,.006,.013),(.259,-.124,.111),
 (-.137,-.199,.195),(-.39,-.112,.164),(-.44,.023,.071),(-.294,.086,-.034),
 (-.097,.148,-.153),(.152,.177,-.151)]
royal_tracks={'strike':clip(strike,False),'invoke':clip(invoke,False),'flight':clip(flight)}
(root/'.cache'/'royal-motion.json').write_text(json.dumps(royal_tracks,separators=(',',':')))

def turn(name,joint,axis,angle,frame):
    o=scene.objects[name+"_"+joint]
    o.rotation_euler[axis]=angle
    o.keyframe_insert(data_path="rotation_euler",index=axis,frame=frame)

for i in range(25):
    a,w,b,t=royal_tracks['strike'][i]
    turn('Headsman','armR',0,a,i+51)
    turn('Headsman','blade',0,w,i+51)
    turn('Headsman','chest',0,b,i+51)
    turn('Headsman','chest',2,t,i+51)
    a,b,t,d=royal_tracks['invoke'][i]
    for name in ['Queen','Magus']:
        for sign in [-1,1]:
            turn(name,'arm'+herald(sign),0,a,i+51)
            turn(name,'arm'+herald(sign),1,-b*sign,i+51)
        turn(name,'mantle',2,t,i+51)
        turn(name,'mantle',0,d,i+51)
for i in range(75):
    lift,sweep,heave=royal_tracks['flight'][i%24]
    for s in [-1,1]:
        turn('Dragon','wing'+herald(s),1,-s*lift,i+1)
        turn('Dragon','wing'+herald(s),2,s*sweep,i+1)
    turn('Dragon','jaw',0,.127+.55*max(0,sin(pi*(i-50)/24)) if i>=50 else .127,i+1)
    turn('Dragon','neck',0,.19*heave,i+1)
    o=scene.objects['Dragon']
    o.location.z=heave
    o.keyframe_insert(data_path='location',index=2,frame=i+1)
scene.frame_set(1)
