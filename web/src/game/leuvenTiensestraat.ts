import * as THREE from 'three';
import { board, bold, chalk, iron, sans, serif, shelves, Shopfront } from './leuvenShopfrontJoinery.ts';
import { lettering } from './mechelsestraatSignArt.ts';

function brewer(c: CanvasRenderingContext2D, x: number, y: number, scale: number, apron: string) {
  c.save();
  c.translate(x, y);
  c.scale(scale, scale);
  c.fillStyle = '#66584b';
  c.fill(new Path2D('M-16 -23 Q-1 -39 10 -24 L16 -21 L10 -18 L-14 -18Z'));
  c.fillStyle = '#c39876';
  c.beginPath();
  c.arc(-1, -13, 9, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = apron;
  c.fill(new Path2D('M-8 -5 Q-17 -2 -19 20 L-12 26 L-15 54 L8 55 L12 23 L22 14 L12 5 L11 -3Z'));
  c.strokeStyle = '#51463c';
  c.lineWidth = 4;
  c.beginPath();
  c.moveTo(-9, 55);
  c.lineTo(-12, 63);
  c.lineTo(-24, 63);
  c.moveTo(6, 55);
  c.lineTo(9, 65);
  c.lineTo(17, 65);
  c.stroke();
  c.restore();
}

// Tiensestraat and Eikstraat meet beneath the brewer mural and stacked green DOMUS letters.
export function domus(s: Shopfront) {
  const h = s.width / 2, m = s.model, green = '#2e463e', panel = '#486354';
  s.room('#705341', '#61564b', (c) => {
    shelves(c, 131, 337, ['#885734', '#b68038', '#514433', '#77733a'], 'bottles');
    c.fillStyle = '#3e2e27';
    c.fillRect(455, 72, 194, 163);
    c.fillStyle = '#cfb37b';
    c.fillRect(464, 86, 174, 124);
    brewer(c, 554, 140, 1.05, '#7c5948');
  });
  const door = -h * .24;
  for (const [a, b] of [[-h + .12, door - .55], [door + .56, h - .12]]) {
    const count = Math.max(1, Math.round((b - a) / 1.35));
    for (let i = 0; i < count; i++) {
      const left = a + i * (b - a) / count, right = a + (i + 1) * (b - a) / count, mid = (left + right) / 2;
      s.sash(left, right, .61, 2.50, green, .51, .09);
      s.block(left, right, .075, .59, green);
      s.block(left + .085, right - .085, .16, .51, panel, .577, .555);
      m.box(mid, 2.13, .53, right - left, .06, .09, green);
      // A narrow scalloped lace curtain across each ground-floor pane.
      s.art(mid, 1.14, .471, right - left - .08, .49, (c) => {
        const w = right - left - .08;
        c.fillStyle = '#e2d9be';
        c.fillRect(-w / 2, -.12, w, .32);
        for (let x = -w / 2 + .023; x < w / 2; x += .046) {
          c.beginPath();
          c.arc(x, -.116, .025, Math.PI, 0);
          c.fill();
          c.fillStyle = '#958e79';
          c.fillRect(x, .045, .009, .012);
          c.fillRect(x - .014, .113, .013, .012);
          c.fillStyle = '#e2d9be';
        }
      });
    }
  }
  s.door(door - .49, door + .49, 2.50, green);
  s.block(-h, h, 2.50, 3.18, green);
  s.moulding(-h, h, 3.13, panel);
  for (const [a, b] of [[-h + .19, door - .57], [door + .57, h - .19]]) {
    const count = Math.floor((b - a) / 1.20);
    for (let i = 0; i < count; i++) {
      const x = a + (b - a) * (i + .5) / count;
      s.art(x, 2.87, .569, .61, .38, (c) => {
        c.fillStyle = '#c8bca9';
        c.fill(new Path2D('M-.29 .15 V-.025 Q-.28 -.155 0 -.16 Q.28 -.155 .29 -.025 V.15Z'));
        c.strokeStyle = '#eee0c2';
        c.lineWidth = .009;
        c.strokeRect(-.25, -.019, .50, .136);
      });
    }
  }
  for (const x of [-h + .09, h - .09, door - .54, door + .54]) s.block(x - .065, x + .065, .07, 2.54, green);
  s.art(door, 2.85, .585, .96, .93, (c) => {
    c.fillStyle = '#9a4943';
    c.beginPath();
    c.ellipse(0, 0, .45, .43, 0, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = '#e8debe';
    c.lineWidth = .014;
    c.stroke();
    c.fillStyle = '#e9dcba';
    c.beginPath();
    c.ellipse(0, -.045, .30, .253, 0, 0, Math.PI * 2);
    c.fill();
    brewer(c, 0, -.10, .0036, '#5e755a');
    lettering(c, 'DOMUS', 'bold @ Georgia, serif', .15, chalk, .76, 0, .152);
    lettering(c, 'HERBERG · HUISBROUWERIJ', bold, .040, chalk, .75, 0, .29);
  });
  // Painted brewing figures on the light plaster pier overlook the street above the fascia.
  const mw = Math.min(2.4, s.width * .30), mx = -h + mw / 2;
  s.art(mx, 4.49, .18, mw, 2.58, (c) => {
    c.fillStyle = '#cbc3ad';
    c.fillRect(-mw / 2, -1.29, mw, 2.58);
    for (let i = 0; i < 5; i++) lettering(c, 'DOMUS'[i], bold, .41, '#69853d', .54, -mw * .34, -.99 + i * .48);
    c.save();
    c.translate(mw * .16, -.05);
    c.scale(.009, .009);
    brewer(c, -24, -53, .78, '#5c6872');
    brewer(c, 19, 32, .90, '#885d4d');
    c.fillStyle = '#806747';
    c.fill(new Path2D('M-50 47 Q-63 65 -52 86 L-24 86 Q-15 66 -25 47Z'));
    c.strokeStyle = '#d5bc8a';
    c.lineWidth = 2;
    for (const y of [51, 61, 77, 83]) {
      c.beginPath();
      c.moveTo(-53, y);
      c.lineTo(-25, y);
      c.stroke();
    }
    c.restore();
  });
  const herbX = -h * .60;
  m.box(herbX, 3.31, .45, .97, .135, .23, '#786349');
  for (let i = 0; i < 15; i++) {
    const x = herbX - .42 + i * .06, y = 3.40 + (i * 3 % 5) * .021, z = .46 + Math.sin(i * 7) * .043;
    m.paint(new THREE.SphereGeometry(.065, 6, 4).translate(x, y, z), i % 3 ? '#5c7350' : '#71865b');
    if (i % 2 === 0) m.paint(new THREE.SphereGeometry(.049, 6, 4).translate(x, y + .045, z + .021), '#a34c44');
  }
  board(s, h - .48, .95, ['DOMUS', 'Vlaamse keuken', 'Nostra Domus', 'Stoofvlees']);
}

export function baracca(s: Shopfront) {
  const h = s.width / 2, m = s.model;
  s.room('#886344', '#695445', (c) => {
    shelves(c, 129, 341, ['#744532', '#736139', '#d4a667', '#4a4434'], 'bottles');
    c.fillStyle = '#a36845';
    c.fillRect(442, 123, 240, 111);
    c.fillStyle = '#5e382c';
    c.beginPath();
    c.ellipse(553, 225, 65, 56, 0, Math.PI, 0);
    c.fill();
    c.fillStyle = '#da8745';
    c.beginPath();
    c.ellipse(550, 227, 35, 16, 0, Math.PI, 0);
    c.fill();
    c.fillStyle = '#3d3530';
    c.fillRect(127, 239, 564, 36);
  });
  s.door(-h + .23, -h + 1.23, 2.54, '#5e4637');
  const a = -h + 1.31, b = h - .15;
  for (let i = 0; i < 3; i++) s.sash(a + (b - a) * i / 3, a + (b - a) * (i + 1) / 3, .38, 2.49, '#503a2e', .52, .083);
  s.block(a, b, .055, .35, '#594133');
  s.block(-h, h, 2.52, 3.12, '#524537');
  const front = s.awning(-h + .025, h - .025, 3.27, 1.58, '#26352e');
  s.text('– Italian Food Fuel –', 0, 2.918, front, 2.74, .215, chalk, 'italic bold @ Georgia, serif');
  s.text('BARACCA', -h * .73, 2.923, front, Math.min(1.65, h * .5), .18, chalk, bold, .012);
  // Dressed lounge bench, low stools, candles and a timber screen of branching limbs.
  const benchW = Math.min(2.65, s.width * .43), bx = h * .12;
  m.box(bx, .29, 1.03, benchW, .28, .54, '#73573d');
  m.box(bx, .47, 1.05, benchW - .04, .16, .56, '#b39879');
  m.box(bx, .68, .81, benchW, .39, .115, '#97775b');
  for (let i = 0; i < 4; i++) {
    const x = bx + benchW * ((i + .52) / 4 - .5), tint = ['#a68069', '#bf5140', '#ddbe92', '#777269'][i];
    m.box(x, .66, .91, .39, .32, .11, tint);
    for (let j = 0; j < 4; j++) m.box(x - .133 + j * .084, .66, .973, .024, .30, .013, '#c7ab88');
  }
  for (const x of [bx - benchW * .26, bx + benchW * .26]) {
    m.disk(x, .47, 1.65, .31, .31, .055, '#805d42', 16);
    for (const d of [-.16, .16]) m.rod([x + d, .06, 1.65], [x + d * .7, .445, 1.65], .033, '#523d2e');
    m.disk(x, .549, 1.65, .048, .045, .095, '#c24437');
    m.disk(x, .6, 1.65, .023, .023, .012, '#ffe19a');
  }
  for (const x of [-h + .14, h - .16]) {
    m.box(x, .23, 1.24, .26, .40, 1.05, '#79644d');
    for (let i = 0; i < 8; i++) {
      const z = .81 + (i % 4) * .24, end = z + (i % 2 ? .28 : -.24), y = 1.1 + (i * 3 % 5) * .24;
      m.rod([x, .40, z], [x + .035, y, end], .024, '#79694e');
      m.rod([x + .02, y * .68, end * .49 + z * .51], [x - .025, y * 1.1, z + .13], .013, '#615943');
    }
  }
}

export function galetje(s: Shopfront) {
  const h = s.width / 2, m = s.model;
  s.room('#dfa71e', '#746255', (c) => {
    c.fillStyle = '#ad2735';
    c.fillRect(408, 39, 392, 262);
    c.font = '27px Arial, sans-serif';
    c.textAlign = 'center';
    c.fillStyle = '#f9cd54';
    c.fillText('’T   G A L E T J E', 586, 151, 274);
    for (let i = 0; i < 5; i++) {
      c.fillStyle = '#796239';
      c.fillRect(71, 112 + i * 12, 68 + (i * 13) % 43, 2);
    }
  });
  s.block(-h, h, 2.75, 3.17, '#e6e3db', 1.25);
  for (const x of [-h + .10, h - .10]) {
    m.box(x, 1.47, 1.14, .20, 2.94, .20, '#dfdfd6');
    m.box(x, .076, 1.14, .22, .11, .22, '#cdcdc4');
  }
  for (const x of [-h + .07, h - .07]) s.block(x - .065, x + .065, .05, 2.80, '#ece8df');
  const door = h * .51;
  s.door(door, h - .14, 2.71, iron, .45);
  s.sash(-h + .14, door - .07, .19, 2.71, '#676661');
  const cw = door + h - .35, cx = (-h + .15 + door - .12) / 2;
  m.box(cx, .57, .34, cw, .79, .34, '#c2bbb1');
  m.box(cx, .98, .41, cw, .07, .29, '#c8d1c9');
  const colors = ['#ddc384', '#9a6756', '#c591a4', '#d4cda0', '#b3bc80', '#e5bba4', '#a58567'];
  for (let i = 0; i < 7; i++) {
    const x = cx + cw * ((i + .5) / 7 - .5);
    m.box(x, 1.021, .39, cw / 7 - .022, .04, .22, '#716f64');
    m.paint(new THREE.SphereGeometry(1, 12, 8).scale(cw / 7 * .44, .079, .096).translate(x, 1.054, .39), colors[i]);
  }
  for (const t of [-.65, .1, .76]) {
    const x = t * h;
    m.rod([x, 2.75, .28], [x, 2.43, .28], .009, iron);
    const bulb = new THREE.LatheGeometry(
      [[.095, 0], [.143, .055], [.134, .135], [.072, .232], [.029, .302]].map((v) => new THREE.Vector2(...v)),
      16,
    );
    m.paint(bulb.translate(x, 2.17, .28), '#ffdfaa');
  }
  // White perforated café chairs sit immediately outside the square white arcade.
  const tx = -h * .46, tz = 1.28;
  m.disk(tx, .733, tz, .28, .28, .038, '#e4e0d4', 18);
  m.rod([tx, .12, tz], [tx, .719, tz], .028, '#afa99c');
  m.disk(tx, .089, tz, .15, .179, .045, '#c5c1b4');
  for (const side of [-1, 1]) {
    const cx = tx + .465 * side;
    m.box(cx, .435, tz, .31, .033, .31, '#ebe7da');
    for (const dx of [-.118, .118]) {
      for (const dz of [-.116, .116]) {
        m.rod([cx + dx * 1.35, .055, tz + dz * 1.28], [cx + dx, .432, tz + dz], .012, '#bfbdb1');
      }
    }
    const chair = s.art(cx + .152 * side, .61, tz, .312, .27, (c) => {
      c.fillStyle = '#e7e4d7';
      c.beginPath();
      c.roundRect(-.155, -.134, .31, .268, .035);
      c.fill();
      c.globalCompositeOperation = 'destination-out';
      for (let j = 0; j < 4; j++) {
        for (let i = 0; i < 6; i++) {
          c.beginPath();
          c.arc(-.104 + i * .042, -.075 + j * .042, .012, 0, Math.PI * 2);
          c.fill();
        }
      }
    });
    chair.rotation.y = side * Math.PI / 2;
    chair.material.side = THREE.DoubleSide;
  }
}

export function apopark(s: Shopfront) {
  const h = s.width / 2, m = s.model, stone = '#929b91', green = '#68a647';
  s.room(
    '#ded9b8',
    '#a39983',
    (c) => shelves(c, 89, 719, ['#5a9666', '#ece9cb', '#e2b269', '#abc0ce', '#b3b163'], 'bags', 4),
    3.7,
  );
  const cuts = [-h + .13, -h * .34, h * .32, h - .13];
  for (let i = 0; i < 3; i++) {
    const a = cuts[i] + .08, b = cuts[i + 1] - .08;
    s.sash(a, b, .23, 3.17, '#bac0ad');
    s.block(a, b, .075, .22, '#bcc2b2');
    if (i === 1) s.door(a + .04, b - .04, 2.50, '#8aab77', .44);
    s.block(cuts[i] - .07, cuts[i] + .074, .05, 3.62, stone);
    s.moulding(cuts[i] - .102, cuts[i] + .106, 3.25, '#a4a99e');
  }
  s.block(h - .15, h, .05, 3.64, stone);
  s.block(-h, h, 3.19, 3.65, stone);
  s.text('Uw Huisapotheker', 0, 3.39, .578, Math.min(s.width * .76, 3.6), .26, '#e8e9dc', sans);
  const x = -h + .19;
  m.rod([x, 2.91, .54], [x, 2.91, 1.17], .034, '#6e7468');
  for (const [depth, height] of [[.60, .19], [.19, .60]]) {
    m.box(x, 2.70, 1.06, .10, height, depth, '#3b5f42');
    m.box(x, 2.70, 1.06, .115, height * .79, depth * .79, green);
  }
  s.text('APOTHEEK', h * .66, 1.98, .545, h * .57, .138, '#e8efd8', bold);
  const xDisplay = h * .65;
  s.art(xDisplay, 1.10, .425, Math.min(1.05, h * .5), .94, (c) => {
    c.fillStyle = '#c4d2a7';
    c.fillRect(-.52, -.47, 1.04, .94);
    c.fillStyle = '#d5dfba';
    c.fill(new Path2D('M-.52 -.47 H.08 Q-.06 -.04 .52 .18 V.47 H-.52Z'));
    c.strokeStyle = '#76885a';
    c.lineWidth = .025;
    c.beginPath();
    c.moveTo(-.31, .32);
    c.quadraticCurveTo(-.14, -.11, .26, -.32);
    c.stroke();
    for (let i = 0; i < 5; i++) {
      c.fillStyle = ['#b4c381', '#8ba77c'][i % 2];
      c.beginPath();
      c.ellipse(-.23 + i * .089, .20 - i * .09, .093, .037, i % 2 ? -.83 : .43, 0, Math.PI * 2);
      c.fill();
    }
  });
  const xCounter = -h * .64;
  m.box(xCounter, .56, .31, h * .40, .78, .28, '#b9baa5');
  m.box(xCounter, .968, .34, h * .42, .042, .32, '#d7cdb5');
  for (let i = 0; i < 5; i++) {
    const x = xCounter + (i - 2) * .103, y = 1.091 + (i % 2) * .036;
    m.disk(x, y, .34, .037, .039, .19, '#c8d1b3');
    m.disk(x, y + .109, .34, .032, .032, .029, '#749e87');
    m.box(x, y, .379, .042, .065, .008, '#efe7ce');
  }
}
