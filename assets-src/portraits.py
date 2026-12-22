"""Renders the heads of both athletes for the match HUD, from the models the game itself loads.

Run from the project root:
    blender --background --python-exit-code 1 --python assets-src/portraits.py
"""
import math
from pathlib import Path

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parent.parent
RIM = {"hong": (1, .32, .22), "chung": (.25, .5, 1)}

for name, rim in RIM.items():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    bpy.ops.import_scene.gltf(filepath=str(ROOT / f"public/models/{name}.glb"))
    rig = next(o for o in scene.objects if o.type == "ARMATURE")
    rig.animation_data_create()
    for track in rig.animation_data.nla_tracks:
        track.mute = True
    action = next(a for a in bpy.data.actions if a.name.split(".")[0].startswith("idle"))
    rig.animation_data.action = action
    if hasattr(action, "slots"):
        rig.animation_data.action_slot = action.slots[0]
    scene.frame_set(0)
    bpy.context.view_layer.update()

    head = rig.matrix_world @ rig.pose.bones[f"{name.title()}Head"].head
    # The chest-to-head line does not say where the face points, so take it from the fighting stance:
    # both models are built facing +X.
    face = Vector((1, 0, 0))
    side = Vector((0, -1, 0))
    aim = head + Vector((.02, 0, .1))

    def light(at, energy, color, size):
        data = bpy.data.lights.new("Light", "AREA")
        data.energy, data.color, data.size = energy, color, size
        lamp = bpy.data.objects.new("Light", data)
        lamp.location = aim + at
        lamp.rotation_euler = (-at).to_track_quat("-Z", "Y").to_euler()
        scene.collection.objects.link(lamp)

    light(face * 1.4 + side * 1.1 + Vector((0, 0, 1)), 42, (1, .93, .85), .8)
    light(-face * 1.2 + side * .5 + Vector((0, 0, .7)), 70, rim, .5)

    camera = bpy.data.cameras.new("Camera")
    camera.lens = 85
    eye = bpy.data.objects.new("Camera", camera)
    angle = math.radians(40)
    offset = face * math.cos(angle) + side * math.sin(angle) + Vector((0, 0, .02))
    eye.location = aim + offset * 1.12
    eye.rotation_euler = (-offset).to_track_quat("-Z", "Y").to_euler()
    scene.collection.objects.link(eye)
    scene.camera = eye

    scene.render.engine = "CYCLES"
    scene.cycles.samples = 48
    scene.cycles.use_denoising = True
    scene.render.film_transparent = True
    scene.render.resolution_x = scene.render.resolution_y = 256
    scene.view_settings.view_transform = "Standard"
    scene.render.image_settings.file_format = "WEBP"
    scene.render.image_settings.color_mode = "RGBA"
    scene.render.image_settings.quality = 88
    scene.render.filepath = str(ROOT / f"public/portraits/{name}.webp")
    bpy.ops.render.render(write_still=True)
