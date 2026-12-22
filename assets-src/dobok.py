"""V-neck dobok pattern shared by the Blender wardrobe and the skinned fighters."""
from math import cos, sin, tau, pi
from mathutils import Matrix, Vector
from mesh import tint

COTTON, FOLD, HEM = 'f6f7fa', 'c5cad6', 'e4e7ee'
BLACK, EDGE, GOLD = '10111a', '272939', 'e6b458'


def fabric(m, profile, n, phase=0):
    """Open cuff, folded facing and diagonal compression folds around the joint.
    Profile entries specify height, two radii, forward offset and wrinkle strength.
    """
    def fold(i, a, x, y, z):
        k = profile[i][4]
        u = a + phase
        ridge = .069 * sin(6*u + z*3) + .039 * cos(4*u - z*5)
        pinch = .121 * k * sin(3*u - 1.7*i)
        scale = 1 + ridge + pinch
        dz = k * (.012 * sin(2*u + .95*i) + .006 * cos(u - .68*i))
        return x * scale, y * scale, z + dz + .003 * cos(2*u)

    start = len(m.vertices)
    m.loft([row[:4] for row in profile], COTTON, n, deform=fold, caps=False)
    for i, row in enumerate(profile):
        for j in range(n):
            angle = tau*j/n + phase
            dim = .895 + .11 * sin(6*angle + row[0]*3)
            dim += row[4] * .14 * sin(3*angle - 1.7*i)
            color = ['858a9b', FOLD, HEM, COTTON, HEM, COTTON][i] if i < 6 else COTTON
            m.colors[start+i*n+j] = tint(color, dim)


def trousers(m, side):
    # Waist to ankle in a single skin, with extra room above and behind the knee.
    fabric(m, [
        (-.848,.073,.069,0,0), (-.889,.076,.072,0,0),
        (-.890,.082,.078,0,0), (-.883,.083,.079,0,0),
        (-.869,.082,.078,0,0), (-.865,.081,.077,0,0),
        (-.826,.082,.078,0,.3), (-.805,.090,.081,-.003,.75),
        (-.778,.081,.079,0,.6), (-.711,.091,.086,-.006,.32),
        (-.579,.096,.091,-.005,.45), (-.535,.104,.096,-.004,1),
        (-.51,.094,.089,0,.7), (-.484,.101,.096,.005,.58),
        (-.46,.097,.093,.009,.15), (-.434,.101,.095,.003,.53),
        (-.412,.097,.091,0,.75), (-.39,.11,.097,0,1),
        (-.354,.105,.095,0,.62), (-.28,.112,.101,0,.38),
        (-.177,.115,.098,0,.42), (-.11,.105,.09,0,.4),
        (-.08,.098,.088,0,.28), (.023,.082,.074,0,.12), (.055,.064,.068,0,0)
    ], 16, .23*side)


def sleeve(m, side):
    fabric(m, [
        (-.493,.065,.064,0,0), (-.533,.067,.066,0,0),
        (-.534,.073,.071,0,0), (-.526,.073,.071,0,0),
        (-.503,.072,.069,0,0), (-.499,.071,.069,0,0),
        (-.455,.077,.074,0,.42), (-.42,.085,.081,-.002,.77),
        (-.39,.079,.076,0,.98), (-.36,.09,.082,0,1),
        (-.337,.081,.078,0,.7), (-.31,.1,.086,-.009,.44),
        (-.295,.104,.087,-.016,.1), (-.27,.099,.086,-.01,.51),
        (-.246,.084,.081,0,.65), (-.22,.094,.084,0,.9),
        (-.193,.086,.081,0,.47), (-.136,.093,.086,0,.3),
        (-.056,.099,.092,0,.22), (.008,.095,.086,0,.26),
        (.047,.082,.067,-.002,.22), (.06,.054,.043,0,.06), (.062,.003,.003,0,0)
    ], 16, .33*side)
    # Small woven sleeve mark.
    m.box((0, .09*side, -.115), (.048,.007,.036), BLACK)
    m.beam((-.016,.094*side,-.123), (0,.094*side,-.106), .005, GOLD)
    m.beam((.016,.094*side,-.123), (0,.094*side,-.106), .005, GOLD)


def strip(m, rings, colors):
    n = len(rings[0])
    faces = []
    for i in range(len(rings)-1):
        for j in range(n):
            a, b = i*n+j, i*n+(j+1)%n
            faces.append((a,b,b+n,a+n))
    m.add([p for ring in rings for p in ring], faces,
          [c for c in colors for _ in range(n)], True)


def symmetric(half):
    return half + [(x,-y,z) for x,y,z in half[-2:0:-1]]


def jacket(m):
    # A continuous neck opening. The binding stands up at the nape and folds
    # forward onto the chest. Corresponding points run from the V to the spine.
    outer = symmetric([
        (.147,0,.304), (.144,.037,.36), (.135,.056,.417),
        (.121,.078,.48), (.093,.094,.526), (.057,.107,.554),
        (.02,.113,.568), (-.021,.111,.568), (-.049,.097,.565),
        (-.074,.077,.558), (-.087,.054,.555), (-.096,.027,.552), (-.099,0,.551)])
    inner = symmetric([
        (.139,0,.387), (.135,.012,.414), (.128,.025,.452),
        (.111,.041,.498), (.089,.055,.542), (.06,.067,.572),
        (.027,.076,.594), (-.006,.079,.606), (-.035,.073,.61),
        (-.057,.06,.611), (-.07,.041,.611), (-.077,.021,.611), (-.079,0,.611)])
    n = len(outer)
    rings = []
    for z,rx,ry,wrinkle in [
        (-.034,.142,.188,.4), (.05,.135,.178,.24), (.096,.131,.17,.65),
        (.126,.139,.176,.81), (.148,.14,.177,.78), (.196,.139,.182,.62),
        (.254,.143,.188,.52), (.29,.146,.195,.33)]:
        ring = []
        for i in range(n):
            a = tau*i/n
            k = 1 + wrinkle * (.071*sin(9*a+6*z) + .044*cos(6*a-18*z))
            ring.append((rx*k*cos(a),ry*k*sin(a),z + .011*wrinkle*sin(4*a + z*32)))
        rings.append(ring)
    # Round shoulder caps are tucked inside the sleeves.
    shoulder = symmetric([
        (.147,0,.299), (.145,.046,.346), (.139,.091,.399),
        (.127,.138,.456), (.108,.181,.495), (.075,.206,.531),
        (.021,.231,.553), (-.043,.207,.532), (-.086,.187,.503),
        (-.116,.15,.479), (-.133,.106,.466), (-.144,.059,.455), (-.148,0,.449)])
    for t in [.34,.66,1]:
        ring = []
        for i, (a,b) in enumerate(zip(rings[7],shoulder)):
            p = Vector(a).lerp(Vector(b), t)
            r = 1 + sin(t*pi) * (.005+.032*sin(2.55*i+t))
            ring.append((p.x*r,p.y*r,p.z))
        rings.append(ring)
    rings.append([Vector(a).lerp(Vector(b),.49) + Vector((0,0,.009))
                  for a,b in zip(shoulder,outer)])
    rings.append(outer)
    start = len(m.vertices)
    strip(m, rings, [FOLD,HEM,FOLD,COTTON,HEM]+[COTTON]*8)
    for i in range(2,12):
        for j in range(n):
            a = j*tau/n
            dim = .91 + .1*sin(9*a+i*.21) + .042*cos(6*a-i*.47)
            m.colors[start+i*n+j] = tint(COTTON,dim)

    def piping(t, thickness):
        result = []
        for i,(a,b) in enumerate(zip(outer,inner)):
            v = Vector(a).lerp(Vector(b),t)
            normal = Vector((v.x, v.y, max(0, v.z-.47))).normalized()
            result.append(v + normal*thickness)
        return result
    strip(m,[outer,piping(.02,.005),piping(.1,.007),piping(.16,.007),
             piping(.87,.007),piping(.95,.007),piping(1,.004),piping(1,-.004),piping(.79,-.006)],
          [BLACK,EDGE,BLACK,EDGE,BLACK,EDGE,BLACK,BLACK,EDGE])
    # Woven label at the base of the V and two original chest insignia.
    m.box((.15,0,.305),(.007,.081,.044),BLACK)
    m.box((.154,-.023,.305),(.002,.017,.017),GOLD,Matrix.Rotation(pi/4,3,'X'))
    for z,w in [(.311,.034),(.301,.026)]:
        m.box((.155,.012,z),(.002,w,.003),HEM)
    for s in [-1,1]:
        x,y,z = .127,.124*s,.433
        for j in range(3):
            a = (x+.006-j*.004,y+s*(j-.8)*.012,z+.007*j)
            b = (a[0]-.004,a[1]+.01*s,a[2]+.015)
            m.beam(a,b,.008,['b62334','24283c','c79240'][j])


def skirt(m):
    # Pair of slits at the outer seams, with a double-turned bottom edge.
    def drape(i,a,x,y,z):
        spread = max(0, min(1, (.025-z)/.22))
        r = 1 + (.056*sin(8*a+z*4)+.03*cos(5*a-z*7))*(.45+spread*.55)
        hem = .095*abs(sin(a))**42 + .01*cos(4*a+.5)
        return x*r, y*r, z + spread*hem
    start = len(m.vertices)
    m.loft([(-.18,.162,.218),(-.204,.163,.22),(-.205,.169,.223),
            (-.195,.17,.224),(-.187,.168,.223),(-.12,.165,.219),
            (-.048,.161,.215),(.012,.145,.198),(.067,.135,.175)],
           [FOLD,HEM,COTTON,COTTON,HEM,COTTON,COTTON,HEM,FOLD],28,deform=drape,caps=False)
    for i in range(2,8):
        for j in range(28):
            a = j*tau/28
            shade = .90+.13*sin(8*a+i*.1)+.035*cos(5*a-i*.1)
            m.colors[start+i*28+j] = tint(HEM if i==4 else COTTON,shade)


def belt(m):
    def cinch(i,a,x,y,z):
        return x,y,z-.033*max(cos(a),0)**4
    m.loft([(.049,.14,.184),(.05,.15,.196),(.056,.151,.197),
            (.067,.152,.197),(.092,.15,.194),(.104,.149,.193),(.11,.141,.183)],
           [BLACK,BLACK,EDGE,BLACK,BLACK,EDGE,BLACK],24,deform=cinch,caps=False)
    for s in [-1,1]:
        m.box((.153,s*.021,.047),(.033,.082,.047),BLACK,Matrix.Rotation(s*.55,3,'X'))
    for s in [-1,1]:
        m.box((.174,.027*s,.045),(.025,.035,.046),EDGE,Matrix.Rotation(s*.5,3,'X'))
    m.loft([(.013,.016,.022,.176),(.021,.024,.028,.176),
            (.068,.025,.029,.176),(.076,.018,.024,.176)], [BLACK,EDGE,BLACK,EDGE],10)


def belt_end(m, s):
    # Coordinates local to the belt bone. Each tip follows the swing of the knot.
    length = .37 if s == 1 else .326
    rings = []
    for t in [0,.1,.2,.36,.58,.83,.88,.94,.978,1]:
        p = Vector((.018 + .051*sin(t*pi*.87)+.019*t, s*(.024+.066*(1-(1-t)**4)+.01*t),
                    -.017-length*t))
        angle = -.66*s*(1-t)**5 + .07*sin(7*t)
        u = Vector((.0015*sin(t*7),.022*cos(angle),-.022*sin(angle)))
        v = Vector((.005,0,0))
        rings.append([p+v-u,p+v+u,p-v+u,p-v-u])
    strip(m,rings[::-1],[EDGE,BLACK,BLACK,BLACK,BLACK,EDGE,BLACK,BLACK,EDGE,BLACK])
    p = (rings[6][0]+rings[6][1])*.5
    m.box(p+Vector((.001,0,0)),(.003,.016,.016),GOLD,Matrix.Rotation(pi/4,3,'X'))
    for d in [.019,.024]:
        m.box(p+Vector((-.001,0,-d)),(.003,.033,.0025),GOLD)
