"""Two athletes share one skeleton layout. +X faces the opponent, +Y is the lead side."""
from math import sin, cos, pi, tau
import bpy
from mathutils import Matrix, Vector
from mesh import Mesh, tint

WHITE, PEARL, FOLD = 'fffaf1', 'e8eaf1', 'b4baca'
INK, BLACK, GOLD = '292738', '141423', 'ffca68'
SIDE = Matrix.Rotation(pi / 2, 3, 'X')
FRONT = Matrix.Rotation(pi / 2, 3, 'Y')


def skeleton(prefix):
    data = bpy.data.armatures.new(prefix)
    rig = bpy.data.objects.new(prefix, data)
    bpy.context.collection.objects.link(rig)
    bpy.context.view_layer.objects.active = rig
    bpy.ops.object.mode_set(mode='EDIT')
    joints = {}

    def joint(name, parent, delta):
        pivot = joints[parent] + Vector(delta) if parent else Vector(delta)
        joints[name] = pivot
        bone = data.edit_bones.new(prefix + name)
        # Parallel rest axes keep the game pose independent of edit-bone rolls.
        bone.head, bone.tail = pivot, pivot + Vector((0, .06, 0))
        if parent:
            bone.parent = data.edit_bones[prefix + parent]

    joint('Hips', None, (0, 0, .99))
    joint('Chest', 'Hips', (0, 0, 0))
    joint('Head', 'Chest', (.018, 0, .62))
    joint('Belt', 'Chest', (.153, 0, .06))
    for s, name in [(1, 'Lead'), (-1, 'Rear')]:
        joint(name + 'Thigh', 'Hips', (0, s * .099, 0))
        joint(name + 'Shin', name + 'Thigh', (0, 0, -.46))
        joint(name + 'Foot', name + 'Shin', (0, 0, -.45))
        joint(name + 'Arm', 'Chest', (0, s * .218, .493))
        joint(name + 'Elbow', name + 'Arm', (0, 0, -.295))
    bpy.ops.object.mode_set(mode='OBJECT')
    return rig, joints


def shin_print(m, side, name, accent):
    # Stroke lettering follows the calf taper. No font or decal dependencies.
    strokes = {
        'C': [(3,0,0,0),(0,0,0,4),(0,4,3,4)],
        'H': [(0,0,0,4),(3,0,3,4),(0,2,3,2)],
        'U': [(0,0,0,4),(3,0,3,4),(0,4,3,4)],
        'N': [(0,0,0,4),(0,0,3,4),(3,0,3,4)],
        'G': [(3,0,0,0),(0,0,0,4),(0,4,3,4),(3,4,3,2),(3,2,2,2)],
        'O': [(3,0,0,0),(0,0,0,4),(0,4,3,4),(3,0,3,4)],
    }

    def point(i, u, v):
        z = -.105 - .047 * i - .01 * u
        return (.011 * (v-2)*side - .008, side*(.085 - max(0, -z-.18)*.068), z)

    for i, letter in enumerate(name):
        for x,y,u,v in strokes[letter]:
            m.beam(point(i,x,y), point(i,u,v), .008, INK)
    m.beam(point(-1,2,0), point(-1,2,4), .012, accent)


def dobok(m, s, accent, set_joint):
    set_joint('Thigh')
    # Alternating pinches in the rings form the pressed seams and trouser folds.
    def crease(i, a, x, y, z):
        fold = 1 + .038 * sin(a * 5 + i*.74)
        return x * fold, y * fold, z + .017 * sin(2 * a + i * 1.6) * sin(i * pi / 8)

    m.loft([(-.495, .059, .056), (-.461, .075, .072), (-.434, .084, .08),
            (-.412, .096, .09), (-.375, .092, .087), (-.225, .114, .105),
            (-.095, .119, .107), (.015, .107, .097), (.066, .074, .078)],
           [FOLD, PEARL, FOLD, WHITE, PEARL, WHITE, PEARL, PEARL, FOLD], deform=crease)
    # Flared split hem, attached to each thigh so it opens during a high kick.
    m.loft([(-.218, .152, .127), (-.21, .152, .127), (-.077, .141, .117),
            (.036, .13, .102), (.076, .116, .094)], [FOLD, WHITE, PEARL, WHITE, FOLD],
           deform=lambda i, a, x, y, z: (x, y, z + .033 * abs(cos(a)) * (1 - i / 4)))
    # A continuous, blended insert closes the knee through deep flexion.
    m.oval((0, 0, -.46), (.082, .08, .085), PEARL, 12, 6)
    set_joint('Shin')
    m.loft([(-.423, .073, .067), (-.406, .075, .067), (-.388, .066, .062),
            (-.355, .079, .073), (-.316, .072, .07), (-.18, .089, .082, -.01),
            (-.094, .087, .083), (-.055, .095, .087), (-.019, .087, .082),
            (.026, .073, .071), (.054, .04, .043)],
           [FOLD, WHITE, FOLD, WHITE, PEARL, WHITE, PEARL, WHITE, FOLD, PEARL, FOLD],
           deform=crease)
    shin_print(m, s, 'HONG' if accent == 'df1835' else 'CHUNG', accent)
    set_joint('Foot')
    m.loft([(-.079, .116, .05, .042), (-.069, .127, .055, .043),
            (-.038, .126, .056, .043), (-.019, .106, .051, .025),
            (.017, .06, .048), (.062, .054, .044)], [BLACK, INK, INK, '444557', INK, BLACK])
    m.loft([(-.066, .061, .054, .13), (-.048, .063, .055, .13),
            (-.03, .054, .049, .124), (-.017, .044, .048, .116)], [INK, PEARL, WHITE, FOLD])
    m.box((.079, 0, -.017), (.036, .087, .022), INK, Matrix.Rotation(.29, 3, 'Y'))
    m.box((.079, 0, -.005), (.013, .058, .004), accent, Matrix.Rotation(.29, 3, 'Y'))

    set_joint('Arm')
    # One sleeve from wrist to shoulder. Extra fabric at the outside of the
    # elbow compensates for the loss of volume during a deep guard.
    m.loft([(-.521, .058, .06), (-.51, .065, .064), (-.488, .061, .058),
            (-.461, .075, .069), (-.403, .075, .071), (-.368, .083, .074),
            (-.34, .079, .076), (-.315, .091, .081, -.01),
            (-.295, .097, .082, -.017), (-.272, .092, .08, -.01),
            (-.256, .079, .077), (-.237, .084, .076), (-.198, .079, .073),
            (-.076, .09, .085), (.012, .085, .081), (.057, .065, .062), (.078, .034, .03)],
           [FOLD, WHITE, PEARL, WHITE, PEARL, WHITE, PEARL, WHITE, PEARL, WHITE,
            PEARL, WHITE, PEARL, WHITE, PEARL, WHITE, PEARL], deform=crease)
    m.box((0, .081 * s, -.104), (.081, .012, .056), INK)
    m.box((0, .088 * s, -.094), (.064, .004, .016), accent)
    m.box((0, .088 * s, -.115), (.064, .004, .012), WHITE)
    set_joint('Elbow')
    m.cylinder((0, 0, -.239), .055, .061, BLACK, 12)
    m.cylinder((0, 0, -.225), .056, .011, accent, 12)
    m.loft([(-.362, .038, .035), (-.346, .063, .05), (-.289, .066, .054),
            (-.271, .059, .052), (-.258, .045, .044)], [INK, '3b3a4c', INK, INK, BLACK], 10)
    for i in range(4):
        m.oval((.045, s * (.034 - i * .022), -.324), (.026, .017, .038), INK, 7, 4)
    m.oval((.046, -.032 * s, -.291), (.026, .024, .042), BLACK, 8, 4)
    m.box((-.06, 0, -.312), (.009, .055, .017), PEARL)


def jacket(m, gear, skin, team, trim, deep):
    m.loft([(-.086, .134, .19), (.016, .14, .182), (.14, .125, .163),
            (.31, .144, .201), (.45, .136, .234), (.511, .121, .24),
            (.552, .099, .183), (.584, .087, .086)], [FOLD, PEARL, FOLD, WHITE, PEARL, WHITE, WHITE, FOLD], 16)
    m.loft([(.528, .081, .077), (.574, .064, .064), (.653, .068, .065, .014)],
           [tint(skin, .65), skin, tint(skin, .68)])
    m.loft([(.028, .147, .19), (.037, .149, .193), (.087, .147, .19), (.098, .145, .188)],
           [BLACK, INK, BLACK, INK], 20)
    m.box((.15, 0, .063), (.045, .075, .053), INK, Matrix.Rotation(.39, 3, 'X'))
    gear.loft([(.101, .138, .175), (.116, .153, .191), (.148, .158, .193),
               (.285, .172, .214), (.396, .166, .219), (.414, .163, .217),
               (.429, .154, .211)], [deep, deep, team, team, team, trim, team], 24)
    for z, x, y, color in [(.138, .159, .194, trim), (.386, .168, .22, trim)]:
        gear.loft([(z, x, y), (z + .006, x, y)], color, 24, caps=False)
    for s in [-1, 1]:
        m.beam((.058, s * .078, .574), (.146, 0, .431), .044, BLACK, .029)
        # White cap sleeves with a team-colour edge over the shoulder.
        path = [(-.125, .396), (-.081, .508), (-.043, .551), (.037, .553),
                (.089, .518), (.126, .4)]
        for (x, z), (u, v) in zip(path, path[1:]):
            m.beam((x, s * .151, z), (u, s * .151, v), .117, WHITE, .019)
            gear.beam((x, s * .21, z), (u, s * .21, v), .012, team)
        gear.beam((-.173, s * .047, .395), (-.157, s * .044, .13), .028, deep)
        for j in range(4):
            h = .16 + .059 * j
            m.beam((-.168 - j * .004, s * .052, h),
                   (-.173 - j * .004, -s * .052, h + .05), .007, INK)
        for j in range(3):
            m.cylinder((.166, .048 * s, .275 + j * .029), .006, .004, WHITE, 8, FRONT)
    gear.cylinder((.168, 0, .351), .026, .006, WHITE, 8, FRONT)
    gear.cylinder((.172, 0, .351), .019, .005, deep, 8, FRONT)
    gear.box((.176, 0, .351), (.003, .021, .008), WHITE)


def head(m, gear, skin, team, trim, deep, ponytail):
    # Profile narrows at the jaw and widens across the cheekbones.
    m.loft([(-.032, .038, .036, .065), (-.013, .068, .059, .039),
            (.035, .086, .079, .022), (.078, .093, .086, .017),
            (.121, .094, .085, .011), (.152, .097, .085, .009),
            (.192, .083, .071)], [tint(skin, .6), skin, skin, skin, tint(skin, .83), skin, skin], 16)
    m.loft([(.046, .012, .015, .108), (.056, .017, .014, .113),
            (.108, .006, .006, .104)], [tint(skin, .6), skin, skin], 8)
    m.oval((.107, 0, .021), (.004, .029, .0035), '753838', 8, 4)
    for s in [-1, 1]:
        tilt = Matrix.Rotation(-.31 * s, 3, 'Z')
        m.oval((.101, .034 * s, .088), (.006, .021, .009), 'fff4da', 8, 4, tilt)
        m.oval((.108, .03 * s, .088), (.004, .008, .009), BLACK, 8, 4)
        m.beam((.111, .013 * s, .101), (.094, .057 * s, .114), .011, '301d26')
        m.beam((.042, .079 * s, .036), (.072, .032 * s, -.035), .016, BLACK)
    m.oval((.072, 0, -.031), (.032, .046, .013), INK)
    # Inner foam visible along the cut edge around the face.
    for s in [-1, 1]:
        gear.oval((.077, s * .085, .112), (.021, .024, .05), team)
    m.oval((-.046, 0, .104), (.086, .096, .118), '211928', 12)
    # Open face foam helmet with shaped cheek wings, ear cups and sunken vents.
    gear.loft([(.005, .117, .104), (.027, .14, .118), (.093, .141, .121),
               (.138, .136, .119), (.169, .13, .117)], [deep, team, team, team, trim], 20,
              arc=(.91, tau - .91), deform=lambda i, a, x, y, z:
              (x - .009, y, z + (.027 * cos(a) if i < 2 else 0)))
    gear.loft([(.132, .133, .114), (.144, .145, .125), (.175, .14, .121),
               (.218, .118, .107), (.247, .077, .071), (.254, .039, .041)],
              [deep, team, team, team, team, trim], 20)
    gear.box((.144, 0, .163), (.006, .044, .019), WHITE)
    for s in [-1, 1]:
        gear.oval((.055, s * .092, .079), (.04, .027, .067), team)
        gear.cylinder((.002, s * .118, .082), .046, .012, trim, 12, SIDE)
        gear.cylinder((.002, s * .125, .082), .035, .008, deep, 12, SIDE)
        gear.cylinder((.002, s * .13, .082), .021, .005, BLACK, 12, SIDE)
        for x, z, y in [(-.063, .062, .112), (-.092, .096, .098), (-.052, .126, .116),
                         (-.065, .173, .108), (.009, .178, .121), (.068, .17, .106)]:
            normal = Vector((x, s*y, max(0, z-.145))).normalized()
            r = normal.to_track_quat('Z', 'Y').to_matrix()
            gear.cylinder((x, s*y, z), .014, .008, deep, 8, r)
            gear.cylinder(Vector((x, s*y, z)) + normal * .005, .01, .003, BLACK, 8, r)
        for x in [-.052, .001, .054]:
            gear.oval((x, s * .05, .24 - abs(x) * .12), (.014, .016, .008), deep, 8, 4)
    if not ponytail:
        for i in range(-2, 3):
            m.oval((-.082, .026*i, .012), (.038, .021, .038 - abs(i)*.005),
                   BLACK, 8, 4, Matrix.Rotation(.42, 3, 'Y'))
    if ponytail:
        m.oval((-.14, 0, .172), (.056, .052, .045), BLACK)
        m.cylinder((-.174, 0, .18), .046, .026, GOLD, 12, FRONT)
        m.loft([(-.175, .008, .006, -.34), (-.11, .024, .022, -.377),
                (-.032, .035, .026, -.374), (.054, .042, .032, -.332),
                (.12, .051, .039, -.289), (.181, .067, .049, -.242),
                (.216, .042, .036, -.224), (.224, .023, .021, -.223)],
               [INK, BLACK, '352034', BLACK, '302132', BLACK, INK, BLACK], 10)


def athlete(name, cloth, foam, red=False):
    rig, joints = skeleton(name)
    m, gear = Mesh(name + 'Dobok', cloth), Mesh(name + 'Hogu', foam)
    skin, team, trim, deep = (('f1b58f', 'df1835', 'ff6654', '8f122c') if red else
                              ('cf845f', '1264df', '5bc8ff', '103b9b'))

    def at(part):
        for mesh in (m, gear):
            mesh.origin(joints[part], name + part)

    at('Chest')
    jacket(m, gear, skin, team, trim, deep)
    at('Head')
    head(m, gear, skin, team, trim, deep, red)
    for s in [-1, 1]:
        at('Belt')
        m.beam((0, .012*s, 0), (.042, s*.089, -.247), .037, BLACK, .014)
        for j in range(1 if s < 0 else 3):
            m.box((.048, s * (.081 - j * .004), -.224 + j * .012), (.006, .035, .006), GOLD)
        label = 'Lead' if s == 1 else 'Rear'
        dobok(m, s, team, lambda part: at(label + part))
    body = m.finish(rig)
    for label in ('Lead', 'Rear'):
        for upper, lower in [('Thigh', 'Shin'), ('Arm', 'Elbow')]:
            parent = body.vertex_groups[name + label + upper]
            child = body.vertex_groups[name + label + lower]
            pivot = joints[label + lower].z
            radius = .057 if upper == 'Thigh' else .051
            for group in [parent, child]:
                for index in m.groups[group.name]:
                    height = m.vertices[index].z - pivot
                    if upper == 'Arm' and height <= -radius and group == parent:
                        parent.remove([index])
                        child.add([index], 1, 'REPLACE')
                    elif abs(height) < radius:
                        weight = .5 + .5 * height / radius
                        parent.add([index], weight, 'REPLACE')
                        child.add([index], 1 - weight, 'REPLACE')
    return rig, body, gear.finish(rig)
