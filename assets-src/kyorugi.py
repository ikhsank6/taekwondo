"""Run with blender -b -t 4 --python-exit-code 1 -P assets-src/kyorugi.py."""
import json
import sys
from pathlib import Path
from math import pi, radians
import bpy
from mathutils import Vector

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
sys.dont_write_bytecode = True
from mesh import surface
from athlete import athlete
from motion import animate

OUT = HERE.parent / 'public' / 'models'
OUT.mkdir(parents=True, exist_ok=True)
moves = json.loads((HERE.parent / 'src/data/moves.json').read_text())
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version = 0
scene = bpy.context.scene
scene.render.fps = 60
scene.frame_start = 0
scene.frame_end = 440
cloth = surface('Dobok', .89)
foam = surface('Protectors', .44)


def export(name, objects, animated=False):
    bpy.ops.object.select_all(action='DESELECT')
    for obj in objects:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]
    bpy.ops.export_scene.gltf(filepath=str(OUT / (name + '.glb')), use_selection=True,
                              export_format='GLB', export_texcoords=False, export_yup=True,
                              export_animations=animated, export_animation_mode='NLA_TRACKS',
                              export_frame_range=False, export_normals=animated,
                              export_force_sampling=True, export_optimize_animation_size=True)


for red, name in enumerate(['Chung', 'Hong']):
    parts = athlete(name, cloth, foam, red)
    rig = parts[0]
    animate(rig, moves)
    export(name.lower(), parts, True)
    rig.location.x = 1 if red else -1
    rig.rotation_euler.z = pi if red else 0

from haneul import hall
export('arena-haneul', hall())

# A demonstration timeline in the editable scene only. Runtime movement is
# owned by the simulation, so none of these root translations go into the GLBs.
demo = [(36, 'Hong', 'jump_dollyeo_body', 1.6),
        (116, 'Chung', 'dollyeo_head', 1.19),
        (196, 'Hong', 'dollyeo_body', 1.32),
        (276, 'Chung', 'dwi', 1.45),
        (366, 'Hong', 'jump_dollyeo_head', 1.395)]
for name, sign in [('Chung', -1), ('Hong', 1)]:
    rig = bpy.data.objects[name]
    placement = bpy.data.objects.new(name + ' travel', None)
    scene.collection.objects.link(placement)
    rig.parent = placement
    rig.location.x = 0
    tracks = rig.animation_data.nla_tracks
    tracks['idle'].strips[0].repeat = 11
    demo_track = tracks.new()
    demo_track.name = 'Kyorugi'
    for frame, attacker, move, gap in demo:
        timing = moves[move.removeprefix('jump_')]
        strike = frame + timing['startup']
        acting = name == attacker
        clip = move if acting else 'hit'
        action = bpy.data.actions[name + '_' + clip]
        strip = demo_track.strips.new(clip, frame if acting else strike, action)
        strip.extrapolation = 'NOTHING'
        strip.blend_in = 3
        strip.blend_out = 3
        if acting:
            scene.timeline_markers.new(move, frame=strike)
        for key in [frame, strike, strike+4, strike+20]:
            travel = timing['lunge'] * min(1, (key-frame) / timing['startup']) if acting else 0
            recoil = .21 if not acting and key > strike+4 else 0
            placement.location.x = sign * (gap*.5 - travel + recoil)
            placement.keyframe_insert(data_path='location', frame=key)

scene.frame_set(51)
scene.world = bpy.data.worlds.new('Twilight')
scene.world.color = (.24, .2, .29)
scene.view_settings.view_transform = 'Standard'
scene.render.engine = 'CYCLES'
scene.cycles.samples = 24
scene.cycles.use_denoising = True
scene.render.resolution_x = 1440
scene.render.resolution_y = 900
for name, p, color, power in [('Skylight', (-3, -4, 7), (1, .92, .85), 790),
                               ('Rim', (4, 2, 5), (1, .69, .42), 1050)]:
    light = bpy.data.lights.new(name, 'AREA')
    light.energy, light.color, light.size = power, color, 4
    obj = bpy.data.objects.new(name, light)
    scene.collection.objects.link(obj)
    obj.location = p
    obj.rotation_euler = (-Vector(p)).to_track_quat('-Z', 'Y').to_euler()
bpy.ops.object.camera_add(location=(-.37, -4.38, 1.31))
cam = scene.camera = bpy.context.object
cam.rotation_euler = (Vector((0, 0, 1.03)) - cam.location).to_track_quat('-Z', 'Y').to_euler()
cam.data.sensor_fit = 'VERTICAL'
cam.data.angle = radians(32)
cam.data.dof.use_dof = True
cam.data.dof.focus_distance = 4.28
cam.data.dof.aperture_fstop = 1.2
for area in bpy.context.screen.areas:
    if area.type == 'VIEW_3D':
        area.spaces.active.region_3d.view_perspective = 'CAMERA'
        area.spaces.active.overlay.show_overlays = False
        area.spaces.active.shading.color_type = 'VERTEX'
bpy.ops.object.select_all(action='DESELECT')
bpy.ops.wm.save_as_mainfile(filepath=str(HERE / 'kyorugi.blend'), compress=True)
