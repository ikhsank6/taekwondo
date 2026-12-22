"""Keyframe the shared rig at the game's tick rate."""
from math import acos, atan2, cos, pi, radians, sin, tau
from mathutils import Matrix, Vector
import bpy


def turn(degrees, axis):
    return Matrix.Rotation(radians(degrees), 3, axis)


def pose(rig, tick, mode, move=None):
    def rotate(name, rotation):
        bone = rig.pose.bones[rig.name + name]
        bone.rotation_quaternion = rotation.to_quaternion()
        bone.keyframe_insert(data_path='rotation_quaternion', frame=tick)
        return bone

    def leg(side, ankle, yaw):
        # Solve the two links in the plane through the hip, ankle and knee direction.
        delta = Vector(ankle) - hips - Vector((0, .099 if side == 'Lead' else -.099, 0))
        distance = min(.90999, delta.length)
        along = delta.normalized()
        forward = turn(yaw * .55, 'Z') @ Vector((1, 0, 0))
        hinge = forward.cross(along).normalized()
        basis = Matrix((along.cross(hinge), hinge, -along)).transposed()
        bend = acos((distance**2 - .46**2 - .45**2) / (2 * .46 * .45))
        angle = atan2(.45 * sin(bend), .46 + .45 * cos(bend))
        thigh = basis @ Matrix.Rotation(-angle, 3, 'Y')
        shin = Matrix.Rotation(bend, 3, 'Y')
        foot = (thigh @ shin).transposed() @ turn(yaw, 'Z')
        return thigh, shin, foot

    phase = tau * tick / (22 if mode == 'step' else 40)
    bounce = .014 * sin(phase)
    lift = extension = chamber = 0
    jumping = mode.startswith('jump_')
    mode = mode.removeprefix('jump_')
    flight = 0
    hook = mode == 'dwi_huryeo'
    spin = mode == 'dwi' or hook
    salute = mode == 'bow'
    bow = sin(pi * min(1, tick / 68))**2 if salute else 0
    upright = min(1, (90-tick)/22) if salute else 0
    if move:
        start, active = move['startup'], move['active']
        # The knee chambers before extension and folds again before the foot returns.
        t = min(1, tick / start, max(0, 1 - (tick - start - active) / (move['recovery'] - 1)))
        lift = min(1, t * 1.52)
        lift = lift * lift * (3 - 2 * lift)
        extension = max(0, (t - .6) / .4)
        chamber = sin(t * pi)
        bounce = -.038 * sin(2 * pi * t)
        if jumping:
            # Ballistic arc centred on contact, followed by a bent-knee landing.
            seconds = (tick - start - active/2) / 60
            flight = max(0, 1 - 4.905 * seconds**2 / .195)
            bounce *= 1 - flight
    step = sin(phase) if mode == 'step' else 0
    hips = Vector((.057 * lift + .185 * flight, .064 * lift, .893 + .06 * lift + bounce + .195 * flight))
    hips.z += upright * (.087 - bounce)
    root = rotate('Hips', Matrix.Identity(3))
    root.location = hips - Vector((0, 0, .99))
    root.keyframe_insert(data_path='location', frame=tick)
    # Cancel the simulation's forward displacement under the planted foot. Reset
    # the stance with a short lifting step once the kicking leg has retracted.
    plant = reset = 0
    if move:
        reset = max(0, min(1, (tick-start-active) / (move['recovery']-1)))
        plant = move['lunge'] * (min(1, tick/start) - reset**2 * (3-2*reset))
    for side, s in [('Lead', 1), ('Rear', -1)]:
        shift = plant if s == 1 else 0
        height = .055 * sin(pi * reset) if s == 1 else 0
        ankle = (s * (.309 + .091 * step) - shift, s * .167, .08 + height + .077 * max(0, -s * step))
        if salute:
            ankle = Vector(ankle).lerp(Vector((0, s*.115, .08)), upright)
        if s == 1 and jumping:
            ankle = (ankle[0] - .14 * flight, .167, ankle[2] + .325 * flight)
        if s == -1 and move:
            # Lift the instep clear before the rear leg swings across.
            ankle = (*ankle[:2], ankle[2] + .15 * sin(min(1, t * 2.1) * pi))
        rotations = leg(side, ankle, (6 + 119 * lift) if s == 1 else -44)
        if s == -1 and move:
            pitch = (134 if mode == 'dollyeo_head' else 108) - 13 * flight
            knee = (1 - extension) * 117 + 3
            if hook:
                # Sweep the heel across head height as the shoulder turns through.
                sweep = min(1, max(0, (tick-start) / (active-1)))
                azimuth = -141 - 31 * extension - 9 * sweep
                thigh = turn(azimuth, 'Z') @ turn(33 + 99 * extension, 'Y')
                knee = 70 - 66 * extension
            elif spin:
                # With the back to the target the hip extends behind the body.
                # Lead the thrust with the heel and keep the toes down.
                thigh = turn(-176, 'Z') @ turn(12 + 91 * extension, 'Y')
                knee = 86 - 83 * extension
            else:
                thigh = turn(4, 'Z') @ turn(-pitch, 'Y') @ turn(-79, 'Z')
            shin = turn(knee, 'Y')
            # Turn the sole out for heel-first contact on the back kick.
            foot = turn(8 if spin else 73, 'Y')
            rotations = [a.to_quaternion().slerp(b.to_quaternion(), lift).to_matrix()
                         for a, b in zip(rotations, (thigh, shin, foot))]
        if salute:
            ankle = Vector(ankle).lerp(Vector((0, s*.115, .08)), upright)
        if s == 1 and jumping:
            rotations = (*rotations[:2], rotations[2] @ turn(54 * flight, 'Y'))
        for part, rotation in zip(('Thigh', 'Shin', 'Foot'), rotations):
            rotate(side + part, rotation)

    high, low = mode == 'high', mode == 'low'
    rest = -32 if not high else -16
    yaw = rest + ((-171 if spin else 45) - rest) * lift
    lean = 7 - (42 if mode == 'dollyeo_head' else 31) * lift
    if hook:
        lean -= 21 * lift
        yaw -= 14 * extension
    if salute:
        yaw *= 1 - upright
        lean = 7 * (1-upright) + 32 * bow
    yaw -= 24 * flight
    lean -= 6 * flight
    if mode == 'hit':
        lean -= 23 * sin(pi * tick / 16)
    chest = turn(lean, 'Y') @ turn(yaw, 'Z')
    rotate('Chest', chest)
    rotate('Head', turn(-yaw - 10 * (1-lift) if not spin else 22 - 107 * lift, 'Z') @ turn(2 - lean * .7, 'Y'))
    rotate('Belt', turn(6 * sin(phase) - 29 * lift, 'Y') @ turn(28 * chamber, 'X'))
    for side, s in [('Lead', 1), ('Rear', -1)]:
        if high:
            shoulder, elbow = 55, 104
        elif low:
            shoulder, elbow = 5, 89
        else:
            shoulder = (19 if s == 1 else 2) + 3 * cos(phase)
            elbow = 100 if s == 1 else 127
        shoulder -= lift * (74 if s == 1 else 40)
        elbow -= (48 if s == 1 else 12) * lift
        if s == -1:
            shoulder += 87 * flight
            elbow -= 12 * flight
        if salute:
            shoulder = shoulder * (1 - upright) + 24 * bow
            elbow *= 1 - upright
        arm = (turn(-yaw * (1 - lift) - s * (26 if high else 20), 'Z')
               @ turn(s * (12 + 16 * lift - 8 * upright), 'X') @ turn(-shoulder, 'Y'))
        rotate(side + 'Arm', arm)
        rotate(side + 'Elbow', turn(-elbow, 'Y'))


def animate(rig, moves):
    data = rig.animation_data_create()
    durations = dict(bow=90, idle=40, low=40, high=40, step=22, hit=16)
    for name, move in moves.items():
        durations[name] = sum(move[k] for k in ('startup', 'active', 'recovery'))
        if name.startswith('dollyeo'):
            durations['jump_' + name] = durations[name]
    for name, length in durations.items():
        action = bpy.data.actions.new(rig.name + '_' + name)
        data.action = action
        for tick in range(length + 1):
            pose(rig, tick, name, moves.get(name.removeprefix('jump_')))
        data.action = None
        track = data.nla_tracks.new()
        track.name = name
        track.strips.new(name, 0, action)
        track.mute = name != 'idle'
