import * as T from 'three';
import { tower, type provinceTerrace } from '../../../shared/provincieplein.ts';
import { receiveStreetSun } from './streetLighting.ts';

// Level the landing in front of the glass vestibule, then join the
// existing pavement at the edges facing the station and the ring road.
export function provincePaving({ levels, cols, rows }: ReturnType<typeof provinceTerrace>) {
  const positions: number[] = [],
    indices: number[] = [];
  for (let i = 0; i <= rows; i++) {
    for (let j = 0; j <= cols; j++) {
      const k = i * (cols + 1) + j;
      positions.push(j / 2, levels[k], i / 2);
      if (i && j) indices.push(k - cols - 2, k - 1, k - cols - 1, k - 1, k, k - cols - 1);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

export function provinceSquare(scene: T.Scene, terrace: ReturnType<typeof provinceTerrace>) {
  const material = new T.MeshStandardMaterial({ color: 0xab9f90, roughness: 0.89 });
  material.onBeforeCompile = (shader) => {
    const intro = 'varying vec2 vPlaza;\n';
    shader.vertexShader =
      intro + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vPlaza=position.xz;');
    shader.fragmentShader =
      intro +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
   #include <color_fragment>
   vec2 p=vPlaza;
   // Long paving runs across the entrance path. Use smaller granite
   // setts towards the railings with a flush strip at each change.
   float bend=smoothstep(12.,42.,p.y);
   float across=abs(p.x-19.85-12.95*bend);
   float width=2.8-1.6*smoothstep(27.,42.,p.y);
   bool path=across<width;
   if(path) diffuseColor.rgb*=vec3(1.,.72,.68);
   if(abs(across-width)<.14 || abs(p.y-8.1)<.135 || p.y>41.8) diffuseColor.rgb*=1.34;
   vec2 row=abs(p-vec2(33.,23.6))-vec2(.73,7.);
   vec2 strip=abs(p-vec2(14.75,31.))-vec2(4.5,.73);
   float bed=min(max(row.x,row.y),max(strip.x,strip.y));
   if(bed<.081) diffuseColor.rgb=bed<0.?vec3(.094,.085,.043):vec3(.19,.178,.168);
   vec2 st=p/(path?vec2(.332,.164):vec2(.192,.152));
   st.x+=mod(floor(st.y),2.)*.5;
   vec2 w=max(fwidth(st),vec2(.002)),d=abs(fract(st)-.5);
   float detail=1.-smoothstep(.42,1.3,max(w.x,w.y));
   float joint=max(smoothstep(.444-w.x*.5,.485+w.x*.5,d.x),smoothstep(.43-w.y*.5,.48+w.y*.5,d.y));
   vec3 t=fract(vec3(floor(st).xyx)*vec3(.1071,.1211,.0923));
   t+=dot(t,t.yzx+32.68);
   float shade=fract((t.x+t.y)*t.z);
   diffuseColor.rgb*=.99+detail*((shade-.39)*.37-joint*.245);
   `,
      );
  };
  const mesh = new T.Mesh(provincePaving(terrace), material);
  mesh.name = 'Provincieplein';
  mesh.rotation.y = tower.yaw;
  mesh.position.set(tower.x, 0, tower.z);
  receiveStreetSun(mesh);
  scene.add(mesh);
  return () => {
    mesh.removeFromParent();
    material.dispose();
    mesh.geometry.dispose();
  };
}
