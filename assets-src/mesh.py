"""Small mesh construction helpers. Coordinates in metres, Blender Z up."""
from math import cos, sin, pi, tau
from functools import cache

import bpy
from mathutils import Matrix, Vector


@cache
def linear(rgb):
    def component(byte):
        c = byte / 255
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    return tuple(component(x) for x in bytes.fromhex(rgb))


def tint(rgb, value):
    return tuple(c * value for c in linear(rgb))


class Mesh:
    """Batch by surface finish. Vertex colours carry the palette and baked shading."""

    def __init__(self, name, material):
        self.name = name
        self.material = material
        self.vertices = []
        self.faces = []
        self.smooth = []
        self.colors = []
        self.groups = {}
        self.bone = None
        self.offset = Vector()
        self.rotation = Matrix.Identity(3)

    def origin(self, position, bone=None, yaw=0):
        self.offset = Vector(position)
        self.bone = bone
        self.rotation = Matrix.Rotation(yaw, 3, 'Z')

    def add(self, vertices, faces, color, smooth=False):
        start = len(self.vertices)
        self.vertices.extend(self.offset + self.rotation @ Vector(v) for v in vertices)
        if self.bone:
            self.groups.setdefault(self.bone, []).extend(range(start, len(self.vertices)))
        self.faces.extend(tuple(start + v for v in f) for f in faces)
        self.smooth.extend([smooth] * len(faces))
        colors = color if isinstance(color, list) else [color] * len(vertices)
        self.colors.extend(linear(c) if isinstance(c, str) else c for c in colors)

    def box(self, p, dims, color, rotation=None):
        x, y, z = (a * .5 for a in dims)
        vertices = [Vector((i, j, k)) for k in (-z, z) for i, j in
                    ((-x, -y), (x, -y), (x, y), (-x, y))]
        if rotation is not None:
            vertices = [rotation @ v for v in vertices]
        self.add([Vector(p) + v for v in vertices],
                 [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5),
                  (2, 3, 7, 6), (3, 0, 4, 7)], color)

    def beam(self, a, b, width, color, depth=None):
        d = Vector(b) - Vector(a)
        self.box((Vector(a) + Vector(b)) / 2, (width, depth or width, d.length),
                 color, d.to_track_quat('Z', 'Y').to_matrix())

    def loft(self, rows, color, n=12, smooth=True, arc=(0, tau), deform=None,
             p=(0, 0, 0), rotation=None, caps=True):
        """Bottom to top cross sections (height, radius X, radius Y, offset X, offset Y)."""
        verts, faces, colors = [], [], []
        closed = arc == (0, tau)
        count = n if closed else n + 1
        for i, row in enumerate(rows):
            z, rx, ry, x, y = (*row, 0, 0)[:5]
            for j in range(count):
                angle = arc[0] + (arc[1] - arc[0]) * j / n
                point = Vector((x + rx * cos(angle), y + ry * sin(angle), z))
                if deform:
                    point = Vector(deform(i, angle, *point))
                verts.append(Vector(p) + (rotation @ point if rotation else point))
                colors.append(color[i] if isinstance(color, list) else color)
            if i:
                for j in range(n):
                    a = (i - 1) * count + j
                    b = (i - 1) * count + (j + 1) % count
                    faces.append((a, b, b + count, a + count))
        if caps and closed:
            faces.extend([tuple(reversed(range(n))), tuple(range(len(verts) - n, len(verts)))])
        self.add(verts, faces, colors, smooth)

    def oval(self, p, radii, color, n=10, steps=6, rotation=None, smooth=True):
        x, y, z = radii
        angles = [(i / steps - .5) * (pi - .16) for i in range(steps + 1)]
        self.loft([(z * sin(a), x * cos(a), y * cos(a)) for a in angles],
                  color, n, smooth, p=p, rotation=rotation)

    def cylinder(self, p, r, h, color, n=16, rotation=None, smooth=False):
        self.loft([(-h / 2, r, r), (h / 2, r, r)], color, n, smooth, p=p, rotation=rotation)

    def finish(self, rig=None):
        mesh = bpy.data.meshes.new(self.name)
        mesh.from_pydata(self.vertices, [], self.faces)
        mesh.polygons.foreach_set('use_smooth', self.smooth)
        attr = mesh.color_attributes.new(name='Color', type='BYTE_COLOR', domain='POINT')
        attr.data.foreach_set('color', [v for c in self.colors for v in (*c, 1.)])
        mesh.color_attributes.active_color = attr
        mesh.materials.append(self.material)
        mesh.update()
        obj = bpy.data.objects.new(self.name, mesh)
        bpy.context.collection.objects.link(obj)
        if rig:
            obj.parent = rig
            for bone, indices in self.groups.items():
                obj.vertex_groups.new(name=bone).add(indices, 1, 'REPLACE')
            obj.modifiers.new('Skeleton', 'ARMATURE').object = rig
        return obj


def surface(name, roughness, emission=False):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    mat.use_backface_culling = True
    tree = mat.node_tree
    shader = tree.nodes.get('Principled BSDF')
    shader.inputs['Roughness'].default_value = roughness
    shader.inputs['Base Color'].default_value = (1, 1, 1, 1)
    colors = tree.nodes.new('ShaderNodeVertexColor')
    colors.layer_name = 'Color'
    colors.location = (-500, 250)
    tree.links.new(colors.outputs['Color'], shader.inputs['Base Color'])
    if emission:
        tree.links.new(colors.outputs['Color'], shader.inputs['Emission Color'])
        shader.inputs['Emission Strength'].default_value = 1
    return mat
