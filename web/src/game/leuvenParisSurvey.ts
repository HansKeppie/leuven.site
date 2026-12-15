import { board, bold, chalk, sans, serif, shelves, Shopfront, table } from './leuvenShopfrontJoinery.ts';
import { lettering } from './mechelsestraatSignArt.ts';
import { bay, cafeTables, counterWall, pendants, pier, valance } from './leuvenSurveyJoinery.ts';

export function barleuv(s: Shopfront) {
  const h = s.width / 2, d = h * .46, stone = '#666767', frame = '#383733';
  s.room('#a48265', '#71604d', (c) => {
    shelves(c, 152, 408, ['#a88a53', '#94734d', '#b7ab82'], 'bottles');
    counterWall(c, '#665748', '#aa9c81', 454, 429);
  }, 3.49);
  for (const [a, b] of [[-h + .18, -h * .23], [-h * .23, d - .10], [d + 1.07, h - .15]]) bay(s, a, b, .42, 2.88, frame);
  s.door(d, d + 1, 2.82, frame);
  pier(s, d - .05, .10, 2.89, stone);
  for (const x of [-h + .09, h - .09]) pier(s, x, .18, 3.48, stone);
  s.block(-h + .18, h - .18, 2.92, 3.48, '#484642');
  const x = -h * .60;
  s.art(x, 1.76, .545, 1.85, 1.14, (c) => {
    c.save();
    c.scale(.74, 1);
    lettering(c, 'BAR', bold, .44, chalk, 1.10, 0, -.32);
    lettering(c, 'LEUV.', bold, .66, chalk, 1.64, 0, .10);
    c.restore();
    lettering(c, 'ALL DAY BRUNCH & COFFEE', sans, .077, chalk, 1.77, 0, .44);
  });
  pendants(s, [-h * .62, 0, h * .53], 2.96, '#a78153');
  table(s, .2, .96, '#876a48', '#534e42', true);
}

export function besloten(s: Shopfront) {
  const h = s.width / 2, d = h - 1.23, ochre = '#bf9c42', black = '#303734';
  s.room(
    '#9a8159',
    '#806b4f',
    (c) => shelves(c, 118, 688, ['#a95342', '#647e91', '#baab6a', '#819878', '#806789'], 'books', 4),
    3.18,
  );
  bay(s, -h + .18, d - .10, .54, 2.57, black);
  s.door(d + .06, h - .13, 2.55, black);
  for (const x of [-h + .095, d, h - .07]) pier(s, x, .15, 3.2, ochre);
  s.block(-h, h, 2.62, 3.18, ochre);
  s.moulding(-h, h, 3.16, ochre);
  s.block(-h + .18, d - .10, 2.38, 2.57, black);
  s.text('HET BESLOTEN LAND', (d - h) / 2, 2.485, .574, d + h - .44, .204, chalk, bold, .006);
  s.art(-h * .33, 1.67, .550, .63, .63, (c) => {
    c.strokeStyle = '#c6423a';
    c.lineWidth = .024;
    c.beginPath();
    c.arc(0, 0, .27, 0, Math.PI * 2);
    c.stroke();
    c.beginPath();
    c.moveTo(-.21, .1);
    c.quadraticCurveTo(.04, -.12, .16, -.18);
    c.moveTo(-.16, -.12);
    c.lineTo(.18, .15);
    c.stroke();
  });
  const a = -h + .27, b = d - .19;
  for (let i = 0; i < 8; i++) {
    const x = a + (b - a) * (i + .5) / 8, w = Math.min((b - a) / 8 * .82, .42), height = .30 + (i % 3) * .06;
    s.art(x, .65 + height / 2, .447, w, height, (c) => {
      const colors = ['#b35d45', '#637d97', '#c5a95e', '#6b8266', '#96738a'];
      c.fillStyle = colors[i % 5];
      c.fillRect(-w / 2, -height / 2, w, height);
      c.fillStyle = '#efe3bf';
      c.fillRect(-w * .39, -height * .39, w * .72, .024);
      c.beginPath();
      c.arc(-w * .13, .012, w * .14, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = colors[(i + 2) % 5];
      c.beginPath();
      c.moveTo(-w * .46, height * .4);
      c.lineTo(w * .08, -height * .03);
      c.lineTo(w * .45, height * .38);
      c.fill();
    }, 128);
  }
  s.model.box((a + b) / 2, .59, .395, b - a, .08, .23, '#8e7757');
}

export function kalypta(s: Shopfront) {
  const h = s.width / 2, teal = '#4d9392', wine = '#793a43', door = .48;
  s.room('#a97651', '#715543', (c) => {
    shelves(c, 142, 362, ['#bead86', '#976948', '#8d764d'], 'bottles', 2);
    cafeTables(c, '#72503c');
  });
  for (const [a, b] of [[-h + .15, -door - .09], [door + .09, h - .15]]) bay(s, a, b, .46, 2.52, teal);
  s.door(-door, door, 2.43, teal);
  for (const x of [-h + .055, -door - .04, door + .04, h - .055]) pier(s, x, .105, 3.16, teal);
  s.block(-h, h, 2.57, 3.17, teal);
  const z = valance(s, -h + .045, h - .045, 2.99, .89, wine);
  s.text('KALYPTA', 0, 2.654, z + .002, 1.20, .142, '#eadcb1', serif, .008);
  for (const [x, words] of [[-h * .65, 'TAPAS'], [h * .62, 'RESTAURANT']] as const) {
    s.text(words, x, 2.659, z + .002, .88, .084, '#e4d7b4', serif);
  }
  pendants(s, [-h * .59, h * .62], 2.52, '#b38952');
  board(s, -h + .34, 1.34, ['KALYPTA', 'Tapas', 'Wereldkeuken']);
  table(s, h * .59, 1.12, '#946c4d', '#7a5843');
}

export function varinder(s: Shopfront) {
  const h = s.width / 2, brick = '#94675b', stone = '#bbb4a1', green = '#354e44', d = h - 1.44;
  s.room('#bb8e70', '#967d61', (c) => {
    cafeTables(c, '#907659', '#c9aa8d');
  }, 3.95);
  for (const [a, b] of [[-h, d - .04], [d, h]]) {
    s.block(a, b, 3.07, 3.94, brick);
    for (const y of [3.19, 3.81]) s.model.box((a + b) / 2, y, .57, b - a, .098, .035, stone);
  }
  const span = (d + h - .17) / 2;
  for (let i = 0; i < 2; i++) {
    const a = -h + .16 + i * span, b = a + span - .20;
    bay(s, a, b, .58, 2.76, '#c7c3b4');
    const x = (a + b) / 2;
    s.model.box(x, 1.68, .54, .055, 2.12, .076, '#d4d0be');
    s.model.box(x, 2.18, .54, b - a, .07, .07, '#d4d0be');
    s.block(a - .12, b + .105, 2.80, 3.07, brick);
    pier(s, a - .085, .16, 3.10, brick);
    s.moulding(a - .09, b + .09, 2.78, stone);
  }
  s.block(d + .12, h - .10, .07, 2.83, green, .332);
  for (const side of [d + .23, h - .64]) {
    for (const y of [.27, 1.22]) s.sash(side, side + .35, y, y + .82, '#5d6b55', .354, .047);
  }
  s.arch(d + .06, h - .06, 2.73, .45, 3.48, stone, '#ccc6b5');
  s.sash(d + .12, h - .12, 2.75, 3.10, green, .51);
  pier(s, d, .15, 3.2, stone);
  pier(s, h - .055, .11, 3.2, stone);
  s.text('Food with Varinder', -h * .26, 1.98, .552, 1.58, .15, chalk, 'italic @ Georgia, serif');
  board(s, d - .18, 1.13, ['Food with', 'Varinder', 'Vandaag']);
  table(s, -h + .75, 1.05, '#8d7659', '#857460', true);
}

export function roodhuys(s: Shopfront) {
  const h = s.width / 2, wood = '#695b4d', clay = '#a37d64', d = -h + 1.15;
  s.room('#c9beab', '#958677', (c) => {
    counterWall(c, '#94826c', '#c7b9a2', 489, 367);
    for (let i = 0; i < 13; i++) {
      const x = 164 + i * 35, y = 167 + (i % 2) * 30, r = 11 + (i % 3) * 3;
      c.fillStyle = ['#a69780', '#d1c3a9', '#778474', '#b69478'][i % 4];
      c.beginPath();
      c.arc(x, y, r, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = '#544d43';
      c.stroke();
      if (i % 3 === 0) {
        c.fillStyle = '#748774';
        c.beginPath();
        c.moveTo(x - r * .85, y - r * .37);
        c.lineTo(x - r * .15, y + .05 * r);
        c.lineTo(x + r * .86, y - r * .20);
        c.lineTo(x + r * .4, y + r * .48);
        c.lineTo(x - r * .65, y + r * .35);
        c.fill();
      }
    }
  });
  s.door(-h + .11, d - .05, 2.58, wood);
  bay(s, d + .12, h - .13, .56, 2.67, '#746c62');
  s.block(-h, h, 2.73, 3.18, '#c6baaa');
  s.text('’t Rood Huys', 0, 2.96, .572, 2.35, .27, '#754c3a', serif);
  const a = d + .23, b = h - .23;
  s.model.box((a + b) / 2, .69, .36, b - a, .065, .30, wood);
  for (let i = 0; i < 8; i++) {
    if (i === 3 || i === 4) continue; // Centre of the shelf holds the throwing wheel.
    const x = a + (b - a) * (i + .5) / 8,
      r = .078 + .02 * (i % 3),
      color = ['#d9d4bf', '#758675', clay, '#ab9d87'][i % 4];
    s.model.disk(x, .80, .35, r * .98, r * .55, .16, color, 18);
    s.model.disk(x, .886, .35, r * 1.03, r * .99, .018, '#a79c87', 18);
    s.model.disk(x, .896, .35, r * .78, r * .78, .007, '#6a655b', 18);
    if (i % 2 === 0) {
      // The potter's orange-throated black birds and green brushwork are painted on pale stoneware.
      s.art(x, .81, .35 + r * .91, .15, .11, (c) => {
        c.fillStyle = '#3c3b38';
        c.fill(
          new Path2D(
            'M-.062 .043 L-.022 -.003 Q-.011 -.031 .01 -.022 L.031 -.049 L.042 -.055 L.044 -.04 L.068 -.035 L.040 -.028 Q.026 .009 -.005 .013Z',
          ),
        );
        c.fillStyle = '#a75237';
        c.beginPath();
        c.arc(.027, -.023, .012, 0, Math.PI * 2);
        c.fill();
      }, 100);
      s.model.rod([x + r * .86, .85, .35], [x + r * 1.35, .83, .35], .013, color);
      s.model.rod([x + r * 1.35, .83, .35], [x + r * .81, .77, .35], .013, color);
    }
  }
  s.text('keramiek', h * .35, 1.91, .54, .81, .11, '#e6decf', sans);
}

export function sintjan(s: Shopfront) {
  const h = s.width / 2, brick = '#926554', reveal = '#825747', stone = '#afa89a', frame = '#bdb9ac', dark = '#505a5a';
  // The Jesuit residence has continuous brick piers and recessed window groups across this block.
  const bays = 15, span = s.width / bays, height = 9.14;
  s.block(-h, h, .06, height, brick, .205, .03);
  s.block(-h, h, .04, .62, '#837d72', .277);
  s.block(-h, h, .60, .77, stone, .30);
  s.model.box(0, 8.94, .27, s.width, .18, .20, stone);
  for (let i = 0; i < bays; i++) {
    const x = -h + (i + .5) * span, window = span * .60, a = x - window / 2, b = x + window / 2;
    s.model.box(x - span * .43, 4.76, .265, span * .14, 8.35, .12, brick);
    if (i === 2) {
      s.block(a - .11, b + .11, .12, 3.04, '#504a3f', .346);
      s.arch(a - .14, b + .14, 2.14, .79, 3.13, brick, stone);
      s.block(a + .04, b - .04, .08, 2.25, '#635648', .359);
      s.model.box(x, 1.15, .374, .043, 2.10, .033, '#95826b');
      s.text('SINT-JAN BERCHMANS', x, 3.32, .305, span * .84, .132, '#d5c9b0', serif);
    } else {
      s.block(x - window * .35, x + window * .35, .16, .47, '#535651', .295);
      for (let j = 0; j < 7; j++) {
        s.model.box(x - window * .30 + j * window * .10, .31, .312, .023, .255, .017, '#92948a');
      }
    }
    for (let level = i === 2 ? 1 : 0; level < 3; level++) {
      const y = 1.03 + level * 2.7;
      s.block(a - .10, b + .10, y - .10, y + 2.10, reveal, .292);
      s.block(a, b, y, y + 1.96, dark, .31);
      s.model.box(x, y + .985, .322, .07, 1.97, .055, frame);
      s.model.box(x, y + 1.35, .323, window, .067, .056, frame);
      for (const wx of [a, b]) s.model.box(wx, y + .99, .321, .046, 1.99, .055, frame);
      s.model.box(x, y - .04, .34, window + .17, .075, .16, stone);
    }
  }
}
