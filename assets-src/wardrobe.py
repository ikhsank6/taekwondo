"""Render both sides of the game dobok, without body armour or arena lighting."""
from pathlib import Path
import sys
import bpy
from math import radians
from mathutils import Vector

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
sys.dont_write_bytecode = True
from mesh import Mesh, surface
from athlete import skeleton, uniform, skin_uniform

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version = 0
scene = bpy.context.scene
scene.world = bpy.data.worlds.new('Studio')
scene.world.color = (.32,.36,.46)
scene.render.engine = 'CYCLES'
scene.cycles.samples = 24
scene.cycles.use_denoising = True
scene.render.resolution_x, scene.render.resolution_y = 1560, 1260
scene.view_settings.view_transform = 'AgX'
scene.view_settings.look = 'AgX - Medium High Contrast'
cloth = surface('Cotton',.88)
cloth.use_backface_culling = False
tree = cloth.node_tree
bsdf = tree.nodes.get('Principled BSDF')
noise = tree.nodes.new('ShaderNodeTexNoise')
noise.inputs['Scale'].default_value = 490
noise.inputs['Detail'].default_value = 1
noise.location = (-680,-200)
bump = tree.nodes.new('ShaderNodeBump')
bump.inputs['Strength'].default_value = .21
bump.inputs['Distance'].default_value = .0006
bump.location = (-370,-200)
tree.links.new(noise.outputs['Fac'],bump.inputs['Height'])
# Narrow ribs run down the length of the woven cotton.
ribs = tree.nodes.new('ShaderNodeTexWave')
ribs.location = (-710,-570)
ribs.bands_direction = 'Y'
ribs.inputs['Scale'].default_value = 50
ribs.inputs['Distortion'].default_value = 2
ribs.inputs['Detail Scale'].default_value = 1.35
weave = tree.nodes.new('ShaderNodeBump')
weave.location = (-310,-490)
weave.inputs['Strength'].default_value = .32
weave.inputs['Distance'].default_value = .0014
tree.links.new(ribs.outputs['Fac'],weave.inputs['Height'])
tree.links.new(bump.outputs['Normal'],weave.inputs['Normal'])
tree.links.new(weave.outputs['Normal'],bsdf.inputs['Normal'])

for name, y, yaw in [('Front',-.507,-9),('Back',.507,156)]:
    rig, joints = skeleton(name)
    mesh = Mesh(name+'Dobok', cloth)
    hem = uniform(mesh, name, joints)
    obj = skin_uniform(mesh,rig,joints,hem)
    for part,s in [('Lead',1),('Rear',-1)]:
        for suffix, angle in [('Arm',18),('Thigh',4)]:
            bone = rig.pose.bones[name+part+suffix]
            bone.rotation_mode = 'XYZ'
            bone.rotation_euler.x = radians(s*angle)
    rig.rotation_euler.z = radians(yaw)
    rig.location.y = y
    rig.location.z = -.098
    # Smooth the silhouettes and add small crinkles just for the close-up render.
    # Keep the patch borders square under subdivision.
    sharp = obj.data.attributes.new('crease_edge', 'FLOAT', 'EDGE')
    for polygon in obj.data.polygons:
        if not polygon.use_smooth:
            for i in polygon.loop_indices:
                sharp.data[obj.data.loops[i].edge_index].value = .89
    smooth = obj.modifiers.new('Finish','SUBSURF')
    smooth.levels = smooth.render_levels = 2
    smooth.boundary_smooth = 'PRESERVE_CORNERS'
    tex = bpy.data.textures.new(name+' grain',type='CLOUDS')
    tex.noise_scale = .069
    tex.noise_depth = 1
    micro = obj.modifiers.new('Creases','DISPLACE')
    micro.texture,micro.strength = tex,.017
    cotton = obj.vertex_groups.new(name='Cloth')
    for group, indices in mesh.groups.items():
        for index in indices:
            x,y,z = mesh.vertices[index]
            if min(mesh.colors[index]) < .32:
                continue
            # The turned-under edges and embroidery stay flat.
            if group.endswith('Arm'):
                weight = min((z-1.02)/.09,1)
            elif group.endswith('Thigh'):
                weight = min((z-.18)/.12,(.88-z)/.12,1)
            elif index in hem:
                weight = min((z-.86)/.1, .4)
            else:
                weight = min((1.29-z)/.04, .65)
            if weight > 0:
                cotton.add([index],weight,'REPLACE')
    micro.vertex_group = cotton.name
    folds = obj.modifiers.new('Vertical folds','DISPLACE')
    folds.texture, folds.strength = tex, .022
    folds.texture_coords = 'OBJECT'
    anchor = bpy.data.objects.new(name+' grain direction',None)
    scene.collection.objects.link(anchor)
    anchor.scale = (.6,.47,3)
    anchor.hide_set(True)
    folds.texture_coords_object = anchor
    folds.vertex_group = cotton.name
    rig.hide_set(True)

# Seamless slate sweep.
bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,0))
floor = bpy.context.object
mat = bpy.data.materials.new('Slate')
mat.use_nodes = True
mat.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value = (.059,.088,.135,1)
floor.data.materials.append(mat)
focus = Vector((0,0,.762))
for name,p,rgb,watts,size in [
    ('Softbox',(2,-3,3.7),(1,.92,.85),230,2.1),
    ('Fill',(3,2,2),(.78,.88,1),95,3),
    ('Edge',(-1.7,1,2.7),(.89,.94,1),280,2.5)]:
    data = bpy.data.lights.new(name,'AREA')
    data.energy,data.color,data.size = watts,rgb,size
    light = bpy.data.objects.new(name,data)
    scene.collection.objects.link(light)
    light.location = p
    light.rotation_euler = (focus-light.location).to_track_quat('-Z','Y').to_euler()

bpy.ops.object.camera_add(location=(6,0,1.58))
cam = scene.camera = bpy.context.object
cam.rotation_euler = (focus-cam.location).to_track_quat('-Z','Y').to_euler()
cam.data.type = 'ORTHO'
cam.data.ortho_scale = 2.19
for area in bpy.context.screen.areas:
    if area.type == 'VIEW_3D':
        space = area.spaces.active
        space.region_3d.view_perspective = 'CAMERA'
        space.overlay.show_overlays = False
        space.shading.color_type = 'VERTEX'
scene.render.filepath = '//dobok.png'
bpy.ops.object.select_all(action='DESELECT')
bpy.ops.wm.save_as_mainfile(filepath=str(HERE / 'dobok.blend'), compress=True)
