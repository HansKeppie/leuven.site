import { board, bold, chalk, sans, serif, shelves, Shopfront, table } from './leuvenShopfrontJoinery.ts';
import { lettering } from './mechelsestraatSignArt.ts';
import {
  bay,
  buffet,
  cafeTables,
  charcoal,
  counterWall,
  pendants,
  pier,
  stock,
  valance,
} from './leuvenSurveyJoinery.ts';

export function fatayer(s: Shopfront) {
  const h = s.width / 2, d = -h + 1.1;
  s.room('#b79c72', '#7b6f58', (c) => {
    shelves(c, 295, 693, ['#a27543', '#c19b62', '#d0ab71'], 'bread');
    counterWall(c, '#a3906c', '#dfd1af', 424, 441);
  });
  s.door(-h + .085, d, 2.52, '#534e43');
  bay(s, d + .085, h - .095, .23, 2.63, '#625f55');
  s.block(-h, h, 2.69, 3.2, '#746a57');
  const z = valance(s, -h + .055, h - .055, 3.05, .91, '#42443b');
  s.text('FATAYER', 0, 2.712, z, 1.44, .153, '#f1e7d0', serif, .015);
  buffet(s, d + .14, h - .18, '#b4956f');
  table(s, -h * .35, 1.18, '#a9a69a', '#3e403d', true);
  table(s, h * .52, 1.18, '#a9a69a', '#3e403d', true);
}

export function schouwburg(s: Shopfront) {
  const h = s.width / 2, stone = '#c3b9a2', darkStone = '#a69b84', trim = '#d9cdb5', wood = '#734b3c', iron = '#5f5c50';
  const n = 3, w = s.width / n, archWidth = w * .72;
  s.block(-h, h, .06, 10.36, stone, .27);
  s.model.box(0, 4.78, .65, s.width, .24, 1.09, stone);
  s.model.box(0, 4.91, .73, s.width + .12, .10, 1.20, trim);
  s.model.box(0, 9.94, .39, s.width, .22, .59, trim);
  s.model.box(0, 10.24, .39, s.width, .16, .66, darkStone);
  // A dentilled projecting cornice and parapet ornaments crown the avenue-facing wing.
  for (let i = 0; i < 55; i++) {
    s.model.box(-h + (i + .5) * s.width / 55, 10.10, .66, .13, .12, .17, trim);
  }
  for (const x of [-h + .38, -w * .5, w * .5, h - .38]) {
    s.model.box(x, 10.51, .30, .48, .28, .45, stone);
    s.model.disk(x, 10.72, .30, .105, .18, .18, darkStone);
    s.model.disk(x, 10.87, .30, .045, .112, .13, iron);
  }
  for (let i = 0; i < n; i++) {
    const x = -h + w * (i + .5), a = x - archWidth / 2, b = x + archWidth / 2;
    s.block(a, b, .12, 4.54, '#474840', .30);
    for (let j = 0; j < 3; j++) {
      const left = a + (b - a) * j / 3 + .017, right = a + (b - a) * (j + 1) / 3 - .017;
      s.block(left, right, .13, 2.59, wood, .33);
      for (const y of [.29, 1.33]) s.sash(left + .11, right - .11, y, y + .82, '#a78668', .36, .039);
    }
    s.arch(a, b, 2.72, 1.47, 4.68, stone, trim);
    for (let j = 0; j <= 12; j++) {
      const t = Math.PI * j / 12, cos = Math.cos(t), sin = Math.sin(t);
      s.model.rod(
        [x + cos * (archWidth / 2 + .03), 2.72 + sin * 1.50, .576],
        [x + cos * (archWidth / 2 + .27), 2.72 + sin * 1.76, .576],
        .016,
        darkStone,
      );
    }
    s.model.box(x, 4.23, .57, .31, .31, .13, trim);
    const upper = w * .60;
    s.block(x - upper / 2, x + upper / 2, 5.34, 8.94, '#576267', .40);
    for (const dx of [-upper / 2, 0, upper / 2]) s.model.box(x + dx, 7.13, .436, .079, 3.64, .09, trim);
    for (const y of [5.36, 6.51, 7.84, 8.94]) s.model.box(x, y, .435, upper, .094, .10, trim);
    s.moulding(x - upper * .56, x + upper * .56, 9.09, trim);
    for (const dx of [-w * .455, w * .455]) {
      s.model.box(x + dx, 7.33, .40, .37, 4.10, .36, stone);
      s.model.box(x + dx, 5.35, .43, .48, .21, .42, darkStone);
      s.model.box(x + dx, 9.31, .45, .56, .27, .46, trim);
    }
    s.model.box(x, 5.77, 1.22, w - .21, .06, .062, iron);
    for (let j = 0; j < 18; j++) {
      const rx = x - w * .46 + j * w * .92 / 17;
      s.model.rod([rx, 5.01, 1.22], [rx, 5.74, 1.22], .017, iron);
      if (j % 2 === 0) s.model.rod([rx, 5.11, 1.22], [rx + .19, 5.54, 1.22], .017, iron);
    }
  }
  for (let i = 0; i <= 3; i++) {
    const x = -h + i * w, pw = i === 0 || i === 3 ? .28 : .65;
    s.model.box(x, 2.39, .40, pw, 4.66, .35, stone);
    for (let y = .44; y < 4.64; y += .42) {
      const inset = i === 0 ? .34 : i === 3 ? -.34 : 0;
      s.model.box(x + inset, y, .592, i === 0 || i === 3 ? .78 : w - archWidth + .08, .027, .035, darkStone);
    }
  }
  s.text('STADSSCHOUWBURG', 0, 9.63, .43, 4.65, .23, '#786e57', serif, .016);
}

export function eyewear(s: Shopfront) {
  const h = s.width / 2, d = h - 1.11, stone = '#a99f89', gold = '#ab9676';
  s.room('#d4c3a6', '#a18e74', (c) => {
    c.fillStyle = '#b59470';
    c.beginPath();
    c.arc(431, 170, 121, Math.PI, 0);
    c.lineTo(552, 260);
    c.lineTo(310, 260);
    c.fill();
    c.fillStyle = '#ddc7a6';
    c.beginPath();
    c.arc(431, 170, 109, Math.PI, 0);
    c.lineTo(540, 249);
    c.lineTo(322, 249);
    c.fill();
    for (let j = 0; j < 4; j++) {
      for (let i = 0; i < 11; i++) {
        const x = 154 + i * 36, y = 128 + j * 33;
        c.strokeStyle = '#5b5146';
        c.lineWidth = 1.6;
        for (const off of [-3, 3]) {
          c.beginPath();
          c.ellipse(x + off, y, 2.8, 1.5, 0, 0, Math.PI * 2);
          c.stroke();
        }
        c.fillStyle = '#aa8e6d';
        c.fillRect(x - 16, y + 7, 34, 2);
      }
    }
    c.fillStyle = '#865047';
    c.fillRect(487, 234, 121, 23);
    c.fillRect(484, 226, 13, 31);
  }, 3.65);
  bay(s, -h + .11, d - .055, .15, 3.04, gold);
  s.door(d + .025, h - .10, 2.92, gold);
  s.block(-h, h, 3.08, 3.65, stone);
  s.text('VANDENBALCK', -.15, 3.42, .573, 3.51, .251, '#332e28', sans, .022);
  s.text('EYEWEAR', -.15, 3.21, .574, .89, .108, '#534b3e', sans, .019);
  stock(s, -h + .33, d - .22, .67, 'optics', '#6c5a45');
}

export function angelus(s: Shopfront) {
  const h = s.width / 2, d = h - 1.28, black = '#333431';
  s.room('#aa9576', '#82705c', (c) => {
    cafeTables(c, '#a28666');
    shelves(c, 465, 674, ['#a3976c', '#977154', '#78876a'], 'bags', 2);
  }, 3.60);
  bay(s, -h + .12, d - .07, .42, 2.92, black);
  s.door(d + .06, h - .11, 2.88, black);
  s.block(-h, h, 2.96, 3.59, black);
  s.text('HOEVERESTAURANT & WINKEL', 0, 3.26, .571, s.width * .72, .178, '#eadfc9', sans, .008);
  const x = (d - h) / 2;
  s.art(x, 1.90, .548, 2.60, 1.48, (c) => {
    c.fillStyle = chalk;
    c.fill(new Path2D('M-.14 -.41 Q-.09 -.44 -.09 -.52 Q-.08 -.65 0 -.65 Q.08 -.65 .09 -.52 Q.10 -.44 .14 -.41 Z'));
    c.beginPath();
    c.arc(0, -.394, .031, 0, Math.PI * 2);
    c.fill();
    c.save();
    c.scale(.66, 1);
    lettering(c, 'Den', sans, .56, chalk, 1.45, -.26, -.085, -.037);
    lettering(c, 'Angelus', sans, .72, chalk, 3.64, 0, .29, -.042);
    c.restore();
    c.strokeStyle = chalk;
    c.lineWidth = .026;
    c.beginPath();
    c.moveTo(-.85, .54);
    c.bezierCurveTo(-.26, .46, .58, .68, .94, .46);
    c.stroke();
  });
  for (let i = 0; i < 5; i++) {
    const xx = -h + .50 + (d + h - .92) * i / 4;
    s.model.disk(xx, .69, .36, .15, .15, .053, '#e1ddc8');
    for (const side of [-.09, .09]) s.model.rod([xx + side, .68, .36], [xx + side * 1.24, .10, .39], .016, '#bab7a6');
  }
}

export function giraffe(s: Shopfront) {
  const h = s.width / 2, d = -h + 1.10, teal = '#67a39e', frame = '#686e65', orange = '#c47544';
  s.room('#b5ac96', '#8e826b', (c) => {
    for (
      const [x, y, tx, ty, col] of [[124, 256, 275, 94, '#86a49a'], [237, 246, 355, 107, '#b68364'], [
        157,
        113,
        285,
        249,
        '#c7af78',
      ]] as const
    ) {
      c.strokeStyle = col;
      c.lineWidth = 12;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(tx, ty);
      c.stroke();
    }
    shelves(c, 379, 677, ['#b99569', '#e2c7a2', '#557f87', '#9b6b5b'], 'bags', 4);
    for (let i = 0; i <= 6; i++) {
      c.fillStyle = '#8c7657';
      c.fillRect(373 + i * 51, 93, 3, 179);
    }
  }, 3.40);
  s.door(-h + .09, d - .03, 2.64, frame);
  bay(s, d + .10, h - .09, .25, 2.75, frame);
  s.block(-h, h, 2.80, 3.39, '#b2b1a2');
  const a = d + .14, b = h - .15;
  for (const [x1, y1, x2, y2] of [[a, .55, b, 2.36], [a + .15, 2.43, b - .18, .58], [a + 1.17, .30, b, 1.88]]) {
    s.model.rod([x1, y1, .548], [x2, y2, .548], .018, teal);
  }
  s.text('Giraffe', h * .23, 2.26, .568, 1.75, .39, orange, 'bold italic @ Georgia, serif');
  stock(s, -h + .22, d - .15, .42, 'shoes', '#b98b65');
  stock(s, b - 1.55, b - .12, .31, 'fashion', '#547679');
  board(s, d + .60, 1.06, ['Giraffe', 'streetwear', 'sneakers']);
}

export function corfou(s: Shopfront) {
  const h = s.width / 2, blue = '#365980', d = h * .48;
  s.room('#d7bb8e', '#8f795c', (c) => {
    for (let i = 0; i < 3; i++) {
      const x = 163 + i * 167;
      c.fillStyle = '#94764d';
      c.fillRect(x, 104, 72, 48);
      c.fillStyle = '#6793a4';
      c.fillRect(x + 4, 108, 64, 40);
      c.fillStyle = '#e2d4b0';
      c.beginPath();
      c.moveTo(x + 4, 139);
      c.lineTo(x + 24, 118);
      c.lineTo(x + 55, 140);
      c.lineTo(x + 68, 132);
      c.lineTo(x + 68, 148);
      c.lineTo(x + 4, 148);
      c.fill();
    }
    cafeTables(c, '#a48153', '#e9dfc4');
  }, 3.47);
  bay(s, -h + .12, d - .07, .45, 2.64, '#735e47');
  s.door(d + .06, h - .12, 2.64, '#735e47');
  s.block(-h, h, 2.67, 3.46, '#d7cdb5');
  const z = valance(s, -h + .045, h - .045, 3.15, .88, blue);
  s.text('CORFOU', 0, 2.811, z + .001, 1.61, .156, '#eadbb7', serif, .015);
  s.text('ΕΣΤΙΑΤΟΡΙΟ', 0, 3.34, .573, 1.31, .115, blue, serif, .016);
  pendants(s, [-h * .59, h * .13], 2.65, '#ae8b56');
  table(s, -h * .42, 1.04, '#b29268', '#8c7557', true);
}

export function debond(s: Shopfront) {
  const h = s.width / 2, frame = '#83857e', d = h - .92;
  s.room(
    '#c2bda6',
    '#8a8477',
    (c) => shelves(c, 126, 684, ['#c0745c', '#87a2a3', '#95829c', '#b3ac7f'], 'books', 4),
    3.62,
  );
  bay(s, -h + .085, d - .05, .22, 2.60, frame);
  s.door(d + .02, h - .08, 2.60, frame);
  s.block(-h, h, 2.65, 3.52, '#dddacf');
  s.text('DE BOND', 0, 3.23, .574, s.width * .75, .30, charcoal, bold, .012);
  s.text('KRANTENWINKEL', 0, 2.93, .574, s.width * .76, .145, charcoal, sans, .012);
  stock(s, -h + .17, d - .11, .28, 'books', '#82675d');
  s.art(d + .20, 1.79, .357, .21, .73, (c) => {
    c.fillStyle = '#b94940';
    c.fillRect(-.105, -.365, .21, .73);
    c.rotate(-Math.PI / 2);
    lettering(c, 'LOTTO', bold, .129, '#efe0c9', .62, 0, 0);
  });
}
