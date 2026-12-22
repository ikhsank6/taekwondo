"""Build both static arena sets with Blender 5.3.1, from the repository root."""

import json
from math import cos, sin, pi, tau, sqrt
from pathlib import Path
from random import Random
from struct import unpack_from

import bpy
from mathutils import Matrix, Vector

OUT = Path(__file__).resolve().parents[1] / "public" / "models"
# Metres. Local +Y points into the picture (game -Z), +Z is height.
FRONT = Matrix.Rotation(pi / 2, 3, 'X')


def linear(rgb):
    def channel(c):
        v = c / 255
        return v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4
    return tuple(map(channel, bytes.fromhex(rgb)))


class Set:
    """Collect faces by material before creating any Blender objects."""

    def __init__(self, palette):
        self.palette = palette
        self.parts = {name: ([], []) for name in palette}
        self.frame()

    def frame(self, origin=(0, 0, 0), yaw=0):
        self.origin = Vector(origin)
        self.rotation = Matrix(((cos(yaw), -sin(yaw), 0), (sin(yaw), cos(yaw), 0), (0, 0, 1)))

    def add(self, name, points, faces):
        vertices, polygons = self.parts[name]
        start = len(vertices)
        vertices.extend(self.origin + self.rotation @ Vector(p) for p in points)
        polygons.extend(tuple(start + i for i in face) for face in faces)

    def shadow(self, name, x, y, rx, ry):
        self.panel(name, [(x + rx * cos(i * pi / 6), y + ry * sin(i * pi / 6), -.002)
                          for i in range(12)])

    def panel(self, name, points, cloth=False):
        self.add(name, points, [range(len(points))])
        if cloth:
            self.add(name, points[::-1], [range(len(points))])

    def box(self, name, p, dims, rotation=None):
        x, y, z = (d / 2 for d in dims)
        corners = [Vector((a, b, c)) for c in (-z, z)
                   for a, b in ((-x, -y), (x, -y), (x, y), (-x, y))]
        if rotation is not None:
            corners = [rotation @ v for v in corners]
        self.add(name, [Vector(p) + v for v in corners],
                 [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5),
                  (2, 3, 7, 6), (3, 0, 4, 7)])

    def beam(self, name, a, b, width, depth=None):
        d = Vector(b) - Vector(a)
        self.box(name, (Vector(a) + Vector(b)) / 2, (width, depth or width, d.length),
                 d.to_track_quat('Z', 'Y').to_matrix())

    def lathe(self, name, p, profile, n=12, rotation=None):
        # Cross sections (axial distance, radius), optionally turned to face the mat.
        points, faces = [], []
        for i, (h, r) in enumerate(profile):
            for j in range(n):
                a = tau * j / n
                v = Vector((r * cos(a), r * sin(a), h))
                points.append(Vector(p) + (rotation @ v if rotation else v))
                if i:
                    u, v = (i - 1) * n + j, (i - 1) * n + (j + 1) % n
                    faces.append((u, v, v + n, u + n))
        faces.extend([tuple(reversed(range(n))), tuple(range(len(points) - n, len(points)))])
        self.add(name, points, faces)

    def export(self, arena):
        bpy.ops.wm.read_factory_settings(use_empty=True)
        for name, (vertices, polygons) in self.parts.items():
            color, *glow = self.palette[name].split()
            mat = bpy.data.materials.new(name)
            mat.use_backface_culling = True
            inputs = mat.node_tree.nodes['Principled BSDF'].inputs
            inputs['Base Color'].default_value = (*linear(color), 1)
            inputs['Roughness'].default_value = .94
            if glow:
                inputs['Emission Color'].default_value = (*linear(glow[0]), 1)
                inputs['Emission Strength'].default_value = 1
            mesh = bpy.data.meshes.new(name)
            mesh.from_pydata(vertices, [], polygons, shade_flat=True)
            assert not mesh.validate(), f"Invalid mesh: {name}"
            mesh.materials.append(mat)
            mesh.update()
            obj = bpy.data.objects.new(name, mesh)
            bpy.context.collection.objects.link(obj)

        path = OUT / f"arena-{arena}.glb"
        bpy.ops.export_scene.gltf(filepath=str(path), export_format='GLB', export_yup=True,
                                  export_texcoords=False, export_animations=False,
                                  export_cameras=False, export_lights=False)
        data = path.read_bytes()
        gltf = json.loads(data[20:20 + unpack_from('<I', data, 12)[0]])
        parts = [p for m in gltf['meshes'] for p in m['primitives']]
        triangles = sum(gltf['accessors'][p['indices']]['count'] // 3 for p in parts)
        print(f"{path.name}: {len(data):,} bytes, {triangles:,} triangles, {len(parts)} batches")
        assert len(parts) == len(gltf['materials']) <= 12
        assert len(data) <= 1_000_000 and triangles <= 40_000


def terrace(s, edge, ground, trim):
    # The mat stops at 6 m. A deep inner fascia at 7 m catches sightlines
    # through the reveal without putting any scenery inside the clear square.
    for i in range(4):
        s.frame(yaw=i * pi / 2)
        s.panel(edge, [(-7, 7, -16), (7, 7, -16), (7, 7, -.01), (-7, 7, -.01)])
        s.panel(ground, [(-7, 7, -.01), (7, 7, -.01), (12, 12, -.01), (-12, 12, -.01)])
        s.box(trim, (0, 7.086, -.034), (14, .16, .064))
    s.frame()
    # The near corners enter the bottom of an ultrawide frame on a pullback.
    s.panel(ground, [(-12, -16, -.01), (12, -16, -.01), (12, -12, -.01), (-12, -12, -.01)])


# --- Dojang ---------------------------------------------------------------

HALL = {
    'ink': '443039', 'cedar': '854934', 'chestnut': 'ad6744',
    'oak': 'ca8d60', 'brass': 'dda85e', 'hide': 'e4c18c',
    'paper': 'c99768 94623c', 'pine': '426165', 'silk': '638481',
    'lacquer': 'a44730', 'plaster': 'b98c6e', 'shade': '684237',
}


def drum(s):
    s.frame((4.45, 8.56, 0), -.46)
    s.shadow('shade', -.07, .03, 1.25, 1.02)
    for y in (-.45, .45):
        s.box('ink', (0, y, .075), (1.91, .25, .15))
        s.box('brass', (0, y, .155), (1.78, .2, .04))
        for side in (-1, 1):
            s.beam('cedar', (side * .67, y, .15), (-side * .74, y, .91), .15)
            s.box('brass', (side * .72, y, .89), (.18, .19, .13))
    for x in (-.7, .7):
        s.box('chestnut', (x, 0, .91), (.16, 1.33, .14))
    p = (0, 0, 1.34)
    s.lathe('lacquer', p, [(-.65, .73), (-.38, .84), (0, .89), (.38, .84), (.65, .73)], 24, FRONT)
    s.lathe('ink', p, [(-.085, .89), (.085, .89)], 24, FRONT)
    for side in (-1, 1):
        rot = Matrix.Rotation(side * pi / 2, 3, 'X')
        s.lathe('brass', p, [(.065, .9), (.1, .9)], 24, rot)
        s.lathe('cedar', p, [(.51, .81), (.65, .81), (.693, .77)], 32, rot)
        s.lathe('brass', p, [(.646, .813), (.666, .81)], 32, rot)
        s.lathe('hide', p, [(.694, .68), (.699, .68)], 32, rot)
        for j in range(24):
            a = tau * j / 24
            if side > 0:
                s.lathe('brass', (.726 * cos(a), -.694, 1.34 + .726 * sin(a)),
                        [(0, .032), (.02, .022)], 6, rot)
            s.beam('oak', (.9 * cos(a), side * .08, 1.34 + .9 * sin(a)),
                   (.816 * cos(a + .13), side * .54, 1.34 + .816 * sin(a + .13)), .026)
    s.lathe('oak', p, [(.7, .25), (.702, .248)], 24, FRONT)
    s.lathe('hide', p, [(.703, .23), (.705, .23)], 24, FRONT)
    # Two beaters resting on the front stretcher.
    for i in range(2):
        x = -.33 + i * .72
        s.box('oak', (x, -.69, .24), (.62, .056, .056))
        s.box('hide', (x + .26, -.69, .24), (.16, .11, .12))
    s.box('cedar', (0, -.65, .17), (1.53, .21, .08))


def banner(s, x, y):
    for dx in (-.32, .32):
        s.beam('ink', (x + dx, y, 3.53), (x + dx, 10.14, 3.92), .04)
    s.box('brass', (x, y, 3.53), (1.24, .085, .085))
    # A woven border, bent along the same pleats as the cloth.
    folds = [-.03, -.085, -.018, .021, -.074, -.043, .034, -.04, -.017]
    def point(i, z):
        return (x + (i - 4) * .12, y + folds[i], z + .045 * abs(i - 4) * (3.56 - z) / 3)
    for i in range(8):
        for lo, hi, color in [(.54, .63, 'pine'), (.63, .682, 'brass'), (.682, .76, 'pine'),
                              (.76, .785, 'brass'), (.785, 1.56, 'pine'),
                              (1.56, 1.67, 'silk'), (1.67, 3.56, 'pine')]:
            s.panel(color, [point(i, lo), point(i + 1, lo), point(i + 1, hi), point(i, hi)], cloth=True)
    for z, size in ((2.03, .18), (2.46, .072), (2.72, .04)):
        s.panel('brass', [(x - size, y - .1, z), (x, y - .1, z - size),
                          (x + size, y - .1, z), (x, y - .1, z + size)])


def moon_screen(s):
    p = (0, 11.68, 1.48)
    s.lathe('ink', p, [(0, 1.29), (.11, 1.29)], 48, FRONT)
    s.lathe('brass', p, [(.112, 1.225), (.132, 1.225)], 48, FRONT)
    s.lathe('cedar', p, [(.134, 1.198), (.157, 1.198)], 48, FRONT)
    s.lathe('paper', p, [(.16, 1.108), (.17, 1.108)], 48, FRONT)
    for i in (-4, -3, 3, 4):
        x = i * .23
        size = 2 * sqrt(1.11 ** 2 - x ** 2)
        s.box('chestnut', (x, 11.49, 1.48), (.036, .05, size))
        s.box('chestnut', (0, 11.48, 1.48 + x), (size, .05, .036))
    # Mountains in marquetry on the central round screen.
    for x, z, width, height, name in [(.22, 1, .72, .84, 'oak'), (-.38, .94, .53, .68, 'chestnut'),
                                      (.17, .82, .65, .54, 'cedar')]:
        s.panel(name, [(x - width, 11.43 + z * .03, z), (x + width, 11.43 + z * .03, z),
                       (x, 11.43 + z * .03, z + height)])


def hall_wall(s, wall):
    back = wall == 0
    s.box('shade', (0, 12.07, 5.8), (24, .16, 11.7))
    # Timber soffit over the gallery, beyond the clear square.
    s.box('cedar', (0, 10, 6.72), (24, 4, .22))
    s.box('chestnut', (0, 8.12, 6.53), (24, .29, .27))
    for j in range(-7, 8):
        s.box('shade', (j * 1.53, 10, 6.52), (.2, 4.05, .24))
    s.box('plaster', (0, 11.94, 4.85), (24, .09, 3.6))
    for i in range(-2, 3):
        x = i * 4.8
        if back and i == 0:
            for j in range(-10, 11):
                s.box('cedar', (j * .2, 11.88, 1.46), (.158, .09, 2.83))
            moon_screen(s)
        else:
            s.box('paper', (x, 11.89, 1.625), (4.28, .09, 1.97))
            for j in range(-8, 9):
                u = x + j * .26
                if j % 4:
                    s.panel('chestnut', [(u - .02, 11.81, .64), (u + .02, 11.81, .64),
                                          (u + .02, 11.81, 2.6), (u - .02, 11.81, 2.6)])
                else:
                    s.box('cedar', (u, 11.81, 1.63), (.095, .09, 2.05))
            for z in (.84, 1.33, 1.82, 2.31, 2.45):
                s.box('chestnut', (x, 11.78, z), (4.27, .068, .043))
            for z in (.64, 2.62):
                s.box('cedar', (x, 11.78, z), (4.42, .23, .115))
            for j in range(-3, 4):
                s.box('cedar', (x + j * .58, 11.88, .33), (.54, .09, .44))
        for j in range(-2, 3):
            s.box('paper', (x + j * .77, 11.86, 4.78), (.72, .06, 1.82))
        for z in (3.9, 4.75, 5.66):
            s.box('cedar', (x, 11.76, z), (4.8, .18, .13))
    # Stop the side galleries clear of the camera's arc. The left railing
    # ends early at the stair landing.
    start = -3.6 if wall == 1 else -10.12
    end = 3.6 if wall == 3 else 10.12
    rail_end = 7.94 if wall == 1 else end
    s.box('ink', (0, 11.77, .09), (24, .29, .18))
    for z, y, w, h, name in [(2.93, 11.05, 1.9, .18, 'shade'), (2.88, 10.1, .26, .29, 'cedar'),
                             (3.05, 10.1, .32, .069, 'oak'), (3.23, 10.14, .1, .085, 'cedar'),
                             (3.94, 10.14, .19, .12, 'chestnut')]:
        a, b = start, rail_end if z > 3.1 else end
        if back and z < 3.1:
            a, b = -12, 12
        s.box(name, ((a + b) / 2, y, z), (b - a, w, h))
    for j in range(-21, 22):
        x = j * .48
        if not start <= x <= end:
            continue
        if x < rail_end:
            s.box('cedar', (x, 10.14, 3.52), (.083, .085, .88))
        if j % 2:
            s.box('chestnut', (x, 10.95, 2.73), (.14, 2.2, .13))
    for j in range(-2, 2):
        x = (j + .5) * 4.8
        if not start <= x <= end:
            continue
        s.box('cedar', (x, 10.41, 3.42), (.39, .41, 6.86))
        s.box('chestnut', (x, 10.193, 1.51), (.23, .036, 2.35))
        for z, w, h, col in [(.19, .61, .39, 'ink'), (.43, .52, .09, 'brass'),
                              (2.53, .57, .16, 'chestnut'), (2.68, .8, .15, 'cedar')]:
            s.box(col, (x, 10.41, z), (w, w, h))
        for side in (-1, 1):
            s.beam('cedar', (x, 10.42, 2.05), (x + side * .97, 10.42, 2.85), .17)
        if back or j in (-1, 0):
            banner(s, x, 9.82)
    if back:
        for x in (-10.12, 10.12):
            s.box('ink', (x, 10.12, 3.3), (.41, .41, 6.6))
    else:
        x = start if wall == 1 else end
        s.box('cedar', (x, 10.14, 3.48), (.18, .18, 1.05))
        s.box('chestnut', (x, 11, 3.94), (.19, 1.9, .12))


def dojang():
    s = Set(HALL)
    terrace(s, 'ink', 'shade', 'brass')
    for i in range(4):
        s.frame(yaw=i * pi / 2)
        for j in range(29 if i == 2 else 16):
            y = 7.16 + (j + .5) * .3
            a, b = min(12, y - .15), min(12, y + .144)
            s.panel('chestnut' if j % 4 else 'cedar',
                    [(-a, y - .147, -.005), (a, y - .147, -.005),
                     (b, y + .147, -.005), (-b, y + .147, -.005)])
        if i != 2:
            hall_wall(s, i)
    s.frame()
    # Stair from the west end of the back wall to the side gallery.
    for i in range(14):
        h, x = (i + 1) * .219, -6.24 - .289 * i
        s.box('shade', (x, 8.86, h * .5), (.288, 1.55, h))
        s.box('oak', (x, 8.86, h), (.32, 1.59, .05))
        if i % 3 == 0:
            s.box('cedar', (x, 8.08, h + .35), (.095, .12, .87))
    s.beam('chestnut', (-6, 8.08, .82), (-10.12, 8.08, 3.96), .12)
    s.beam('cedar', (-6, 8.08, .05), (-10.12, 8.08, 3.19), .17)
    for x in (-5.2, 5.2, -9, 9):
        s.lathe('ink', (x, 9.6, 0), [(2.3, .017), (6.3, .017)], 6)
        s.lathe('paper', (x, 9.6, 0), [(2.07, .16), (2.17, .26), (2.57, .26), (2.66, .16)])
        for z in (2.055, 2.675):
            s.lathe('cedar', (x, 9.6, 0), [(z - .036, .18), (z + .036, .18)])
        for z in (2.19, 2.52):
            s.lathe('oak', (x, 9.6, 0), [(z, .268), (z + .023, .268)])
        s.lathe('lacquer', (x, 9.6, 0), [(1.82, .041), (2.05, .017)], 6)
    drum(s)
    s.export('dojang')

# --- Senja ----------------------------------------------------------------

DUSK = {
    'sky': '955f63 d28965', 'light': 'bf7844 f6b966',
    'rose': 'd48781 854449', 'violet': 'a16c78 532f44',
    'tiles': '524861', 'slate': '80728a', 'granite': 'ac9290',
    'plaster': 'd6aa88', 'clay': 'b87967', 'wood': '714352',
    'maple': 'b45041', 'amber': 'ef8e47',
}


def horizon(s, rng):
    # Curved flats stay inside the camera's 60 m far plane even on a pullback.
    for radius, name, base in ((41, 'sky', 15), (37, 'rose', 1.2), (33, 'violet', -.65)):
        prev = None
        for i in range(-30, 31):
            angle = i * pi / 48
            x, y = radius * sin(angle), radius * cos(angle)
            z = base
            if name != 'sky':
                z += (1.2 + .83 * cos(9 * angle + radius) + rng.uniform(-.65, 1.4)) * min(1, abs(angle) * 2)
            if prev:
                s.panel(name, [prev[0], (x, y, -12), (x, y, z), prev[1]])
            prev = (x, y, -12), (x, y, z)
    s.lathe('light', (-5.3, 39, 2.55), [(0, 1.85), (.05, 1.85)], 48, FRONT)
    for x, z, w in [(-8, 2.1, 3.9), (-10, 2.53, 2.6), (6, 3.53, 4.7),
                    (10, 3.83, 2.3), (2, 1.75, 3)]:
        s.panel('rose', [(x - w, 37.3, z), (x + w, 37.3, z), (x + w * .42, 37.3, z + .22),
                         (x - w * .3, 37.3, z + .15)])


def bridge(s):
    s.frame((0, 21, 0), -.08)
    # Three open vaults. The spandrels and the curved soffits share a profile.
    for x in (-6, 0, 6):
        for i in range(15):
            a, b = pi * i / 15, pi * (i + 1) / 15
            def arch(t, dr=0):
                return x + (2.63 + dr) * cos(t), -1.85 + (2.04 + dr) * sin(t)
            u, z = arch(a)
            v, h = arch(b)
            s.panel('slate', [(v, -1, h), (u, -1, z), (u, -1, .7), (v, -1, .7)])
            s.panel('tiles', [(u, -1, z), (v, -1, h), (v, 1, h), (u, 1, z)])
            band = .43 if i == 7 else .32
            stones = (arch(b - .005), arch(a + .005), arch(a + .005, band), arch(b - .005, band))
            s.panel('plaster' if i == 7 else 'granite', [(px, -1.04, pz) for px, pz in stones])
    for x in (-9, -3, 3, 9):
        s.box('slate', (x, 0, -2.65), (.74, 2, 6.7))
        s.box('granite', (x, 0, -2.86), (1.27, 2.46, 2.6))
        s.box('plaster', (x, 0, -1.65), (1.46, 2.55, .19))
        s.box('tiles', (x, -1, 1.12), (.24, .24, .68))
        s.box('light', (x, -1, 1.52), (.27, .27, .24))
        s.box('tiles', (x, -1, 1.69), (.41, .41, .1))
    s.box('granite', (0, 0, .73), (19, 2.28, .23))
    s.box('plaster', (0, -1.12, .83), (19, .15, .094))
    for i in range(-12, 13):
        s.box('wood', (i * .75, -1, 1), (.09, .1, .46))
    s.box('wood', (0, -1, 1.22), (19, .14, .1))
    s.frame()


def roof(s, w, d, z, rise, ridge=.5):
    # The edge flares at the corners. Two slopes run up to a short ridge.
    w, d = w / 2, d / 2
    corners = [(-w, -d), (w, -d), (w, d), (-w, d)]
    rim, shoulder, peak = [], [], []
    for i, (x, y) in enumerate(corners):
        a, b = corners[(i + 1) % 4]
        for t in (0, .26, .74):
            u, v = x + (a - x) * t, y + (b - y) * t
            tip = .29 if t == 0 else 0
            rim.append((u, v, z + rise * tip))
            shoulder.append((.71 * u, .68 * v, z + rise * (.25 + tip * .3)))
            peak.append((ridge * u, 0, z + rise))
    for i, p in enumerate(rim):
        j = (i + 1) % len(rim)
        q = rim[j]
        s.panel('clay', [(p[0], p[1], p[2] - .12), (q[0], q[1], q[2] - .12), q, p])
        s.panel('slate', [p, q, shoulder[j], shoulder[i]])
        face = [shoulder[i], shoulder[j], peak[j]]
        if peak[i] != peak[j]:
            face.append(peak[i])
        s.panel('tiles', face)
    # Dark underside, visible looking up from the courtyard.
    s.panel('wood', [(-w, d, z - .115), (w, d, z - .115), (w, -d, z - .115), (-w, -d, z - .115)])
    s.box('tiles', (0, 0, z + rise), (2 * w * ridge + .25, .18, .14))


def house(s, rng, x, y, top, width, yaw, levels):
    s.frame((x, y, top), yaw)
    color = rng.choice(['granite', 'clay', 'plaster'])
    for floor in range(levels):
        z, w = -floor * 1.6, width * (1 + .24 * floor)
        d = w * .74
        bottom = z - 1.7 if floor + 1 < levels else -10
        s.box(color, (0, 0, (z + bottom) / 2), (w, d, z - bottom))
        roof(s, w + 1, d + 1, z, width * (.21 if floor == 0 else .12))
        for j in range(-2, 3):
            u = j * w * .17
            tint = 'tiles' if rng.random() < .34 else 'light'
            s.panel(tint, [(u + a * w, -d / 2 - .02, z + h)
                           for a, h in ((-.05, -1.23), (.05, -1.23), (.05, -.53), (-.05, -.53))])
        # At this distance, the timbers only need their front faces.
        for side in (-1, 1):
            u = side * (w / 2 - .105)
            s.panel('wood', [(u + a, -d / 2 - .05, z + b)
                             for a, b in ((-.06, -1.6), (.06, -1.6), (.06, 0), (-.06, 0))])
        s.panel('wood', [(a * w, -d / 2 - .07, z + b)
                         for a, b in ((-.5, -1.41), (.5, -1.41), (.5, -1.31), (-.5, -1.31))])
    s.frame()


def town(s, rng):
    # Descending streets on both sides of the valley, staggered in depth.
    for side in (-1, 1):
        for radius, count, start in [(30, 10, .21), (23, 7, .42), (16, 5, .53)]:
            for i in range(count):
                angle = side * (start + i * 4.95 / radius + rng.uniform(-.024, .024))
                r = radius + rng.uniform(-.96, .96)
                z = {30: 1.52, 23: .64, 16: -.54}[radius] + rng.uniform(-.85, .85)
                if side > 0 and .24 < angle < .52:
                    z -= 1.2
                house(s, rng, r * sin(angle), r * cos(angle), z, rng.uniform(2.65, 3.62),
                      -angle + rng.uniform(-.34, .34), 2 if i % 3 != 1 else 1)
    # A narrow lookout over the right bank.
    s.frame((9, 26, -.54), -.57)
    s.lathe('wood', (0, 0, 0), [(-3, .98), (3, .56)], 8)
    for i in range(3):
        z = 2.45 + .81 * i
        w = 1.32 - i * .16
        s.box('light', (0, 0, z - .33), (w, w, .65))
        for x in (-.5, 0, .5):
            for y in (-.5, .5):
                s.box('wood', (x * w, y * w, z - .34), (.1, .12, .71))
        roof(s, w * 2, w * 2, z, .68, .1)
    s.lathe('amber', (0, 0, 0), [(4.73, .12), (5, .16), (5.79, .025)], 8)
    s.frame()


def pennant(s, x, y, h, yaw):
    s.frame((x, y, 0), yaw)
    s.shadow('tiles', -.1, .06, .43, .32)
    s.lathe('wood', (0, 0, 0), [(0, .065), (h, .046)], 8)
    s.lathe('granite', (0, 0, 0), [(0, .28), (.27, .24), (.39, .145)], 8)
    s.lathe('amber', (0, 0, 0), [(h - .15, .076), (h, .11), (h + .18, .015)], 8)
    # Narrow, wind-blown streamers. The gold stripe follows the same bends.
    for i in range(2):
        prev = None
        for j in range(7):
            u = j / 6
            v = .115 * sin(tau * u + i)
            z = h - .19 - i * .57 - .33 * u + v * .7
            x = u * (1.85 - i * .55)
            row = [(x, v * u * 2, z - a * (1 - .92 * u)) for a in (.55, .43, .38, 0)]
            if prev:
                for k in range(3):
                    face = [prev[k], row[k], row[k + 1], prev[k + 1]]
                    s.panel('plaster' if k == 1 else ('amber' if i else 'maple'), face, cloth=True)
            prev = row
    s.frame()


def cluster(s, rng, x, y, scale):
    s.frame((x, y, 0), rng.uniform(-.35, .35))

    def lump(p, radii, color):
        verts = []
        for z, radius in ((-.8, .65), (0, 1), (.7, .64)):
            for j in range(6):
                a = j * pi / 3 + z * .4
                r = radius * rng.uniform(.8, 1.13)
                v = (r * cos(a), r * sin(a), z + rng.uniform(-.18, .18))
                verts.append(tuple((u + d * t) * scale for u, d, t in zip(p, radii, v)))
        faces = [(j, j - j % 6 + (j + 1) % 6, j - j % 6 + (j + 1) % 6 + 6, j + 6)
                 for j in range(12)]
        faces.append(tuple(range(12, 18)))
        s.add(color, verts, faces)

    s.shadow('tiles', -.05, .1, 1.25 * scale, .68 * scale)
    lump((-.42, 0, .22), (.7, .56, .64), 'slate')
    lump((.16, -.35, .12), (.41, .42, .36), 'granite')
    for i in range(6):
        x = rng.uniform(-.4, 1.15)
        z = rng.uniform(.38, 1.15)
        y = rng.uniform(.13, .56)
        s.beam('wood', (.32 * scale, .25 * scale, 0), (x * scale, y * scale, z * scale), .058)
        lump((x, y, z), (.54, .41, .38), 'maple' if i % 3 else 'clay')
        # A few pointed sprays break up the silhouette of each clump.
        for j in (-1, 0, 1):
            u = x + j * .3
            s.panel('maple', [(scale * (u + dx), scale * (y - .22), scale * (z + dz))
                              for dx, dz in ((-.12, .09), (.13, .1), (j * .32, .49), (-.08, .25))])
    for i in range(9):
        x, y = rng.uniform(-1.25, 1.25), rng.uniform(-1.18, -.6)
        s.panel('maple' if i % 2 else 'clay', [(x - .083, y, -.001), (x, y - .055, -.001),
                                               (x + .12, y + .05, .012), (x, y + .042, .01)])
    s.frame()


def senja():
    s = Set(DUSK)
    rng = Random(319)
    terrace(s, 'tiles', 'tiles', 'clay')
    for i in range(4):
        s.frame(yaw=i * pi / 2)
        for j in range(5):
            y = 7.16 + .96 * j
            for k in range(-6 - j, 7 + j):
                a = (2 * k - 1) / (13 + 2 * j)
                b = (2 * k + 1) / (13 + 2 * j)
                s.panel('slate' if rng.random() < .72 else 'granite',
                        [(a * y + .014, y, -.005), (b * y - .014, y, -.005),
                         (b * (y + .94) - .014, y + .94, -.005),
                         (a * (y + .94) + .014, y + .94, -.005)])
        if i != 2:
            for j in range(-7, 8):
                s.box('granite', (j * 1.51, 11.56, .07), (1.48, .56, .17))
                if j in (-7, -3, 3, 7):
                    s.box('slate', (j * 1.51, 11.56, .24), (.45, .48, .38))
                    s.box('plaster', (j * 1.51, 11.56, .47), (.62, .61, .13))
    s.frame()
    horizon(s, rng)
    bridge(s)
    town(s, rng)
    for side in (-1, 1):
        pennant(s, side * 6.18, 8.64, 2.83, -side * .4)
        pennant(s, side * 9.3, 4.25, 2.5, -side * .9)
        pennant(s, side * 9.2, -.9, 3, -side * 1.24)
        for x, y, size in [(5.55, 9.61, .89), (8.76, 8.72, 1.14),
                           (10.13, 2.6, .92), (9.76, -2.45, .79)]:
            cluster(s, rng, x * side, y, size)
    s.export('senja')


if __name__ == '__main__':
    OUT.mkdir(parents=True, exist_ok=True)
    dojang()
    senja()
