import { roofClearance } from './roofClearance.ts';
import * as T from 'three';
import { U } from '../engine/env.ts';
import { modelFile } from './pedestrian.ts';
import { receiveStreetSun } from './streetLighting.ts';

// The façades use the same metre grid on adjoining houses, regardless
// of their orientation. Filter mortar and lapped roof tiles at grazing angles.
export function historicSurface(kind: 'clay' | 'dryClay' | 'joinery' | 'leaf' | 'tile' | 'stone', diagonal = false) {
  const mat = new T.MeshStandardMaterial({
    side: kind === 'joinery' ? T.FrontSide : T.DoubleSide,
    vertexColors: true,
    roughness: kind === 'joinery' ? 0.61 : 0.84,
  });
  mat.customProgramCacheKey = () => 'Begijnhof ' + kind + (diagonal ? ' diagonal' : '');
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, {
      hofEvening: U.uLamps,
      hofWater: U.uStreetWaterLevel,
      hofMirror: U.uStreetReflPass,
    });
    const blocks = kind === 'clay' || kind === 'dryClay' || kind === 'stone' || kind === 'tile';
    shader.fragmentShader =
      `
      uniform float hofEvening, hofWater, hofMirror;
      float variation(vec2 a) {
        vec3 p=fract(vec3(a.xyx)*vec3(.1031,.1030,.0973));
        p+=dot(p,p.yzx+33.33);
        return fract((p.x+p.y)*p.z);
      }
    ` +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
      #include <color_fragment>
      if(hofMirror>.5 && vStreetWorld.y<hofWater) discard;
      ${
        blocks
          ? `
        // On the mill's 45-degree walls x+z is constant along a whole course.
        vec2 st=vec2(${diagonal ? '1.41421356*vStreetWorld.x' : 'vStreetWorld.x+vStreetWorld.z'},vStreetWorld.y);
        vec2 unit=${kind === 'stone' ? 'vec2(.497,.281)' : kind === 'tile' ? 'vec2(.187,.179)' : 'vec2(.218,.079)'};
        vec2 row=st/unit;
        vec2 aa=fwidth(row);
        float fine=1.-smoothstep(.48,1.67,max(aa.x,aa.y));
        float grit=variation(floor(st*78.));
        row.x+=.5*mod(floor(row.y),2.);
        vec2 joint=smoothstep(vec2(.478,.445)-aa*.5,vec2(.478,.445)+aa*.5+.002,abs(fract(row)-.5));
        float brick=variation(floor(row));

        vec3 pigment=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.30,.58,.12))),${kind === 'stone' ? '.08' : '.225'});
        pigment*=1.+fine*((grit-.5)*.48+(brick-.5)*.68);
        // Uneven lime deposits and weathering on the fired brick.
        vec2 cell=st*.97;
        vec2 f=smoothstep(vec2(0.),vec2(1.),fract(cell));
        float age=mix(mix(variation(floor(cell)),variation(floor(cell)+vec2(1.,0.)),f.x),
                      mix(variation(floor(cell)+vec2(0.,1.)),variation(floor(cell)+vec2(1.)),f.x),f.y);
        pigment=mix(pigment,vec3(.64,.55,.42),.138*smoothstep(.57,.99,age+fine*(grit-.5)*.34));
        pigment*=.84+.23*age;
        ${
          kind === 'tile'
            ? `
          pigment*=.91+fine*(.17*sin(row.x*6.283)-.34*joint.y+.13*fract(row.y));
        `
            : `
          float mortar=max(joint.x,joint.y);
          float seam=mix(.124,mortar,fine);
          pigment=mix(pigment,${kind === 'stone' ? 'vec3(.17,.13,.09)' : 'vec3(.47,.415,.351)'},seam*${kind === 'stone' ? '.32' : '.5'});
          float damp=${kind === 'dryClay' ? '0.' : '1.-smoothstep(21.86,22.94+.14*grit,st.y)'};
          pigment*=mix(vec3(1.),vec3(.42,.52,.33),damp);
        `
        }
        diffuseColor.rgb=pigment;
      `
          : ''
      }
    `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
      ${
        kind === 'joinery' || kind === 'stone'
          ? `
        if(vColor.b > vColor.r+.048 && vColor.g > vColor.r+.022) {
          vec2 cell=floor(vec2(vStreetWorld.x+vStreetWorld.z,vStreetWorld.y)/vec2(4.5,3.8));
          float glint=.58+.22*sin(vStreetWorld.y*1.52);
          outgoingLight+=vec3(.056,.097,.117)*glint*(1.-hofEvening);
          outgoingLight+=vec3(.94,.47,.132)*hofEvening*step(.5,variation(cell))*.53;
        }
        if(vColor.r>.91 && vColor.g>.562) outgoingLight+=vec3(3.21,2.13,1.10)*hofEvening;
      `
          : ''
      }
      #include <opaque_fragment>
    `,
        );
  };
  return mat;
}

export function begijnhof(scene: T.Scene, changed: () => void) {
  const root = new T.Group();
  root.name = 'Groot Begijnhof';
  const shadows: T.Mesh[] = [],
    mirrors: T.Mesh[] = [],
    batches: T.InstancedMesh[] = [];
  const lanterns: T.Vector3[] = [];
  const surfaces = {
    clay: historicSurface('clay'),
    stone: historicSurface('stone'),
    leaf: historicSurface('leaf'),
    tile: historicSurface('tile'),
    joinery: historicSurface('joinery'),
  };
  let roofHeight: ((x: number, z: number) => number) | undefined;
  let loaded = false,
    disposed = false,
    retry = 0;
  const pose = new T.Object3D();
  function assemble(file: Awaited<ReturnType<typeof modelFile>>) {
    if (disposed) return;
    const roofs = roofClearance();
    for (const obj of file.scene.children) {
      if (!(obj instanceof T.Mesh)) continue;
      const name = obj.name;
      const material = name.startsWith('Hof_')
        ? surfaces.clay
        : name === 'Klimop' || name === 'Linde'
          ? surfaces.leaf
          : name === 'Dak' || name === 'Leien' || name === 'Waterdak'
            ? surfaces.tile
            : name === 'Begijnhofpoort' || name === 'Sint_Jan' || name === 'KleineDijle'
              ? surfaces.stone
              : surfaces.joinery;
      const add = (mesh: T.Mesh) => {
        mesh.name = 'Begijnhof · ' + name;
        root.add(mesh);
        if (
          ![
            'Hoeksteen',
            'Anker',
            'Dekpan',
            'Klimop',
            'Lantaarn',
            'Kruisraam',
            'Luiken',
            'Lichtbeuk',
            'Spitsboog',
          ].includes(name)
        )
          shadows.push(mesh);
        if (!['Hoeksteen', 'Anker', 'Lantaarn', 'Lichtbeuk', 'Spitsboog'].includes(name)) mirrors.push(mesh);
      };
      const poses: number[] | undefined = obj.userData.placements;
      if (!poses) {
        if (name === 'Leien' || name === 'Waterdak') roofs.add(obj.geometry);
        add(new T.Mesh(obj.geometry, material));
        continue;
      }
      // Split the most numerous details into neighbourhood batches for
      // frustum culling. Every resolution draws the same geometry.
      const bins = new Map<number, number[]>();
      for (let i = 0; i < poses.length; i += 7) {
        const id = poses.length > 7 * 110 ? Math.floor(poses[i] / 58) * 100 + Math.floor(poses[i + 2] / 58) : 0;
        if (!bins.has(id)) bins.set(id, []);
        bins.get(id)!.push(i);
      }
      for (const indices of bins.values()) {
        const mesh = new T.InstancedMesh(obj.geometry, material, indices.length);
        indices.forEach((i, j) => {
          pose.position.fromArray(poses, i);
          pose.rotation.y = poses[i + 3];
          pose.scale.fromArray(poses, i + 4);
          pose.updateMatrix();
          mesh.setMatrixAt(j, pose.matrix);
          if (name === 'Dak' || name === 'Schoorsteen' || name === 'Schildkap') roofs.add(obj.geometry, pose.matrix);
          if (name === 'Lantaarn') lanterns.push(new T.Vector3(0, -0.071, 0.68).applyMatrix4(pose.matrix));
        });
        mesh.computeBoundingSphere();
        batches.push(mesh);
        add(mesh);
      }
    }
    roofHeight = roofs.finish();
    receiveStreetSun(root);
    root.updateMatrixWorld(true);
    scene.add(root);
    changed();
  }
  return {
    update(x: number, z: number) {
      root.visible = Math.abs(x + 286) < 362 && Math.abs(z - 889) < 332;
      if (!root.visible || loaded || performance.now() < retry) return;
      loaded = true;
      void modelFile('Begijnhof')
        .then(assemble)
        .catch((e) => {
          console.warn('Begijnhof unavailable', e);
          retry = performance.now() + 8000;
          loaded = false;
        });
    },
    height(x: number, z: number) {
      return root.visible && roofHeight ? roofHeight(x, z) : -Infinity;
    },
    get ready() {
      return !!root.parent;
    },
    get casters() {
      return root.visible ? shadows : [];
    },
    get reflections() {
      return root.visible ? mirrors : [];
    },
    get lights() {
      return root.visible ? lanterns : [];
    },
    dispose() {
      disposed = true;
      root.removeFromParent();
      for (const batch of batches) batch.dispose();
      for (const m of Object.values(surfaces)) m.dispose();
    },
  };
}
