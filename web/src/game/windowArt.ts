import * as T from 'three';
import { U } from '../engine/env.ts';

const swatches = [
  '#ad4142',
  '#e1b658',
  '#d0b998',
  '#f1efe6',
  '#546579',
  '#348d91',
  '#3d4841',
  '#b8bd9b',
  '#844939',
  '#82659a',
];

// The back of the display sits beyond the physical frames and goods. All
// angles, selections and hues are stable on a return to the same street.
export function paintWindow(c: CanvasRenderingContext2D, type: string, seed: number, atlas?: HTMLImageElement) {
  let state = seed + 503;
  const random = () => (state = (Math.imul(1664525, state) + 1013904223) >>> 0) / 4294967296;
  const pick = (palette = swatches) => palette[Math.floor(random() * palette.length)];
  const dark = '#2a2625',
    oak = '#af8058',
    cream = '#eed9b6';
  const fill = (x: number, y: number, w: number, h: number, colour: string | CanvasGradient) => {
    c.fillStyle = colour;
    c.fillRect(x, y, w, h);
  };
  const ellipse = (x: number, y: number, a: number, b: number, colour: string, angle = 0) => {
    c.fillStyle = colour;
    c.beginPath();
    c.ellipse(x, y, a, b, angle, 0, Math.PI * 2);
    c.fill();
  };
  const path = (colour: string, x: number, y: number, ...points: number[]) => {
    c.beginPath();
    c.moveTo(x, y);
    for (let i = 0; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
    c.fillStyle = colour;
    c.fill();
  };
  const line = (colour: string, w: number, x: number, y: number, ...points: number[]) => {
    c.beginPath();
    c.moveTo(x, y);
    for (let i = 0; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
    c.lineWidth = w;
    c.strokeStyle = colour;
    c.stroke();
  };
  const print = (s: string, x: number, y: number, font: string, colour: string, width: number) => {
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = font;
    c.fillStyle = colour;
    c.fillText(s, x, y, width);
  };
  const gradient = (x: number, y: number, w: number, h: number, ...colours: string[]) => {
    const g = c.createLinearGradient(x, y, x + w, y + h);
    colours.forEach((value, i) => g.addColorStop(i / (colours.length - 1), value));
    return g;
  };
  const dining = /^(restaurant|cafe|pub|bar|nightclub|food_court)$/.test(type);
  const fresh = /greengrocer|convenience|supermarket|farm|florist/.test(type);
  const clothing = /clothes|boutique|fashion|sports|leather/.test(type);
  const bread = /bakery|pastry|chocolate|confectionery|ice_cream|fast_food|deli|butcher/.test(type);
  const pale = /pharmacy|chemist|medical_supply|beauty|laundry|optician/.test(type);
  const paleWall = pale ? '#ddded1' : clothing ? '#c5ad93' : pick(['#b9a489', '#a08876', '#946e54', '#b5a48c']);
  c.save();
  c.beginPath();
  c.rect(8, 92, 752, 334);
  c.clip();
  fill(8, 92, 752, 334, gradient(0, 93, 0, 324, '#2d2926', paleWall, paleWall, '#34251e'));
  const renderPhoto = dining && atlas;
  if (renderPhoto) {
    let tile = type === 'cafe' ? 1 : type === 'pub' ? (seed % 2 ? 0 : 3) : seed % 4;
    if (seed % 3 === 0) {
      c.translate(768, 0);
      c.scale(-1, 1);
    }
    const crop = 365 + random() * 147,
      top = 125 + random() * 86;
    c.drawImage(
      atlas,
      (tile % 2) * 512 + (512 - crop) * random(),
      Math.floor(tile / 2) * 512 + top,
      crop,
      Math.min(295, crop * 0.68),
      8,
      92,
      752,
      334,
    );
    fill(8, 92, 752, 334, pick(['#2128301a', '#9a52281c', '#85734514', '#2758591e']));
  } else {
    // Splayed reveals, patterned floor and ceiling spots.
    path('#332a275e', 0, 90, 116, 162, 116, 343, 0, 440);
    path('#332a274d', 768, 90, 650, 162, 650, 343, 768, 440);
    path('#211b1666', 0, 90, 116, 162, 650, 162, 768, 90);
    path('#675445', 0, 440, 116, 342, 650, 342, 768, 440);
    for (let x = -480; x < 1320; x += 114) line('#41362c91', 1, x, 430, 384 + (x - 384) * 0.55, 342);
    for (const y of [350, 369, 402]) fill(0, y, 768, 2, '#41362c60');
    for (let i = 0; i < 6; i++) {
      const x = 74 + i * 125;
      const glow = c.createRadialGradient(x, 135, 0, x, 135, 109);
      glow.addColorStop(0, '#fff0cfc2');
      glow.addColorStop(1, '#ffecbc00');
      fill(x - 109, 107, 218, 139, glow);
      ellipse(x, 132, 15, 3, '#fffbdd');
    }
  }
  const shelf = (y: number, x = 37, w = 694) => {
    fill(x, y, w, 12, '#271b1996');
    fill(x, y, w, 6, oak);
    fill(x, y, w, 2, '#f8e6ab');
  };
  function plant(x: number, y: number, k: number, flower = false) {
    c.save();
    c.translate(x, y);
    c.scale(k, k);
    ellipse(0, 0, 35, 6, '#26242588');
    for (let i = 0; i < 15; i++) {
      const a = random() * 2.5 - 1.25,
        b = 32 + random() * 66;
      const u = Math.sin(a) * b * 0.67,
        v = -23 - Math.cos(a) * b;
      line('#4f5835', 2, 0, -13, u, v);
      ellipse(u, v, 8, 21, pick(['#658352', '#8c9b57', '#254f3d', '#365741']), a);
      if (flower && i % 2 === 0) {
        const color = pick(['#fc8675', '#fff9de', '#d84938', '#e4bc50']);
        for (let j = 0; j < 5; j++) ellipse(u + 7 * Math.sin(1.256 * j), v + 7 * Math.cos(j * 1.256), 6, 6, color);
        ellipse(u, v, 4, 4, '#e4ac21');
      }
    }
    path(pick([oak, '#9b5137', cream]), -23, -34, 23, -34, 17, 0, -17, 0);
    fill(-25, -36, 50, 6, '#dfba91');
    c.restore();
  }
  if (dining) {
    if (!renderPhoto) {
      for (const y of [219, 283, 343]) {
        shelf(y);
        for (let i = 0; i < 29; i++) {
          const x = 52 + 23 * i;
          fill(x, y - 29, 13, 28, pick([dark, '#402a23', '#344630']));
          fill(x + 4, y - 42, 6, 18, dark);
          fill(x, y - 21, 13, 12, pick());
        }
      }
    }
    const x = seed % 2 ? 134 : 621;
    if (seed % 3 !== 1) plant(750 - x, 408, 1.36);
    if (type === 'restaurant' || seed % 2) {
      fill(x - 58, 216, 116, 149, oak);
      fill(x - 53, 221, 106, 139, '#253634');
      print(type === 'cafe' ? 'KOFFIE' : 'MENU', x, 246, 'italic 24px Georgia', cream, 82);
      for (let j = 0; j < 6; j++) {
        fill(x - 35, 268 + 13 * j, 34 + random() * 22, 2, '#eee5d9bb');
        fill(x + 22, 268 + 13 * j, 13, 2, cream);
      }
    }
  } else if (type === 'ticket') {
    fill(0, 96, 768, 331, gradient(0, 95, 0, 320, '#345565', '#859499', '#cab071', '#4b4d45'));
    for (let j = 0; j < 5; j++) {
      const x = 42 + j * 173;
      fill(x, 95, 9, 334, '#ccd2ce');
      fill(x + 12, 267, 128, 76, '#b39756');
      fill(x + 12, 263, 128, 5, cream);
      fill(x + 46, 228, 48, 34, dark);
    }
    for (let i = 0; i < 4; i++) {
      c.beginPath();
      c.moveTo(0, 184 + i * 21);
      c.bezierCurveTo(180, 178 + 31 * i, 256, 422 - 26 * i, 755, 326 + i * 11);
      c.strokeStyle = '#c2df33ca';
      c.lineWidth = 7;
      c.stroke();
    }
    fill(473, 124, 111, 161, dark);
    fill(480, 137, 97, 68, '#278aad');
    fill(480, 205, 97, 70, '#e7d432');
    print('BUS', 527, 176, 'bold 24px Arial', cream, 82);
    print('LEUVEN', 528, 241, 'bold 19px Arial', dark, 83);
  } else if (clothing) {
    for (const x of [165, 384, 600]) {
      fill(x - 92, 173, 184, 199, '#30272377');
      fill(x - 97, 190, 194, 5, cream);
      const palette = [pick(), pick(), pick(), pick()];
      for (let i = -4; i <= 4; i++) {
        const u = x + i * 19,
          y = 212 + random() * 6;
        line(oak, 2, u, 192, u, 203, u - 18, y, u + 18, y, u, 203);
        const h = 65 + random() * 38;
        path(
          palette[Math.floor((i + 4) / 3)],
          u - 12,
          y,
          u + 12,
          y,
          u + 27,
          y + 71,
          u + 17,
          y + 72,
          u + 14,
          y + 50,
          u + 15,
          y + h,
          u - 14,
          y + h,
          u - 13,
          y + 54,
          u - 15,
          y + 78,
          u - 24,
          y + 75,
        );
        fill(u - 8, y + 7, 2, h - 9, '#29212a38');
      }
      for (let j = 0; j < 3; j++) fill(x - 66 + j * 7, 353 - j * 7, 92, 7, pick());
    }
  } else if (/hairdresser|beauty|massage/.test(type)) {
    for (const x of [124, 299, 474, 649]) {
      const col = seed % 3 === 0 ? '#874638' : dark;
      fill(x - 61, 153, 122, 142, '#564238');
      fill(x - 56, 159, 112, 130, gradient(x - 56, 175, 112, 97, '#758183', '#e0e0cb', '#b5b39a', '#69787a'));
      for (const side of [-1, 1]) for (let i = 0; i < 6; i++) ellipse(x + 58 * side, 172 + i * 20, 3.8, 4.7, '#fff9cb');
      shelf(287, x - 72, 144);
      for (let j = 0; j < 4; j++) fill(x + 11 * j - 54, 267, 8, 20, pick());
      ellipse(x, 374, 48, 8, '#292523');
      fill(x - 6, 303, 12, 70, '#a2a19b');
      fill(x - 47, 316, 94, 19, col);
      fill(x - 43, 274, 86, 54, col);
      ellipse(x, 274, 43, 11, col);
      line('#c4bcb0', 5, x - 49, 312, x - 49, 339, x + 49, 339, x + 49, 312);
    }
  } else if (/bicycle/.test(type)) {
    for (const x of [185, 582]) {
      const y = 315,
        col = pick();
      for (const a of [-89, 89]) {
        ellipse(x + a, y, 56, 56, dark);
        ellipse(x + a, y, 50, 50, paleWall);
        for (let j = 0; j < 12; j++)
          line('#aba99f', 1, x + a, y, x + a + 50 * Math.cos(j * 0.524), y + 50 * Math.sin(j * 0.524));
      }
      line(col, 8, x + 89, y, x + 56, 216, x - 39, 225, x - 89, y, x - 5, y, x + 56, 223);
      line(col, 7, x - 5, y, x - 47, 205);
      line(dark, 11, x - 65, 204, x - 27, 204);
      line(dark, 6, x + 55, 218, x + 50, 197, x + 79, 190);
      ellipse(x - 5, y, 16, 16, '#3e4140');
    }
  } else if (/laundry|dry_cleaning/.test(type)) {
    for (let i = 0; i < 7; i++)
      for (let j = 0; j < 2; j++) {
        const x = 76 + i * 102,
          y = 166 + 113 * j;
        fill(x - 49, y, 97, 111, '#dcd7d0');
        fill(x - 44, y + 6, 87, 18, '#61737a');
        ellipse(x, y + 64, 37, 37, '#a6a6a1');
        ellipse(x, y + 64, 29, 30, '#263843');
        ellipse(x - 7, y + 59, 15, 19, '#9bb2c241');
      }
  } else if (/bank|travel_agency|estate_agent|copyshop/.test(type)) {
    fill(64, 265, 641, 84, oak);
    fill(44, 258, 675, 11, cream);
    for (let i = 0; i < 3; i++) {
      const x = 170 + i * 218;
      fill(x - 41, 188, 82, 62, dark);
      fill(x - 36, 194, 72, 48, pick());
      fill(x - 4, 245, 8, 14, dark);
    }
    plant(99, 401, 1.54);
    plant(660, 393, 1.2);
  } else if (type === 'florist') {
    for (let j = 0; j < 2; j++) for (let i = 0; i < 9; i++) plant(63 + 81 * i, 305 + j * 95, 1.42 - 0.44 * j, true);
  } else if (bread) {
    fill(51, 155, 666, 87, '#302a25');
    const menu =
      type === 'fast_food'
        ? ['LUNCH', 'MENU', 'DRANKEN']
        : type === 'chocolate'
          ? ['PRALINES', 'TRUFFELS', 'BONBONS']
          : ['BROOD', 'BANKET', 'KOFFIE'];
    menu.forEach((title, i) => {
      print(title, 162 + 218 * i, 178, 'bold 17px Arial', cream, 175);
      for (let j = 0; j < 4; j++) fill(90 + 218 * i, 199 + j * 9, 99 + random() * 39, 2, '#eee6ccaa');
    });
    for (const y of [309, 370]) {
      shelf(y);
      for (let i = 0; i < 21; i++) {
        const x = 57 + 32 * i;
        ellipse(x, y - 10, 15, 9, pick(['#c3813e', '#e7b25c', '#8f4426', '#c49872']));
        for (let j = 0; j < 3; j++) line(cream, 1, x - 10 + j * 6, y - 12, x - 6 + j * 6, y - 16);
      }
    }
  } else {
    const count =
      type === 'books' ? 44 : type === 'shoes' ? 10 : /mobile_phone|electronics|telecommunication/.test(type) ? 12 : 24;
    for (let j = 0; j < 4; j++) {
      const y = 212 + 54 * j;
      const col = pick();
      shelf(y);
      for (let i = 0; i < count; i++) {
        const w = 680 / count,
          x = 44 + w * i;
        const h = 25 + random() * 18,
          clr = pale ? cream : pick();
        if (type === 'shoes') {
          path(
            clr,
            x,
            y - 28,
            x + w * 0.25,
            y - 24,
            x + w * 0.42,
            y - 29,
            x + w * 0.66,
            y - 14,
            x + w * 0.88,
            y - 12,
            x + w * 0.92,
            y - 5,
            x,
            y - 5,
          );
          fill(x, y - 6, w * 0.91, 5, cream);
        } else if (fresh) {
          fill(x, y - 12, w - 1, 12, oak);
          for (let k = 0; k < 4; k++) ellipse(x + 5 + k * 6, y - 14 - random() * 9, 8, 8, k === 1 ? pick() : col);
        } else if (type === 'jewelry' || type === 'optician') {
          if (i % 2) continue;
          if (type === 'jewelry') {
            path(dark, x, y - 32, x + 11, y - 42, x + 32, y - 42, x + 42, y - 34, x + 32, y, x + 10, y);
            line('#e9c574', 2, x + 10, y - 40, x + 21, y - 19, x + 33, y - 40);
            ellipse(x + 21, y - 18, 3, 3, cream);
          } else {
            line(dark, 3, x, y - 21, x + 46, y - 21);
            for (const a of [10, 36]) {
              ellipse(x + a, y - 17, 10, 9, dark);
              ellipse(x + a, y - 17, 8, 7, '#978b79');
            }
          }
        } else if (count === 12) {
          fill(x + 13, y - 44, 28, 44, dark);
          fill(x + 15, y - 40, 24, 34, gradient(0, y - 40, 0, 35, col, pick()));
        } else {
          fill(x, y - h, w - 2, h, clr);
          fill(x + 2, y - h + 5, w - 7, 4, pale ? col : cream);
          fill(x + 2, y - h + 12, w - 7, 2, '#48372b70');
          fill(x + w * 0.77, y - h, w * 0.17, h, '#25262149');
        }
      }
    }
    if (seed % 3 === 0) plant(110, 410, 1.2);
  }
  fill(7, 93, 754, 334, gradient(0, 93, 0, 334, '#20171394', '#19161614', '#131a212b', '#12151cc4'));
  c.restore();
}

// Move the background independently of the physical glazing, frames and
// goods. At grazing angles more of the opposite roofline catches the sky.
export function windowFinish(map: T.Texture, eveningPower = 0.61) {
  const material = new T.MeshStandardMaterial({ map, roughness: 0.48 });
  material.customProgramCacheKey = () => 'display-window';
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uWindowNight = U.uNight;
    shader.uniforms.uWindowLamps = U.uLamps;
    shader.uniforms.uWindowPower = { value: eveningPower };
    shader.vertexShader =
      'varying vec3 vWindowRay;\n' +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        `
   #include <project_vertex>
   vWindowRay=(cameraPosition-(modelMatrix*vec4(transformed,1.)).xyz)*mat3(modelMatrix);
   `,
      );
    shader.fragmentShader =
      'varying vec3 vWindowRay;uniform float uWindowNight,uWindowLamps,uWindowPower;\n' +
      shader.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
    vec3 ray=normalize(vWindowRay);
    vec2 sampleUv=vMapUv;
    bool pane=sampleUv.y<.786 && sampleUv.y>.058 && sampleUv.x>.02 && sampleUv.x<.98;
    if(pane){
       sampleUv=vec2(.5,.42)+(sampleUv-vec2(.5,.42))*.82-ray.xy*min(.097,.058/max(.05,ray.z));
       sampleUv=clamp(sampleUv,vec2(.014,.057),vec2(.986,.785));
    }
    diffuseColor*=texture2D(map,sampleUv);
    `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
    if(pane){
      float slope=ray.x/max(ray.z,.1);
      float sx=fract(slope*1.44+.35);
      float street=-ray.y/max(ray.z,.1);
      float roof=.42-.21*abs(sx-.5)+.055*cos(floor(slope*1.44+.35)*4.37);
      float light=smoothstep(roof-.018,roof+.025,street);
      vec2 grid=abs(fract(vec2(sx*3.,street*5.))-.5);
      float panes=(1.-smoothstep(.15,.24,grid.x))*(1.-smoothstep(.24,.34,grid.y))*smoothstep(-.05,.08,street);
      vec3 reflection=mix(vec3(.19,.166,.14)-panes*.08,vec3(.39,.55,.69),light);
      reflection=mix(reflection,vec3(.028,.039,.065)+panes*vec3(.17,.115,.046),uWindowNight);
      float grazing=pow(1.-clamp(ray.z,0.,1.),3.);
      float displayLight=mix(.61,uWindowPower,uWindowLamps);
      outgoingLight=mix(outgoingLight*.38+diffuseColor.rgb*displayLight,reflection,.125+.58*grazing);
    }else outgoingLight+=diffuseColor.rgb*.19;
    #include <opaque_fragment>`,
        );
  };
  return material;
}
