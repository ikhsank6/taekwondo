"""Haneul hall. The open camera side allows wide shots at opposite edges of the mat."""
from math import sin, cos, pi, tau, sqrt, exp
from mathutils import Matrix
from mesh import Mesh, surface, tint

DARK, WOOD, RED, TEAL, JADE, GOLD = '311d2b', '693336', 'ae3930', '184042', '36817a', 'dd9957'
FORWARD = Matrix.Rotation(pi / 2, 3, 'X')


def drum(m):
    m.origin((0, 7.3, 1.66))
    for s in (-1, 1):
        m.beam((s * .85, 0, -1.26), (-s * .71, 0, -.29), .128, RED)
        m.box((s * .71, 0, -1.23), (.39, .55, .1), DARK)
    for r, y, h, c in [(.95, .14, .71, DARK), (.932, -.22, .08, GOLD),
                       (.902, -.28, .09, RED), (.826, -.33, .04, 'eeb778'),
                       (.788, -.354, .02, 'b97048'), (.777, -.372, .02, 'f7ce92')]:
        m.cylinder((0, y, 0), r, h, c, 64, FORWARD)
    for j in range(48):
        a = j * tau / 48
        m.cylinder((.866*cos(a), -.333, .866*sin(a)), .018, .022, 'ffd887', 7, FORWARD)
    # Two interlocking coloured lobes of the taegeuk.
    for i, c in enumerate(['c52c32', '16355d']):
        def point(x, z):
            a = i * pi - .42
            return (x*cos(a)-z*sin(a), -.388, x*sin(a)+z*cos(a))
        vertices = []
        for j in range(65):
            x = j / 32 - 1
            z = sqrt(max(0, .25 - (abs(x)-.5)**2)) * (1 if x > 0 else -1)
            vertices.extend([point(.412*x, .412*z), point(.412*x, .412*sqrt(1-x*x))])
        m.add(vertices, [(j, j+2, j+3, j+1) for j in range(0, 128, 2)], c)
    for i in range(3):
        m.box((0, 0, 1.13 + i * .11), (3.11 + .22*i, .52+i*.12, .105), [GOLD, TEAL, RED][i])
    for s in [-1, 1]:
        m.beam((s*1.69, 0, 1.34), (s*1.99, 0, 1.46), .098, RED, .84)


def banner(m, x):
    m.origin((x, 6.64, 2.99))
    m.box((0, 0, 0), (.85, .045, 2.93), 'a5432b')
    m.box((0, -.028, 0), (.778, .021, 2.77), ['dca36a']*4 + ['ffefc7']*4)
    for s in [-1, 1]:
        m.box((s*.35, -.042, 0), (.012, .009, 2.76), GOLD)
        m.box((0, 0, s*1.45), (1, .095, .064), DARK)
    # 태 권 도 drawn as strokes, no external typeface.
    strokes = [[(1,1,5,1),(1,1,1,9),(1,5,4,5),(1,9,5,9),(7,0,7,10),(10,0,10,10),(7,5,10,5)],
               [(0,0,6,0),(6,0,5.5,3),(0,4,7,4),(3,4,3,7),(9,0,9,8),(6,6,9,6),(2,8,2,10),(2,10,10,10)],
               [(1,0,9,0),(1,0,1,5),(1,5,9,5),(5,5,5,9),(0,9,10,9)]]
    for i, glyph in enumerate(strokes):
        def point(u, v):
            return ((u-5)*.047, -.054, .86-i*.635-.047*v)
        for a, b, u, v in glyph:
            m.beam(point(a,b), point(u,v), .063, DARK)
    m.box((.135, -.054, -1.108), (.105, .03, .105), RED)


def wall(m, light, yaw):
    for obj in [m, light]:
        obj.origin((0, 0, 0), yaw=yaw)
    m.box((0, 9.12, 3.4), (18.5, .22, 7.2), DARK)
    for i in range(-4, 5):
        x = i * 2
        light.box((x, 8.98, 3.62), (1.89, .04, 4.88), ['512230']*4 + ['ffcd9c']*4)
        for j in range(7):
            m.box((x + (j - 3)*.272, 8.91, 3.46), (.032, .055, 5.25), WOOD)
        for j in range(9):
            m.box((x, 8.91, 1.33+j*.558), (2, .06, .036), WOOD)
        m.box((x, 8.85, .69), (1.91, .07, 1.24), WOOD)
        for a in [-.45, .45]:
            m.box((x+a, 8.8, .72), (.78, .07, .98), '48232a')
        for z in [1.45, 2.53, 4.78]:
            for s in (-1, 1):
                m.box((x, 8.85, z+.08*s), (2, .08, .045), DARK)
    for z, w, h, c in [(.23, .42, .36, DARK), (.44, .45, .065, GOLD), (1.11, .32, .09, RED),
                       (3.04, .6, .27, WOOD), (3.21, .72, .06, GOLD), (3.32, .71, .16, TEAL),
                       (3.44, .81, .07, JADE), (4.11, .45, .08, RED), (6.0, .8, .32, RED)]:
        m.box((0, 8.12, z), (18, w, h), c)
    for j in range(-24, 25):
        x = j * .37
        for z, h in [(.76, .72), (3.76, .66)]:
            m.box((x, 8.12, z), (.066, .09, h), WOOD)
        m.box((x, 7.69, 3.085), (.128, 1.42, .143), '944039')
        m.box((x, 6.965, 3.085), (.09, .04, .093), GOLD)
    for x in [-7.5, -5, -2.5, 2.5, 5, 7.5]:
        m.loft([(.02,.26,.26), (.27,.23,.23), (.36,.18,.18), (2.74,.157,.157), (6,.19,.19)],
               [DARK, WOOD, '77302c', RED, DARK], 12, p=(x, 7.44, 0))
        for z,r,h,c in [(.32,.213,.055,GOLD), (2.59,.192,.064,GOLD), (2.73,.21,.17,TEAL),
                        (2.83,.246,.041,JADE), (2.97,.267,.19,RED), (3.21,.25,.068,GOLD)]:
            m.cylinder((x,7.44,z), r, h, c, 12)
        for s in [-1, 1]:
            m.beam((x, 7.38, 2.64), (x+s*.54,7.38,3.07), .11, TEAL)
            m.beam((x, 7.31, 2.68), (x+s*.47,7.31,3.07), .033, GOLD)
        if abs(x) != 2.5:
            m.box((x, 6.92, 2.8), (.026, .026, .55), DARK)
            light.loft([(-.302,.106,.106), (-.21,.168,.168), (0,.19,.19),
                        (.21,.168,.168), (.302,.106,.106)],
                       ['ff5832','ff9845','ffec9a','ff9845','ff5832'], 12, p=(x, 6.92, 2.27))
            for z in [1.96, 2.58]:
                m.cylinder((x, 6.92, z), .117, .062, DARK, 12)
            m.cylinder((x, 6.92, 1.84), .034, .2, RED, 8)


def tatami(m):
    # The octagon apothems are 4 m and 3.4 m, matching the simulation.
    def octagon(a, z):
        return [(a*cos(t)/cos(pi/8), a*sin(t)/cos(pi/8), z)
                for t in [(j+.5)*pi/4 for j in range(8)]]

    def band(a, b, color, z):
        m.add(octagon(a,z) + octagon(b,z), [(i, (i+1)%8, (i+1)%8+8, i+8) for i in range(8)], color)

    m.box((0,0,-.116), (12,12,.208), '17284a')
    band(4.05, 4, 'ffd890', .001)
    band(4, 3.4, 'da6230', .001)
    band(3.48, 3.435, 'ffb656', .002)
    band(3.93, 3.51, 'ed812f', .002)
    # Soft pool of light falls off across the weave towards the edges.
    vs, colors, faces = [], [], []
    n = 48
    for i in range(n+1):
        for j in range(n+1):
            x, y = (j-n/2)/6, (i-n/2)/6
            edge = max(abs(x),abs(y),(abs(x)+abs(y))/sqrt(2))
            light = .45 + .65*exp(-.176*(x*x+y*y))
            vs.append((x, y, 0))
            colors.append(tint('334f86' if edge < 3.5 else '223761', light))
            if i*j:
                k = len(vs)-1
                faces.append((k-n-2,k-n-1,k,k-1))
    m.add(vs, faces, colors)
    for a, w in [(3.22,.026),(3.13,.012),(1.68,.018),(1.58,.052)]:
        band(a, a-w, '3c5584', .003)
    for i in range(8):
        m.origin((0,0,0), yaw=i*pi/4)
        for s in [-1,1]:
            m.box((.95*s, 2.81, .003), (.47,.045,.001), '364e7b')
            m.box((1.163*s, 2.69, .003), (.045,.25,.001), '364e7b')
        m.box((0, 3.705, .004), (.44,.039,.001), 'ffe0a5')
        for j in [-1,0,1]:
            m.box((j*.136, 1.35, .003), (.086,.21,.001), '405984')


def hall():
    wood = surface('Lacquer', .85)
    m = Mesh('Haneul', wood)
    light = Mesh('Paper', surface('Paper', .92, True))
    mat = Mesh('Tatami', surface('Tatami', .8))
    tatami(mat)
    m.box((0,0,-.33),(19,19,.22), DARK)
    for j in range(-31,32):
        m.box((j*.3,0,-.162),(.296,18,.115),tint('8d4840', .75 + .18*cos(j*17)))
    for yaw in (0, pi/2, -pi/2):
        wall(m, light, yaw)
    m.origin((0,0,0))
    for i in range(3):
        m.box((0, 7.4+i*.22, .061+i*.145), (9.6-i*.52, 2.59, .15), WOOD)
        m.box((0, 6.105+i*.22, .118+i*.145), (9.6-i*.52,.072,.054), RED)
    m.box((0,8.65,3.65),(4.29,.14,6.2),'512331')
    for j in range(-8,9):
        m.box((j*.244,8.55,3.42),(.034,.054,6.1),WOOD)
    drum(m)
    for x in [-1.84,1.84]:
        banner(m,x)
    # Indirect light on the lacquer, with dark corners and warm lamp pools.
    for index, (x, y, z) in enumerate(m.vertices):
        pool = exp(-((abs(x)-5)**2 + (y-7)**2 + (z-2.27)**2)*1.17)
        shade = (.46 + .46 * exp(-.1*x*x)) * min(1, .47 + .37 * max(0, z))
        if y < 6.1 and z < 0:
            shade = .68
        m.colors[index] = tuple(c * (shade + pool*t) for c, t in
                                zip(m.colors[index], (1.4, .68, .33)))
    # Window light projected across the foam floor, in a separate additive pass.
    sun = Mesh('Sunlight', surface('Sunlight', 1, True))
    for j in range(9):
        for k in range(6):
            points, colors = [], []
            for u, v in [(0,0), (1,0), (1,1), (0,1)]:
                a = j * .379 + u * .349
                b = k * .51 + v * .46
                points.append((.87 + a + .51*b, -.63 + b - .18*a, .005))
                colors.append(tint('d4dfff', (.3+.23*a)*(.18+.65*b/3)))
            sun.add(points, [(0,1,2,3)], colors)
    return m.finish(), light.finish(), mat.finish(), sun.finish()
