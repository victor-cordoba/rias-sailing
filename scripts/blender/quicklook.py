"""Produce a static boat USDZ for iPad, without the studio or UI.
Run with ordinary Python. Blender only reads the evaluated geometry; it
can use a different Python ABI from the OpenUSD wheel.
"""
from pathlib import Path
import subprocess
import sys
import tempfile

import numpy as np


def snapshot(folder):
    import bpy
    from mathutils import Matrix
    # Convert to right-handed Y up and rest the lead bulb on the AR plane.
    draft = bpy.context.scene['calado']
    turn = Matrix.Translation((0,draft,0)) @ Matrix.Rotation(-np.pi/2,4,'X')
    dg = bpy.context.evaluated_depsgraph_get()
    pieces = {}
    for o in bpy.context.scene.objects:
        if o.type not in ('MESH','FONT') or o.hide_render or o.name=='Suelo':
            continue
        ob = o.evaluated_get(dg)
        mesh = ob.to_mesh()
        try:
            mesh.calc_loop_triangles()
            matrix = turn @ ob.matrix_world
            normal = matrix.to_3x3().inverted().transposed()
            pos = np.array([matrix @ v.co for v in mesh.vertices], dtype='f')
            norm = np.array([(normal @ v.vector).normalized() for v in mesh.corner_normals], dtype='f')
            uv = mesh.uv_layers.active
            paint = mesh.color_attributes.get('Pintura')
            tint = np.array([c.color[:3] for c in paint.data]) if paint else None
            for slot, obj_slot in enumerate(ob.material_slots):
                m = obj_slot.material
                tris = [t for t in mesh.loop_triangles if t.material_index==slot]
                if not tris:
                    continue
                v = np.array([t.vertices[:] for t in tris])
                loop = np.array([t.loops[:] for t in tris])
                if matrix.determinant()<0:
                    v, loop = v[:,::-1], loop[:,::-1]
                # Collapse only the visible approximation, never the editable source.
                p = m.node_tree.nodes.get('Principled BSDF')
                c = np.asarray(p.inputs['Base Color'].default_value[:3])
                values = tint[v].mean(axis=1) if tint is not None and p.inputs['Base Color'].is_linked else np.tile(c,(len(v),1))
                tag = 'Acero' if p.inputs['Metallic'].default_value>.4 else 'Pintura'
                if o.name.startswith('Catavientos'):
                    tag = 'Catavientos'
                if m.name.startswith('Metacrilato'):
                    tag = 'Cristal'
                if o.name=='Cat 16 · Trampolín' or m.name.startswith('Tablas ·'):
                    tag = 'Red' if o.name=='Cat 16 · Trampolín' else 'Tablas'
                    values = np.array([q.uv[:] for q in uv.data])[loop]
                    photo = next(n.image for n in m.node_tree.nodes if n.type=='TEX_IMAGE')
                    # Keep transparency between the yarns, or remap the
                    # linear red channel of the oak to the varnished tone.
                    if tag == 'Red':
                        ops = ['-channel', 'R', '-evaluate', 'multiply', '.28',
                               '-channel', 'G', '-evaluate', 'multiply', '.35',
                               '-channel', 'B', '-evaluate', 'multiply', '.39', '+channel']
                    else:
                        ops = ['-channel', 'R', '-separate', '+channel',
                               '+level-colors', '#472f1d,#e0b689']
                    subprocess.run(['convert','-',*ops,'-depth','8',str(folder/(tag+'.png'))],
                                   input=photo.packed_file.data,check=True)
                if o.name in ('Mayor','Foque') or o.name.startswith('Bañera ·'):
                    tag = 'Suelo' if o.name.startswith('Bañera') else o.name
                    values = np.asarray([q.uv[:] for q in uv.data])[loop]
                    for n in m.node_tree.nodes:
                        if n.type != 'TEX_IMAGE':
                            continue
                        name = n.image.name
                        is_color = n.image.colorspace_settings.name=='sRGB'
                        usage = n.outputs[0].links[0].to_node.type
                        if usage=='BSDF_TRANSLUCENT':
                            continue
                        suffix = '' if is_color else '-normal' if usage=='NORMAL_MAP' or 'normal' in name else '-rough'
                        target = folder/(tag+suffix+'.png')
                        # UsdPreviewSurface has a single UV set here. Tile
                        # only the green channel of the weave at its real
                        # 4 by 8 scale. Keep sail normals in linear RGB.
                        ops = ['-alpha','off']
                        if tag!='Suelo' and suffix=='-rough':
                            ops += ['-channel','G','-separate','+channel','-write','mpr:weave',
                                    '+delete','-size','1024x2048','tile:mpr:weave']
                        subprocess.run(['convert','-',*ops,'-depth','8',str(target)],
                                       input=n.image.packed_file.data,check=True)
                pieces.setdefault(tag,[]).append((pos[v],norm[loop],values))
        finally:
            ob.to_mesh_clear()
    (folder/'boat.txt').write_text(bpy.context.scene['modelo'])
    for tag, chunks in pieces.items():
        x,n,v = [np.concatenate(a) for a in zip(*chunks)]
        np.savez(folder/(tag+'.npz'),p=x,n=n,v=v)


def package(folder, dest):
    from pxr import Usd, UsdGeom, UsdShade, Sdf, Gf, Vt, UsdUtils
    kind = (folder/'boat.txt').read_text()
    name = kind.upper()
    path = folder/(name+'.usdc')
    stage = Usd.Stage.CreateNew(str(path))
    root = UsdGeom.Xform.Define(stage,'/'+name)
    stage.SetDefaultPrim(root.GetPrim())
    UsdGeom.SetStageUpAxis(stage,UsdGeom.Tokens.y)
    UsdGeom.SetStageMetersPerUnit(stage,1.0)
    typ = Sdf.ValueTypeNames
    for f in sorted(folder.glob('*.npz')):
        data = np.load(f)
        tag = f.stem
        base = '/'+name+'/'+tag
        m = UsdGeom.Mesh.Define(stage,base)
        p,n,st = data['p'],data['n'],data['v']
        if st.ndim==2:
            # A tiny palette texture avoids one material per screw colour.
            # Use a constant UV inside each triangle, centred on the swatch.
            colors = np.where(st<=.0031308,12.92*st,1.055*np.maximum(st,0)**(1/2.4)-.055)
            colors, ids = np.unique(np.round(np.clip(colors,0,1)*255).astype('u1'),axis=0,return_inverse=True)
            size = 2**int(np.ceil(np.log2(np.sqrt(len(colors)))))
            palette = np.zeros((size*size,3),dtype='u1')
            palette[:len(colors)] = colors
            subprocess.run(['convert','-size',f'{size}x{size}','-depth','8','rgb:-',
                            '-scale','800%',str(folder/(tag+'.png'))],input=palette.tobytes(),check=True)
            st = np.stack([(ids%size+.5)/size,1-(ids//size+.5)/size],axis=-1)
            st = np.repeat(st.reshape(-1,1,2),3,axis=1)
        # Unify face-corner UVs/normals and index once, even across instances.
        corners = np.concatenate([p,n,st],axis=2).astype('f').reshape(-1,8)
        assert np.isfinite(corners).all()
        points, idx = np.unique(corners,axis=0,return_inverse=True)
        xyz = Vt.Vec3fArray.FromNumpy(np.ascontiguousarray(points[:,:3]))
        m.CreatePointsAttr(xyz)
        m.CreateExtentAttr(UsdGeom.PointBased.ComputeExtent(xyz))
        m.CreateFaceVertexIndicesAttr(Vt.IntArray.FromNumpy(idx.ravel().astype('i4')))
        m.CreateFaceVertexCountsAttr(Vt.IntArray.FromNumpy(np.full(len(p),3,dtype='i4')))
        m.CreateSubdivisionSchemeAttr('none')
        m.CreateDoubleSidedAttr(tag in ('Mayor','Foque','Red','Catavientos'))
        m.CreateNormalsAttr(Vt.Vec3fArray.FromNumpy(np.ascontiguousarray(points[:,3:6])))
        m.SetNormalsInterpolation('vertex')
        uv = UsdGeom.PrimvarsAPI(m).CreatePrimvar('st',typ.TexCoord2fArray,'vertex')
        uv.Set(Vt.Vec2fArray.FromNumpy(np.ascontiguousarray(points[:,6:])))
        mat = UsdShade.Material.Define(stage,base+'/Material')
        shader = UsdShade.Shader.Define(stage,base+'/Material/PBR')
        shader.CreateIdAttr('UsdPreviewSurface')
        shader.CreateInput('metallic',typ.Float).Set(.84 if tag=='Acero' else .03)
        gloss = {'Catavientos':.84,'Tablas':.58,'Red':.62,'Acero':.24,'Cristal':.12,'Foque':.85,'Mayor':.85}
        shader.CreateInput('roughness',typ.Float).Set(gloss.get(tag,.34))
        uvread = UsdShade.Shader.Define(stage,base+'/Material/UV')
        uvread.CreateIdAttr('UsdPrimvarReader_float2')
        uvread.CreateInput('varname',typ.String).Set('st')
        source = uvread.CreateOutput('result',typ.Float2)
        for channel, suffix, value_type, output in [('diffuseColor','',typ.Color3f,'rgb'),('roughness','-rough',typ.Float,'r'),('normal','-normal',typ.Normal3f,'rgb')]:
            texfile = tag+suffix+'.png'
            if not (folder/texfile).exists():
                continue
            tex = UsdShade.Shader.Define(stage,base+'/Material/'+channel)
            tex.CreateIdAttr('UsdUVTexture')
            tex.CreateInput('file',typ.Asset).Set(Sdf.AssetPath('./'+texfile))
            tex.CreateInput('st',typ.Float2).ConnectToSource(source)
            tex.CreateInput('sourceColorSpace',typ.Token).Set('sRGB' if not suffix else 'raw')
            if tag in ('Red','Tablas'):
                for axis in ('wrapS','wrapT'):
                    tex.CreateInput(axis,typ.Token).Set('repeat')
                if tag=='Red' and channel=='diffuseColor':
                    shader.CreateInput('opacity',typ.Float).ConnectToSource(tex.CreateOutput('a',typ.Float))
                    shader.CreateInput('opacityThreshold',typ.Float).Set(.46)
            if channel=='normal':
                tex.CreateInput('scale',typ.Float4).Set(Gf.Vec4f(2,2,2,1))
                tex.CreateInput('bias',typ.Float4).Set(Gf.Vec4f(-1,-1,-1,0))
            shader.CreateInput(channel,value_type).ConnectToSource(tex.CreateOutput(output,typ.Float3 if output=='rgb' else typ.Float))
        mat.CreateSurfaceOutput().ConnectToSource(shader.CreateOutput('surface',typ.Token))
        UsdShade.MaterialBindingAPI.Apply(m.GetPrim()).Bind(mat)
        print(tag,len(p),'triángulos',flush=True)
    stage.GetRootLayer().Save()
    assert UsdUtils.CreateNewUsdzPackage(Sdf.AssetPath(str(path)),str(dest))
    scene = Usd.Stage.Open(str(dest))
    assert scene and scene.GetDefaultPrim()
    assert not UsdUtils.ComputeAllDependencies(Sdf.AssetPath(str(dest)))[2]
    expected = ['Pintura','Mayor','Catavientos']
    if kind!='ilca':
        expected.append('Foque')
    if kind=='j80':
        expected.extend(['Suelo','Acero','Cristal'])
    if kind=='cat16':
        expected.append('Red')
    if kind=='oceanis':
        expected.append('Tablas')
    assert all(scene.GetPrimAtPath('/'+name+'/'+part) for part in expected)
    box = UsdGeom.BBoxCache(Usd.TimeCode.Default(),[UsdGeom.Tokens.default_]).ComputeWorldBound(scene.GetDefaultPrim())
    print(dest,box.ComputeAlignedRange())


if __name__=='__main__':
    if '--' in sys.argv:
        snapshot(Path(sys.argv[sys.argv.index('--')+1]))
    else:
        with tempfile.TemporaryDirectory() as temp:
            subprocess.run(['blender','--disable-autoexec','-b',sys.argv[1],'-t','2','--python-exit-code','1',
                            '--python',str(Path(__file__).resolve()),'--',temp],check=True)
            package(Path(temp), Path(sys.argv[2]).resolve())
