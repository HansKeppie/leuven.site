import * as T from 'three';
import { stella, galleryEnd, localBrewery } from '../../../shared/stella.ts';
import { shopUniforms } from '../engine/env.ts';
import { modelFile } from './pedestrian.ts';
import { receiveStreetSun } from './streetLighting.ts';
import { bottleParts, bottleRig } from './bottling.ts';
import { tankParts, tankRig } from './breweryTank.ts';
import { kettleRig, kettleParts } from './kettle.ts';
import { brewTour, maltRig, maltParts } from './brewing.ts';
import { roofClearance } from './roofClearance.ts';

// Broad bands reflect the red window mullions and ceiling lights in the
// brushed steel. Keep the warm gallery lighting independent of street time.
function surface(kind: 'hall' | 'street' | 'steel') {
  const mat = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.7 });
  mat.customProgramCacheKey = () => 'stella-' + kind;
  mat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
   vec3 tint=diffuseColor.rgb;
   ${
     kind === 'street'
       ? `
     if(tint.r>tint.g*2.35&&tint.b<tint.g*.85){
       vec2 course=vec2(vStreetWorld.z*4.43,vStreetWorld.y*12.3);
       course.x+=.5*mod(floor(course.y),2.);
       vec2 joint=abs(fract(course)-.5);
       float line=max(smoothstep(.454,.49,joint.x),smoothstep(.428,.486,joint.y));
       float detail=1.-smoothstep(.21,.98,max(fwidth(course).x,fwidth(course).y));
       outgoingLight=mix(outgoingLight,vec3(.38,.244,.191),.51*detail*line);
     }
     if(tint.r>.88)outgoingLight+=tint*.34;
   `
       : `
     outgoingLight=mix(outgoingLight*.63,tint*vec3(1.13,1.08,1.01),.68);
     if(tint.r>.91&&tint.g>.84)outgoingLight+=tint*.53;
     if(vStreetWorld.y<19.49 && tint.r>tint.g*1.52){
       vec2 wood=vec2(vStreetWorld.z-0.01446*vStreetWorld.x,vStreetWorld.x);
       float grain=sin(wood.x*200.+.88*sin(wood.y*4.29+wood.x*63.));
       outgoingLight*=.95+.065*grain;
     }
   `
   }
   ${
     kind === 'steel'
       ? `
     if(tint.b>.21&&tint.r>.21){
       vec3 ray=transformDirectionByInverseViewMatrix(reflect(-normalize(vViewPosition),normal),viewMatrix);
       float window=pow(abs(cos(12.4*ray.x+3.1*ray.z)),9.);
       float halo=pow(max(0.,ray.y),4.);
       vec3 metal=mix(vec3(.39,.24,.14),vec3(.46,.51,.57),.48+.38*ray.z);
       metal+=window*vec3(.65,.56,.45)+halo*vec3(.82,.76,.61);
       metal*=.71+.21*sin(5.2*ray.z+1.03)+.053*sin(vStreetWorld.y*132.);
       outgoingLight=mix(outgoingLight,metal,.74);
     }
   `
       : ''
   }
   #include <opaque_fragment>
   `,
    );
  };
  return mat;
}

export function brewery(scene: T.Scene, changed: () => void) {
  const root = new T.Group();
  root.name = 'Stella Artois';
  root.position.set(stella.x, stella.y, stella.z);
  root.rotation.y = stella.yaw;
  root.visible = false;
  const interior = new T.Group();
  root.add(interior);
  scene.add(root);
  const hall = surface('hall'),
    steel = surface('steel'),
    street = surface('street');
  const sight = new T.MeshBasicMaterial({ vertexColors: true });
  const glass = new T.MeshBasicMaterial({
    color: '#c6edff',
    transparent: true,
    opacity: 0.071,
    depthWrite: false,
    side: T.DoubleSide,
  });
  const panel = new T.PlaneGeometry(galleryEnd - 7.4, 2.77);
  const casters: T.Mesh[] = [],
    windows: T.Mesh[] = [];
  let ready = false,
    busy = false,
    dead = false,
    after = 0,
    clock = 0;
  let exhibit: ReturnType<typeof brewTour> | undefined;
  let cover: ReturnType<ReturnType<typeof roofClearance>['finish']> | undefined;
  async function load() {
    busy = true;
    try {
      const gltf = await modelFile('Stella');
      if (dead) return;
      const roof = roofClearance();
      const parts = new Map<string, T.BufferGeometry>();
      for (const obj of gltf.scene.children) {
        if (!(obj instanceof T.Mesh)) continue;
        if (
          maltParts.includes(obj.name) ||
          kettleParts.includes(obj.name) ||
          tankParts.includes(obj.name) ||
          bottleParts.includes(obj.name)
        ) {
          parts.set(obj.name, obj.geometry);
          continue;
        }
        if (obj.name === 'Kijkglas') {
          for (const x of [-5.71, -11.346])
            for (const z of [-15.72, -21.849]) {
              const aperture = new T.Mesh(obj.geometry, sight);
              aperture.name = 'Kijkglas ' + windows.length;
              aperture.position.set(x + 1.411, 1.484, z);
              aperture.rotation.order = 'ZXY';
              aperture.rotation.z = 1.088;
              interior.add(aperture);
              windows.push(aperture);
            }
          continue;
        }
        const outside = obj.name === 'Silo' || obj.name === 'Bezoekers';
        const mesh = new T.Mesh(
          obj.geometry,
          outside ? street : obj.name === 'Brouwzaal' || obj.name === 'Lagertanks' ? steel : hall,
        );
        mesh.name = obj.name;
        (outside ? root : interior).add(mesh);
        if (outside) {
          mesh.updateWorldMatrix(true, false);
          roof.add(mesh.geometry, mesh.matrixWorld);
          casters.push(mesh);
        }
      }
      exhibit = brewTour(
        maltRig(parts, interior, hall),
        kettleRig(parts, interior, hall),
        tankRig(parts, interior, hall),
        bottleRig(parts, interior, hall),
      );
      const pane = new T.Mesh(panel, glass);
      pane.rotation.y = Math.PI / 2;
      pane.position.set(-2.39, 1.84, -(galleryEnd + 7.4) / 2);
      interior.add(pane);
      cover = roof.finish();
      receiveStreetSun(root);
      ready = true;
      changed();
    } catch (e) {
      after = performance.now() + 8000;
      console.warn('Stella tour unavailable', e);
    } finally {
      busy = false;
    }
  }
  return {
    get exhibit() {
      return exhibit;
    },
    get ready() {
      return ready && root.visible;
    },
    get casters() {
      return root.visible ? casters : [];
    },
    height(x: number, z: number) {
      return root.visible && cover ? cover(x, z) : -Infinity;
    },
    update(x: number, z: number, dt: number) {
      root.visible = !dead && Math.hypot(x - stella.x, z - stella.z) < 248;
      if (!root.visible) return;
      if (!ready) {
        if (!busy && performance.now() > after) void load();
        return;
      }
      // Keep the full visitor route when the doorway is in view. Outside
      // this approach the street sees only the closed factory shell.
      const { u, depth } = localBrewery({ x, z });
      interior.visible = depth > -49 && depth <= galleryEnd + 1 && Math.abs(u) < (depth < 0 ? 24 : 6);
      if (!interior.visible) return;
      // Open only the two actual shell walls across the lobby. The roof,
      // service yards and the rest of the factory remain closed.
      const { uRooms, uRoomSize, uRoomCount } = shopUniforms;
      if (uRoomCount.value < uRooms.value.length) {
        const i = uRoomCount.value++;
        uRooms.value[i].set(stella.x, stella.z, Math.sin(stella.yaw), Math.cos(stella.yaw));
        uRoomSize.value[i].set(4.09, stella.y - 0.21, stella.y + 4.18, 4.27);
      }
      clock += dt;
      for (const [i, dial] of windows.entries()) {
        dial.rotation.x = clock * (1.36 + i * 0.08);
      }
    },
    dispose() {
      dead = true;
      exhibit?.dispose();
      root.removeFromParent();
      for (const mat of [hall, street, steel, sight, glass]) mat.dispose();
      panel.dispose();
    },
  };
}
