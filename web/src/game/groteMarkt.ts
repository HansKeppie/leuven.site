import * as T from 'three';
import { atWall, canopies, marketWalls, planters, terraceDepth } from '../../../shared/groteMarkt.ts';
import { U, shopUniforms } from '../engine/env.ts';
import { modelFile } from './pedestrian.ts';
import { receiveStreetSun } from './streetLighting.ts';
import { historicSurface } from './begijnhof.ts';
import { marketWindows } from './marketWindows.ts';
import plan from '../../../shared/onthaal.json' with { type: 'json' };

// Diffuse light under the circular skylight, with a speckled terrazzo floor.
function receptionFinish() {
  const mat = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide });
  mat.onBeforeCompile = shader => {
    shader.vertexShader = 'varying vec3 hallPoint;\n' + shader.vertexShader.replace(
      '#include <project_vertex>', `
      #include <project_vertex>
      hallPoint=(instanceMatrix*vec4(transformed,1.)).xyz;
    `);
    shader.fragmentShader = `
      varying vec3 hallPoint;
      float chip(vec2 st) {
        vec3 p=fract(st.xyx*vec3(.1031,.1030,.0973));
        p+=dot(p,p.yzx+33.33);
        return fract((p.x+p.y)*p.z);
      }
    ` + shader.fragmentShader.replace('#include <color_fragment>', `
      #include <color_fragment>
      vec3 p=hallPoint;
      vec3 n=normalize(cross(dFdx(p),dFdy(p)));
      float side=.47+.61*abs(dot(n,normalize(vec3(.71,.81,.41))));
      float lamp=length(p.xz-vec2(0.,-5.8));
      float light=.89+.56*exp(-lamp*lamp*.096);
      vec2 uv=vec2(p.x+p.z,p.y);
      if(p.y<.14 && vColor.r>.61) {
        float grit=chip(floor(p.xz*73.));
        diffuseColor.rgb*=1.-.33*step(.977,grit);
        float edge=min(6.-abs(p.x),5.58-abs(p.z+5.88));
        light*=.69+.31*smoothstep(.04,1.31,edge);
        float bench=length(vec2(p.x-3.71,abs(p.z+6.165)-2.155));
        light*=.48+.52*smoothstep(.71,1.18,bench);
        vec2 counter=abs(p.xz-vec2(-4.26,-6.3))-vec2(.51,2.3);
        light*=.49+.51*smoothstep(0.,.75,length(max(counter,vec2(0.))));
      } else {
        diffuseColor.rgb*=1.+.139*(chip(floor(uv*83.))-.5);
        light*=.77+.23*smoothstep(.13,.96,p.y);
      }
      diffuseColor.rgb*=side*light;
      if(vColor.b>vColor.r+.16 && vColor.r>.19) diffuseColor.rgb+=vec3(.35,.47,.54);
      if(vColor.r>.98 && vColor.g>.76) diffuseColor.rgb+=vec3(1.3,1.07,.71);
    `);
  };
  return mat;
}

type Wall = keyof typeof marketWalls;
export function groteMarkt(
  scene: T.Scene,
  floor: (x: number, z: number) => number,
  changed: () => void,
  fallback: T.Mesh[] = [],
) {
  let inscription: T.Mesh | undefined;
  const root = new T.Group();
  root.name = 'Grote Markt';
  const stone = historicSurface('stone'),
    slate = historicSurface('tile'),
    glass = marketWindows();
  const brick = historicSurface('clay');
  const reception = receptionFinish();
  const entrance = { ...marketWalls.Onthaal, y: 0 };
  // Centre of the three remaining bays on Eikstraat in grote_markt.py.
  const turn = -1.535, pitch = 12.38 / 5;
  const corner = atWall('Hoekhuis', -4.84 + pitch * Math.cos(turn), -6.16 - pitch * Math.sin(turn));
  const interior: T.InstancedMesh[] = [];
  const trim = new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: 0.771, vertexColors: true });
  const casters: T.Mesh[] = [],
    lamps: T.Vector3[] = [];
  const grades: { node: T.Object3D; x: number; z: number }[] = [];
  let loading = false,
    disposed = false,
    retry = 0,
    revision = -1;

  function place(node: T.Object3D, wall: Wall, u: number, d: number) {
    const pose = atWall(wall, u, d);
    node.position.set(pose.x, 0, pose.z);
    node.rotation.y = pose.yaw;
    root.add(node);
    grades.push({ node, ...atWall(wall, u, d || 0.64) });
  }
  function build(file: Awaited<ReturnType<typeof modelFile>>) {
    if (disposed) return;
    for (const wall of Object.keys(marketWalls) as Wall[]) {
      const building = new T.Group();
      building.name = wall;
      // Linked Blender objects share geometry. Batch each set in its
      // building's frame so both sides of the street use the same grade.
      const linked = new Map<T.BufferGeometry, T.Mesh[]>();
      const group = file.scene.getObjectByName(wall)!;
      for (const source of group.children) {
        if (!(source instanceof T.Mesh)) continue;
        let set = linked.get(source.geometry);
        if (!set) linked.set(source.geometry, (set = []));
        set.push(source);
      }
      for (const [geometry, parts] of linked) {
        const name = parts[0].name;
        const material = name.startsWith('Inkom_')
          ? reception
          : name.startsWith('Brick')
          ? brick
          : name.startsWith('Glass')
            ? glass
            : name.startsWith('Stone')
              ? stone
              : name.startsWith('Slate')
                ? slate
                : trim;
        const mesh = new T.InstancedMesh(geometry, material, parts.length);
        for (const [i, p] of parts.entries()) {
          p.updateMatrix();
          mesh.setMatrixAt(i, p.matrix);
        }
        mesh.name = name;
        building.add(mesh);
        if (material === reception) interior.push(mesh);
        else casters.push(mesh);
      }
      place(building, wall, 0, 0);
    }
    function furniture(name: string, u: number, d: number) {
      const part = file.scene.getObjectByName(name) as T.Mesh;
      const mesh = new T.Mesh(part.geometry, trim);
      mesh.name = name;
      place(mesh, 'Tafelrond', u, d);
      casters.push(mesh);
    }
    for (const u of canopies) furniture('Linnen', u, terraceDepth);
    for (const u of planters) furniture('Buxus', u, 4.59);
    for (const u of [-12, -6.27, 0, 6.27, 12]) {
      const { x, z } = atWall('Tafelrond', u, 1.67);
      lamps.push(new T.Vector3(x, 0, z));
    }
    const statue = scene.getObjectByName('Fonske');
    const plate = file.scene.getObjectByName('Plate') as T.Mesh;
    if (statue) {
      inscription = new T.Mesh(plate.geometry, trim);
      statue.add(inscription);
    }
    receiveStreetSun(root, true);
    scene.add(root);
    for (const part of fallback) part.visible = false;
    changed();
  }
  return {
    get entrance() {
      return root.parent && interior.length ? entrance : undefined;
    },
    get casters() {
      return root.visible ? casters : [];
    },
    get lights() {
      return root.visible ? lamps : [];
    },
    update(x: number, z: number, grade: number) {
      U.uReceptionFloor.value.set(0, 0, 0, 0);
      root.visible = Math.hypot(x - 98, z - 75) < 284;
      if (!root.visible) return;
      if (!root.parent) {
        if (!loading && performance.now() > retry) {
          loading = true;
          void modelFile('GroteMarkt')
            .then(build)
            .catch((e) => {
              if (!disposed) console.warn('Grote Markt unavailable', e);
              loading = false;
              retry = performance.now() + 8000;
            });
        }
        return;
      }
      // Hide the baked brick eaves where they cross the slate and the
      // lowest dormers. Keep the original roof until the GLB is ready.
      const { uRooms, uRoomSize, uRoomCount } = shopUniforms;
      if (uRoomCount.value < uRooms.value.length) {
        const i = uRoomCount.value++;
        const wall = marketWalls.Tafelrond;
        uRooms.value[i].set(wall.x, wall.z, Math.sin(wall.yaw), Math.cos(wall.yaw));
        uRoomSize.value[i].set(15.27, 45.68, 55.03, 15.13);
      }
      // The old tile diverges from the brick return by 36 cm at the
      // corner. Trim just that outer strip, keeping the slate roof.
      if (Math.hypot(x - corner.x, z - corner.z) < 52 && uRoomCount.value < uRooms.value.length) {
        const i = uRoomCount.value++, yaw = corner.yaw + turn;
        uRooms.value[i].set(corner.x, corner.z, Math.sin(yaw), Math.cos(yaw));
        uRoomSize.value[i].set(3.83, 27.1, 39.48, 0.47);
      }
      if (grade !== revision) {
        for (const { node, x, z } of grades) {
          node.position.y = floor(x, z);
          if (node.name === 'Onthaal') entrance.y = node.position.y;
        }
        for (const light of lamps) light.y = floor(light.x, light.z) + 4.52;
        revision = grade;
      }
      const close = Math.hypot(x - entrance.x, z - entrance.z) < 52;
      for (const mesh of interior) mesh.visible = close;
      if (close && interior.length && uRoomCount.value < uRooms.value.length) {
        const i = uRoomCount.value++;
        uRooms.value[i].set(entrance.x, entrance.z, Math.sin(entrance.yaw), Math.cos(entrance.yaw));
        U.uReceptionFloor.value.copy(uRooms.value[i]);
        uRoomSize.value[i].set(plan.halfWidth, entrance.y - 0.41, entrance.y + 8.53, plan.depth);
      }
    },
    dispose() {
      disposed = true;
      U.uReceptionFloor.value.set(0, 0, 0, 0);
      inscription?.removeFromParent();
      root.removeFromParent();
      for (const mesh of casters) if (mesh instanceof T.InstancedMesh) mesh.dispose();
      for (const mesh of interior) mesh.dispose();
      reception.dispose();
      for (const material of [stone, slate, glass, trim, brick]) material.dispose();
    },
  };
}
