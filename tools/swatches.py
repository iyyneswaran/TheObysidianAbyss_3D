"""Material preview for the editable blend. The runtime uses the same
four-panel image and values in its triplanar shader in src/foundry.ts.
"""
atlas=bpy.data.images.load(str(root/'public'/'assets'/'descent'/'foundry.jpg'))
atlas.pack()
portraits=bpy.data.images.load(str(root/'tools'/'visages.png'))
animal=bpy.data.images.load(str(root/'tools'/'wyrm.png'))
patrons=bpy.data.images.load(str(root/'tools'/'allies.png'))
for source in (portraits,animal,patrons):source.pack()
def outfit(m,bs,c,col):
    if c.endswith('!'):return
    metal=bs.inputs["Metallic"].default_value>.4
    leather=c in [hideBrown,welt,"36292a","644132",hide,scales,wing]
    panel=(1,0) if c==etch else (1,1) if leather else (0,1) if metal else (0,0)
    scale=2.61 if c==etch else 1.17 if metal else 2.45
    nodes=m.node_tree.nodes
    link=m.node_tree.links.new
    def unit(kind,x,y=0):
        o=nodes.new(kind)
        o.location=(x,y)
        return o
    if c in [skin,allies,iris,*tresses]:
        tex=unit("ShaderNodeTexImage",-660)
        tex.image=portraits if c==skin else patrons if c==allies else animal
        source=tex.outputs[0]
        if c in tresses:
            tint=unit("ShaderNodeVectorMath",-354)
            tint.operation="MULTIPLY"
            tint.inputs[1].default_value=tuple(x*3.6 for x in col[:3])
            link(source,tint.inputs[0])
            source=tint.outputs[0]
        link(source,bs.inputs["Base Color"])
        if c==iris:
            link(source,bs.inputs["Emission Color"])
            bs.inputs["Emission Strength"].default_value=.82
        bs.inputs["Roughness"].default_value=.21 if c==iris else .54
        return
    coord=unit("ShaderNodeTexCoord",-1380)
    sep=unit("ShaderNodeSeparateXYZ",-1180)
    link(coord.outputs["Object"],sep.inputs[0])
    combine=unit("ShaderNodeCombineXYZ",-545)
    for i in range(2):
        blend=unit("ShaderNodeMath",-973,-220*i)
        blend.operation="MULTIPLY_ADD"
        blend.inputs[1].default_value=.49 if not i else .17
        link(sep.outputs["Y"],blend.inputs[0])
        link(sep.outputs["X" if not i else "Z"],blend.inputs[2])
        repeat=unit("ShaderNodeMath",-761,-220*i)
        repeat.operation="PINGPONG"
        repeat.inputs[1].default_value=1/scale
        link(blend.outputs[0],repeat.inputs[0])
        link(repeat.outputs[0],combine.inputs[i])
    tile=unit("ShaderNodeVectorMath",-321)
    tile.operation="MULTIPLY_ADD"
    tile.inputs[1].default_value=(.488*scale,.488*scale,0)
    tile.inputs[2].default_value=(.006+panel[0]*.5,.006+panel[1]*.5,0)
    link(combine.outputs[0],tile.inputs[0])
    tex=unit("ShaderNodeTexImage",-106)
    tex.image=animal if c in (hide,scales,wing) else atlas
    if c in (hide,scales,wing):
        tile.inputs[2].default_value=(.506 if c==wing else .006,.506,0)
        tile.inputs[1].default_value=(.488*scale,.488*scale,0)
    link(tile.outputs[0],tex.inputs[0])
    pigment=unit("ShaderNodeVectorMath",222)
    pigment.operation="MULTIPLY_ADD"
    pigment.inputs[1].default_value=(1.2,.96,.71) if c==etch else tuple(x*4 for x in col[:3])
    pigment.inputs[2].default_value=tuple(x*.34 for x in col[:3])
    link(tex.outputs[0],pigment.inputs[0])
    link(pigment.outputs[0],bs.inputs["Base Color"])
    bump=unit("ShaderNodeBump",220,-283)
    bump.inputs["Strength"].default_value=.31
    bump.inputs["Distance"].default_value=.005
    link(tex.outputs[0],bump.inputs["Height"])
    link(bump.outputs[0],bs.inputs["Normal"])
    bs.location=(480,12)
    next(n for n in nodes if n.type=="OUTPUT_MATERIAL").location=(862,12)
