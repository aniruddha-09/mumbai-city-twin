import * as THREE from "three";
export { loadPeople } from "./people";
import { MapControls } from "three/addons/controls/MapControls.js";
import type { City } from "../sim/city";
import { MARATHI } from "../data/station-names";
import type { Frame, Person } from "../sim/messages";
import { place } from "../sim/scenarios";
import type { Closures, IncidentKind, Leg, Scene } from "../sim/simulation";
import { Journey, type DayKind, type Input, type View } from "../game/journey";
import { Roam, type Memory } from "../game/roam";
import { Story } from "../game/story";
import { Town, type Spot } from "../game/town";
import type { Tale } from "../data/my-life";
import { Buildings } from "./buildings";
import { Cast } from "./cast";
import { NAME } from "../data/college";
import { College } from "./college";
import { Students } from "./students";
import { CoachView } from "./coach";
import { BattleView, MatterView } from "./matter";
import { Venues } from "./venues";
import { soil } from "./grain";
import { LEVELS, Post, ratioOf } from "./post";
import { SEEN } from "./seen";
import { SKY } from "./shine";
import { FriendsView } from "./friends";
import { BungalowView } from "./bungalow";
import { SocietyView } from "./society";
import { NEAR, Player } from "./player";
import { Street, TRAIN } from "./street";
import { NIGHT } from "./real";
import { Sky } from "./sky";
import { Crowd } from "./crowd";
import { Ground, OUTSIDE } from "./ground";
import { clearings, makeSights } from "./sights";
import { LANDMARKS, makeLandmarks, MAP_ONLY, Planes } from "./landmarks";
import { Incidents } from "./incidents";
import type { Seat } from "../data/sights";
import { Ribbons, widen } from "./ribbon";
import { Trains } from "./trains";
import { makeTrees } from "./trees";
import { Weather } from "./weather";

export type Tool = "look" | "station" | "flood" | IncidentKind;
/** Name, x, z, area, two nearest suburban stations, buses a day. */
export type Place = [string, number, number, number, number, number, number];
export type Events = { person: (id: number) => void; train: (t: number) => void; station: (index: number) => void; put: (kind: Exclude<Tool, "look" | "station">, x: number, z: number, road: number) => void; place: (p: Place) => void; sight: (s: Seat) => void; /** An area of the gang war. */ turf: (id: string) => void; /** One of the marks of the search. */ mark: (id: string) => void };
/** Something on the map while searching: a friend, a camera or a house. */
export type Mark = { id: string; name: string; note: string; x: number; z: number; look: string };
/** One area of the gang war on the map. parts are names of wards and towns. */
export type Turf = { id: string; name: string; note: string; colour: string; parts: string[]; look: string };
/** How far out the map goes. */
const FAR = 620;
type Label = { el: HTMLElement; x: number; z: number; y: number; rank: number; shown: boolean; w: number; h: number; far: number };

const MAJOR = ["CSMT", "Churchgate", "Dadar", "Bandra", "Andheri", "Kurla", "Borivali", "Ghatkopar", "Thane", "Vashi", "Mumbai Central", "Goregaon", "Malad", "Mira Road", "Virar", "Vasai Road", "Chembur", "Vadala Road", "Mulund", "BKC", "Kandivali", "Lower Parel", "Byculla", "Sion", "Vikhroli", "Santacruz"];
const FLOOD_SIZE = 5;

export class World {
  private readonly renderer: THREE.WebGLRenderer; private readonly scene = new THREE.Scene(); private readonly camera = new THREE.PerspectiveCamera(38, 1, 1, 3000);
  private readonly controls: MapControls; private readonly weather = new Weather(); private readonly ground: Ground; private readonly buildings: Buildings;
  private readonly incidents = new Incidents(); private places: Place[] = []; private readonly locals: (Label & { place: Place | null })[] = []; private here: Label | null = null; private readonly eventLabels = new Map<number, Label>();
  private society: SocietyView | null = null; private villa: BungalowView | null = null; private readonly venues: Venues; private readonly town: Town; private game: { journey: Journey; street: Street; player: Player; cast: Cast; college: College | null; students: Students | null; coach: CoachView; matter: MatterView | null; battle: BattleView | null; view: View; input: Input } | null = null; private roadFlow: Float32Array | null = null; private sceneList: Scene[] = []; private queues: number[] = []; private readonly small: boolean;
  private readonly dome = new Sky(); private readonly planes: Planes; private crowd: Crowd | null = null; private trains: Trains | null = null;
  private last: Frame | null = null; private now: Frame | null = null; private arrived = 0; private gap = 0.1; private time = 8.5 * 3600;
  private readonly labels: Label[] = []; private readonly areaLabels: Label[] = []; private readonly boards: HTMLButtonElement[] = []; private sorted = 0;
  private person: Person | null = null; private route: THREE.Mesh | null = null; private readonly pin: THREE.Group; private readonly ring: THREE.Mesh;
  private flight: { from: THREE.Vector3; to: THREE.Vector3; eye: THREE.Vector3; eyeTo: THREE.Vector3; t: number; time: number } | null = null;
  private tool: Tool = "look"; private readonly timer = new THREE.Timer(); private alive = true; private shadowAge = 1; private shadowsOk: boolean; private readonly still: boolean;
  private readonly watch: ResizeObserver; private inset = { left: 0, right: 0, top: 0, bottom: 0 };

  constructor(private readonly host: HTMLElement, private readonly overlay: HTMLElement, private readonly city: City, blocks: Int32Array, trees: Int32Array, private readonly sights: Seat[], private readonly on: Events) {
    const small = Math.min(window.innerWidth, window.innerHeight) < 600;
    this.still = window.matchMedia("(prefers-reduced-motion: reduce)").matches; this.level = Math.max(small ? 1 : 0, remembered.read()); this.shadowsOk = LEVELS[this.level].shadow > 0; this.small = small; this.town = new Town(city, blocks, []);
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(ratioOf(LEVELS[this.level], window.innerWidth, window.innerHeight)); this.renderer.debug.checkShaderErrors = import.meta.env.DEV; this.renderer.toneMapping = THREE.NeutralToneMapping; this.renderer.toneMappingExposure = 1.32;
    this.renderer.shadowMap.enabled = this.shadowsOk; this.renderer.shadowMap.type = THREE.PCFShadowMap; this.renderer.shadowMap.autoUpdate = false;
    host.append(this.renderer.domElement);

    this.ground = new Ground(city); this.buildings = new Buildings(blocks, small ? 0.6 : 1, clearings(sights), (x, z, r) => this.town.onLane(x, z, r)); this.town.build(this.buildings.shown); this.planes = new Planes(city.runways[0]);
    const { sun, ambient, rain } = this.weather; if (this.town.society) { this.society = new SocietyView(this.town.society); this.scene.add(this.society.group); } this.venues = new Venues(this.town); this.scene.add(this.venues.group); if (this.town.villa) { this.villa = new BungalowView(this.town.villa); this.scene.add(this.villa.group); }
    this.scene.background = this.weather.sky; this.scene.fog = new THREE.Fog(this.weather.sky, 100, 1000);
    this.scene.add(this.ground.group, this.buildings.group, makeLandmarks(city), makeSights(sights), makeTrees(trees, small ? 0.5 : 1, clearings(sights), (x, z, r) => this.town.onLane(x, z, r)), this.planes.group, sun, sun.target, ambient, rain, this.incidents.group);
    sun.castShadow = this.shadowsOk; sun.shadow.mapSize.setScalar(LEVELS[this.level].shadow || 512); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.02;

    const yellow = new THREE.MeshBasicMaterial({ color: "#ffc917", depthTest: false, transparent: true }), black = new THREE.MeshBasicMaterial({ color: "#17181a", depthTest: false, transparent: true });
    this.pin = new THREE.Group(); const drop = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.1, 20).rotateX(Math.PI).translate(0, 0.75, 0), yellow), head = new THREE.Mesh(new THREE.SphereGeometry(0.46, 20, 14).translate(0, 1.42, 0), yellow), eye = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 10).translate(0, 1.42, 0), black);
    drop.renderOrder = head.renderOrder = 30; eye.renderOrder = 31; this.pin.add(drop, head, eye); this.pin.visible = false;
    this.ring = new THREE.Mesh(new THREE.RingGeometry(FLOOD_SIZE * 0.94, FLOOD_SIZE, 64).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#1f7fa3", depthTest: false, transparent: true, opacity: 0.9 })); this.ring.renderOrder = 25; this.ring.visible = false;
    this.ring.add(new THREE.Mesh(new THREE.CircleGeometry(FLOOD_SIZE, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#3f9fc0", depthTest: false, transparent: true, opacity: 0.28 })));
    this.scene.add(this.pin, this.ring, this.dome.mesh);

    this.controls = new MapControls(this.camera, this.renderer.domElement);
    Object.assign(this.controls, { enableDamping: true, dampingFactor: 0.09, minDistance: 1.8, zoomSpeed: 1.7, maxDistance: FAR, maxPolarAngle: 1.32, zoomToCursor: true, screenSpacePanning: false });
    this.controls.addEventListener("start", () => { this.flight = null; });
    this.camera.position.set(-330, 330, 420); this.controls.target.set(-20, 0, 0);
    this.makeLabels(); this.listen();
    this.watch = new ResizeObserver(() => this.resize()); this.watch.observe(host); this.resize();
    this.renderer.setAnimationLoop(() => this.draw());
  }

  // ---- What the page tells the map ---------------------------------------------------------------------

  start(people: number, trainLines: number[]) { this.crowd = new Crowd(people); this.trains = new Trains(this.city, trainLines); this.scene.add(this.crowd.group, this.trains.group); }

  /** Takes the newest moment and gives back the one that is no longer needed. */
  frame(f: Frame): Frame | null {
    const old = this.last, now = performance.now(); if (this.now) this.gap += (Math.min(this.game ? 1.2 : 0.6, (now - this.arrived) / 1000) - this.gap) * 0.2;
    this.arrived = now; this.last = this.now ?? f; this.now = f;
    this.crowd?.show(this.last, f); this.trains?.show(f.trains);
    return old && old !== this.last ? old : null;
  }
  /** After a jump through time there is nothing sensible to slide from. */
  setTime(t: number) { this.time = t; }
  setRoads(speeds: Float32Array) { this.roadFlow = speeds; this.ground.setRoads(speeds); }
  setQueues(queues: number[]) { this.queues = queues; }
  setClosures(c: Closures) {
    this.weather.setFloods(c.floods); this.shadowAge = 9;
    const passed = new Set(c.lines.flatMap((l) => this.city.lines[l].stops.map((s) => s.hub))), served = new Set(this.city.lines.flatMap((l, i) => (c.lines.includes(i) ? [] : l.stops.map((s) => s.hub))));
    this.boards.forEach((b, i) => { b.classList.toggle("shut", c.stations.includes(i)); b.classList.toggle("quiet", passed.has(this.city.stations[i].name) && !served.has(this.city.stations[i].name)); });
  }
  setPlaces(places: Place[]) { this.places = places; }
  /** Marks the place someone searched for and flies down to it. */
  setPlace(p: Place | null, fly = true) {
    if (this.here) { this.here.el.remove(); this.labels.splice(this.labels.indexOf(this.here), 1); this.here = null; }
    if (!p) return;
    if (this.city.stations.some((s) => s.name === p[0] && s.x === p[1]) || this.sights.some((s) => s.name === p[0])) { if (fly) this.flyTo(p[1], p[2], 13, 2.2); return; } // it has a board already
    const el = document.createElement("div"); el.className = "here"; el.textContent = p[0]; this.overlay.append(el);
    this.here = { el, x: p[1], z: p[2], y: 0, rank: -30, shown: false, w: 0, h: 0, far: 900 }; this.labels.push(this.here); this.sorted = 0;
    if (fly) this.flyTo(p[1], p[2], 13, 2.2);
  }
  setScenes(scenes: Scene[], words: (s: Scene) => [string, string]) {
    this.sceneList = scenes; this.incidents.show(scenes);
    if (this.here) { const h = this.here; h.far = scenes.some((s) => s.phase !== "over" && Math.hypot(s.x - h.x, s.z - h.z) < 1.5) ? 0 : 900; } // the name must not hide what is going on
    for (const [id, l] of this.eventLabels) if (!scenes.some((s) => s.id === id && s.phase !== "over")) { l.el.remove(); this.labels.splice(this.labels.indexOf(l), 1); this.eventLabels.delete(id); }
    for (const s of scenes) {
      if (s.phase === "over") continue; let l = this.eventLabels.get(s.id);
      if (!l) { const el = document.createElement("div"); el.className = "event"; el.append(document.createElement("b"), document.createElement("span")); this.overlay.append(el); l = { el, x: s.x, z: s.z, y: 0, rank: -40, shown: false, w: 0, h: 0, far: 900 }; this.labels.push(l); this.eventLabels.set(s.id, l); }
      l.x = s.x; l.z = s.z; const [a, b] = words(s); if (l.el.children[1].textContent !== b || l.el.children[0].textContent !== a) { l.el.children[0].textContent = a; l.el.children[1].textContent = b; l.w = 0; }
    }
  }
  // ---- The game: one person on the street -----------------------------------------------------------------------

  makeJourney(home: Spot, work: Spot, day: DayKind) { return new Journey(this.town, this.trains!.lines, home, work, day); }
  /** A day at the bungalow. */
  makeRoam(saved: Partial<Memory> | null) { return new Roam(this.town, this.trains!.lines, saved); }
  makeStory(tale: Tale) { return new Story(this.town, this.trains!.lines, tale); }
  play(journey: Journey | null) {
    if (this.game) { this.scene.remove(this.game.coach.group); this.game.coach.dispose(); this.trains!.hollow = -1; this.trains!.clear = null; if (this.game.matter) { this.scene.remove(this.game.matter.group); this.game.matter.dispose(); } if (this.game.battle) { this.scene.remove(this.game.battle.group); this.game.battle.dispose(); } this.scene.remove(this.game.street.group, this.game.player.group, this.game.cast.group); if (this.game.college) { this.scene.remove(this.game.college.group); this.game.college.dispose(); } if (this.game.students) { this.scene.remove(this.game.students.group); this.game.students.dispose(); } this.game.cast.dispose(); this.game.street.dispose(); this.game.player.dispose(); this.game = null; }
    const on = !!journey, sun = this.weather.sun; SEEN.on = false; this.beat.length = 0; this.calm = 2; this.overlay.style.display = on ? "none" : ""; this.controls.enabled = !on; this.flight = null; this.ground.plain = on; if (this.roadFlow) this.ground.setRoads(this.roadFlow);
    if (this.crowd) { this.crowd.plain = on; this.crowd.group.visible = !on; } this.dome.mesh.visible = on; this.buildings.close.value = on ? 1 : 0; if (this.trains) this.trains.street = journey; if (this.crowd) { this.crowd.lift.value = on ? 0.002 : 0.02; if (this.last && this.now) this.crowd.show(this.last, this.now); }
    sun.shadow.normalBias = on ? 0.0015 : 0.02; sun.shadow.bias = on ? -0.00012 : -0.0006; this.weather.close = on;
    const houses = this.scene.getObjectByName(MAP_ONLY); if (houses) houses.visible = !on;
    const marker = this.scene.getObjectByName(NAME.short); if (marker) marker.visible = !(journey instanceof Story && journey.college); // the real building is drawn instead
    if (!journey) { this.camera.near = 1; this.resize(); this.camera.position.set(-330, 330, 420); this.controls.target.set(-20, 0, 0); this.overview(2.4); return; }
    const street = new Street(this.town, journey, this.small), player = new Player(this.town, journey), cast = new Cast(this.town, journey), college = journey instanceof Story && journey.college ? new College(journey.college, journey) : null, students = journey instanceof Story && journey.life ? new Students(journey.life, journey) : null; if (students) this.scene.add(students.group); if (college) this.scene.add(college.group); this.scene.add(street.group, player.group, cast.group);
    const coach = new CoachView(); this.scene.add(coach.group); const matter = journey instanceof Story && journey.tale.id === "matter" ? new MatterView() : null; if (matter) this.scene.add(matter.group); const battle = journey instanceof Story && journey.battle ? new BattleView(journey.battle) : null; if (battle) this.scene.add(battle.group); this.game = { journey, coach, matter, battle, street, player, cast, college, students, input: { x: 0, y: 0, run: false, look: 0 }, view: { time: this.time, trains: this.now!.trains, roads: this.roadFlow, scenes: this.sceneList, place: (t) => this.trains!.place(t, this.mix) } }; this.resize();
    // Everything is made ready now, so that nothing stops when it first comes into view.
    if (LEVELS[this.level].fine) (this.post ??= new Post()).prepare(this.renderer, this.scene, this.camera); else this.renderer.compile(this.scene, this.camera);
  }
  /** What the person playing is holding down. look adds up until the next picture. */
  steer(x: number, y: number, run: boolean) { if (this.game) Object.assign(this.game.input, { x, y, run }); }
  turnHead(dx: number, dy: number) { const g = this.game; if (!g) return; g.input.look += dx * 0.005; g.player.pitch = Math.max(-0.1, Math.min(1.1, g.player.pitch + dy * 0.004)); }
  changeEyes() { if (this.game) this.game.player.eyes = !this.game.player.eyes; }
  gameHud() { return this.game?.journey.hud(this.game.view) ?? null; }
  press(id: string) { return this.game?.journey.press(id, this.game.view) ?? false; }
  /** A photo of what is in front of the player, or of the player. */
  private snap: { selfie: boolean; done: (picture: string) => void } | null = null;
  photo(selfie: boolean) { return new Promise<string>((done) => { this.snap = { selfie, done }; }); }
  private develop() { const from = this.renderer.domElement, side = Math.min(from.width, from.height), c = document.createElement("canvas"); c.width = c.height = 480; const g = c.getContext("2d")!; g.imageSmoothingQuality = "high"; g.drawImage(from, (from.width - side) / 2, (from.height - side) / 2, side, side, 0, 0, 480, 480); return c.toDataURL("image/jpeg", 0.82); }
  /** Roads, tracks and stations around the player for the small map. */
  mapData() { return { city: this.city, town: this.town }; }
  private mix = 1;
  /** Real people who are here too. */ private friends: FriendsView | null = null;
  private drawGame(dt: number, t: number) {
    const g = this.game!, j = g.journey, v = g.view; if (!this.now) return; v.time = this.time; v.trains = this.now.trains; v.roads = this.roadFlow; v.scenes = this.sceneList; j.update(dt, g.input, v); g.input.look = 0;
    g.player.update(dt, this.camera, this.camera.aspect < 0.8 ? 1.15 : 1); const snap = this.snap; g.cast.quiet = !!snap; const was = snap && this.camera.position.clone(); if (snap?.selfie && !g.player.eyes) { const s = j.mode === "drive" ? 0.26 : 0.145, a = j.heading + 0.22; this.camera.position.set(j.x + Math.cos(a) * s, j.height + 0.068, j.z + Math.sin(a) * s); this.camera.lookAt(j.x - Math.cos(a) * 0.03, j.height + 0.055, j.z - Math.sin(a) * 0.03); } this.camera.near = NEAR; this.camera.far = 76; this.camera.updateProjectionMatrix(); const reach = this.small ? 1.9 : 3; SEEN.look(this.camera, j, reach * Math.min(2.2, 1.42 / Math.max(0.5, this.weather.direction.y)));
    const w = this.weather, hour = j.hour ?? (this.time / 3600) % 24; w.update(hour, dt); this.buildings.night.value = w.night; widen.value = 1; soil.value = 1; SKY.uSkyLow.value.copy(w.sky); SKY.uSkyHigh.value.copy(w.sky).multiply(this.deep); SKY.uEarth.value.copy(w.ambient.groundColor).multiplyScalar(0.55 * (1 - w.night * 0.7));
    NIGHT.value = w.night; this.trains!.hollow = j.mode === "train" ? j.train : -1; this.trains!.clear = j.mode === "train" && !g.player.eyes ? j.coachAt : null; this.trains!.update(this.mix, TRAIN); g.coach.update(j, v, g.player.eyes); if (g.matter && j instanceof Story) g.matter.update(j.matter, t); g.battle?.update(t); this.society?.update(t, dt, j, w.night, g.player.eyes); this.villa?.update(t, j, w.night, g.player.eyes); this.venues.update(t, j, g.player.eyes, this.camera); this.ground.update(dt, w.night, 6); this.incidents.update(this.still ? 1 : t, dt, 0.075);
    g.street.update(dt, t, this.queues, this.roadFlow, this.sceneList.filter((s) => s.phase !== "over" && s.kind !== "breakdown")); g.college?.update(t, g.player.eyes); if (g.students && g.college) { g.students.group.visible = g.college.group.visible; if (g.students.group.visible) g.students.update(dt, t, this.camera.position); } g.cast.hideFirst = g.player.eyes; g.cast.update(dt, t, this.camera.position); if (j instanceof Roam && (j.together || this.friends)) { if (!this.friends) { this.friends = new FriendsView(this.town); this.scene.add(this.friends.group); } this.friends.update(dt, t, j, this.camera.position); }
    g.street.see(); const fog = this.scene.fog as THREE.Fog; fog.near = 5; fog.far = 70;
    this.dome.update(this.camera.position, w.sky, w.direction, w.sun.color, w.night, t); this.v.set(j.x, 0, j.z); if (this.shadowsOk) this.steady(this.v, w.direction, (reach * 2) / w.sun.shadow.mapSize.x); w.sun.position.copy(this.v).addScaledVector(w.direction, 60); w.sun.target.position.copy(this.v);
    // The shadows are drawn anew in every second picture.
    if (this.shadowsOk && (this.turn = !this.turn)) { const cam = w.sun.shadow.camera; w.sun.castShadow = true; cam.left = cam.bottom = -reach; cam.right = cam.top = reach; cam.near = 40; cam.far = 75; w.sun.shadow.normalBias = Math.max(0.0032, ((reach * 2) / w.sun.shadow.mapSize.x) * 1.7); cam.updateProjectionMatrix(); this.renderer.shadowMap.needsUpdate = true; }
    this.easeOff(dt); const q = LEVELS[this.level]; if (q.fine) (this.post ??= new Post()).render(this.renderer, this.scene, this.camera, q.ao, w.night); else this.renderer.render(this.scene, this.camera);
    if (snap) { snap.done(this.develop()); this.camera.position.copy(was!); this.snap = null; }
  }
  private turn = false; private post: Post | null = null; private level = 0; private readonly deep = new THREE.Color(0.5, 0.72, 0.95); private readonly right = new THREE.Vector3(); private readonly top = new THREE.Vector3();
  /** Moves the shadows in whole pixels, so that their edges do not crawl while walking. */
  private steady(p: THREE.Vector3, sun: THREE.Vector3, pixel: number) { const { right, top } = this; right.set(0, 1, 0).cross(sun).normalize(); top.copy(sun).cross(right); const a = p.dot(right), b = p.dot(top); p.addScaledVector(right, Math.round(a / pixel) * pixel - a).addScaledVector(top, Math.round(b / pixel) * pixel - b); }

  /** The whole city in the colours of the gangs, until it is given null. */
  setWar(turfs: Turf[] | null) {
    if (!turfs) { if (!this.war) return; this.war.forEach((l) => l.el.remove()); this.war = null; this.controls.maxDistance = FAR; this.ground.setOwners(null); this.sorted = 0; return; }
    if (!this.war) { this.labels.forEach((l) => { l.shown = false; l.el.style.display = "none"; }); this.war = []; this.controls.maxDistance = FAR * 1.3; }
    const at = (name: string) => this.areaNames.indexOf(name), colours: (string | null)[] = this.areaNames.map(() => null);
    for (const t of turfs) {
      for (const p of t.parts) colours[at(p)] = t.colour; let l = this.war.find((x) => x.id === t.id);
      if (!l) { const el = document.createElement("button"); el.type = "button"; el.append(document.createElement("b"), document.createElement("span")); el.addEventListener("click", () => this.on.turf(t.id)); this.overlay.append(el); const c = t.parts.map((p) => this.areaLabels[at(p)]); l = { id: t.id, parts: t.parts.map(at), el, x: c.reduce((n, p) => n + p.x, 0) / c.length, z: c.reduce((n, p) => n + p.z, 0) / c.length, y: 0, rank: 0, shown: false, w: 0, h: 0, far: 1200 }; this.war.push(l); }
      l.el.className = `turf ${t.look}`; l.el.style.setProperty("--gang", t.colour); l.el.children[0].textContent = t.name; l.el.children[1].textContent = t.note; l.rank = ["picked", "attacked", "open", "own", "locked"].findIndex((k) => t.look.includes(k)); l.w = 0;
    }
    this.ground.setOwners(colours); this.sorted = 0;
  }
  private war: (Label & { id: string; parts: number[] })[] | null = null; private areaNames: string[] = [];
  /** Flies to an area of the war, or back up to see all of them. */
  showTurf(id: string | null, seconds = 2.2) { const l = this.war?.find((x) => x.id === id), tall = this.camera.aspect < 0.9; if (l) this.flyTo(l.x, l.z, tall ? 330 : 270, seconds, [-0.3, 0.9, 0.55]); else this.flyTo(tall ? -10 : -8, tall ? -60 : -76, tall ? 700 : 760, seconds, [-0.2, 1.1, 0.5]); }
  /** The area of the war at a point of the map. */
  private turfAt(p: { x: number; z: number }) { const ward = this.city.wards.findIndex((w) => w.rings.some((r) => inside(r, p.x, p.z))), town = OUTSIDE.find((o) => p.x > o.x0 && p.x < o.x1 && p.z > o.z0 && p.z < o.z1), i = ward >= 0 ? ward : town ? this.areaNames.indexOf(town.name) : -1; return this.war?.find((l) => l.parts.includes(i))?.id; }

  private marks: (Label & { id: string })[] = [];
  /** Puts friends, houses and known stops on the map. */
  setMarks(marks: Mark[]) {
    for (const l of this.marks.filter((l) => !marks.some((m) => m.id === l.id))) { l.el.remove(); this.labels.splice(this.labels.indexOf(l), 1); } this.marks = this.marks.filter((l) => marks.some((m) => m.id === l.id));
    marks.forEach((m, i) => { let l = this.marks.find((x) => x.id === m.id); if (!l) { const el = document.createElement("button"); el.type = "button"; el.append(document.createElement("b"), document.createElement("span")); el.addEventListener("click", () => this.on.mark(m.id)); this.overlay.append(el); l = { id: m.id, el, x: m.x, z: m.z, y: 0, rank: 0, shown: false, w: 0, h: 0, far: 1200 }; this.marks.push(l); this.labels.push(l); } l.x = m.x; l.z = m.z; l.rank = i - 100; if (l.el.className !== `mark ${m.look}` || l.el.children[0].textContent !== m.name || l.el.children[1].textContent !== m.note) { l.el.className = `mark ${m.look}`; l.el.children[0].textContent = m.name; l.el.children[1].textContent = m.note; l.w = 0; } }); this.sorted = 0;
  }
  /** Stops drawing while something else covers the whole map. */
  rest(on: boolean) { this.resting = on; } private resting = false;
  /** Follows a train until it is given -1. */
  chase(train: number) { if (train < 0) { this.setPerson(null); return; } const at = this.trains!.place(train, 1); this.setPerson({ id: -1 - train, from: "", to: "", left: 0, state: 0, stuck: false, waited: 0, place: "", at: [at[0], at[1]], train, legs: [], before: 0, done: false }); }

  setReach(minutes: Float32Array | null) { this.ground.setReach(minutes); }
  /** Turns slowly around the place in view, for the tour. */
  setSpin(on: boolean) { this.controls.autoRotate = on && !this.still; this.controls.autoRotateSpeed = 0.9; }
  setTrip(legs: Leg[]) { this.trip = legs; this.drawRoute(); }
  setTool(tool: Tool) { this.tool = tool; this.host.dataset.tool = tool; this.overlay.dataset.tool = tool; this.ring.visible = false; }
  setInset(inset: { left: number; right: number; top: number; bottom: number }) { this.inset = inset; this.resize(); }

  setStuck(areas: { name: string; count: number; index: number }[], share: number[]) {
    this.ground.setStuck(share);
    this.areaLabels.forEach((l, i) => {
      const a = areas.find((x) => x.index === i); l.rank = a ? -10 : 1e9;
      if (a) { const text = `${a.count.toLocaleString("en-IN")} stuck`; const b = l.el.lastElementChild!; if (b.textContent !== text) { b.textContent = text; l.w = 0; } }
    });
  }

  setPerson(p: Person | null) {
    const fresh = p && p.id !== this.person?.id; this.person = p; this.pin.visible = !!p;
    this.drawRoute(); if (!p) return;
    if (fresh) { this.pin.position.set(p.at[0], 0.05, p.at[1]); this.flyTo(p.at[0], p.at[1], Math.min(this.distance(), 60)); this.chasing = true; }
  }

  private trip: Leg[] = [];
  /** The way of the person being followed, or else the trip someone asked for. */
  private drawRoute() {
    if (this.route) { this.scene.remove(this.route); this.route.geometry.dispose(); this.route = null; }
    const p = { legs: this.person?.legs.length ? this.person.legs : this.trip };
    const r = new Ribbons(), black = new THREE.Color("#17181a");
    for (const l of p.legs) if (l.path.length >= 4) r.add(l.path, 0.2, black);
    for (const l of p.legs) if (l.path.length >= 4) r.add(l.path, 0.12, new THREE.Color(l.mode === "train" ? this.city.lines[l.line].colour : l.mode === "walk" ? "#ffffff" : "#ffc917"));
    if (p.legs.some((l) => l.path.length >= 4)) { this.route = r.mesh({ lit: false, depthTest: false, transparent: true, limit: 7 }); this.route.position.y = 0.05; this.route.renderOrder = 20; this.scene.add(this.route); }
  }

  private chasing = false;
  flyTo(x: number, z: number, distance = 70, seconds = 1.6, direction?: [number, number, number]) {
    this.chasing = !!this.person && Math.hypot(x - this.pin.position.x, z - this.pin.position.z) < 1;
    const to = new THREE.Vector3(x, 0, z), way = direction ? new THREE.Vector3(...direction) : this.camera.position.clone().sub(this.controls.target); way.normalize(); if (!direction) { way.y = Math.max(way.y, 0.55); if (distance < 30) way.y = Math.min(way.y, 0.75); way.normalize(); }
    this.flight = { from: this.controls.target.clone(), to, eye: this.camera.position.clone(), eyeTo: to.clone().addScaledVector(way, distance), t: 0, time: this.still ? 0.01 : seconds };
  }
  /** Shows the city as the picture behind a menu, or gives the camera back with null. */
  private covered = false; private skipped = 0;
  /** While a full screen lies over the city it is drawn only now and then, enough to have everything ready behind it. */
  cover(on: boolean) { this.covered = on; }
  overview(seconds = 2.4) { const tall = this.camera.aspect < 0.9; this.flyTo(tall ? -14 : -20, tall ? -50 : -40, tall ? 760 : 680, seconds, tall ? [-0.28, 1.1, 0.55] : [-0.72, 0.86, 0.42]); }
  closer(x: number, z: number) { this.flyTo(x, z, Math.min(this.distance(), 5.5), 1.6); }
  zoom(by: number) { const t = this.person ? this.pin.position : this.controls.target; this.flyTo(t.x, t.z, Math.max(2, Math.min(600, this.distance() * by)), 0.45); }
  private distance() { return this.camera.position.distanceTo(this.controls.target); }

  dispose() { this.alive = false; this.renderer.setAnimationLoop(null); this.watch.disconnect(); this.controls.dispose(); this.renderer.dispose(); this.renderer.domElement.remove(); this.overlay.replaceChildren(); }

  // ---- Labels ----------------------------------------------------------------------------------------------

  private makeLabels() {
    const lines = new Map<string, number>(); for (const l of this.city.lines) for (const s of l.stops) lines.set(s.hub, (lines.get(s.hub) ?? 0) + (l.kind === "local" ? 2 : 1));
    const local = new Set(this.city.lines.filter((l) => l.kind === "local").flatMap((l) => l.stops.map((s) => s.hub)));
    this.city.stations.forEach((s, i) => {
      const b = document.createElement("button"); b.type = "button"; b.className = local.has(s.name) ? "board" : "board metro"; b.setAttribute("aria-label", `${s.name} station`);
      const marathi = MARATHI[s.name]; if (marathi) { const m = document.createElement("span"); m.lang = "mr"; m.textContent = marathi; b.append(m); }
      const e = document.createElement("b"); e.textContent = s.name; b.append(e);
      b.addEventListener("click", () => this.on.station(i)); this.overlay.append(b); this.boards.push(b);
      const major = MAJOR.indexOf(s.name);
      this.labels.push({ el: b, x: s.x, z: s.z, y: 0.5, rank: major >= 0 ? major : 60 - (lines.get(s.name) ?? 0), shown: false, w: 0, h: 0, far: major >= 0 ? (major < 11 ? 900 : 330) : local.has(s.name) ? 170 : 110 });
    });
    for (const [name, lon, lat] of LANDMARKS) { const el = document.createElement("i"); el.className = "spot"; el.textContent = name; this.overlay.append(el); const [x, z] = place(lon, lat); this.labels.push({ el, x, z, y: 1, rank: 40, shown: false, w: 0, h: 0, far: 260 }); }
    for (const s of this.sights) {
      const b = document.createElement("button"); b.type = "button"; b.className = `sight ${s.kind === "college" ? "college" : ""}`; b.textContent = s.name; b.addEventListener("click", () => this.on.sight(s)); this.overlay.append(b);
      this.labels.push({ el: b, x: s.x, z: s.z, y: s.kind === "stadium" ? 1 : 0.9, rank: s.rank === 1 ? 14 : s.rank * 40, shown: false, w: 0, h: 0, far: [0, 620, 130, 60][s.rank] });
    }
    const centres = [...this.city.wards.map((w) => centre(w.rings[0])), ...this.city.zones.filter((z) => z[1] < 0).map((z) => [this.city.roadNodes[z[0] * 2], this.city.roadNodes[z[0] * 2 + 1]])];
    const names = [...this.city.wards.map((w) => w.name), ...this.city.zones.filter((z) => z[1] < 0).map((z) => z[4]!)];
    this.areaNames = names; centres.forEach(([x, z], i) => { const el = document.createElement("div"); el.className = "area"; const n = document.createElement("span"), c = document.createElement("b"); n.textContent = names[i]; el.append(n, c); this.overlay.append(el); const l = { el, x, z, y: 0, rank: 1e9, shown: false, w: 0, h: 0, far: 900 }; this.areaLabels.push(l); this.labels.push(l); });
  }

  /** Picks the best-known local names around the middle of the view, once the camera is low enough to tell them apart. */
  private pickLocals(d: number) {
    const t = this.controls.target, reach = d * 0.75, near = d < 62 ? this.places.filter((p) => Math.abs(p[1] - t.x) < reach && Math.abs(p[2] - t.z) < reach && p[0] !== this.here?.el.textContent && !this.sights.some((s) => s.name === p[0])).slice(0, 44) : [];
    for (const l of this.locals) if (l.place && !near.includes(l.place)) { l.place = null; l.rank = 1e9; }
    for (const p of near) {
      if (this.locals.some((l) => l.place === p)) continue;
      let l = this.locals.find((x) => !x.place);
      if (!l) { const el = document.createElement("button"); el.type = "button"; el.className = "local"; el.tabIndex = -1; const made = { el, x: 0, z: 0, y: 0, rank: 1e9, shown: false, w: 0, h: 0, far: 900, place: null as Place | null }; el.addEventListener("click", () => { if (made.place) this.on.place(made.place); }); this.overlay.append(el); this.locals.push(made); this.labels.push(made); l = made; }
      l.place = p; l.x = p[1]; l.z = p[2]; l.el.textContent = p[0]; l.w = 0; l.rank = 200 + near.indexOf(p);
    }
  }

  private readonly v = new THREE.Vector3();
  private placeLabels(dt: number) {
    const W = this.host.clientWidth, H = this.host.clientHeight, d = this.distance(), measure = (this.sorted -= dt) <= 0, taken: [number, number, number, number][] = [];
    if (measure) { this.sorted = 0.16; if (!this.war) this.pickLocals(d); } const labels: Label[] = this.war ?? this.labels;
    const spot = (l: Label) => { this.v.set(l.x, l.y, l.z).project(this.camera); return [(this.v.x * 0.5 + 0.5) * W, (-this.v.y * 0.5 + 0.5) * H]; };
    if (measure) {
      for (const l of [...labels].sort((a, b) => a.rank - b.rank)) {
        const picked = l.el.classList.contains("shut") || l.el.classList.contains("on");
        let show = l.rank < 1e8 && (d < l.far || picked || (this.tool === "station" && d < l.far * 2.2));
        if (show) {
          const [x, y] = spot(l); if (!l.w) { l.el.style.display = "block"; l.w = l.el.offsetWidth; l.h = l.el.offsetHeight; }
          const box: [number, number, number, number] = [x - l.w / 2 - 4, y - l.h - 12, x + l.w / 2 + 4, y];
          show = this.v.z < 1 && box[0] > this.inset.left + 8 && box[2] < W - this.inset.right - 8 && y > 0 && y < H - this.inset.bottom + 20 && (picked || !taken.some((t) => box[0] < t[2] && box[2] > t[0] && box[1] < t[3] && box[3] > t[1]));
          if (show) taken.push(box);
        }
        if (show !== l.shown || (!show && l.el.style.display !== "none")) { l.shown = show; l.el.style.display = show ? "block" : "none"; }
      }
    }
    for (const l of labels) if (l.shown) { const [x, y] = spot(l); l.el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`; }
  }
  select(station: number | null) { this.boards.forEach((b, i) => b.classList.toggle("on", i === station)); this.sorted = 0; }

  // ---- Pointer ------------------------------------------------------------------------------------------------

  private readonly ray = new THREE.Raycaster(); private readonly floor = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  private pointAt(e: PointerEvent) {
    const r = this.renderer.domElement.getBoundingClientRect(), out = new THREE.Vector3();
    this.ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), this.camera);
    return this.ray.ray.intersectPlane(this.floor, out);
  }
  /** The nearest point on any road, so that a flood always lands on one. */
  nearestRoad(p: { x: number; z: number }): [number, number, number] | null {
    const n = this.city.roadNodes; let best = 14 ** 2, at: [number, number, number] | null = null;
    for (const [i, [a, b]] of this.city.roads.entries()) {
      const ax = n[a * 2], az = n[a * 2 + 1], dx = n[b * 2] - ax, dz = n[b * 2 + 1] - az, t = Math.max(0, Math.min(1, ((p.x - ax) * dx + (p.z - az) * dz) / (dx * dx + dz * dz || 1))), x = ax + dx * t, z = az + dz * t, d = (x - p.x) ** 2 + (z - p.z) ** 2;
      if (d < best) { best = d; at = [x, z, i]; }
    }
    return at;
  }
  private listen() {
    const el = this.renderer.domElement; let x = 0, y = 0, down = false;
    el.addEventListener("pointerdown", (e) => { x = e.clientX; y = e.clientY; down = true; });
    el.addEventListener("pointermove", (e) => { if (this.tool === "look" || this.tool === "station" || e.pointerType === "touch") return; const p = this.pointAt(e), at = p && this.nearestRoad(p); this.ring.scale.setScalar(this.tool === "flood" ? 1 : Math.max(0.12, this.distance() * 0.004)); this.ring.visible = !!at; if (at) this.ring.position.set(at[0], 0.06, at[1]); });
    // A label under the pointer must not swallow the scroll wheel.
    this.overlay.addEventListener("wheel", (e) => { e.preventDefault(); el.dispatchEvent(new WheelEvent("wheel", e)); }, { passive: false });
    el.addEventListener("pointerleave", () => { this.ring.visible = false; });
    el.addEventListener("pointerup", (e) => {
      if (!down || Math.hypot(e.clientX - x, e.clientY - y) > 7) { down = false; return; } down = false;
      const p = this.pointAt(e); if (!p) return; if (this.war) { const id = this.turfAt(p); if (id) this.on.turf(id); return; }
      if (this.tool !== "look" && this.tool !== "station") { const at = this.tool === "breakdown" ? ([p.x, p.z, -1] as const) : this.nearestRoad(p); if (at) this.on.put(this.tool, at[0], at[1], at[2]); return; }
      if (this.tool === "station") { let best = Math.max(12, this.distance() * 0.05), found = -1; this.city.stations.forEach((s, i) => { const d = Math.hypot(s.x - p.x, s.z - p.z) * (this.labels[i].shown ? 1 : 2.5); if (d < best) { best = d; found = i; } }); if (found >= 0) this.on.station(found); return; }
      if (!this.now || !this.trains) return;
      const reach = Math.max(0.5, this.distance() * 0.022); let near = reach, who = -1, train = -1;
      for (let i = 0; i < this.now.kind.length; i++) if (this.now.kind[i]) { const d = Math.hypot(this.now.xz[i * 2] - p.x, this.now.xz[i * 2 + 1] - p.z); if (d < near) { near = d; who = i; } }
      for (let t = 0; t < this.now.trains.length / 3; t++) if (this.now.trains[t * 3] >= 0 && this.now.trains[t * 3 + 2] > 0) { const at = this.trains.place(t, 1), d = Math.hypot(at[0] - p.x, at[1] - p.z) * 0.6; if (d < near) { near = d; train = t; } }
      if (train >= 0) this.on.train(train); else if (who >= 0) this.on.person(who);
    });
  }

  // ---- Drawing --------------------------------------------------------------------------------------------------

  private resize() {
    const w = this.host.clientWidth || 1, h = this.host.clientHeight || 1; this.renderer.setPixelRatio(ratioOf(LEVELS[this.level], w, h)); this.renderer.setSize(w, h); this.camera.aspect = w / h; this.camera.fov = this.game ? (w / h < 0.9 ? 68 : 54) : w / h < 0.9 ? 46 : 36;
    // Panels cover part of the picture, so the middle of the view moves to the middle of what is left.
    const { left, right, top, bottom } = this.game ? { left: 0, right: 0, top: 0, bottom: 0 } : this.inset; this.camera.setViewOffset(w, h, (right - left) / 2, (bottom - top) / 2, w, h); this.camera.updateProjectionMatrix(); for (const l of this.labels) l.w = 0;
  }

  /** On a slow device: without the finest effects first, and the edges stay sharp. */
  private readonly beat: number[] = []; /** Seconds in which the speed does not count, as things are still being made ready. */ private calm = 3; private first: { level: number; ms: number } | null = null;
  private easeOff(dt: number) {
    if (document.hidden || (this.calm -= dt) > 0) { this.beat.length = 0; return; } this.beat.push(dt); if (this.beat.length < 45) return;
    // The middle one of the last pictures, so that a single hiccup does not count.
    const ms = [...this.beat].sort((a, b) => a - b)[Math.floor(this.beat.length * 0.55)] * 1000; this.beat.length = 0; if (ms < 21) return;
    if (this.level < LEVELS.length - 1) { this.first ??= { level: this.level, ms }; this.setLevel(this.level + 1); return; }
    // Nothing helped: the device itself allows only so many pictures, to save its battery. Then it may as well look good.
    if (this.first && ms > this.first.ms * 0.93 && ms < 36) { this.setLevel(Math.min(2, Math.max(1, this.first.level))); this.calm = Infinity; } this.first = null;
  }
  private setLevel(level: number) {
    const q = LEVELS[this.level = level], sun = this.weather.sun; this.calm = 0.8; remembered.write(level); if (!q.fine) { this.post?.dispose(); this.post = null; }
    this.shadowsOk = this.renderer.shadowMap.enabled = q.shadow > 0; sun.castShadow = q.shadow > 0; if (q.shadow && sun.shadow.mapSize.x !== q.shadow) { sun.shadow.mapSize.setScalar(q.shadow); sun.shadow.map?.dispose(); sun.shadow.map = null; }
    this.resize();
  }

  private draw() {
    if (!this.alive) return;
    this.timer.update(); const dt = Math.min(0.1, this.timer.getDelta()), t = this.timer.getElapsed(), mix = Math.min(1, (performance.now() - this.arrived) / 1000 / Math.max(0.04, this.gap));
    if (this.game) { this.mix = mix; this.drawGame(dt, t); return; } if (this.resting) return;
    if (this.flight) {
      const f = this.flight; f.t = Math.min(1, f.t + dt / f.time); const k = f.t < 0.5 ? 4 * f.t ** 3 : 1 - (-2 * f.t + 2) ** 3 / 2;
      this.controls.target.lerpVectors(f.from, f.to, k); this.camera.position.lerpVectors(f.eye, f.eyeTo, k); if (f.t >= 1) this.flight = null;
    }
    if (this.person && this.now && this.last) {
      const i = this.person.id, k = this.now.kind[i] & 15; let x: number, z: number;
      if (this.person.train >= 0 && !k && this.trains) { const p = this.trains.place(this.person.train, mix); x = p[0]; z = p[1]; }
      else if (k) { const both = this.last.kind[i] & 15; x = both ? THREE.MathUtils.lerp(this.last.xz[i * 2], this.now.xz[i * 2], mix) : this.now.xz[i * 2]; z = both ? THREE.MathUtils.lerp(this.last.xz[i * 2 + 1], this.now.xz[i * 2 + 1], mix) : this.now.xz[i * 2 + 1]; }
      else { x = this.person.at[0]; z = this.person.at[1]; }
      const mx = x - this.pin.position.x, mz = z - this.pin.position.z; this.pin.position.set(x, 0.05, z); this.pin.scale.setScalar(Math.max(0.28, this.distance() * 0.017));
      // The camera travels with the person once it has caught up with them.
      if (this.flight && this.chasing) { this.flight.to.x += mx; this.flight.to.z += mz; this.flight.eyeTo.x += mx; this.flight.eyeTo.z += mz; }
      else if (!this.flight && Math.hypot(mx, mz) < 20) { this.controls.target.x += mx; this.controls.target.z += mz; this.camera.position.x += mx; this.camera.position.z += mz; }
    }
    this.controls.target.x = Math.max(this.city.box.x0, Math.min(this.city.box.x1, this.controls.target.x)); this.controls.target.z = Math.max(this.city.box.z0, Math.min(this.city.box.z1, this.controls.target.z)); this.controls.target.y = 0;
    this.controls.update();

    const d = this.distance(), hour = (this.time / 3600) % 24, w = this.weather; w.update(hour, dt);
    this.camera.near = Math.max(0.05, d * 0.06); this.camera.far = Math.max(600, d * 9); this.camera.updateProjectionMatrix();
    const fog = this.scene.fog as THREE.Fog; fog.near = d * 1.5 + 90; fog.far = d * 4.2 + 420;
    soil.value = 0; this.buildings.night.value = w.night; widen.value = Math.max(1, Math.min(7, d / 48));
    const grow = Math.min(1.5, 0.1 + d * 0.0044);
    if (this.crowd) { this.crowd.scale.value = grow; this.crowd.mix.value = mix; this.crowd.pulse.value = this.still ? 1 : 0.5 + 0.5 * Math.sin(t * 5); }
    this.trains?.update(mix, Math.max(0.42, Math.min(3.2, d * 0.0105))); this.planes.update(this.still ? 14 : t, Math.max(0.8, Math.min(6, d * 0.02)));
    this.society?.far(w.night); this.villa?.far(w.night); this.venues.far(); this.ground.update(dt, w.night, d); const size = Math.max(0.14, Math.min(3.4, d * 0.0115)); this.incidents.update(this.still ? 1 : t, dt, size); for (const l of this.eventLabels.values()) l.y = size * 2.6; this.crowd?.setNight(w.night);
    w.sun.position.copy(this.controls.target).addScaledVector(w.direction, 260); w.sun.target.position.copy(this.controls.target);
    if (this.shadowsOk) {
      const size = Math.min(150, d * 0.75), cam = w.sun.shadow.camera; w.sun.castShadow = d < 230;
      if ((this.shadowAge += dt) > 0.12) { this.shadowAge = 0; cam.left = cam.bottom = -size; cam.right = cam.top = size; cam.near = 60; cam.far = 460; cam.updateProjectionMatrix(); this.renderer.shadowMap.needsUpdate = true; }
    }
    this.easeOff(dt);
    this.placeLabels(dt);
    if (!this.covered || this.skipped++ % 30 === 0) this.renderer.render(this.scene, this.camera);
  }
}

/** The quality that ran well here the last time. It is forgotten after two days. */
const remembered = {
  read() { try { const [level, day] = (localStorage.getItem("quality") ?? "").split("@").map(Number); return Date.now() / 864e5 - day < 2 && level > 0 && level < LEVELS.length ? level : 0; } catch { return 0; } },
  write(level: number) { try { localStorage.setItem("quality", `${level}@${(Date.now() / 864e5).toFixed(2)}`); } catch { /* private window */ } },
};
/** Whether a point is inside a ring of [x, z, …]. */
const inside = (r: number[], x: number, z: number) => { let on = false; for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if (r[i + 1] > z !== r[j + 1] > z && x < ((r[j] - r[i]) * (z - r[i + 1])) / (r[j + 1] - r[i + 1]) + r[i]) on = !on; return on; };
function centre(ring: number[]) { let x = 0, z = 0, a = 0; for (let i = 0; i < ring.length; i += 2) { const j = (i + 2) % ring.length, c = ring[i] * ring[j + 1] - ring[j] * ring[i + 1]; a += c; x += (ring[i] + ring[j]) * c; z += (ring[i + 1] + ring[j + 1]) * c; } return [x / (3 * a), z / (3 * a)]; }
