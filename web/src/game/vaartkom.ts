import * as T from 'three';
import { U } from '../engine/env.ts';
import { canalAngle, moorings, waterline, slip, quay, north, tubs, localQuay, warehouseYaw, warehousePoint } from '../../../shared/vaartkom.ts';
import { dijle, boardingTime } from './mooring.ts';
import { Marina, berths } from './marina.ts';
import { crossLaunch, crossYacht } from './deck.ts';
import { gates, halfGate, type Cruise } from './boating.ts';
import { Practice } from './rowing.ts';
import { doubleScull } from './scull.ts';
import { Wake, foamCount, foamDuration, LaunchMotion, type Trail } from './boatMotion.ts';
import { helmAxis, launchSeat } from './driverPose.ts';
import { school } from './lesson.ts';
import { animateLesson, wheelCentre } from './skipper.ts';
import { modelFile, pedestrian } from './pedestrian.ts';
import { streetModel } from './streetModel.ts';
import { receiveStreetSun } from './streetLighting.ts';
import { roofClearance } from './roofClearance.ts';

// The water surface is a flat survey in tile 0_0. Keep scenery in one
// quay-local frame, even when crossing tile or reflection boundaries.
function waterfront(glassBase = 20) {
  const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: T.DoubleSide });
  mat.customProgramCacheKey = () => 'Vaartkom';
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.evening = U.uLamps;
    shader.uniforms.glassBase = { value: glassBase };
    shader.fragmentShader =
      `
      uniform float evening, glassBase;
      float havenHash(vec2 q){
        vec3 p=fract(q.xyx*vec3(.1031,.103,.0973));
        p+=dot(p,p.yzx+33.33);
        return fract((p.x+p.y)*p.z);
      }
    ` +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
      #include <color_fragment>
      vec3 pos=vStreetWorld;
      // The warehouse faces along the canal instead of across it.
      vec2 along=pos.x < -6. && pos.z > -895. ? vec2(.11305,-.9936) : vec2(.99252,.12208);
      // Turn the brick courses around the sides of each arcade pier.
      vec3 wallDirection=transformDirectionByInverseViewMatrix(vNormal,viewMatrix);
      if(abs(dot(wallDirection.xz,along))>.707) along=vec2(-along.y,along.x);
      vec2 uv=vec2(dot(pos.xz,along),pos.y);
      float fine=1.-smoothstep(.028,.092,length(fwidth(uv)));
      float fleck=havenHash(floor(uv*62.));
      diffuseColor.rgb*=1.+.14*(fleck-.5)*fine;
      if(vColor.r>vColor.g*2.35 && vColor.r<.54 && pos.y>19.){
        vec2 st=uv*vec2(4.,12.);
        st.x+=mod(floor(st.y),2.)*.5;
        float brick=havenHash(floor(st));
        vec2 joints=abs(fract(st)-.5);
        float mortar=max(smoothstep(.454,.51,joints.x),smoothstep(.40,.5,joints.y));
        diffuseColor.rgb*=.91+.2*brick;
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.43,.34,.28),mortar*fine*.53);
      }
    `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
      if(vColor.b>vColor.r+.048 && vColor.g>vColor.r+.027 && pos.y>glassBase){
        vec3 ray=normalize(vStreetWorld-cameraPosition);
        vec2 ref=uv+vec2(dot(ray.xz,along),ray.y)*18.;
        vec2 cells=abs(fract(ref/vec2(2.84,3.54))-.5);
        float shadow=step(.24,cells.x)+step(.36,cells.y);
        float high=30.+21.*havenHash(floor(ref.xx/21.));
        vec3 reflection=mix(vec3(.069,.09,.11)+vec3(.07,.045,.02)*shadow,vec3(.42,.63,.79),smoothstep(high-.15,high+.15,ref.y));
        float window=havenHash(floor(uv/vec2(4.2,2.95)));
        float warmth=smoothstep(.37,.84,window);
        outgoingLight=outgoingLight*.61+mix(reflection*.51,vec3(1.,.51,.19)*(.05+.72*warmth),evening);
      }
      if(vColor.r>.935&&vColor.g>.75)outgoingLight+=vec3(1.7,.98,.44)*(.1+.9*evening);
      float glow=exp(-pow(abs(mod(uv.x,8.)-4.)*.52,2.))*exp(-abs(pos.y-21.)*.44);
      outgoingLight+=diffuseColor.rgb*evening*(vec3(.17,.18,.23)+vec3(1.,.58,.26)*glow);
      #include <opaque_fragment>
    `,
        );
  };
  return mat;
}

function lettering(text: string, w: number, h: number, tone: string, font = 'bold 110px Arial') {
  const c = document.createElement('canvas'),
    g = c.getContext('2d')!;
  c.width = 1024;
  c.height = 144;
  g.font = font;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.translate(512, 77);
  g.scale(980 / g.measureText(text).width, 1.35);
  g.fillStyle = '#322720';
  g.fillText(text, 2, 4);
  g.fillStyle = tone;
  g.fillText(text, 0, 0);
  const texture = new T.CanvasTexture(c);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 4;
  return new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: texture, alphaTest: 0.27 }));
}

// Leave a ribbon in world space so the wake trails turns at the helm.
// Each pair of foam lines spreads out, breaks up and fades as it ages.
function foam(spread = 0.78, wash = 1.71) {
  const count = foamCount,
    geo = new T.BufferGeometry();
  const pos = new T.BufferAttribute(new Float32Array(count * 4 * 3), 3).setUsage(T.DynamicDrawUsage);
  const col = new T.BufferAttribute(new Float32Array(count * 4 * 4), 4).setUsage(T.DynamicDrawUsage);
  const idx: number[] = [];
  for (let i = 4; i < count * 4; i += 2) idx.push(i - 4, i - 3, i, i, i - 3, i + 1);
  geo.setIndex(idx);
  geo.setAttribute('position', pos);
  geo.setAttribute('color', col);
  const mesh = new T.Mesh(
    geo,
    new T.MeshBasicMaterial({ transparent: true, vertexColors: true, depthWrite: false, side: T.DoubleSide }),
  );
  const edge = new T.BufferAttribute(new Float32Array(count * 4), 1);
  for (let i = 0; i < edge.count; i++) edge.setX(i, (i % 2) * 2 - 1);
  geo.setAttribute('edge', edge);
  mesh.material.onBeforeCompile = (shader) => {
    shader.uniforms.seconds = U.uTime;
    shader.vertexShader =
      'attribute float edge; varying vec3 wake;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nwake=vec3(position.xz,edge);');
    shader.fragmentShader =
      'varying vec3 wake; uniform float seconds;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
      #include <color_fragment>
      vec2 p=wake.xy;
      float edge=1.-smoothstep(.15,.98,abs(wake.z));
      float ripple=sin(p.x*12.+3.*sin(p.y*11.+seconds*4.))*cos(p.y*18.-seconds*5.);
      vec2 cell=floor((p+vec2(ripple)*.11)*48.);
      float beads=fract(sin(dot(mod(cell,100.),vec2(12.9898,78.233)))*4375.5);
      diffuseColor.a*=edge*smoothstep(.04,.79,beads+ripple*.35);
    `,
      );
  };
  mesh.frustumCulled = false;
  mesh.name = 'Hekgolf';
  const wake = new Wake();
  const samples = wake.trail;
  return {
    mesh,
    wave: (u: number, d: number) => wake.wave(u, d),
    update(boat: Trail | undefined, dt: number) {
      wake.update(boat, dt);
      const width = Math.min(count, samples.length);
      mesh.visible = width > 1 && samples.some((p, i) => i < width && p.power > 0.001);
      if (!mesh.visible) return;
      for (let i = 0; i < width; i++) {
        const { u, d, phi, direction } = samples[i];
        // Leave a break between reverse wash and forward wash.
        const power =
          (samples[i - 1]?.direction ?? direction) !== direction ||
          (samples[i + 1]?.direction ?? direction) !== direction
            ? 0
            : samples[i].power;
        const c = Math.cos(phi),
          s = Math.sin(phi),
          k = Math.min(1, wake.age(i) / foamDuration);
        for (let j = 0; j < 4; j++) {
          const side = j < 2 ? -1 : 1;
          const across =
            side *
            ((boat?.vessel?.style?.spread ?? spread) +
              (2.37 + 0.95 * power) * k +
              Math.sin(3 * u + 5 * d) * 0.06 +
              ((j % 2) - 0.5) * (0.11 + power * (0.64 + 0.81 * k)));
          const forward = -direction * ((boat?.vessel?.style?.wash ?? wash) - (i === 0 ? 0.4 : 0));
          pos.setXYZ(4 * i + j, u + c * forward - s * across, 0.054, d + s * forward + c * across);
          col.setXYZW(4 * i + j, 0.87, 1, 1, power * (1 - k) * (0.91 + 0.25 * Math.sin(6 * u - 4 * d)));
        }
      }
      geo.setDrawRange(0, Math.max(0, width - 1) * 12);
      pos.needsUpdate = col.needsUpdate = true;
    },
  };
}

function gatePair() {
  const mark = streetModel();
  for (const s of [-1, 1]) {
    const d = s * halfGate;
    mark.disk(0, 0.15, d, 0.28, 0.36, 0.33, '#fef4d9');
    mark.disk(0, 0.55, d, 0.173, 0.284, 0.5, '#eb6315');
    mark.disk(0, 1.25, d, 0.039, 0.049, 1.18, '#39505a');
    mark.box(0, 1.61, d + s * 0.43, 0.065, 0.51, 0.91, '#ffc237');
    mark.box(0, 1.604, d + s * 0.184, 0.079, 0.52, 0.082, '#fff8df');
    mark.disk(0, 1.93, d, 0.076, 0.085, 0.15, '#fff3cb');
  }
  return new T.Mesh(mark.finish(), new T.MeshBasicMaterial({ vertexColors: true }));
}

export function vaartkom(scene: T.Scene, changed: () => void, initialStill: boolean) {
  const origin = quay(0, 0);
  const shore = new T.Group();
  shore.name = 'Vaartkom';
  shore.position.set(origin.x, waterline, origin.z);
  shore.rotation.y = -canalAngle;
  scene.add(shore);
  // Floor-to-ceiling shop windows reflect the street down to the sill.
  // Keep the higher cutoff on the boats so their hulls stay unlit.
  const shopGlass = waterfront(waterline + 1),
    shade = waterfront(),
    motion = new LaunchMotion(),
    wake = foam(),
    flags = gatePair();
  const slipway = new T.Group();
  slipway.name = 'Vaarplezier';
  const second = new T.Group();
  second.name = dijle.name;
  let wheel: T.Mesh, otherWheel: T.Mesh;
  const tutor = new T.Group();
  tutor.name = 'Vaarschool';
  let tiller: T.Mesh;
  let skipper: ReturnType<typeof pedestrian> | undefined;
  let landed = false;
  shore.add(slipway, second, tutor, wake.mesh, flags);
  const casters: T.Mesh[] = [],
    mirrors: T.Mesh[] = [],
    moving: T.InstancedMesh[] = [];
  const scratch = new T.Object3D();
  const owned = new Set<T.BufferGeometry>([flags.geometry, wake.mesh.geometry]);
  const marina = new Marina();
  const rigs = marina.groups;
  const practice = (marina.practice = new Practice());
  const pair = doubleScull(shore);
  const trail = foam(0.27, 2.77);
  trail.mesh.name = 'Boegwater';
  shore.add(trail.mesh);
  owned.add(trail.mesh.geometry);
  // Follow the active instance with a transform only. Its original batch
  // draws both the moored and the underway hull.
  const yacht = new T.Object3D();
  yacht.name = 'Stuurplaats';
  shore.add(yacht);
  const column = new T.Object3D();
  let helms: T.InstancedMesh;
  let dead = false,
    loading = false,
    after = 0,
    clock = 0,
    ready = false;
  let cover: ReturnType<ReturnType<typeof roofClearance>['finish']> | undefined;
  function label(
    msg: string,
    x: number,
    y: number,
    d: number,
    w: number,
    h: number,
    inverse = false,
    tone = '#fff0c8',
  ) {
    const sign = lettering(msg, w, h, tone);
    sign.position.set(x, y + 1.23, d);
    if (inverse) sign.rotation.y = Math.PI;
    shore.add(sign);
    owned.add(sign.geometry);
    mirrors.push(sign);
  }
  // Use the two ends of the packed wall to keep both lines of lettering
  // parallel to the brickwork, even at grazing angles from the landing.
  const centre = warehousePoint(0, 0);
  const west = localQuay(centre.x, centre.z);
  const facing = warehouseYaw + canalAngle;

  function warehouse(mesh: T.Mesh) {
    mesh.position.set(west.u, 1.23, west.d);
    mesh.rotation.y = facing;
    for (const [text, x, y, width, height, font] of [
      ['OPENBAAR ENTREPOT', -0.75, 10.97, 13.84, 1.14, '110px Georgia'],
      ['OPEK', 15.09, 7.84, 5.39, 2.52, '108px Arial'],
    ] as const) {
      const sign = lettering(text, width, height, '#fcf2dc', font);
      sign.name = text;
      sign.position.set(x, y, 0.39).applyQuaternion(mesh.quaternion).add(mesh.position);
      sign.quaternion.copy(mesh.quaternion);
      shore.add(sign);
      mirrors.push(sign);
      owned.add(sign.geometry);
    }
  }
  function assemble(file: Awaited<ReturnType<typeof modelFile>>) {
    if (dead) return;
    const roofs = roofClearance();
    for (const obj of file.scene.children) {
      if (!(obj instanceof T.Mesh)) continue;
      const name = obj.name,
        geo = obj.geometry;
      let mesh: T.Mesh;
      if (['Dubbeltwee', 'Riem', 'Rolbank'].includes(name)) {
        const part = new T.Mesh(geo, shade);
        part.name = name;
        pair.attach(part, (m) => {
          casters.push(m);
          mirrors.push(m);
        });
        continue;
      }
      if (name.startsWith('Jacht')) {
        const key = Number(name.slice(-1));
        const batch = new T.InstancedMesh(geo, shade, rigs[key].length);
        moving[key] = batch;
        mesh = batch;
        shore.add(mesh);
      } else if (name === 'Vaarles') {
        mesh = new T.Mesh(geo, shade);
        tutor.add(mesh);
      } else if (name === 'Sloep' || name === 'Roer') {
        mesh = new T.Mesh(geo, shade);
        if (name === 'Roer') {
          wheel = mesh;
          tiller = mesh.clone();
          tiller.name = 'Lesroer';
          tiller.position.copy(wheelCentre);
          tutor.add(tiller);
          mirrors.push(tiller);
          casters.push(tiller);
          mesh.position.copy(obj.position);
        }
        slipway.add(mesh);
        const other = mesh.clone();
        other.name = second.name + ' ' + name;
        if (name === 'Roer') otherWheel = other;
        else {
          // A lacquer red sister launch, using the same Blender hull and rig.
          other.geometry = geo.clone();
          owned.add(other.geometry);
          const paint = other.geometry.getAttribute('color');
          const red = new T.Color('#b62d20');
          for (let i = 0; i < paint.count; i++) {
            if (paint.getX(i) < 0.012 && paint.getY(i) > 0.06 && paint.getZ(i) > 0.06)
              paint.setXYZ(i, red.r, red.g, red.b);
          }
        }
        second.add(other);
        mirrors.push(other);
        casters.push(other);
      } else {
        const poses: number[] | undefined =
          name === 'H_Kuip' ? tubs.flatMap(({ u, d }) => [u, 0, d, 1]) : obj.userData.poses;
        if (poses) {
          const batch = new T.InstancedMesh(geo, shade, poses.length / 4);
          for (let i = 0; i < poses.length; i += 4) {
            scratch.position.fromArray(poses, i);
            scratch.rotation.set(0, 0, 0);
            scratch.scale.set(poses[i + 3], 1, 1);
            scratch.updateMatrix();
            batch.setMatrixAt(i / 4, scratch.matrix);
          }
          scratch.scale.setScalar(1);
          batch.computeBoundingSphere();
          mesh = batch;
        } else {
          const shop = name === 'H_Hungaria' || name === 'H_Vaes' || name === 'H_Noord';
          mesh = new T.Mesh(geo, shop ? shopGlass : shade);
        }
        mesh.position.y = name.startsWith('H_') ? 1.23 : 0;
        shore.add(mesh);
        if (name === 'H_Entrepot') warehouse(mesh);
        if (
          ['H_Entrepot', 'H_Artois', 'H_Noord', 'H_Hungaria', 'H_View', 'H_Vaes', 'H_Molens', 'H_Mill'].includes(name)
        ) {
          mesh.updateWorldMatrix(true, false);
          roofs.add(geo, mesh.matrixWorld);
        }
      }
      mesh.name = name;
      mirrors.push(mesh);
      casters.push(mesh);
    }
    cover = roofs.finish();
    label('A R T O I S', 44.65, 19.28, 46.47, 6.83, 1.49, true);
    label('H U N G A R I A', 154.1, 19.37, -15.58, 11.44, 1.9);
    label('M A A K L E E R P L E K', 207.1, 10.43, 49.29, 14.61, 0.91, true);
    label('S I L O S    V A N    O R S H O V E N', 213.42, 40.86, 52.23, 30.2, 1.32, true);
    // Cleats, floating wood staging and regularly spaced shore connections.
    const dock = streetModel();
    const edge = localQuay(school.step.x, school.step.z);
    const length = school.berth.d - edge.d - 1.52;
    for (let i = 0; i < 17; i++) {
      const t = (i + 0.5) / 17;
      dock.box(
        edge.u,
        T.MathUtils.lerp(1.38, 0.853, t) - 0.04,
        edge.d + length * t,
        1.31,
        0.08,
        length / 17 - 0.007,
        i % 2 ? '#ab7653' : '#b6815a',
      );
    }
    helms = new T.InstancedMesh(wheel.geometry, shade, marina.fleet.length);
    helms.name = 'Stuurwielen';
    shore.add(helms);
    casters.push(helms);
    mirrors.push(helms);
    for (const { step, berth } of berths) {
      const { u, d } = localQuay(step.x, step.z);
      const bank = berth.d < 10 ? 1 : -1;
      const length = (berth.d - d) * bank - 1.85;
      for (let j = 0; j < 18; j++) {
        const t = (j + 0.5) / 18;
        dock.box(
          u,
          T.MathUtils.lerp(step.height - waterline, 0.947, t) - 0.04,
          d + bank * t * length,
          1.02,
          0.08,
          length / 18 - 0.008,
          j % 2 ? '#ab7653' : '#b6815a',
        );
      }
      for (const s of [-1, 1]) {
        dock.disk(u + s * 0.51, 1.03, d + length * bank, 0.037, 0.039, 0.41, '#18485d');
        dock.disk(u + s * 0.51, 1.23, d + length * bank, 0.041, 0.045, 0.086, '#ffb32e');
      }
    }
    for (let i = 0; i < 10; i++) {
      const u = moorings[i].u;
      dock.box(u, 0.18, north(u) + 0.85, 13.43, 0.46, 1.67, '#664d3c');
      for (let j = 0; j < 9; j++)
        dock.box(u, 0.427, north(u) + 0.07 + j * 0.193, 13.44, 0.075, 0.187, j % 2 ? '#ab7653' : '#b6815a');
      for (const s of [-1, 1]) {
        dock.disk(u + s * 6.37, 0.64, north(u) + 1.62, 0.105, 0.129, 1.48, '#314450');
        dock.disk(u + s * 6.37, 1.44, north(u) + 1.62, 0.094, 0.116, 0.216, '#f8f2de');
      }
    }
    const mesh = new T.Mesh(dock.finish(), shade);
    shore.add(mesh);
    mesh.name = 'Aanlegplaatsen';
    owned.add(mesh.geometry);
    mirrors.push(mesh);
    casters.push(mesh);
    receiveStreetSun(shore);
    ready = true;
    loading = false;
    changed();
  }
  function update(x: number, z: number, trip: Cruise | undefined, dt: number, still = initialStill) {
    shore.visible = !!trip || (x > -416 && x < 844 && z > -1380 && z < -325);
    if (skipper) skipper.root.visible = shore.visible;
    if (!shore.visible) return;
    if (!ready && !loading && performance.now() > after) {
      loading = true;
      void modelFile('Haven')
        .then(assemble)
        .catch((e) => {
          console.warn('Vaartkom unavailable', e);
          loading = false;
          after = performance.now() + 8000;
        });
    }
    if (!ready) return;
    if (!still) clock += dt;
    const tide = still ? 0 : 0.031 * Math.sin(clock * 1.22);
    const motionFrame = motion.update(trip, dt);
    for (const [hull, rudder, home, active] of [
      [slipway, wheel, slip, !trip?.vessel],
      [second, otherWheel, dijle.berth, trip?.vessel === dijle],
      [tutor, tiller, school.berth, trip?.vessel === school],
    ] as const) {
      const { u, d, heading } = active && trip ? trip : home;
      const { pitch, roll, lift } = active ? motionFrame : { pitch: 0, roll: 0, lift: 0 };
      hull.position.set(u, tide + lift, d);
      hull.rotation.set(
        pitch + (still ? 0 : 0.006 * Math.sin(clock * 1.41)),
        -Math.PI / 2 - heading,
        still ? 0 : roll + 0.012 * Math.sin(clock * 0.91),
        'YXZ',
      );
      rudder.quaternion.setFromAxisAngle(helmAxis, active ? -0.61 * (trip?.turn ?? 0) : 0);
    }
    if (trip?.lesson && trip.transfer && !still) {
      // A slight heel and rebound as the launch leaves or meets the quay.
      const leg = trip.transfer;
      const t = (leg.boarding ? leg.time : leg.duration - leg.time) - leg.aboard;
      const phase = T.MathUtils.clamp(t / leg.slide, 0, 1) * Math.PI * 2;
      tutor.rotation.z += 0.048 * Math.sin(phase);
      tutor.rotation.x += 0.018 * Math.sin(phase * 2);
    }
    practice.update(dt, trip);
    const nearby = Math.hypot(x - 108, z + 852) < 168;
    trail.update(nearby && !still ? practice : undefined, dt);
    pair.update(practice, dt, still, nearby);
    wake.update(trip, dt);
    const gate = trip && gates[trip.gate];
    flags.visible = !!gate;
    if (gate) flags.position.set(gate.u, tide, gate.d);
    let index = 0;
    for (const [k, batch] of moving.entries()) {
      for (const [i, ship] of rigs[k].entries()) {
        const active = trip?.vessel === ship;
        const p = active ? trip : ship.berth;
        const wave = still || active ? { lift: 0, roll: 0 } : wake.wave(p.u, p.d);
        const phase = clock * 0.83 + p.u * 0.19 + p.d * 0.067;
        scratch.position.set(
          p.u,
          still ? 0 : 0.027 * Math.sin(phase) + wave.lift + (active ? motionFrame.lift : 0),
          p.d,
        );
        scratch.rotation.set(
          (active ? motionFrame.pitch * 0.53 : 0) + (still ? 0 : 0.004 * Math.sin(phase * 0.77)),
          -Math.PI / 2 - p.heading,
          still
            ? 0
            : 0.011 * Math.cos(phase) + Math.cos(p.heading) * wave.roll + (active ? motionFrame.roll * 0.62 : 0),
          'YXZ',
        );
        scratch.updateMatrix();
        if (active) {
          yacht.position.copy(scratch.position);
          yacht.rotation.copy(scratch.rotation);
        }
        batch.setMatrixAt(i, scratch.matrix);
        column.position.copy(ship.style!.seat);
        column.position.y += 0.861;
        column.position.z -= 0.572;
        column.quaternion.setFromAxisAngle(helmAxis, active ? -0.61 * trip.turn : 0);
        column.updateMatrix();
        helms.setMatrixAt(index++, column.matrix.premultiply(scratch.matrix));
      }
      batch.instanceMatrix.needsUpdate = true;
      batch.computeBoundingSphere();
    }
    helms.instanceMatrix.needsUpdate = true;
    helms.computeBoundingSphere();
    shore.updateMatrixWorld(true);
    if (!skipper && (trip?.lesson || Math.hypot(x - school.step.x, z - school.step.z) < 88)) {
      skipper = pedestrian(2, 'motorist');
      skipper.root.name = 'Vaartkom skipper';
      scene.add(skipper.root);
    }
    if (skipper) animateLesson(skipper, tutor, trip?.lesson ? trip : undefined, dt, true, landed);
  }
  const reverse = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), Math.PI);
  const seat = new T.Vector3(),
    boom = new T.Vector3();
  function helm(
    cam: T.PerspectiveCamera,
    model: ReturnType<typeof pedestrian>,
    third: boolean,
    dt: number,
    trip: Cruise,
  ) {
    const base = quay(trip.u, trip.d);
    const style = trip.vessel?.style;
    const chair = style?.seat ?? launchSeat;
    const hull = trip.lesson ? tutor : style ? yacht : trip.vessel === dijle ? second : slipway;
    const crossing = trip.transfer && boardingTime(trip.transfer) < trip.transfer.aboard;
    let aboard = 0;
    if (trip.lesson) aboard = animateLesson(model, tutor, trip, dt, false, false);
    else if (crossing) (style ? crossYacht : crossLaunch)(model, hull, trip.vessel!, trip.transfer!, dt);
    else if (third) {
      model.root.position.copy(chair).applyMatrix4(hull.matrixWorld);
      hull.getWorldQuaternion(model.root.quaternion).multiply(reverse);
      model.update(dt, 0, false, { kind: 'driver', helm: true, steer: -0.61 * trip.turn, lean: -hull.rotation.x });
    }
    const progress = trip.lesson
      ? aboard
      : crossing
        ? T.MathUtils.smoothstep(boardingTime(trip.transfer!), trip.transfer!.aboard - 0.78, trip.transfer!.aboard)
        : 1;
    model.root.visible = third;
    if (crossing || trip.lesson) seat.copy(model.root.position);
    else seat.copy(chair).applyMatrix4(hull.matrixWorld);
    cam.position.copy(seat);
    cam.position.y += T.MathUtils.lerp(1.72, 1.17, progress);
    if (third) {
      boom
        .set(
          style ? T.MathUtils.lerp(0.41, 1.85, progress) : 0.41,
          T.MathUtils.lerp(0.64, style ? 3.35 : 1.24, progress),
          T.MathUtils.lerp(3.94, style ? 9.8 : 7.48, progress),
        )
        .applyQuaternion(cam.quaternion);
      cam.position.add(boom);
      cam.position.y = Math.max(cam.position.y, waterline + 2.5);
      // Raise the chase view over cabins behind the pilot at close quarters.
      const a = cam.position.x - base.x,
        b = cam.position.z - base.z;
      const du = a * Math.cos(canalAngle) + b * Math.sin(canalAngle);
      const dd = b * Math.cos(canalAngle) - a * Math.sin(canalAngle);
      for (const ship of marina.fleet) {
        if (ship === trip.vessel) continue;
        const moored = ship.berth;
        const dz = Math.abs(moored.d - trip.d - dd),
          dx = Math.abs(moored.u - trip.u - du);
        if (dz < 4.1 && dx < 8.1)
          cam.position.y = Math.max(
            cam.position.y,
            waterline + 2.5 + 2.4 * (1 - T.MathUtils.smoothstep(Math.max(dz - 2, dx - 6), 0, 2.1)),
          );
      }
    }
  }
  return {
    get ready() {
      return ready;
    },
    get loading() {
      return loading;
    },
    update,
    marina,
    get landed() {
      return landed;
    },
    disembark() {
      landed = true;
    },
    helm,
    get casters() {
      return shore.visible ? casters : [];
    },
    get reflections() {
      return shore.visible ? mirrors : [];
    },
    height(x: number, z: number) {
      return cover && shore.visible ? cover(x, z) : -Infinity;
    },
    dispose() {
      dead = true;
      skipper?.dispose();
      pair.dispose();
      trail.mesh.material.dispose();
      shore.removeFromParent();
      shopGlass.dispose();
      shade.dispose();
      flags.material.dispose();
      wake.mesh.material.dispose();
      for (const g of owned) g.dispose();
      for (const mesh of mirrors) {
        if (mesh instanceof T.InstancedMesh) mesh.dispose();
        if (mesh.material instanceof T.MeshBasicMaterial) {
          mesh.material.map?.dispose();
          mesh.material.dispose();
        }
      }
    },
  };
}
