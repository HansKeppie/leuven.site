import * as T from 'three';
import { U, shopUniforms } from '../engine/env.ts';
import { deck, museum, theatre, halfWidth, depth, frames, localGallery, mobile } from '../../../shared/kunsten.ts';
import { contactShadows } from './contact.ts';
import { modelFile } from './pedestrian.ts';
import { receiveStreetSun } from './streetLighting.ts';
import { roofClearance } from './roofClearance.ts';
import { exhibition, printTexture } from './exhibition.ts';
import { bills, decorateFoyer, foyerFinish } from './foyer.ts';
import plan from '../../../shared/kunsten.json' with { type: 'json' };

const grain = `
float hash(vec2 p) {
  vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
  p3+=dot(p3,p3.yzx+33.33);
  return fract((p3.x+p3.y)*p3.z);
}`;

function stone(at: typeof theatre) {
  const mat = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.71 });
  mat.customProgramCacheKey = () => (at === theatre ? '30CC' : 'M Leuven');
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.evening = U.uLamps;
    shader.uniforms.site = { value: new T.Vector3(at.x, at.y, at.z) };
    shader.uniforms.across = { value: new T.Vector2(Math.cos(at.yaw), -Math.sin(at.yaw)) };
    shader.fragmentShader =
      grain +
      `
    uniform float evening;
    uniform vec3 site;
    uniform vec2 across;
    ` +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
      #include <color_fragment>
      vec3 p=vStreetWorld-site;
      vec2 uv=vec2(dot(across,p.xz),p.y);
      float depth=dot(p.xz,vec2(-across.y,across.x));
      vec2 grainPlane=uv+vec2(depth,0.);
      ${
        at === museum
          ? `bool terrace=uv.x< -26. && p.y>${(deck.floor - museum.y - 0.2).toFixed(2)};
      if(terrace)grainPlane=vec2(uv.x,depth+p.y);`
          : ''
      }
      float noise=hash(floor(grainPlane*64.));
      float fine=1.-smoothstep(.013,.079,max(fwidth(p.x),fwidth(p.z)));
      float v=hash(floor(grainPlane*vec2(1.09,2.1)));
      diffuseColor.rgb*=1.+.21*fine*(noise-.5)+.047*(v-.5);
    `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
      float night=evening;
      ${at === museum ? 'outgoingLight+=diffuseColor.rgb*.229*(1.-night);' : ''}
      ${
        at === museum
          ? `if(terrace){
        // Warm light from the strings of bulbs along the canopy edges.
        vec2 rim=abs(vec2(uv.x+42.9,depth+11.7))-3.6;
        float falloff=length(max(rim,vec2(0.)));
        outgoingLight+=diffuseColor.rgb*night*vec3(1.,.72,.47)*(.18+.84*exp(-.19*falloff*falloff));
        if(vColor.r>.946 && vColor.g>.75)outgoingLight+=vec3(2.46,1.43,.81);
      }else`
          : ''
      } {
      if(vColor.b > vColor.r+.033 && vColor.g > vColor.r+.026){
        // Glazing reflects an implied row of stepped gables across the street.
        vec3 sight=normalize(vStreetWorld-cameraPosition);
        vec2 lateral=uv+vec2(dot(sight.xz,across),sight.y)*11.;
        float bay=floor(lateral.x/5.6);
        float roof=9.+hash(vec2(bay,2.))*4.-floor(7.*abs(fract(lateral.x/5.6)-.5));
        vec2 panes=abs(fract(lateral/vec2(1.86,3.55))-.5);
        float pane=(1.-smoothstep(.107,.176,panes.x))*(1.-smoothstep(.186,.251,panes.y));
        vec3 facade=mix(vec3(.24,.189,.144),vec3(.04,.053,.065),pane);
        vec3 reflection=mix(facade,vec3(.29,.50,.69),smoothstep(roof-.35,roof+.35,lateral.y));
        float highlight=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
        outgoingLight=outgoingLight*.61+mix(reflection*(.39+.32*highlight),vec3(.99,.52,.163)*(.24+.23*v),night);
      }
      if(vColor.r>.946 && vColor.g>.75)outgoingLight+=vec3(2.46,1.43,.81);
      float x=abs(mod(uv.x,${at === theatre ? '5.542' : '2.5'})-${at === theatre ? '2.771' : '1.25'});
      float h=mod(uv.y+.2,7.44);
      float d=x/(.215+.187*h);
      float beam=exp(-d*d)*smoothstep(.13,1.4,h)*exp(-h*.193);
      outgoingLight+=diffuseColor.rgb*night*(.127+beam*1.42)*vec3(1.,.624,.311);
      }
      #include <opaque_fragment>`,
        );
  };
  return mat;
}

// The paintings and sculpture stay lit in all weather. Lighting is evaluated
// in the gallery frame, so the spots stay aligned when the city rotates.
function interior(parquet = false) {
  const mat = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide });
  mat.customProgramCacheKey = () => (parquet ? 'Oak' : 'Salon');
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.at = { value: new T.Vector3(museum.x, museum.y, museum.z) };
    shader.uniforms.along = { value: new T.Vector2(Math.cos(museum.yaw), -Math.sin(museum.yaw)) };
    shader.vertexShader =
      'varying vec3 world;\n' +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        `
      #include <project_vertex>
      vec4 local=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        local=instanceMatrix*local;
      #endif
      world=(modelMatrix*local).xyz;
    `,
      );
    shader.fragmentShader =
      grain +
      `
      varying vec3 world;
      uniform vec3 at;
      uniform vec2 along;
    ` +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
      #include <color_fragment>
      vec3 p=world-at;
      vec2 xz=vec2(dot(p.xz,along),dot(p.xz,vec2(along.y,-along.x)));
      vec2 edge=vec2(${halfWidth}-abs(xz.x),min(xz.y,${depth}-xz.y));
      float wall=min(edge.x,edge.y);
      float amp=.72+.19*smoothstep(.03,1.94,p.y);
      amp*=.71+.29*smoothstep(-.026,.86,max(edge.x,edge.y));
      float off=edge.x<edge.y ? abs(abs(xz.y-7.)-2.75) : abs(xz.x);
      float cone=off/(.42+max(0.,4.7-p.y)*.65);
      amp+=.54*exp(-cone*cone)*smoothstep(.3,1.8,p.y)*(1.-smoothstep(3.21,4.91,p.y));
      float dist=length(xz-vec2(0.,${-mobile}));
      ${
        parquet
          ? `
        // Interlocking 6:1 oak strips, in two grain directions.
        vec2 st=vec2(xz.x+xz.y,xz.y-xz.x)*4.06;
        float band=floor((floor(st.x)+floor(st.y))/6.);
        bool crossGrain=mod(band,2.)>.5;
        if(crossGrain) st=st.yx;
        vec2 plank=vec2((st.x+floor(st.y))/6.,st.y);
        float tone=hash(floor(plank));
        float knot=hash(floor(plank*vec2(5.,33.)));
        vec2 seam=abs(fract(plank)-.5);
        float smoothing=1.-smoothstep(.09,.53,length(fwidth(xz)));
        float joint=max(smoothstep(.486,.5,seam.x),smoothstep(.46,.5,seam.y));
        diffuseColor.rgb*=vec3(1.25,1.05,.87)*(1.+smoothing*((tone-.5)*.51+(knot-.5)*.16-.28*joint));
        amp*=.61+.39*smoothstep(.02,1.17,wall);
        amp*=.39+.61*smoothstep(.94,1.78,dist);
        amp+=.23*exp(-abs(xz.x*.68))*smoothstep(8.,12.8,xz.y);
      `
          : `
        float side=.6+.4*abs(dot(normalize(cross(dFdx(world),dFdy(world))),normalize(vec3(.42,.8,-.34))));
        if(dist<2.1 && p.y<4.)amp*=1.33*side;
        if(vColor.r>.94 && vColor.g>.803)amp=1.75;
        amp*=1.+.046*(hash(floor((xz+p.y)*114.))-.5);
      `
      }
      diffuseColor.rgb*=amp;
    `,
      );
  };
  return mat;
}

function decorate(m: T.Group, t: T.Group) {
  function poster(
    root: T.Group,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    bg: string,
    ink: string,
    title: string,
    line: string,
    number: number,
  ) {
    const { texture, c } = printTexture(384, 576);
    c.fillStyle = bg;
    c.fillRect(0, 0, 384, 576);
    c.fillStyle = ink;
    c.font = 'bold 34px Arial';
    c.fillText(root === m ? 'M   L E U V E N' : '30CC   /   LEUVEN', 28, 56, 329);
    c.save();
    c.translate(192, 244);
    c.rotate(number * 0.728);
    for (let i = 0; i < 12; i++) {
      c.rotate(Math.PI / 6);
      c.beginPath();
      c.ellipse(80, 0, 68, 16, number * 0.224, 0, Math.PI * 2);
      c.fill();
    }
    c.restore();
    c.font = 'bold 67px Arial';
    c.fillText(title, 25, 478, 333);
    c.font = '32px Arial';
    c.fillText(line, 28, 535, 322);
    const mark = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: texture }));
    mark.position.set(x, y, z);
    root.add(mark);
  }
  poster(m, -2.496, 1.926, 0.55, 2.014, 3.319, '#b52e21', '#fff0d6', 'Omloop', 'Beeld in beweging', 2);
  poster(m, 2.496, 1.926, 0.55, 2.014, 3.319, '#b52e21', '#fff0d6', 'Groeten', 'Jouw stad in beeld', 3);
  const x = [-8.19, -2.771, 2.771, 8.19];
  for (let i = 0; i < 4; i++)
    poster(
      t,
      x[i],
      2.171,
      0.687,
      0.901,
      1.413,
      ['#162952', '#942f22', '#eab850', '#1e5449'][i],
      i === 2 ? '#371e2d' : '#fff0d6',
      bills[i][0],
      bills[i][1],
      i + 1,
    );

  const flags: T.Mesh<T.PlaneGeometry, T.MeshBasicMaterial>[] = [];
  for (const [i, x] of [-5.542, 0, 5.542].entries()) {
    const pole = new T.Mesh(
      new T.CylinderGeometry(0.026, 0.034, 2.97, 9),
      new T.MeshBasicMaterial({ color: 0xbba47a }),
    );
    pole.position.set(x, 9.788, 1.243);
    pole.rotation.x = 0.22;
    t.add(pole);
    const { texture, c } = printTexture(360, 270);
    for (let j = 0; j < 3; j++) {
      c.fillStyle = [
        ['#101010', '#f3c51f', '#c92821'],
        ['#173d86', '#173d86', '#173d86'],
        ['#eee9d9', '#aa2823', '#eee9d9'],
      ][i][j];
      if (i === 2) c.fillRect(0, j * 90, 360, 90);
      else c.fillRect(j * 120, 0, 120, 270);
    }
    if (i === 1)
      for (let k = 0; k < 12; k++) {
        c.fillStyle = '#ffde57';
        c.beginPath();
        c.arc(180 + 86 * Math.cos((k * Math.PI) / 6), 135 + 86 * Math.sin((k * Math.PI) / 6), 6, 0, Math.PI * 2);
        c.fill();
      }
    const flag = new T.Mesh(
      new T.PlaneGeometry(1.68, 1.266, 21, 6),
      new T.MeshBasicMaterial({ map: texture, side: T.DoubleSide }),
    );
    flag.position.set(x, 11.21, 1.565);
    t.add(flag);
    flags.push(flag);
  }
  return (time: number) =>
    flags.forEach(({ geometry }, i) => {
      const { position, uv } = geometry.attributes;
      for (let j = 0; j < position.count; j++) {
        const u = uv.getX(j),
          v = 1 - uv.getY(j);
        const phase = u * 8 - time * 3.35 + i * 2 + 0.6 * v;
        position.setXYZ(
          j,
          -1.47 * u,
          -v * 1.21 - u * (0.31 + 0.075 * Math.sin(phase)),
          0.487 * u - v * 0.272 + u * 0.195 * Math.cos(phase),
        );
      }
      position.needsUpdate = true;
    });
}

export function kunsten(scene: T.Scene, central: T.Group, changed: () => void, reduced: boolean) {
  function group(at: typeof theatre, name: string) {
    const g = new T.Group();
    g.name = name;
    g.position.set(at.x, at.y, at.z);
    g.rotation.y = at.yaw;
    g.updateMatrixWorld();
    return g;
  }
  const m = group(museum, 'M Leuven'),
    t = group(theatre, 'Bondgenotenlaan 21 · 30CC/Schouwburg'),
    lobby = group(theatre, 'Stadsschouwburg · Foyer'),
    room = group(museum, 'M · Zaal');
  const casters: T.Mesh[] = [],
    art = exhibition();
  const cached = new Set<T.BufferGeometry>();
  let cover: ReturnType<ReturnType<typeof roofClearance>['finish']> | undefined;
  let animate: ReturnType<typeof decorate> | undefined, sculpture: T.Mesh | undefined;
  let disposed = false,
    loading = false,
    after = 0,
    clock = 0;
  function assemble(file: Awaited<ReturnType<typeof modelFile>>) {
    if (disposed) return;
    const roofs = roofClearance();
    const stoneM = stone(museum),
      stoneT = stone(theatre),
      foyer = foyerFinish(),
      salon = interior(),
      oak = interior(true);
    // The terrace is level and its furniture is static. Bake the contact
    // shadows once from the same instance transforms as the furniture.
    const shade = contactShadows(m);
    const seating = contactShadows(lobby);
    for (const [u, d] of deck.posts) shade.add(u, deck.floor - museum.y, d, 0, false, 1.53, 0.88, 0.88);
    const tmp = new T.Object3D();
    for (const obj of file.scene.children) {
      if (!(obj instanceof T.Mesh)) continue;
      const name = obj.name,
        geo = obj.geometry;
      cached.add(geo);
      const root = name.startsWith('M_') ? m : name.startsWith('T_') ? t : name.startsWith('F_') ? lobby : room;
      const material = root === m ? stoneM : root === t ? stoneT : root === lobby ? foyer : name === 'Zaal_Parket' ? oak : salon;
      const poses: number[] | undefined = obj.userData.poses;
      const mesh = poses ? new T.InstancedMesh(geo, material, poses.length / 4) : new T.Mesh(geo, material);
      mesh.name = name;
      root.add(mesh);
      if (poses && mesh instanceof T.InstancedMesh) {
        for (let i = 0; i < poses.length; i += 4) {
          tmp.position.fromArray(poses, i);
          tmp.rotation.y = poses[i + 3];
          tmp.updateMatrix();
          mesh.setMatrixAt(i / 4, tmp.matrix);
          const size = name === 'M_Tafel' ? 2.45 : name.startsWith('M_Stoel') ? 1.02 : name === 'M_Olijf' ? 1.72 : 0;
          if (size) shade.add(tmp.position.x, tmp.position.y, tmp.position.z, tmp.rotation.y, false, 1.48, size, size);
          if (name === 'F_Tafel' || name === 'F_Stoel') {
            const span = name === 'F_Tafel' ? 1.78 : 0.96;
            seating.add(tmp.position.x, tmp.position.y, tmp.position.z, tmp.rotation.y, false, 1.63, span, span);
          }
        }
        mesh.computeBoundingSphere();
      }
      if (name === 'Zaal_Omloop') {
        sculpture = mesh;
        mesh.position.z = mobile;
      }
      if (['T_Dak', 'T_Doorgangen', 'T_Dakrand', 'M_Fronton', 'M_Vleugels', 'T_Gevel', 'M_Dakterras'].includes(name))
        roofs.add(geo, root.matrixWorld);
      if (root !== room && root !== lobby && !['T_Beeld', 'T_Poort', 'T_Balkon'].includes(name)) casters.push(mesh);
    }
    shade.finish();
    seating.finish();
    cover = roofs.finish();
    animate = decorate(m, t);
    animate(0);
    receiveStreetSun(m);
    receiveStreetSun(t);
    scene.add(m, room, lobby);
    central.add(t);
    m.updateMatrixWorld();
    t.updateMatrixWorld();
    room.updateMatrixWorld();
    lobby.updateMatrixWorld();
    changed();
  }
  function nearby(x: number, z: number) {
    return !!room.parent && Math.abs(x - museum.x) < 18 && Math.abs(z - museum.z) < 18;
  }
  return {
    art,
    nearby,
    get ready() {
      return !!room.parent;
    },
    update(x: number, z: number, dt: number) {
      m.visible = t.visible = Math.abs(x - 296) < 315 && Math.abs(z - 65) < 350;
      room.visible = Math.abs(x - museum.x) < 55 && Math.abs(z - museum.z) < 55;
      lobby.visible = Math.abs(x - theatre.x) < 53 && Math.abs(z - theatre.z) < 53;
      if (!m.visible || disposed) return;
      if (!room.parent && !loading && performance.now() > after) {
        // The visibility box reaches the church steps. Wait until one
        // frontage is in range before uploading six posters and three flags.
        if (Math.hypot(x - museum.x, z - museum.z) > 350 && Math.hypot(x - theatre.x, z - theatre.z) > 350) return;
        loading = true;
        void modelFile('Kunsten')
          .then(assemble)
          .catch((e) => {
            console.warn('Leuven art district unavailable', e);
            after = performance.now() + 8000;
            loading = false;
          });
      }
      if (!room.parent) return;
      // The street tile still has a solid wall behind the open entrance.
      // Reapply both masks after shopRooms resets them every frame.
      if (lobby.visible) {
        if (!lobby.userData.decorated) {
          decorateFoyer(lobby, t);
          lobby.userData.decorated = true;
        }
        const { uRooms, uRoomSize, uRoomCount } = shopUniforms;
        const i = uRoomCount.value++;
        uRooms.value[i].set(theatre.x, theatre.z, Math.sin(theatre.yaw), Math.cos(theatre.yaw));
        uRoomSize.value[i].set(plan.foyer.halfWidth, theatre.y - 0.41, theatre.y + 7.24, plan.foyer.depth);
      }
      if (room.visible) {
        // Keep five large canvases out of the initial city-centre load.
        art.attach(room);
        const { uRooms, uRoomSize, uRoomCount } = shopUniforms;
        const i = uRoomCount.value++;
        uRooms.value[i].set(museum.x, museum.z, Math.sin(museum.yaw), Math.cos(museum.yaw));
        uRoomSize.value[i].set(halfWidth - 0.1, museum.y - 0.15, museum.y + 5.54, depth);
      }
      if (reduced) return;
      clock += dt;
      if (sculpture && room.visible) sculpture.rotation.y = clock * 0.317 + 0.12 * Math.sin(clock * 0.417);
      if (Math.hypot(x - theatre.x, z - theatre.z) < 84) animate?.(clock);
    },
    location(x: number, z: number, yaw: number) {
      if (!nearby(x, z)) return;
      const { u, d } = localGallery({ x, z });
      const inside = Math.abs(u) < halfWidth && d < 0.44 && d > -depth;
      if (!inside && (Math.abs(u) > 3.96 || d < 0 || d > 9.71)) return;
      let index = -1;
      if (inside)
        index = frames.findIndex(([a, b, q]) => {
          const turn = (q * Math.PI) / 2;
          const dx = u - a,
            dz = d - b;
          return (
            Math.abs(dx * Math.cos(turn) - dz * Math.sin(turn)) < 1.91 &&
            Math.hypot(dx, dz) < 6.19 &&
            Math.cos(yaw - museum.yaw - turn) > 0.6
          );
        });
      return { inside, index, d, u };
    },
    get casters() {
      return t.visible ? casters : [];
    },
    height(x: number, z: number) {
      return cover && m.visible ? cover(x, z) : -Infinity;
    },
    dispose() {
      disposed = true;
      const mats = new Set<T.Material>();
      for (const root of [m, t, room, lobby]) {
        root.removeFromParent();
        root.traverse((obj) => {
          if (!(obj instanceof T.Mesh)) return;
          if (obj instanceof T.InstancedMesh) obj.dispose();
          if (!cached.has(obj.geometry)) obj.geometry.dispose();
          mats.add(obj.material);
        });
      }
      for (const mat of mats) {
        if (mat instanceof T.MeshBasicMaterial && mat.map) mat.map.dispose();
        mat.dispose();
      }
      art.dispose();
    },
  };
}
