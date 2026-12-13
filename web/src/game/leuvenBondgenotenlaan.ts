import * as THREE from 'three';
import { board, bold, chalk, iron, sans, serif, shelves, Shopfront, table } from './leuvenShopfrontJoinery.ts';
import { lettering } from './mechelsestraatSignArt.ts';

function book(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, id: number) {
  const covers = ['#c8af7c', '#40828c', '#915c55', '#e5d6b7', '#6c727c', '#dd986f', '#7a9278', '#a88a9e'];
  c.save();
  c.translate(x, y);
  c.rotate((id % 3 - 1) * .036);
  c.fillStyle = covers[(id * 3) % covers.length];
  c.fillRect(-w / 2, -h, w, h);
  c.fillStyle = id % 2 ? '#e4d7b8' : '#514c42';
  c.fillRect(-w * .39, -h * .83, w * (.45 + id % 4 * .066), h * .042);
  c.fillRect(-w * .38, -h * .73, w * .40, h * .027);
  if (id % 3 === 0) {
    c.beginPath();
    c.arc(0, -h * .38, w * .22, 0, Math.PI * 2);
    c.fill();
  } else {
    c.beginPath();
    c.moveTo(-w * .43, -h * .13);
    c.lineTo(w * .16, -h * .55);
    c.lineTo(w * .41, -h * .25);
    c.fill();
  }
  c.restore();
}

function globe(c: CanvasRenderingContext2D, x: number, y: number, r: number, sea: string, land: string) {
  c.save();
  c.translate(x, y);
  c.scale(r, r);
  c.beginPath();
  c.arc(0, 0, 1, 0, 2 * Math.PI);
  c.clip();
  c.fillStyle = sea;
  c.fillRect(-1, -1, 2, 2);
  c.fillStyle = land;
  for (
    const path of [
      'M-.99 -.45 L-.71 -.73 L-.29 -.67 L-.17 -.48 L-.44 -.32 L-.50 -.14 L-.37 .04 L-.57 -.02 L-.74 -.21Z',
      'M-.49 .03 L-.20 .14 L-.18 .33 L-.37 .59 L-.51 .87 L-.58 .63 L-.57 .38 L-.66 .16Z',
      'M.03 -.31 L.14 -.58 L.26 -.50 L.33 -.66 L.76 -.67 L1 -.46 L1 -.14 L.72 -.23 L.62 .12 L.43 -.13 L.26 -.08Z',
      'M.03 -.17 L.24 -.24 L.46 -.06 L.42 .24 L.19 .68 L.08 .46 L.05 .22 L-.10 .02Z',
      'M.60 .47 L.81 .38 L1 .49 L.89 .68 L.65 .68Z',
    ]
  ) c.fill(new Path2D(path));
  c.strokeStyle = land;
  c.lineWidth = .025;
  for (const w of [.42, .78]) {
    c.beginPath();
    c.ellipse(0, 0, w, .99, -.12, 0, Math.PI * 2);
    c.stroke();
  }
  for (const y of [-.40, .05, .49]) {
    c.beginPath();
    c.ellipse(0, y, .94, .13, -.10, 0, Math.PI * 2);
    c.stroke();
  }
  c.restore();
}

export function anticyclone(s: Shopfront) {
  const h = s.width / 2, m = s.model, basalt = '#80807b', stone = '#a6a296', tile = '#d0c3a2';
  s.room('#a59373', '#776752', (c) => {
    shelves(c, 117, 344, ['#648187', '#baa56b', '#778e6b', '#a27861', '#c3ab85'], 'books', 4);
    shelves(c, 460, 684, ['#9b7955', '#729394', '#c3b881', '#a57a64'], 'books', 4);
    c.fillStyle = '#efe2b6';
    c.fillRect(325, 110, 146, 101);
    c.strokeStyle = '#a5af83';
    c.lineWidth = 2;
    for (let i = 0; i < 8; i++) {
      c.beginPath();
      c.moveTo(331 + i * 16, 116);
      c.bezierCurveTo(340 + i * 17, 147, 313 + i * 14, 183, 336 + i * 16, 206);
      c.stroke();
    }
    for (const [x, y, r] of [[563, 102, 20], [622, 125, 13], [294, 101, 12]]) {
      c.strokeStyle = '#5e5344';
      c.lineWidth = 1.5;
      c.beginPath();
      c.moveTo(x, 62);
      c.lineTo(x, y - r);
      c.stroke();
      globe(c, x, y, r, '#7faaa7', '#c5b779');
    }
  }, 3.87);
  const pier = Math.min(.42, s.width * .048), cuts = [-h, -h + s.width * .25, -h + s.width * .58, h];
  for (let i = 0; i < 3; i++) {
    const a = cuts[i] + pier / 2, b = cuts[i + 1] - pier / 2, w = b - a, center = (a + b) / 2;
    const rise = Math.min(.74, w * .35), spring = 2.57;
    s.arch(a, b, spring, rise, 3.83, tile, stone);
    // Fine ochre vertical tiles trace the solid spandrel above each curved stone surround.
    const spacing = .055;
    for (let x = a + spacing; x < b; x += spacing) {
      const f = (2 * x - a - b) / w, base = spring + rise * Math.sqrt(Math.max(0, 1 - f * f)) + .09;
      m.box(x, (base + 3.78) / 2, .541, .006, 3.78 - base, .008, '#b3a78a');
    }
    if (i === 0) {
      s.door(a + .04, b - .04, 2.50, '#74543b', .26);
      s.pane(a, b, 2.50, spring + rise, .31);
      s.moulding(a, b, 2.54, '#865d3e');
      continue;
    }
    s.pane(a, b, .61, spring + rise, .484);
    s.block(a, b, .03, .56, basalt);
    s.moulding(a, b, .61, stone);
    for (const flank of [a, b]) s.block(flank - .039, flank + .039, .62, spring, '#6f6b5b', .51, .445);
    s.art(center, 1.94, .497, Math.min(w * .83, 1.97), .66, (c) => {
      globe(c, 0, -.076, .194, '#686d63', '#ece8db');
      c.strokeStyle = '#f0ecdd';
      c.lineWidth = .012;
      c.beginPath();
      c.arc(0, -.076, .199, 0, 2 * Math.PI);
      c.stroke();
      lettering(c, 'Anticyclone', 'italic bold @ Georgia, serif', .239, '#f1ede2', w * .75, 0, .115);
      lettering(c, 'des Açores', 'italic @ Georgia, serif', .084, '#f1ede2', .90, .24, .258);
    });
    s.art(center, .89, .395, w - .09, .52, (c) => {
      for (let j = 0; j < 2; j++) {
        for (let k = 0; k < 6; k++) {
          book(
            c,
            ((k + .5) / 6 - .5) * (w - .12),
            .04 + j * .18,
            Math.min(.235, w * .125),
            .16 + (k % 3) * .035,
            j * 11 + k + i,
          );
        }
      }
    });
    const gx = center + w * .25;
    m.disk(gx, .709, .36, .076, .12, .038, '#786348');
    m.rod([gx, .72, .36], [gx, .88, .36], .016, '#ab926a');
    s.art(gx, 1.04, .399, .36, .36, (c) => globe(c, 0, 0, .164, '#7eafba', '#c8bc92'));
  }
  for (const x of cuts) {
    const l = Math.max(-h, x - pier / 2), r = Math.min(h, x + pier / 2), w = r - l;
    s.block(l, r, .045, .58, basalt);
    s.block(l, r, .58, 2.53, '#bf9e79');
    s.art((l + r) / 2, 1.55, .568, w, 1.83, (c) => {
      for (let i = 0; i < 23; i++) {
        c.strokeStyle = ['#a78261', '#dac3a0', '#cdac87'][i % 3];
        c.lineWidth = .008 + i % 3 * .008;
        const u = (i / 23 - .5) * w;
        c.beginPath();
        c.moveTo(u, -.915);
        c.bezierCurveTo(u + .036, -.32, u - .058, .28, u + .008, .915);
        c.stroke();
      }
    });
    s.block(l, r, 2.53, 3.83, tile);
    s.moulding(l, r, 2.55, basalt);
  }
  s.moulding(-h, h, 3.83, stone);
}

export function julius(s: Shopfront) {
  const h = s.width / 2, m = s.model, stone = '#a19f96', green = '#34463d';
  s.room('#c3b294', '#9e8d75', (c) => {
    shelves(c, 117, 672, ['#a9834d', '#ab7748', '#bd995e', '#bf8e55', '#97734a'], 'bread', 4);
    c.fillStyle = '#986f50';
    c.fillRect(150, 250, 469, 45);
    c.fillStyle = '#d5bc8b';
    c.fillRect(143, 247, 487, 5);
  }, 3.92);
  const mid = h * .52, sections = [[-h + .19, -mid - .12], [-mid + .12, mid - .12], [mid + .12, h - .19]];
  for (let i = 0; i < sections.length; i++) {
    const [a, b] = sections[i], center = (a + b) / 2, span = b - a;
    s.sash(a, b, 2.42, 3.32, green, .48, .07);
    s.arch(a, b, i === 1 ? 3.11 : 2.99, i === 1 ? .40 : .39, 3.90, stone, '#c6c2b7');
    if (i === 1) {
      s.door(a, a + span * .43, 2.45, green);
      s.sash(a + span * .44, b, .11, 2.42, green);
    } else if (i === 0) {
      s.sash(a, b, .31, 2.42, green);
      s.block(a, b, .06, .31, green);
    } else {
      s.block(a, b, .07, 2.45, green, .38);
      s.block(a + .075, b - .075, .19, 1.07, '#3e5045', .41, .38);
      s.block(a + .075, b - .075, 1.15, 2.28, '#3e5045', .41, .38);
    }
    s.moulding(a, b, 2.43, green);
    if (i === 1) s.text('Julius', center, 2.63, .504, 1.23, .33, '#eee0ba', 'italic @ Georgia, serif');
  }
  for (const x of [-h + .08, -mid, mid, h - .08]) {
    s.block(x - .085, x + .085, .07, 3.92, stone);
    s.moulding(x - .10, x + .10, 2.97, '#c1bdb1');
    m.paint(new THREE.SphereGeometry(1, 10, 6).scale(.103, .116, .064).translate(x, 3.22, .563), '#b2aea1');
  }
  const span = s.width * .51, cx = -h * .20;
  m.box(cx, .64, .34, span, .53, .27, '#9b7955');
  m.box(cx, .929, .39, span, .057, .36, '#bfa67f');
  for (let i = 0; i < 9; i++) {
    const x = cx + span * ((i + .5) / 9 - .5);
    m.paint(
      new THREE.SphereGeometry(1, 10, 6).scale(.115, .065, .09).translate(x, 1.016, .38),
      ['#bd8e51', '#cd9e54', '#a47948'][i % 3],
    );
    for (let j = 0; j < 2; j++) {
      m.rod([x - .045 + j * .06, 1.063, .397], [x - .025 + j * .06, 1.063, .35], .007, '#e1bd81');
    }
  }
  board(s, -h + .43, .87, ['Julius', 'Bakkerij', 'Welkom']);
}

export function cajephi(s: Shopfront) {
  const h = s.width / 2, m = s.model, stone = '#bebcb1', blue = '#454e9b';
  s.room(
    '#998c70',
    '#827760',
    (c) => shelves(c, 136, 702, ['#af7364', '#c7a767', '#5e8491', '#b9ac90', '#7a846a'], 'books', 4),
    4.03,
  );
  const a = -h + .16, door = Math.min(.57, s.width * .14), b = h - .15;
  s.sash(a, b, 3.0, 3.63, '#d0cdc1', .47);
  s.arch(a, b, 3.44, .50, 4.0, stone, '#d7d4ca');
  for (let i = 1; i < 5; i++) m.box(a + (b - a) * i / 5, 3.52, .493, .045, .74, .05, '#c1beb2');
  s.block(a, b, 2.27, 3.03, '#d5d2c8');
  s.moulding(a, b, 3.00, '#c9c7bc');
  for (let x = a + .06; x < b - .03; x += .094) m.box(x, 2.64, .563, .009, .70, .008, '#bbb9b0');
  s.art((a + b) / 2, 2.67, .577, Math.min(s.width * .85, 3.55), .47, (c) => {
    lettering(c, 'CAJEPHI', bold, .295, '#272b28', 3.3, 0, -.038, .017);
    lettering(c, 'SPECIAALZAAK', sans, .086, '#343731', 2.30, 0, .16, .016);
  });
  s.door(-door, door, 2.26, blue, .35);
  for (const [left, right] of [[a, -door - .05], [door + .05, b]]) {
    s.sash(left, right, .22, 2.25, blue, .51, .087);
    s.block(left, right, .06, .22, blue);
    const w = right - left - .08;
    s.art((left + right) / 2, .96, .46, w, 1.29, (c) => {
      for (let j = 0; j < 3; j++) {
        for (let i = 0; i < 7; i++) {
          const id = i + j * 7, cx = ((i + .5) / 7 - .5) * w, y = -.52 + j * .397;
          book(c, cx, y + .30, w / 7 * .80, .30, id);
          c.fillStyle = ['#f5eee0', '#c34947', '#4e728b'][id % 3];
          c.fillRect(cx - w * .051, y + .017, w * .099, .044);
        }
      }
    });
  }
  s.block(a - .08, a + .015, .06, 2.25, blue);
  s.block(b - .015, b + .07, .06, 2.25, blue);
  const bladeX = -h + .075;
  m.box(bladeX, 3.22, .91, .047, .052, .75, '#726e58');
  s.projectingSign(bladeX, 2.99, .99, .60, .39, (c) => {
    c.fillStyle = '#b14839';
    c.fillRect(-.30, -.195, .60, .39);
    c.fillStyle = '#dfc18d';
    c.fillRect(-.274, -.172, .548, .344);
    c.strokeStyle = '#987e53';
    c.lineWidth = .011;
    c.strokeRect(-.25, -.149, .50, .30);
    lettering(c, 'Cajephi', 'italic bold @ Georgia, serif', .099, '#904b37', .469);
  });
}

function dumplingMask(c: CanvasRenderingContext2D) {
  c.fillStyle = '#f0e2c7';
  c.strokeStyle = '#b64138';
  c.lineWidth = .024;
  c.beginPath();
  c.arc(0, 0, .332, 0, Math.PI * 2);
  c.fill();
  c.stroke();
  c.save();
  c.scale(.009, .009);
  c.fillStyle = '#cd4c40';
  c.fill(
    new Path2D(
      'M0 -26 Q8 -18 15 -22 L12 -12 Q20 -17 22 -12 Q27 -6 21 5 Q26 16 15 22 L12 16 Q4 27 0 24 Q-4 27 -12 16 L-15 22 Q-26 16 -21 5 Q-27 -6 -22 -12 Q-20 -17 -12 -12 L-15 -22 Q-8 -18 0 -26Z',
    ),
  );
  c.strokeStyle = '#f6dfbd';
  c.lineWidth = 2.3;
  for (const side of [-1, 1]) {
    c.save();
    c.scale(side, 1);
    c.beginPath();
    c.moveTo(2, -7);
    c.quadraticCurveTo(10, -16, 16, -7);
    c.quadraticCurveTo(10, 0, 4, -4);
    c.moveTo(7, 12);
    c.quadraticCurveTo(18, 8, 16, 2);
    c.stroke();
    c.restore();
  }
  c.beginPath();
  c.moveTo(-7, 8);
  c.quadraticCurveTo(0, 14, 7, 8);
  c.moveTo(-4, 1);
  c.quadraticCurveTo(0, -3, 4, 1);
  c.stroke();
  c.restore();
}

export function yuzies(s: Shopfront) {
  const h = s.width / 2, m = s.model, trim = '#76685b';
  s.room('#cabba6', '#8c8375', (c) => {
    c.fillStyle = '#d0c3b1';
    c.fillRect(98, 49, 603, 222);
    c.fillStyle = '#8c8881';
    c.fillRect(118, 230, 573, 50);
    c.fillStyle = '#bdb9ac';
    c.fillRect(108, 226, 590, 7);
    c.fillStyle = '#b78365';
    for (let i = 0; i < 5; i++) c.fillRect(150 + i * 16, 201 - (i % 2 * 4), 10, 23);
  });
  const d = -h * .42;
  s.door(-h + .12, d, 2.69, trim);
  s.sash(d + .09, h - .12, .53, 2.69, trim);
  s.block(d + .07, h - .12, .06, .48, '#a39c90');
  s.block(-h, h, 2.71, 3.18, '#d1c5b0');
  s.text('yuzies', 0, 2.925, .57, 1.46, .32, '#bc4e43', 'bold @ Georgia, serif');
  s.art(h * .16, 2.08, .12, .75, .75, dumplingMask);
  // The coffee grinder's transparent hopper and stainless dumpling counter face the pavement.
  const x = h * .56;
  m.box(h * .17, .74, .36, h * 1.12, .51, .29, '#aaa79a');
  m.box(h * .17, 1.018, .39, h * 1.14, .047, .36, '#cdcabd');
  m.box(x, 1.20, .36, .25, .32, .20, '#dedace');
  m.disk(x, 1.448, .36, .096, .043, .19, '#9e8b6a');
  m.disk(x, 1.55, .36, .101, .101, .025, iron);
  for (let j = 0; j < 6; j++) {
    const px = x - .38 - j * .069;
    m.paint(new THREE.SphereGeometry(1, 9, 5).scale(.047, .031, .030).translate(px, 1.072, .42), '#e9c894');
  }
  table(s, -h * .17, 1.08, '#bcb19b', '#a29a8c', true);
}
