import * as THREE from 'three';
import { board, bold, chalk, iron, sans, serif, shelves, Shopfront, table } from './leuvenShopfrontJoinery.ts';
import { lettering } from './mechelsestraatSignArt.ts';

export function onan(s: Shopfront) {
  const h = s.width / 2, m = s.model, oak = '#956948';
  s.room('#a67b51', '#766654', (c) => {
    shelves(c, 115, 701, ['#a27f51', '#c6a579', '#977550', '#756345', '#d4c197'], 'bags', 3);
    c.fillStyle = '#59483a';
    c.fillRect(131, 246, 460, 49);
  }, 3.41);
  const a = -h + .17, b = h - .17, door = a + Math.min(1.11, s.width * .26);
  s.sash(door + .065, b, .21, 2.7, oak);
  s.arch(a, b, 2.68, .46, 3.38, '#ae896c', '#cdb89d');
  s.pane(a, b, 2.68, 3.17, .49);
  s.door(a, door, 2.68, oak, .26);
  s.block(door + .04, b, .07, .19, oak);
  for (const x of [-h + .07, h - .07]) s.block(x - .074, x + .074, .06, 3.39, '#b3a28c');
  s.art((door + b) / 2, 1.70, .55, Math.min(1.8, b - door - .16), .73, (c) => {
    lettering(c, 'ONAN', '900 @ Arial, sans-serif', .46, chalk, 1.21, 0, -.055, -.019);
    lettering(c, 'ROASTING × BLENDING', bold, .076, chalk, 1.23, 0, .205, .007);
    c.strokeStyle = chalk;
    c.lineWidth = .016;
    c.beginPath();
    c.arc(0, -.323, .104, 0, Math.PI);
    c.moveTo(-.39, -.27);
    c.quadraticCurveTo(-.22, -.22, -.12, -.29);
    c.stroke();
  });
  for (const x of [-h + .07, h - .07]) {
    // Exposed brick piers with pale bands continue the basket-arched opening.
    const pier = .135;
    for (let n = 0; n < 11; n++) {
      s.block(x - pier / 2, x + pier / 2, .12 + n * .26, .35 + n * .26, n % 3 === 0 ? '#c3b39c' : '#a9684e', .581, .56);
      if (n % 3 !== 0) m.box(x, .233 + n * .26, .584, pier, .012, .007, '#c29d7e');
    }
  }
  const az = s.awning(-h + .08, h - .08, 3.33, .79, '#30332f');
  for (const x of [-h * .66, 0, h * .66]) {
    s.art(x, 2.99, az, 1.07, .145, (c) => {
      lettering(c, 'ONAN', bold, .12, chalk, .55, 0, -.006);
      c.strokeStyle = '#c9bea6';
      c.lineWidth = .008;
      for (const side of [-1, 1]) {
        for (let i = 0; i < 3; i++) {
          c.beginPath();
          c.ellipse(side * (.295 + i * .072), .007, .043, .019, side * -.56, 0, Math.PI * 2);
          c.stroke();
        }
      }
    });
  }
  for (const x of [-h * .57, h * .13]) {
    m.rod([x, 2.84, .32], [x, 2.43, .32], .008, iron);
    m.disk(x, 2.34, .32, .034, .093, .21, '#e3ac56');
  }
  for (const x of [-h * .58, h * .20]) table(s, x, 1.06, '#ad7950', '#514d42');
}

function album(c: CanvasRenderingContext2D, x: number, y: number, side: number, id: number) {
  const covers = ['#c49d74', '#6a92a2', '#a76c64', '#d6c786', '#b6bac1', '#9d917b', '#66798c'];
  const ink = ['#554d40', '#e1d4b8', '#41414a', '#efe9df', '#765248'][id % 5];
  c.fillStyle = covers[(id * 3) % covers.length];
  c.fillRect(x, y, side, side);
  c.save();
  c.beginPath();
  c.rect(x, y, side, side);
  c.clip();
  c.fillStyle = ink;
  const cx = x + side * .49, cy = y + side * .47;
  if (id % 3 === 0) {
    c.beginPath();
    c.arc(cx, cy, side * .19, 0, Math.PI * 2);
    c.fill();
    c.beginPath();
    c.ellipse(cx, cy + side * .43, side * .29, side * .36, .05, 0, Math.PI * 2);
    c.fill();
  } else if (id % 3 === 1) {
    for (let i = 0; i < 5; i++) {
      c.beginPath();
      c.moveTo(x, y + side * (.35 + i * .15));
      c.lineTo(x + side, y + side * (.13 + i * .15));
      c.lineTo(x + side, y + side * (.19 + i * .15));
      c.lineTo(x, y + side * (.41 + i * .15));
      c.fill();
    }
  } else {
    c.strokeStyle = ink;
    c.lineWidth = side * .04;
    for (let i = 0; i < 4; i++) {
      c.beginPath();
      c.arc(cx + side * .17, cy + side * .19, side * (.11 + i * .106), 0, Math.PI * 2);
      c.stroke();
    }
  }
  c.fillRect(x + side * .095, y + side * .086, side * (.41 + id % 4 * .09), side * .044);
  c.restore();
}

// The two banks of sleeves leave a gap in the middle for the globe-and-sax window mark.
export function sax(s: Shopfront) {
  const h = s.width / 2, m = s.model, a = -h + .21, door = h * .52, b = h - .21, windowW = door - a;
  s.room('#786a55', '#61564b', (c) => {
    shelves(c, 143, 663, ['#97765a', '#637975', '#b89269', '#d2ba92'], 'books', 3);
    c.fillStyle = '#473e34';
    c.fillRect(271, 97, 142, 159);
  }, 3.48);
  s.block(-h, h, 2.99, 3.47, '#ccc5b4');
  for (const x of [-h + .095, h - .092]) s.block(x - .09, x + .09, .02, 3.43, '#c4bdad');
  s.block(a, door, .04, .38, '#9b9b93');
  s.moulding(a, door, .38, '#bbbbb0');
  // The small basement light under the plate glass is split into two panes.
  s.art(a + windowW * .45, .168, .578, .70, .235, (c) => {
    c.fillStyle = '#e2dfd0';
    c.fillRect(-.35, -.118, .70, .235);
    c.fillStyle = '#454948';
    c.fillRect(-.30, -.084, .275, .15);
    c.fillRect(.024, -.084, .275, .15);
  });
  s.sash(a, door, .45, 2.53, '#e3dfd1', .53, .066);
  s.door(door + .035, b, 2.53, '#e5e2d7');
  s.sash(a, b, 2.54, 3.05, '#e6e2d7');
  for (let i = 1; i < 9; i++) m.box(a + (b - a) * i / 9, 2.79, .537, .033, .52, .056, '#dfdfd4');
  const mid = (a + door) / 2;
  s.art(mid, 1.50, .495, windowW - .09, 1.97, (c) => {
    const w = windowW - .09, n = 8, step = w / n, side = Math.min(.312, step * .87);
    for (let i = 0; i < n; i++) {
      const x = -w / 2 + (i + .5) * step;
      c.strokeStyle = '#a9977d';
      c.lineWidth = .007;
      c.beginPath();
      c.moveTo(x, -.97);
      c.lineTo(x, .91);
      c.stroke();
      for (let j = 0; j < 6; j++) {
        if ((i === 3 || i === 4) && (j === 1 || j === 2 || j === 3)) continue;
        album(c, x - side / 2, -.92 + j * .315, side, i * 7 + j);
      }
    }
  });
  s.art(mid, 1.82, .548, .78, .85, (c) => {
    c.fillStyle = '#d5ccaa';
    c.strokeStyle = '#34382e';
    c.lineWidth = .016;
    c.beginPath();
    c.arc(0, .039, .266, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    for (const w of [.105, .192]) {
      c.beginPath();
      c.ellipse(0, .039, w, .259, -.38, 0, Math.PI * 2);
      c.stroke();
    }
    for (const y of [-.09, .06, .17]) {
      c.beginPath();
      c.ellipse(0, y, .235, .047, -.38, 0, Math.PI * 2);
      c.stroke();
    }
    c.strokeStyle = '#f0e2b9';
    c.lineWidth = .066;
    c.beginPath();
    c.moveTo(.23, -.27);
    c.bezierCurveTo(.12, -.28, .19, .16, .10, .26);
    c.quadraticCurveTo(-.06, .37, -.10, .10);
    c.stroke();
    c.strokeStyle = '#47463a';
    c.lineWidth = .017;
    c.stroke();
    lettering(c, 'SAX', 'italic bold @ Georgia, serif', .262, '#f1e7cd', .61, 0, -.228);
  });
  // A blue enamel street-name plaque sits high on the right, under a stone eyebrow.
  s.art(h - .57, 3.26, .576, .80, .19, (c) => {
    c.fillStyle = '#477698';
    c.fillRect(-.40, -.095, .80, .19);
    c.strokeStyle = '#c1d5e0';
    c.lineWidth = .009;
    c.strokeRect(-.387, -.083, .774, .166);
    lettering(c, 'PARIJSSTRAAT', bold, .072, '#f1f0df', .72, 0, 0, .002);
  });
  const eyebrow = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-h + .03, 3.45, .53),
    new THREE.Vector3(-h * .70, 3.48, .61),
    new THREE.Vector3(0, 3.59, .66),
    new THREE.Vector3(h * .70, 3.48, .61),
    new THREE.Vector3(h - .03, 3.45, .53),
  ]);
  m.paint(new THREE.TubeGeometry(eyebrow, 28, .044, 6, false), '#b6b0a1');
  for (const x of [-h * .49, h * .49]) {
    m.box(x, 3.414, .58, .118, .185, .21, '#b3aea1');
    m.box(x, 3.355, .56, .091, .100, .16, '#a69d90');
  }
}

export function metafoor(s: Shopfront) {
  const h = s.width / 2, m = s.model, wood = '#93613d', dark = '#58402c';
  s.room('#856446', '#664e37', (c) => {
    shelves(c, 182, 594, ['#75512f', '#958343', '#735746', '#ada16f'], 'bottles');
    for (let i = 0; i < 3; i++) {
      c.fillStyle = '#674a34';
      c.fillRect(143 + i * 175, 75, 63, 45);
      c.fillStyle = '#c0a277';
      c.fillRect(149 + i * 175, 81, 51, 33);
    }
  }, 3.43);
  const d = .55;
  s.door(-d, d, 2.70, wood);
  for (const [a, b] of [[-h + .18, -d - .1], [d + .1, h - .18]]) {
    s.sash(a, b, .40, 2.70, wood, .52, .095);
    s.block(a, b, .06, .39, dark);
    s.moulding(a, b, .41, wood);
    for (let i = 0; i < 3; i++) {
      const x = a + (i + .5) * (b - a) / 3;
      m.disk(x, .55, .42, .074, .051, .15, ['#b5804e', '#92704c', '#a5ac6d'][i]);
      for (let k = 0; k < 4; k++) {
        m.rod(
          [x, .608, .42],
          [x + Math.cos(k * 2) * .064, .72 + .058 * (k % 2), .42 + Math.sin(k * 2) * .06],
          .018,
          '#5e7550',
        );
      }
    }
  }
  for (const x of [-h + .07, -d - .06, d + .06, h - .07]) {
    s.block(x - .069, x + .069, .05, 3.12, wood);
    for (const off of [-.037, .037]) m.box(x + off, 1.55, .573, .018, 2.55, .038, '#80502e');
    s.moulding(x - .106, x + .106, 2.77, '#ae8058');
  }
  s.block(-h, h, 2.75, 3.28, wood);
  s.moulding(-h, h, 3.24, dark);
  for (const [a, b] of [[-h + .17, -1.12], [1.12, h - .17]]) {
    const sw = b - a;
    if (sw < .12) continue;
    s.art((a + b) / 2, 3.00, .569, sw, .26, (c) => {
      c.strokeStyle = '#b28353';
      c.lineWidth = .012;
      c.beginPath();
      c.moveTo(-sw * .48, 0);
      c.bezierCurveTo(-sw * .19, .14, sw * .13, -.14, sw * .48, 0);
      c.stroke();
      for (let k = 0; k < 8; k++) {
        const x = sw * ((k + .5) / 8 - .5), y = Math.sin(k * .8) * .026;
        c.fillStyle = k % 2 ? '#96653d' : '#bb895c';
        c.beginPath();
        c.ellipse(x, y, .063, .021, k % 2 ? .42 : -.42, 0, Math.PI * 2);
        c.fill();
      }
    });
  }
  s.block(-1.06, 1.06, 2.80, 3.20, '#554d3d', .58, .55);
  s.text('METAFOOR', 0, 2.996, .591, 2.02, .244, '#e3d3a7', serif, .026);
  for (const x of [-h + .18, h - .18]) {
    m.box(x, 3.35, .78, .045, .045, .59, iron);
    s.projectingSign(x, 3.07, .83, .49, .59, (c) => {
      c.fillStyle = '#eae2ca';
      c.fillRect(-.245, -.295, .49, .59);
      c.fillStyle = '#a04436';
      c.beginPath();
      c.ellipse(0, -.08, .208, .125, 0, 0, Math.PI * 2);
      c.fill();
      lettering(c, 'STELLA', bold, .078, chalk, .35, 0, -.09);
      lettering(c, 'CAFÉ METAFOOR', bold, .052, dark, .44, 0, .18);
    });
  }
  // The timber café is set in pale buff plaster. A square high-mounted sign
  // remains legible above the lowered dark sunshade in the 2024 panorama.
  const plateX = h - .46;
  s.block(plateX - .40, plateX + .40, 3.38, 4.27, '#c7bea9', .16, .045);
  s.art(plateX, 3.83, .166, .72, .72, (c) => {
    c.fillStyle = '#353b36';
    c.fillRect(-.36, -.36, .72, .72);
    lettering(c, 'meta', sans, .153, '#f1eada', .51, -.034, -.064);
    lettering(c, 'FOOR', bold, .148, '#a5b88a', .51, .049, .081);
  });
  const valance = s.awning(-h + .095, h - .095, 3.34, .73, '#383c36');
  s.text('metaFOOR', 0, 3.008, valance, 1.07, .12, '#d4d0b4', sans);
  for (const x of [-h * .63, h * .55]) table(s, x, 1.15, '#d7cdb5', '#536d85', true);
  board(s, -h + .30, 1.02, ['OMER.', 'LEFORT', 'Bier van ’t vat']);
}

export function luz(s: Shopfront) {
  const h = s.width / 2, m = s.model, ivory = '#ddd8cd';
  s.room('#d5c7b3', '#ae957d', (c) => {
    c.fillStyle = '#b4a48d';
    c.fillRect(147, 111, 475, 4);
    for (let i = 0; i < 36; i++) {
      const x = 150 + i * 13;
      c.fillStyle = ['#a0978d', '#bb9e86', '#d5d4ba', '#817f81', '#8f9c90'][i % 5];
      c.beginPath();
      c.moveTo(x, 121);
      c.lineTo(x + 8, 124);
      c.lineTo(x + 11, 169 + i * 9 % 27);
      c.lineTo(x - 3, 169 + i * 9 % 27);
      c.closePath();
      c.fill();
    }
  }, 3.15);
  const d = -h * .46;
  s.door(-h + .16, d, 2.49, ivory);
  s.sash(d + .12, h - .14, .30, 2.49, '#b8b2a1');
  s.block(-h, h, 2.50, 3.12, '#e7e2d6');
  s.text('luz de lux', 0, 2.80, .576, Math.min(2.46, s.width * .72), .35, '#9d9688', serif, .022);
  for (const x of [-h + .07, d + .038, h - .067]) s.block(x - .069, x + .068, .04, 2.53, ivory);
  s.block(d + .1, h - .14, .055, .28, ivory);
  const span = h - .16 - d;
  for (let i = 0; i < 2; i++) {
    const x = d + span * (.32 + i * .39), y = .37;
    m.box(x, .33, .32, .35, .08, .28, '#b0a18a');
    m.rod([x, y, .34], [x, 1.42, .34], .024, '#ad967c');
    const ink = ['#d8cbb2', '#b0aa83'][i];
    const shape = [[.16, .33], [.21, .36], [.14, .90], [.10, 1.04], [.176, 1.25], [.162, 1.32], [.052, 1.38]].map((
      [r, v],
    ) => new THREE.Vector2(r, v));
    m.paint(new THREE.LatheGeometry(shape, 16).scale(1, 1, .61).translate(x, y, .34), ink);
    for (const side of [-1, 1]) m.rod([x + side * .142, y + 1.25, .34], [x + side * .195, y + .94, .345], .048, ink);
    m.disk(x, y + 1.405, .34, .042, .049, .075, '#ccc2a9');
    m.rod([x - .104, y + 1.07, .432], [x + .106, y + 1.08, .432], .011, '#ad9579');
  }
}
