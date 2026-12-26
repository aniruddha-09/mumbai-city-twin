"""Makes the people of the city out of MakeHuman's own body, clothes, hair and skins (CC0).

python3 scripts/people/make.py FOLDER, then node scripts/people/pack.mjs FOLDER. FOLDER holds base.obj, default.mhskel and
default_weights.mhw from github.com/makehumancommunity/makehuman, targets.npz from the makehuman package on PyPI,
and proxies/ and skins/ from the makehuman-data package on npm. Only parts that MakeHuman itself ships are used.
"""
import glob, json, sys
import numpy as np
from PIL import Image, ImageFilter
from scipy.ndimage import distance_transform_edt, gaussian_filter

F = sys.argv[1].rstrip("/") + "/"
rng = np.random.default_rng(4)
# ---- The body ------------------------------------------------------------------------------------------------------
V0, VT, faces, group = [], [], [], ""
for l in open(F + "base.obj"):
    p = l.split()
    if not p: continue
    if p[0] == "v": V0.append([float(x) for x in p[1:4]])
    elif p[0] == "vt": VT.append([float(x) for x in p[1:3]])
    elif p[0] == "g": group = p[1]
    elif p[0] == "f" and group == "body": faces.append([[int(q) - 1 for q in c.split("/")[:2]] for c in p[1:5]])
V0, VT, BODY = np.array(V0), np.array(VT), np.array(faces)
T = np.load(F + "targets.npz")
def morph(m):
    v = V0.copy()
    for k, w in m.items():
        k = "targets/" + k
        if w: v[T[k + ".index"]] += T[k + ".vector"] * (w / 1000)
    return v
skel = json.load(open(F + "default.mhskel")); W0 = json.load(open(F + "default_weights.mhw"))["weights"]
joint = lambda v, bone, end="head": v[skel["joints"][skel["bones"][bone][end]]].mean(0)
# Nine bones: trunk, legs, arms, shins, forearms. The one on the side of +z comes first, which is .R here.
NAMES = ["trunk", "leg+", "leg-", "arm+", "arm-", "shin+", "shin-", "fore+", "fore-"]
W = np.zeros((len(V0), 9)); NECK = np.zeros(len(V0)); SHOULDER = np.zeros(len(V0))
for b, l in W0.items():
    s = 0 if b.endswith(".R") else 1
    k = 1 + s if b.startswith("upperleg") else 5 + s if b.startswith(("lowerleg", "foot", "toe")) else 3 + s if b.startswith("upperarm") else 7 + s if b.startswith(("lowerarm", "wrist", "finger", "metacarpal")) else 0
    for i, w in l:
        W[i, k] += w
        if k == 0 and not b.startswith(("spine", "root", "breast", "clavicle", "shoulder", "pelvis")): NECK[i] += w
        if b.startswith("shoulder01"): SHOULDER[i] += w
W /= np.maximum(W.sum(1, keepdims=True), 1e-9)

def turn(a, b):
    """The rotation that brings direction a to direction b."""
    a, b = a / np.linalg.norm(a), b / np.linalg.norm(b); v = np.cross(a, b); c = a @ b; k = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]]); return np.eye(3) + k + k @ k / (1 + c)
def pose(v):
    """Arms down and legs straight, so that every limb can swing from there. Works on the bare body; clothes follow it."""
    J = {}; parts = [(np.eye(3), np.zeros(3), np.zeros(3))] * 9; sh = {}
    for s, side in enumerate("RL"):
        sx = -1 if side == "R" else 1
        S, E, H = joint(v, "upperarm01." + side), joint(v, "lowerarm01." + side), joint(v, "wrist." + side); d = np.array([sx * 0.1, -1, 0.0])
        R1, R2 = turn(E - S, d), turn(H - E, d); E2 = S + R1 @ (E - S); parts[3 + s] = (R1, S, S); parts[7 + s] = (R2, E, E2); sh[s] = (turn(E - S, (E - S) / np.linalg.norm(E - S) * 0.62 + d * 0.38), S)
        P, K, A = joint(v, "upperleg01." + side), joint(v, "lowerleg01." + side), joint(v, "foot." + side); d = np.array([sx * 0.035, -1, 0.0]); R1, R2 = turn(K - P, d), turn(A - K, d); K2 = P + R1 @ (K - P); parts[1 + s] = (R1, P, P); parts[5 + s] = (R2, K, K2)
        J[s] = dict(hip=P, knee=K2, shoulder=S, elbow=E2)
    out = np.zeros_like(v)
    for k, (R, a, b) in enumerate(parts): out += W[:, [k]] * ((v - a) @ R.T + b)
    for s in (0, 1):
        R, a = sh[s]; m = (SHOULDER * W[:, 0] * ((v[:, 0] < 0) == (s == 0)))[:, None]; out += m * ((v - a) @ R.T + a - v)
    return out, J

HIP, KNEE, SHO, ELB, TOP = 0.62, 0.335, 0.965, 0.68, 1.2
def settle(p, J, w, foot, top):
    """To the size of the game: x ahead, y up, joints of everybody at the same height."""
    m = lambda n: (J[0][n] + J[1][n]) / 2; k = TOP / (top - foot); ys = np.array([foot, m("knee")[1], m("hip")[1], m("shoulder")[1], top]); y = np.interp(p[:, 1], ys, [0, KNEE, HIP, SHO, TOP])
    y = np.where(p[:, 1] < foot, (p[:, 1] - foot) * k, np.where(p[:, 1] > top, TOP + (p[:, 1] - top) * k, y)); arm = w[:, 3] + w[:, 4] + w[:, 7] + w[:, 8]
    q = np.interp(p[:, 1], [m("elbow")[1] - 9, m("elbow")[1], m("shoulder")[1], m("shoulder")[1] + 1], [ELB - 9 * k, ELB, SHO, SHO + k]); y = y * (1 - arm) + q * arm
    zs = np.interp(p[:, 1], ys, [m("knee")[2] - 0.05, m("knee")[2], m("hip")[2], m("shoulder")[2], m("shoulder")[2]]); zs = zs * (1 - arm) + m("shoulder")[2] * arm; return np.stack([(p[:, 2] - zs) * k, y, -p[:, 0] * k], 1)

# ---- The sheet with all the pictures --------------------------------------------------------------------------------
N, TALL = 2048, 1536; SHEET = np.zeros((TALL, N, 4)); SHEET[..., 3] = 255; room = {}
def tile(name, x, y, size, rgba): room[name] = (x, y, size); im = Image.fromarray(np.clip(rgba, 0, 255).astype(np.uint8), "RGBA").resize((size, size), Image.LANCZOS); SHEET[y:y + size, x:x + size] = np.asarray(im).astype(float)
def place(name, uv): x, y, s = room[name]; return np.stack([(x + 0.5 + np.clip(uv[:, 0], 0, 1) * (s - 1)) / N, (y + 0.5 + (1 - np.clip(uv[:, 1], 0, 1)) * (s - 1)) / TALL], 1)
def paint(uv, tri, value, size=512):
    """Draws triangles in the picture of a surface, with a value at each corner."""
    out = np.zeros((size, size, value.shape[1])); hit = np.zeros((size, size), bool); P = np.stack([uv[:, 0] * size - 0.5, (1 - uv[:, 1]) * size - 0.5], 1)
    for t in tri:
        a, b, c = P[t]; x0, y0 = np.maximum(np.floor(np.minimum(np.minimum(a, b), c)).astype(int), 0); x1, y1 = np.minimum(np.ceil(np.maximum(np.maximum(a, b), c)).astype(int), size - 1); d = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])
        if abs(d) < 1e-9 or x1 < x0 or y1 < y0: continue
        X, Y = np.meshgrid(np.arange(x0, x1 + 1), np.arange(y0, y1 + 1)); u = ((X - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (Y - a[1])) / d; v = ((b[0] - a[0]) * (Y - a[1]) - (X - a[0]) * (b[1] - a[1])) / d; k = (u > -0.05) & (v > -0.05) & (u + v < 1.05)
        out[Y[k], X[k]] = value[t[0]] * (1 - u - v)[k][:, None] + value[t[1]] * u[k][:, None] + value[t[2]] * v[k][:, None]; hit[Y[k], X[k]] = True
    return out, hit
def spread(img, hit):
    """Colours run over the edge, so that no seam shows."""
    i = distance_transform_edt(~hit, return_distances=False, return_indices=True); return img[i[0], i[1]]
load = lambda f, mode="RGBA": np.asarray(Image.open(f).convert(mode).resize((512, 512), Image.LANCZOS)).astype(float)
grey = lambda a: a[..., 0] * 0.3 + a[..., 1] * 0.55 + a[..., 2] * 0.15
GREY = 153  # what counts as the plain colour of a cloth, so that folds can be lighter too

def proxy(kind, name):
    j = json.load(open(F + f"proxies/{kind}/{name}/{name}.json")); r, w, o = np.array(j["ref_vIdxs"]), np.array(j["weights"]), np.array(j["offsets"]); f = np.array(j["faces"]).reshape(-1, 10); uv = np.array(j["uvs"][0]).reshape(-1, 2)
    return dict(r=r, w=w, o=o, quad=f[:, 1:5], quv=f[:, 6:10], uv=uv)
def flat(p):
    """One vertex for each pair of place and picture, and triangles."""
    key = np.stack([p["quad"].ravel(), p["quv"].ravel()], 1); u, i = np.unique(key, axis=0, return_inverse=True); q = i.reshape(-1, 4); return u[:, 0], p["uv"][u[:, 1]], np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]])
def pieces(tri, n):
    import scipy.sparse as sp; from scipy.sparse.csgraph import connected_components as cc
    e = np.concatenate([tri[:, [0, 1]], tri[:, [1, 2]]]); return cc(sp.coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (n, n)))[1]

def cloth(name, x, y):
    """Clothes keep their folds and seams, and lose their colour: the game gives them one."""
    p = proxy("clothes", name); vi, uv, tri = flat(p); part = pieces(p["quad"][:, [0, 1, 2]].tolist() + p["quad"][:, [0, 2, 3]].tolist() and np.concatenate([p["quad"][:, [0, 1, 2]], p["quad"][:, [0, 2, 3]]]), len(p["r"]))[vi]
    base = np.einsum("vij,vi->vj", V0[p["r"]], p["w"]) + p["o"]; h = base[vi, 1]; up = np.array([h[part == k].mean() for k in range(part.max() + 1)])[part] > 1.2; dress = np.where(up, 1, 2) if name != "male_casualsuit01" else np.where(h > 1.0, 1, 2)  # that one is all of a piece
    d = F + f"proxies/clothes/{name}/textures/{name}_"; c, ao, nm = (load(d + k + ".png", "RGB") if glob.glob(d + k + ".png") else None for k in ("diffuse", "ao", "normal")); L = grey(c); region, hit = paint(uv, tri, dress[:, None].astype(float)); out = np.full((512, 512), 1.0)
    for k in (1, 2):
        m = hit & (np.abs(region[..., 0] - k) < 0.5)
        if not m.any(): continue
        l = L / np.median(L[m]); soft = gaussian_filter(np.where(m, l, 1.0), 9)
        if k == 1 and "casualsuit04" in name or k == 1 and name.startswith("female_casual"): l = 1 + rng.normal(0, 0.02, l.shape)  # without the badge and the coloured hem
        if name == "male_casualsuit01": l = 1 + (l - 1) * (0.5 if k == 1 else 0.8)
        if name.startswith("female_elegant") and k == 1: l = 1 + (soft - 1) * 0.6 + np.clip(l - soft, -0.12, 0.12) * 0.5
        out[m] = l[m]
    if nm is not None and "casualsuit04" in name or nm is not None and name.startswith("female_casual"): flat_ = region[..., 0] < 1.5; nm[flat_] = gaussian_filter(nm, (7, 7, 0))[flat_]
    if nm is not None: out *= 1 + ((nm[..., 1] - 128) / 128 * 0.5 + (nm[..., 0] - 128) / 128 * 0.25)
    if ao is not None: out *= 0.45 + 0.55 * grey(ao) / 255
    for k in (1, 2):
        m = hit & (np.abs(region[..., 0] - k) < 0.5); out[m] /= np.median(out[m]) if m.any() else 1
    out = spread(np.clip(out, 0.25, 1.6), hit); tile(name, x, y, 512, np.dstack([out * GREY] * 3 + [np.full((512, 512), 255.0)])); return p, vi, uv, tri, dress
def hair(name, x, y, size):
    p = proxy("hair", name); vi, uv, tri = flat(p); c = load(F + f"proxies/hair/{name}/textures/{name if name != 'Braid01' else 'braid01'}_diffuse.png" if glob.glob(F + f"proxies/hair/{name}/textures/{name}_diffuse.png") else glob.glob(F + f"proxies/hair/{name}/textures/*")[0]); L, a = grey(c), c[..., 3]; solid = a > 90; l = np.clip(L / max(np.mean(L[solid]), 1), 0.35, 1.9) ** 0.6
    tile(name, x, y, size, np.dstack([spread(l, solid) * GREY * 0.95] * 3 + [a])); return p, vi, uv, tri

CLOTHES = {n: cloth(n, x, y) for n, x, y in [("male_casualsuit04", 0, 512), ("male_casualsuit03", 512, 512), ("male_casualsuit01", 1024, 512), ("female_casualsuit01", 1536, 512), ("female_elegantsuit01", 0, 1024)]}
HAIR = {n: hair(n, x, y, s) for n, x, y, s in [("short02", 512, 1024, 256), ("short03", 768, 1024, 256), ("short04", 1024, 1024, 256), ("long01", 512, 1280, 256), ("ponytail01", 768, 1280, 256), ("Braid01", 1024, 1280, 256), ("bob01", 1280, 1024, 256)]}
SHOES = {}
for n, x in (("shoes01", 1536), ("shoes02", 1792)): p = proxy("clothes", n); SHOES[n] = (p, *flat(p)); c = load(F + f"proxies/clothes/{n}/textures/{n}_diffuse.png"); c[..., 3] = 255; c[..., :3] = c[..., :3] * 0.42 if n == "shoes01" else grey(c)[..., None] * [1.25, 1.27, 1.3]; tile(n, x, 1024, 256, c)
eye = proxy("eyes", "Low-Poly"); EYES = (eye, *flat(eye)); c = load(glob.glob(F + "proxies/eyes/Low-Poly/textures/*")[0]); iris = (c[..., 1] - c[..., 0] > 6) | (grey(c) < 105); warm = gaussian_filter(iris.astype(float), 1.2)[..., None]; c[..., :3] = c[..., :3] * [0.92, 0.88, 0.86] * (1 - warm) + (grey(c)[..., None] * [0.42, 0.25, 0.15]) * warm; c[..., 3] = 255; tile("eyes", 1280, 1280, 256, c)
BROWS = {}
for n, x, y in (("eyebrow001", 1536, 1280), ("eyebrow006", 1664, 1280), ("eyebrow010", 1536, 1408)): p = proxy("eyebrows", n); BROWS[n] = (p, *flat(p)); c = load(glob.glob(F + f"proxies/eyebrows/{n}/textures/*")[0]); a = np.clip(c[..., 3] * 1.5, 0, 255); c[..., :3] = [22, 15, 12]; c[..., 3] = a; tile(n, x, y, 128, c)
weave = 1 + rng.normal(0, 0.025, (128, 128)); tile("plain", 1664, 1408, 128, np.dstack([weave * GREY] * 3 + [np.full((128, 128), 255.0)]))

quad = BODY[..., 0]; quv = BODY[..., 1]; key = np.stack([quad.ravel(), quv.ravel()], 1); BU, inv = np.unique(key, axis=0, return_inverse=True); BQ = inv.reshape(-1, 4); BTRI = np.concatenate([BQ[:, [0, 1, 2]], BQ[:, [0, 2, 3]]]); BV, BUV = BU[:, 0], VT[BU[:, 1]]; BQ_ALL = BV[BTRI]
def skin(name, x, light, dark, mix, tone, shadow, tache, mouth):
    """A brown skin, with a shadow of a beard or a moustache if there is one. Only what clothes leave free is kept."""
    a, b = load(glob.glob(F + "skins/*/textures/" + light + ".png")[0]), load(glob.glob(F + "skins/*/textures/" + dark + ".png")[0]); la, lb = a[..., :3] / a[256, 440, :3], b[..., :3] / np.maximum(b[256, 440, :3], 1)
    where, hit = paint(BUV, BTRI, np.concatenate([V0[BV], NECK[BV][:, None], (W[BV][:, 3:5].sum(1) + W[BV][:, 7:9].sum(1))[:, None]], 1)); X, Y, Z, n, arm = (where[..., i] for i in range(5)); face = hit & (n > 0.45); c = np.zeros_like(a); c[..., 3] = 255
    ref = face & (np.abs(X) < 0.5) & (Z > 1.0) & (Y > mouth + 0.3); med = lambda q: np.median(q[ref], 0); c[..., :3] = (np.clip(a[..., :3] / med(a[..., :3]), 0, 1.5) ** 0.8 * (1 - mix) + np.clip(b[..., :3] / med(b[..., :3]), 0, 1.35) ** 0.75 * mix) * tone
    noise = gaussian_filter(rng.normal(0, 1, (512, 512)), 0.6) * 0.9; low = np.clip((mouth + 0.1 + np.abs(X) * 0.45 - Y) / 0.16, 0, 1) * np.clip((Y - mouth + 0.95) / 0.3, 0, 1) * np.clip((Z + 0.0) / 0.5, 0, 1); lips = np.exp(-((X / 0.27) ** 2 + ((Y - mouth) / 0.075) ** 2) ** 2)
    if shadow: k = np.clip(low * (1 - lips) * shadow * (0.9 + 0.22 * noise), 0, 0.85) * face; c[..., :3] = c[..., :3] * (1 - k[..., None]) + np.array([30, 22, 19]) * k[..., None]
    if tache: k = np.clip(np.exp(-((X / 0.3) ** 4 + ((Y - mouth - 0.1 + np.abs(X) * 0.2) / 0.034) ** 2)) * (Z > 0.6) * tache * (0.95 + 0.2 * noise), 0, 0.95) * face; c[..., :3] = c[..., :3] * (1 - k[..., None]) + np.array([20, 14, 12]) * k[..., None]
    free = hit & ((n > 0.12) | (arm > 0.55)); c = spread(c, free); tile(name, x, 0, 512, c)
MOUTH = V0[(np.abs(V0[:, 0]) < 0.03) & (np.arange(len(V0)) < 13380) & (V0[:, 2] > 1.2) & (V0[:, 1] > 6.3) & (V0[:, 1] < 7.1)]
MOUTH = float(MOUTH[np.argsort(MOUTH[:, 1])][:, 1].mean()) if len(MOUTH) else 6.7
if __name__ == "__main__" and "--look" in sys.argv: print("mouth", MOUTH, len(T.files))
L2, D2 = "young_lightskinned_male_diffuse2", "young_darkskinned_male_diffuse"
skin("young", 0, L2, D2, 0.4, [172, 122, 90], 0.18, 0, MOUTH); skin("bearded", 512, L2, D2, 0.45, [164, 114, 83], 0.5, 0.75, MOUTH); skin("uncle", 1024, "middleage_lightskinned_male_diffuse", "middleage_darkskinned_male_diffuse", 0.45, [154, 106, 77], 0.12, 1, MOUTH); skin("girl", 1536, "young_lightskinned_female_diffuse2", "young_darkskinned_female_diffuse", 0.3, [174, 122, 90], 0, 0, MOUTH)

# ---- Everybody -----------------------------------------------------------------------------------------------------
def looks(sex, asian=0.2, african=0.12, muscle=0.0, weight=0.0, old=0.0, more={}):
    m = {}; race = dict(caucasian=1 - asian - african, asian=asian, african=african)
    for age, a in (("young", 1 - old), ("old", old)):
        for r, w in race.items(): m[f"macrodetails/{r}-{sex}-{age}"] = w * a
        for mu, x in (("averagemuscle", 1 - abs(muscle)), ("maxmuscle" if muscle > 0 else "minmuscle", abs(muscle))):
            for we, y in (("averageweight", 1 - abs(weight)), ("maxweight" if weight > 0 else "minweight", abs(weight))): m[f"macrodetails/universal-{sex}-{age}-{mu}-{we}"] = m.get(f"macrodetails/universal-{sex}-{age}-{mu}-{we}", 0) + a * x * y
    for r, w in race.items():  # a small smile and open eyes
        for k, x in dict([("mouth-corner-puller", 0.4)] + [(f"eyebrows-{q}-{e}", 0.35) for q in ("left", "right") for e in ("inner-up", "up")]).items(): m[f"expression/units/{r}/{k}"] = w * x
    for k, w in more.items(): assert "targets/" + k + ".index" in T.files, k; m[k] = w
    return m
def person(m, skin_, wear, shoes, hair_, brow, kurta=False):
    raw = morph(m); v, J = pose(raw); out = []
    def on(p): r, w, o = p["r"], p["w"], p["o"]; return np.einsum("vij,vi->vj", v[r], w) + o, np.einsum("vij,vi->vj", W[r], w)
    def rigid(p): r, w, o = p["r"], p["w"], p["o"]; return np.einsum("vij,vi->vj", v[r], w) + o, np.einsum("vij,vi->vj", W[r], w)
    c, vi, uv, tri, dress = CLOTHES[wear]; cp, cw = on(c)
    # An offset was measured on the body with its arms out. It turns with the arm.
    for s, side in enumerate("RL"):
        S, E = joint(V0, "upperarm01." + side), joint(V0, "lowerarm01." + side); R = turn(E - S, np.array([(-1 if s == 0 else 1) * 0.1, -1, 0.0])); k = cw[:, [3 + s]] + cw[:, [7 + s]]; cp += k * (c["o"] @ R.T - c["o"])
    foot = SHOES[shoes]; fp, fw = rigid(foot[0]); low = fp[:, 1].min(); top = v[:13380, 1].max(); fin = lambda p, w: settle(p, J, w, low, top)
    if kurta:  # the skirt of a suit becomes the lower half of a kurta: longer, and it swings with both legs
        hip = J[0]["hip"][1]; skirt = np.isin(np.arange(len(cp)), np.unique(vi[dress == 2])); lo = cp[skirt, 1].min(); y = cp[:, 1]; longer = np.where(skirt & (y < hip), (y - hip) * ((hip - (J[0]["knee"][1] - 0.75)) / (hip - lo)) + hip, y); wide = np.where(skirt, 1.07 + np.clip((hip - longer) / 6, 0, 1) * 0.42, 1); cp = np.stack([cp[:, 0] * wide, longer, (cp[:, 2] - J[0]["hip"][2]) * wide + J[0]["hip"][2]], 1)
        f = np.clip((hip + 0.3 - longer) / 2.6, 0, 0.93) * skirt; side = 1 / (1 + np.exp(-cp[:, 0] * 3.2)); cw = np.where(skirt[:, None], 0, cw); cw[skirt, 0] = 1 - f[skirt]; cw[skirt, 1] = (f * (1 - side))[skirt]; cw[skirt, 2] = (f * side)[skirt]
    arm = np.zeros(len(v)); cut = 0.0
    for s, side in enumerate("RL"):
        S, H = J[s]["shoulder"], J[s]["elbow"]; d = (H - S) / ((H - S) @ (H - S)); arm = np.where(W[:, 3 + s] + W[:, 7 + s] > 0.5, (v - S) @ d, arm); q = cw[:, 3 + s] + cw[:, 7 + s] > 0.5; cut = max(cut, float(((cp[q] - S) @ d).max()) if q.any() else 0)
    gap = (arm > cut - 0.4) & (W[:, [3, 4, 7, 8]].sum(1) > 0.5); chest = (np.abs(v[:, 0]) < 0.6) & (v[:, 1] > J[0]["shoulder"][1] - (1.0 if wear in ("male_casualsuit03", "male_casualsuit01", "female_elegantsuit01") else 0.35)) & (v[:, 2] > 0) & (W[:, 0] > 0.9); keep = (NECK > 0.12) | gap | chest
    legs = (W[:, [1, 2, 5, 6]].sum(1) > 0.6) & (v[:, 1] > low + 0.5) & (v[:, 1] < J[0]["knee"][1] + 0.9) if kurta else np.zeros(len(v), bool)
    def add(p, w, u, t, d, sheet, part): used = np.unique(t); m = np.zeros(len(p), int); m[used] = np.arange(len(used)); out.append((fin(p, w)[used], w[used], place(sheet, u)[used], m[t], np.broadcast_to(d, len(p))[used], np.full(len(used), part)))
    def grow(p, w, t, by):
        n = np.zeros_like(p); a = np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]]); [np.add.at(n, t[:, i], a) for i in range(3)]; return p + n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9) * by
    under = np.clip((J[0]["shoulder"][1] + 0.55 - v[:, 1]) / 0.3, 0, 1) * (W[:, 0] > 0.9); t = BTRI[keep[BV][BTRI].all(1)]; add((v + (grow(v, W, BQ_ALL, -0.13) - v) * under[:, None])[BV], W[BV], BUV, t, 3, skin_, 0)
    if kurta: t = BTRI[legs[BV][BTRI].all(1)]; add(grow(v, W, BV[t], 0.12)[BV], W[BV], np.full_like(BUV, 0.5) + (BUV - 0.5) * 0.9, t, 2, "plain", 1)
    add(cp[vi], cw[vi], uv, tri, np.where(dress == 2, 1, 1) if kurta else dress, wear, 2); add(fp[foot[1]], fw[foot[1]], foot[2], foot[3], 0, shoes, 3)
    for part, sheet, d, k in ((EYES, "eyes", 0, 4), (BROWS[brow], brow, 0, 5), (HAIR[hair_], hair_, 4, 6)): p, w = rigid(part[0]); w = np.eye(9)[np.zeros(len(p), int)]; add(p[part[1]], w[part[1]], part[2], part[3], d, sheet, k)
    P = [np.concatenate([o[i] for o in out]) for i in (0, 1, 2, 4, 5)]; base = np.cumsum([0] + [len(o[0]) for o in out]); tris = np.concatenate([o[3] + b for o, b in zip(out, base)])
    return P + [tris]

A = json.load(open("scripts/people/looks.json")); names = []
ALPHA = SHEET[..., 3]
for k, (name, a) in enumerate(A.items()):
    p, w, u, d, part, t = person(looks(**a["body"]), a["skin"], a["wear"], a["shoes"], a["hair"], a["brow"], a.get("kurta", False)); xy = np.clip((u * [N, TALL]).astype(int), 0, [N - 1, TALL - 1]); lum = SHEET[xy[:, 1], xy[:, 0], :3] / 255
    order = np.argsort(-w, 1)[:, :4]; ww = np.take_along_axis(w, order, 1); ww /= ww.sum(1, keepdims=True); names.append(name)
    with open(F + f"raw-{name}.bin", "wb") as f: f.write(np.array([len(p), len(t)], np.uint32).tobytes()); f.write(p.astype(np.float32).tobytes()); f.write(u.astype(np.float32).tobytes()); f.write(d.astype(np.float32).tobytes()); f.write(order.astype(np.float32).tobytes()); f.write(ww.astype(np.float32).tobytes()); f.write(lum.astype(np.float32).tobytes()); f.write(part.astype(np.float32).tobytes()); f.write(t.astype(np.uint32).tobytes())
    print(name, len(p), "vertices", len(t), "triangles", p.min(0).round(3), p.max(0).round(3))
json.dump(dict(names=names, hip=HIP, knee=KNEE, shoulder=SHO, elbow=ELB), open(F + "names.json", "w")); Image.fromarray(np.clip(SHEET, 0, 255).astype(np.uint8), "RGBA").save(F + "sheet.png"); Image.fromarray(np.clip(SHEET, 0, 255).astype(np.uint8), "RGBA").save("public/people.webp", quality=82, alpha_quality=80, method=6)
