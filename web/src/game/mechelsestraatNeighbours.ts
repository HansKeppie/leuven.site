import * as THREE from 'three';
import type { MechelsestraatShop } from '../../../shared/mechelsestraatShops.ts';
import { shopRoomView } from './mechelsestraatShopRooms.ts';
import { lettering, paintedSign } from './mechelsestraatSignArt.ts';
import { merchandise } from './shopMerchandise.ts';
import { streetModel } from './streetModel.ts';

type Model = ReturnType<typeof streetModel>;
type Facade = ReturnType<typeof facade>;
type Materials = { joinery: THREE.MeshStandardMaterial; stock: THREE.MeshStandardMaterial;
  glass: THREE.MeshStandardMaterial; light: THREE.MeshBasicMaterial };
type Artwork = Parameters<typeof paintedSign>[2];
const blueStone = '#676e70';
const ink = '#292a2a';
const pale = '#e0d9c9';

function facade(shop: MechelsestraatShop, materials: Materials) {
  const root = new THREE.Group();
  root.name = `Mechelsestraat ${shop.address} · ${shop.name}`;
  root.position.set(shop.x, 0, shop.z);
  root.rotation.y = (180 - shop.bearing) * Math.PI / 180;
  const w = shop.width - .08;
  const trim = streetModel(), display = streetModel(), illumination = streetModel();
  const glass: THREE.Mesh[] = [];
  function pane(x: number, bottom: number, top: number, width: number, z: number) {
    glass.push(new THREE.Mesh(new THREE.PlaneGeometry(width, top - bottom)
      .translate(x, (top + bottom) / 2, z), materials.glass));
  }
  function sign(x: number, y: number, z: number, width: number, height: number, draw: Artwork) {
    const mesh = paintedSign(width, height, draw);
    mesh.position.set(x, y, z);
    root.add(mesh);
    return mesh;
  }
  function frame(x: number, bottom: number, top: number, width: number, z: number, color: string, thickness = .054) {
    for (const edge of [-1, 1]) {
      trim.box(x + edge * width / 2, (top + bottom) / 2, z, thickness, top - bottom, .10, color);
      trim.box(x, (top + bottom) / 2 + edge * (top - bottom) / 2, z, width + thickness, thickness, .10, color);
    }
  }
  function door(x: number, width: number, top: number, z: number, color: string) {
    frame(x, .12, top, width, z, color);
    trim.box(x, .04, z + .15, width, .08, .42, blueStone);
    trim.rod([x + width * .35, .91, z + .09], [x + width * .35, 1.24, z + .09], .018, '#a39984');
    pane(x, .13, top - .015, width, z + .019);
  }
  function displayCase(x: number, width: number, bottom: number, top: number, z: number, color: string, cutout = false) {
    display.box(x, (top + bottom) / 2, .143, width + .035, top - bottom, .045, color);
    display.box(x, bottom, (z + .16) / 2, width, .065, z - .12, '#a38b70');
    display.box(x, top, (z + .16) / 2, width, .055, z - .12, pale);
    for (const side of [-1, 1]) {
      display.box(x + side * width / 2, (top + bottom) / 2, (z + .16) / 2,
        .058, top - bottom, z - .12, color);
      illumination.disk(x + side * width * .23, top - .043, z - .03, .028, .035, .019, '#f3d9b7', 8);
    }
    if (!cutout) pane(x, bottom, top, width, z);
  }
  function paintedRoom(x: number, width: number, bottom: number, top: number, wall: string) {
    const room = shopRoomView(shop.address, width, wall);
    room.position.set(x, (top + bottom) / 2, .168);
    room.scale.y = (top - bottom) / 3.19;
    root.add(room);
  }
  function fascia(draw: Artwork, height: number, width: number, y: number, z: number) {
    sign(0, y, z, width, height, draw);
  }
  return { root, w, trim, display, illumination, pane, sign, frame, door, displayCase, paintedRoom, fascia,
    finish() {
      root.add(new THREE.Mesh(trim.finish(), materials.joinery), new THREE.Mesh(display.finish(), materials.stock),
        new THREE.Mesh(illumination.finish(), materials.light), ...glass);
      return root;
    },
  };
}

function canopy(trim: Model, width: number, y: number, projection: number, cloth: string, front = cloth) {
  const tilt = .25;
  trim.paint(new THREE.BoxGeometry(width, .037, projection).rotateX(tilt)
    .translate(0, y + Math.sin(tilt) * projection / 2, .37 + projection / 2), cloth);
  const z = .36 + projection;
  trim.box(0, y - .12, z, width, .25, .040, front);
  trim.rod([-width / 2, y + .021, z], [width / 2, y + .021, z], .032, '#38342f', 8);
  for (const x of [-width * .43, width * .43]) trim.rod([x, y - .22, .45], [x, y, z], .018, ink);
  return z + .024;
}

function leaf(trim: Model, x: number, y: number, z: number, size: number, color: string, slant: number) {
  trim.paint(new THREE.SphereGeometry(size, 6, 4).scale(1, .34, .29).rotateZ(slant).translate(x, y, z), color);
}

function pottedOlive(m: Model, x: number, z: number) {
  m.box(x, .22, z, .37, .44, .37, '#584039');
  m.box(x, .444, z, .33, .023, .34, '#43382d');
  m.rod([x, .38, z], [x + .08, 1.35, z], .044, '#655640');
  for (let i = 0; i < 16; i++) {
    const angle = 2.399963 * i;
    const dx = Math.cos(angle), dz = Math.sin(angle), y = 1.04 + .043 * i;
    m.rod([x + .05, y - .22, z], [x + dx * .28, y, z + dz * .24], .012, '#6d654a');
    for (let j = 0; j < 5; j++) leaf(m, x + dx * (.12 + j * .045), y + j * .017,
      z + dz * (.15 + j * .031), .092, ['#6c7950', '#7f8a60', '#435a48'][i % 3], angle);
  }
}

function restaurantFront(f: Facade, shop: MechelsestraatShop) {
  const { w, trim, display, illumination, frame, displayCase, door, fascia } = f;
  const zoff = shop.address === '25', gigi = shop.address === '34';
  const color = zoff ? '#372820' : gigi ? '#522b25' : '#292421';
  const outside = zoff ? '#dfb66e' : gigi ? '#d29c50' : '#695142';
  const wide = w * (gigi ? .56 : .62), low = zoff ? .25 : .45;
  const head = zoff ? 2.77 : 2.54;
  const doorX = (gigi ? 1 : -1) * w * .32;
  const bayX = (gigi ? -1 : 1) * w * .15;
  trim.box(0, 3.03, .23, w, .46, .38, outside);
  for (const x of [-w * .465, w * .465]) trim.box(x, 1.43, .30, w * .07, 2.78, .43, outside);
  trim.box(0, head, .32, w - .15, .12, .48, color);
  trim.box(0, .13, .33, w, .21, .46, '#655d50');
  displayCase(bayX, wide, low, head, .62, '#70614c');
  f.paintedRoom(bayX, wide, low, head, '#70614c');
  frame(bayX, low, head, wide, .66, color, .073);
  displayCase(doorX, w * .28, .10, head, .31, '#4e3b2e', true);
  door(doorX, w * .26, head - .037, .38, color);
  trim.box(bayX + wide * .17, (head + low) / 2, .66, .067, head - low, .10, color);
  if (gigi) {
    merchandise(display, 'deli', bayX, wide - .15, low + .05, 34, outside);
    f.sign(bayX, 1.71, .687, wide * .83, .51, (c) => lettering(c, 'GIGI', '600 @ Georgia, serif', .44, '#833f32', wide * .81));
    const z = canopy(trim, w - .04, 2.52, .94, '#ca8d32', '#e3b14e');
    fascia((c) => lettering(c, 'GIGI CATCHY ITALIAN STORE', '@ Georgia, serif', .17, '#33241a', w - .28),
      .23, w - .18, 2.40, z);
    pottedOlive(trim, -w * .38, .80);
  } else {
    // Table settings stay behind the storefront. One card with the restaurant name faces the pavement.
    for (let i = 0; i < 2; i++) {
      const x = bayX + (i - .5) * wide * .45;
      display.box(x, .76, .35, .48, .07, .35, '#a57953');
      display.rod([x, low, .35], [x, .75, .35], .025, '#332d27');
      for (const d of [-1, 1]) display.disk(x + d * .115, .801, .36, .073, .065, .018, '#e1d7bc');
      illumination.disk(x, 2.25, .34, .053, .071, .052, '#f0d7a4');
      display.rod([x, 2.25, .34], [x, head - .02, .34], .010, '#483c33');
    }
    if (zoff) {
      const z = canopy(trim, w + .03, 2.31, 1.62, '#d6a64f', '#dc9a2c');
      fascia((c) => {
        lettering(c, 'ZOFF', 'bold @ Georgia, serif', .19, '#37281c', .66, -w * .39);
        lettering(c, 'Catchy Italian Restaurant', 'italic @ Georgia, serif', .188, '#37281c', w * .70, w * .07);
      }, .25, w, 2.19, z);
      flag(trim, -w * .21, 3.15);
    } else {
      trim.box(0, 2.77, .39, w - .16, .29, .20, '#302722');
      fascia((c) => lettering(c, 'BARBA', 'bold @ Arial, sans-serif', .25, '#bda789', w * .68, 0, 0, .043),
        .31, w * .81, 2.78, .50);
      for (const x of [-w * .36, w * .36]) {
        trim.rod([x, 2.83, .48], [x, 2.54, 1.13], .024, '#514f47');
        trim.rod([x, 2.56, .48], [x, 2.54, 1.13], .024, '#514f47');
      }
      trim.rod([-w / 2 + .09, 2.54, 1.13], [w / 2 - .09, 2.54, 1.13], .028, '#514f47');
    }
  }
}

function flag(trim: Model, x: number, top: number) {
  trim.rod([x, top, .31], [x, top + .54, .91], .017, '#6f6151');
  for (let i = 0; i < 3; i++) {
    const z = .49 + i * .13;
    trim.paint(new THREE.BoxGeometry(.020, .42, .138).rotateX(-.15)
      .translate(x, top - .145 + i * .094, z), ['#40734b', '#e9e4d8', '#b7493d'][i]);
  }
}

function grasshopper(f: Facade) {
  const { w, trim, display, sign, displayCase, door } = f;
  const timber = '#3e4a56', edge = '#5c6a73';
  const span = (w - .15) / 4;
  const archHalf = span * .443;
  trim.box(0, 3.09, .40, w, .33, .49, timber);
  trim.box(0, 3.29, .40, w + .05, .09, .56, edge);
  trim.box(0, 2.92, .48, w, .083, .55, '#313b45');
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * span;
    trim.box(x, 3.10, .668, span * .67, .185, .031, edge);
    trim.box(x, 3.10, .692, span * .63, .143, .024, timber);
    const spring = 2.42;
    const rise = .37;
    const shape = new THREE.Shape();
    shape.moveTo(-archHalf, 2.92);
    shape.lineTo(-archHalf, spring);
    shape.quadraticCurveTo(0, spring + rise * 2, archHalf, spring);
    shape.lineTo(archHalf, 2.92);
    shape.closePath();
    const soffit = new THREE.ExtrudeGeometry(shape, { depth: .39, bevelEnabled: false, curveSegments: 12 });
    soffit.setIndex(Array.from({ length: soffit.getAttribute('position').count }, (_, index) => index));
    soffit.clearGroups();
    trim.paint(soffit.translate(x, 0, .28), timber);
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(x - archHalf, spring, .692), new THREE.Vector3(x, spring + rise * 2, .692),
      new THREE.Vector3(x + archHalf, spring, .692));
    trim.paint(new THREE.TubeGeometry(curve, 18, .018, 6, false), edge);
    if (i === 0 || i === 2) {
      displayCase(x, 2 * archHalf, .48, 2.77, .65, '#80705a');
      trim.box(x, .245, .44, span, .435, .51, blueStone);
      trim.box(x, .248, .703, archHalf * 1.40, .25, .024, '#889093');
      trim.box(x, 1.98, .671, archHalf * 2, .062, .083, timber);
      merchandise(display, 'toys', x, archHalf * 2 - .18, .50, i + 25, '#6c9137');
      if (i === 0) {
        const toy = x + archHalf * .25;
        for (let car = 0; car < 3; car++) {
          const tx = toy + (car - 1) * .19;
          display.box(tx, .87, .62, .173, .11, .13, ['#aa553f','#6c9da1','#bd9b48'][car]);
          for (const dx of [-.055, .055]) {
            const wheel = new THREE.CylinderGeometry(.038, .038, .019, 10).rotateX(Math.PI / 2);
            display.paint(wheel.translate(tx + dx, .808, .692), '#534a3c');
          }
        }
        display.disk(toy - .233, .956, .62, .015, .023, .10, '#a35f48');
      } else {
        const house = x + archHalf * .52;
        display.box(house, .82, .44, .47, .61, .26, '#b9c9b0');
        for (const side of [-1, 1]) display.paint(new THREE.BoxGeometry(.37, .045, .34)
          .rotateZ(-side * .68).translate(house + side * .14, 1.18, .44), '#b56a54');
        for (const y of [.76, .97]) for (const dx of [-.13, .13]) {
          display.box(house + dx,y,.584,.105,.134,.025,'#dfd9c5');
          display.box(house + dx,y,.599,.075,.106,.011,'#6f9289');
          display.box(house + dx,y,.613,.013,.105,.010,'#dfd9c5');
        }
      }
      const scale = Math.min(archHalf * 1.23, .95);
      sign(x, 1.66, .704, scale * 1.46, scale * .76, (c) => {
        c.fillStyle = '#81b944';
        c.beginPath();
        c.ellipse(-.07, -.096, .182, .085, -.43, 0, 2 * Math.PI);
        c.ellipse(.067, -.133, .092, .089, 0, 0, 2 * Math.PI);
        c.fill();
        c.strokeStyle = '#81b944'; c.lineWidth = .012;
        c.beginPath(); c.moveTo(-.01, -.045); c.lineTo(-.142, -.15); c.lineTo(-.196, .004);
        c.moveTo(.072, -.194); c.quadraticCurveTo(.039, -.29, -.03, -.257);
        c.moveTo(.118, -.196); c.quadraticCurveTo(.150, -.298, .184, -.26); c.stroke();
        c.fillStyle = '#e89b32';
        for (const [a, b] of [[-.03, -.257], [.184, -.26], [.098, -.145]]) {
          c.beginPath(); c.arc(a, b, .020, 0, Math.PI * 2); c.fill();
        }
        lettering(c, 'The Grasshopper', '@ Arial, sans-serif', .154, '#9fd65d', scale * 1.45, 0, .125);
      });
    } else {
      displayCase(x, 2 * archHalf, .10, 2.77, .34, '#68615a', true);
      if (i === 1) door(x, archHalf * 1.68, 2.23, .42, timber);
    }
  }
  for (let i = 0; i <= 4; i++) {
    const x = (i - 2) * span;
    trim.box(x, 1.49, .43, span * .127, 2.83, .47, timber);
    for (const y of [.37, 1.04, 1.68, 2.38]) trim.box(x, y, .688, span * .133, .037, .043, edge);
    trim.box(x, .205, .45, span * .146, .397, .52, blueStone);
  }
}

function ovalBlade(f: Facade, x: number, y: number, h: number, width: number, draw: Artwork) {
  const z = .69;
  f.trim.rod([x, y + h * .30, .20], [x, y + h * .30, z + width / 2], .016, blueStone);
  f.trim.rod([x, y - h * .30, .20], [x, y - h * .30, z + width / 2], .016, blueStone);
  const disc = new THREE.CylinderGeometry(.5, .5, .042, 32).rotateZ(Math.PI / 2);
  f.trim.paint(disc.scale(1, h, width).translate(x, y, z), '#c8c0ab');
  for (const side of [-1, 1]) {
    const sign = f.sign(x + side * .025, y, z, width, h, (c) => {
      c.fillStyle = '#ece6d8'; c.beginPath(); c.ellipse(0, 0, width * .49, h * .49, 0, 0, Math.PI * 2); c.fill();
      draw(c);
    });
    sign.rotation.y = side * Math.PI / 2;
  }
}

function toop(f: Facade) {
  const { w, trim, display, displayCase, door } = f;
  const plaster = '#e3ded2', wood = '#474845';
  const span = w * .32, x = -w * .25;
  trim.box(0, 2.98, .28, w, .46, .40, plaster);
  trim.box(0, 2.61, .37, w, .27, .45, plaster);
  for (const j of [-.47, -.245, .145, .462]) trim.box(w * j, 1.47, .36, w * .112, 2.82, .44, plaster);
  for (const j of [-1, 1]) {
    const px = j * w * .235;
    displayCase(px, span, .28, 2.48, .54, '#aaa79a');
    f.frame(px, .28, 2.48, span, .56, '#a29c8d', .039);
    displayCase(px, span, 2.755, 2.94, .55, '#9c978a');
    trim.box(px, .155, .39, span + .07, .27, .50, plaster);
    merchandise(display, 'optics', px, span - .13, .32, 27 + j, '#8a6d61');
  }
  const aperture = w * .144;
  displayCase(w * .345, aperture, .09, 2.45, .34, '#7b776e', true);
  door(w * .345, aperture, 2.43, .39, wood);
  ovalBlade(f, x, 3.19, .52, .67, (c) => {
    lettering(c, 'TOOP', 'bold @ Arial, sans-serif', .13, '#343839', .51);
    c.strokeStyle = '#343839'; c.lineWidth = .012;
    c.beginPath(); c.ellipse(.005, .006, .115, .121, -.55, 0, Math.PI * 2); c.stroke();
  });
}

function kapstok(f: Facade) {
  const { w, trim, display, displayCase, door, sign } = f;
  const mustard = '#a99141', xi = -w * .398;
  const win = w * .52, px = w * .19, entry = w * .24, ex = -w * .194;
  const height = 2.73;
  trim.box(0, 2.99, .33, w, .51, .42, mustard);
  trim.box(xi, 1.42, .34, w * .184, 2.77, .44, mustard);
  for (const y of [.51, 1.11, 1.76, 2.48]) trim.box(xi, y, .566, w * .18, .017, .011, '#7d6d3e');
  for (let i = 1; i < 5; i++) trim.box(-w / 2 + i * w / 5, 3, .548, .014, .47, .011, '#7d6d3e');
  trim.box(w * .467, 1.41, .32, w * .10, 2.72, .46, '#ccc4b1');
  trim.box(px, .152, .37, win + .05, .28, .52, blueStone);
  displayCase(ex, entry, .10, height, .30, '#6d654b', true);
  trim.box(ex - entry / 2, 1.43, .39, .070, 2.64, .29, mustard);
  door(ex, entry - .10, height - .21, .29, '#7a786b');
  displayCase(px, win, .29, height, .61, '#a49d83');
  f.frame(px, .29, height, win, .62, '#c2b9a2');
  merchandise(display, 'fashion', px, win - .11, .33, 32, '#6b5b69');
  sign(px - win * .24, 1.15, .665, win * .46, .47, (c) => {
    lettering(c, 'Kapstok', '@ Arial, sans-serif', .19, '#ece4d1', win * .44, 0, -.10);
    lettering(c, 'Tweedehandswinkel', '@ Arial, sans-serif', .072, '#ece4d1', win * .44, 0, .04);
  });
  const blade = sign(-w * .24, 3.41, .94, .71, .47, (c) => {
    c.fillStyle = '#695a50'; c.fillRect(-.355, -.235, .71, .47);
    lettering(c, 'Kapstok', '@ Arial, sans-serif', .145, '#e0d6ca', .62);
  });
  blade.rotation.y = Math.PI / 2;
  const reverse = blade.clone(); reverse.rotation.y = -Math.PI / 2; reverse.position.x -= .004; f.root.add(reverse);
  for (const y of [3.18, 3.65]) trim.rod([-w * .24, y, .20], [-w * .24, y, 1.32], .019, '#706b62');
}

function picarto(f: Facade) {
  const { w, trim, display, displayCase, door, sign } = f;
  const color = '#3f403d', stone = '#8b8578', bronze = '#bc7850';
  const win = w * .447, px = -w * .246, ex = w * .243;
  trim.box(0, 3.08, .33, w, .34, .51, stone);
  for (const x of [-w * .472, 0, w * .472]) {
    trim.box(x, 1.51, .36, w * .072, 2.82, .45, stone);
    for (const y of [.24, .67, 1.27, 1.91, 2.6]) trim.box(x, y, .592, w * .072, .023, .017, '#777367');
  }
  displayCase(px, win, .23, 2.88, .61, '#635748');
  displayCase(ex, win - .06, .12, 2.87, .43, '#584c40', true);
  door(ex, win - .08, 2.20, .60, color);
  f.pane(ex, 2.24, 2.87, win - .051, .64);
  f.frame(ex, 2.23, 2.88, win - .051, .62, color, .057);
  f.frame(px, .22, 2.88, win, .63, color, .062);
  trim.box(px, 2.23, .65, win, .10, .09, color);
  trim.box(px, .13, .35, win, .25, .48, blueStone);
  merchandise(display, 'frames', px, win - .20, .26, 33, '#89694b');
  sign(ex, 2.57, .679, win - .14, .45, (c) => {
    lettering(c, 'PICARTO', '@ Georgia, serif', .248, bronze, win - .16, 0, -.061, .043);
    lettering(c, 'INLIJSTINGEN', '@ Arial, sans-serif', .09, bronze, win - .16, 0, .139, .009);
  });
}

function elsen(f: Facade) {
  const { w, trim, display, displayCase, door, sign } = f;
  const green = '#35483e', plaster = '#e1decc';
  const win = w * .61, px = -w * .136, ex = w * .26, doorW = w * .175;
  trim.box(0, 3.06, .26, w, .40, .42, plaster);
  for (const x of [-w * .46, w * .455]) {
    trim.box(x, 1.55, .33, w * .081, 3.025, .48, plaster);
    trim.disk(x, 1.53, .58, .086, .091, 2.95, green);
    trim.disk(x, 3.07, .58, .004, .102, .17, green);
  }
  displayCase(px, win, .24, 2.76, .61, '#907555');
  f.paintedRoom(px, win, .24, 2.76, '#907555');
  f.frame(px, .245, 2.76, win, .66, green, .087);
  trim.box(px, .126, .33, win, .25, .51, green);
  trim.box(px, 2.19, .704, win, .076, .075, green);
  displayCase(ex + doorW * .25, doorW * 1.45, .10, 2.76, .40, '#766549', true);
  door(ex - doorW * .11, doorW, 2.18, .57, green);
  f.frame(ex + doorW * .71, .25, 2.18, doorW * .49, .62, green, .079);
  f.pane(ex + doorW * .71, .25, 2.18, doorW * .49, .642);
  f.frame(ex + doorW * .20, 2.20, 2.76, doorW * 1.51, .62, green, .069);
  f.pane(ex + doorW * .20, 2.21, 2.75, doorW * 1.51, .642);
  trim.box(0, 2.81, .61, w - .10, .095, .25, '#d3cab6');
  const counter = win * .84;
  display.box(px, .52, .43, counter, .57, .33, '#a58a66');
  display.box(px, .818, .43, counter + .07, .065, .38, '#574b3b');
  for (let i = 0; i < 10; i++) {
    const x = px + (i / 9 - .5) * counter * .83;
    const radius = [.086, .137, .111, .071][i % 4];
    const height = [.063, .125, .074][i % 3];
    const z = i % 2 ? .35 : .49;
    const color = ['#d3a454', '#eee0bf', '#ae8d60', '#dec393'][i % 4];
    if (i % 3 === 0) {
      const wedge = new THREE.CylinderGeometry(radius, radius, height, 12, 1, false, 0, Math.PI * .72);
      display.paint(wedge.rotateY(i * .83).translate(x, .85 + height / 2, z), color);
    } else display.disk(x, .85 + height / 2, z, radius * .97, radius, height, color, 18);
    if (i % 2 === 0) display.box(x, .897, .563, .071, .052, .018, '#e5d8b8');
  }
  f.pane(px, .85, 1.115, counter - .025, .613);
  trim.box(px, 1.115, .613, counter - .020, .025, .031, '#a29b83');
  for (const edge of [-1,1]) trim.rod([px + edge * counter / 2, .84, .612],
    [px + edge * counter / 2, 1.115, .612], .012, '#9a9682');
  const elsenLogo = (c: CanvasRenderingContext2D) => {
    lettering(c, 'ELSEN', '300 @ Arial, sans-serif', .159, '#38453f', .60, 0, -.044, .017);
    lettering(c, 'KAASAMBACHT', '@ Arial, sans-serif', .066, '#38453f', .59, 0, .092);
  };
  ovalBlade(f, ex - .2, 3.31, .54, .76, elsenLogo);
  sign(ex + doorW * .66, 1.54, .682, .68, .38, (c) => {
    c.fillStyle = '#ded8c4'; c.beginPath(); c.ellipse(0, 0, .335, .185, 0, 0, Math.PI * 2); c.fill();
    elsenLogo(c);
  });
}

const shops: Partial<Record<string, (front: Facade, shop: MechelsestraatShop) => void>> = {
  '22': restaurantFront, '24A': grasshopper, '25': restaurantFront, '27': toop, '32': kapstok,
  '33': picarto, '34': restaurantFront, '36': elsen,
};

export function buildMechelsestraatNeighbour(shop: MechelsestraatShop, materials: Materials) {
  const build = shops[shop.address];
  if (!build) return;
  const front = facade(shop, materials);
  build(front, shop);
  return front.finish();
}
