import { bold, chalk, sans, serif, shelves, Shopfront, table } from './leuvenShopfrontJoinery.ts';
import { lettering } from './mechelsestraatSignArt.ts';
import {
  alabaster,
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

// Tiensestraat 10. De Valck has a pale door on the right, with a
// separate inscription above the roller and white lettering on the valance.
export function devalck(s: Shopfront) {
  const h = s.width / 2, d = h - 1.47, stone = '#999993';
  s.room('#987452', '#71644f', (c) => {
    c.fillStyle = '#533c33';
    c.fillRect(0, 187, 800, 116);
    c.fillRect(335, 65, 231, 154);
    shelves(c, 345, 559, ['#856532', '#925744', '#aa9862', '#556248'], 'bottles');
    for (const x of [140, 223]) {
      c.fillStyle = '#4c392b';
      c.fillRect(x, 109, 72, 53);
      c.fillStyle = '#b49169';
      c.fillRect(x + 5, 114, 62, 43);
    }
    cafeTables(c, '#493128', '#eee2cf');
  }, 3.73);
  bay(s, -h + .18, d - .045, .43, 2.64, charcoal);
  s.door(d + .08, h - .21, 2.54, chalk, .235);
  s.block(-h, h, -.21, .064, '#7b7771', .58);
  s.block(d + .08, h - .21, 2.54, 2.77, chalk, .42);
  for (const x of [-2.27, -.68, .87]) {
    s.model.box(x, .798, .331, 1.078, .067, .313, '#b48f63');
    for (const u of [-.361,.361]) {
      s.model.box(x + u, .417, .331, .057, .764, .068, '#604437');
      s.model.box(x + u, .986, .165, .312, .485, .079, '#47372e');
      s.model.disk(x + u, .843, .339, .117, .117, .024, chalk, 16);
    }
  }
  s.model.box(h - .73, 1.44, .33, .45, .23, .026, '#343536');
  for (const x of [-h + .09, d, h - .09]) pier(s, x, .18, 3.67, stone);
  s.block(-h, h, 2.68, 3.69, stone, .56);
  s.moulding(-h, h, 3.68, '#888783');
  for (const x of [-h + .23, 0, h - .23]) {
    s.model.box(x, 3.526, .605, .15, .252, .124, '#bdbdb0');
    s.model.box(x, 3.619, .685, .20, .063, .064, '#d4cfc5');
  }
  s.text('DE VALCK', 0, 3.22, .584, 2.34, .391, '#302d29');
  s.model.box(0, 2.922, .683, s.width - .13, .135, .30, '#c2bfb2');
  s.model.box(0, 2.744, .797, s.width - .19, .23, .06, '#222931');
  s.text('RESTAURANT DE VALCK', 0, 2.742, .832, 2.71, .184, chalk);
  for (const side of [-1, 1])
    s.text('Duvel', side * (h - .73), 2.743, .832, .56, .172, '#de564c', 'italic bold @ Georgia, serif');
  pendants(s, [-2.38, -.85, .79], 2.69, '#b59a6b');
}
export function fritboutique(s: Shopfront) {
  const h = s.width / 2, stone = '#898d89', d = .54;
  s.room('#c8b9a2', '#827560', (c) => {
    counterWall(c, '#a58861', '#ddd8c9', 459, 390);
    shelves(c, 120, 334, ['#dcedc1', '#c4b887', '#81756a'], 'bottles', 2);
  }, 3.65);
  for (const [a, b] of [[-h + .18, -d - .03], [d + .03, h - .18]]) bay(s, a, b, .14, 2.73, charcoal);
  s.door(-d, d, 2.69, charcoal);
  for (const x of [-h + .08, h - .08]) {
    pier(s, x, .16, 3.60, stone);
    for (let y = .4; y < 3.6; y += .41) s.model.box(x, y, .568, .16, .012, .013, '#666e69');
  }
  s.block(-h + .16, h - .16, 2.75, 3.57, '#363a37');
  s.text('Fritboutique', 0, 3.185, .576, 2.92, .34, chalk, 'italic bold @ Georgia, serif');
  s.text('LEUVEN', 0, 2.94, .578, .72, .07, chalk, bold, .012);
  for (let i = 0; i < 7; i++) {
    const a = (i - 3) * .255;
    s.model.rod(
      [Math.sin(a) * .10, 3.38 + Math.cos(a) * .04, .58],
      [Math.sin(a) * .22, 3.38 + Math.cos(a) * .17, .58],
      .012,
      '#dfb557',
    );
  }
  buffet(s, -h + .28, -d - .14, '#a28a69');
  pendants(s, [-h * .65, h * .66], 2.74, '#b8a47f');
}
export function lemustache(s: Shopfront) {
  const h = s.width / 2, d = h - .99, teal = '#34766f';
  s.room('#b7a08a', '#947c64', (c) => {
    c.fillStyle = teal;
    c.fillRect(96, 80, 596, 146);
    shelves(c, 421, 690, ['#967651', '#c2ab78', '#808d68'], 'bags', 2);
    cafeTables(c, '#ad8963');
  });
  bay(s, -h + .10, d - .09, .21, 2.62, '#504b41');
  s.door(d + .02, h - .09, 2.6, '#685a49');
  s.block(-h, h, 2.67, 3.17, '#d4cabe');
  s.text('Le Mustache', 0, 2.934, .57, 2.48, .30, '#44483f', 'italic bold @ Georgia, serif');
  s.art(-h * .17, 1.96, .551, .69, .27, (c) => {
    c.fillStyle = chalk;
    c.fill(
      new Path2D(
        'M0 -.015 Q-.06 -.102 -.12 -.064 Q-.22 .05 -.33 -.026 Q-.27 .15 -.13 .098 Q-.045 .08 0 .025 Q.062 .088 .145 .095 Q.278 .13 .33 -.026 Q.21 .05 .117 -.064 Q.05 -.099 0 -.015Z',
      ),
    );
  });
  pendants(s, [-h * .6, -.2, h * .45], 2.65, '#b88d53');
  table(s, -h * .23, .99, '#ab865c', '#4f6156');
}
export function smullerke(s: Shopfront) {
  const h = s.width / 2, d = -h + .97;
  s.room('#cda986', '#8c7557', (c) => {
    shelves(c, 197, 684, ['#d2a463', '#b58549', '#d3ac77'], 'bread', 3);
    counterWall(c, '#916957', '#b3b0a1', 458, 386);
  });
  s.door(-h + .1, d, 2.45, charcoal);
  bay(s, d + .06, h - .11, .47, 2.46, '#3b3e39');
  s.block(-h, h, 2.5, 3.17, '#343731');
  const z = valance(s, -h + .055, h - .055, 2.90, .69, '#332f2c');
  s.text('BELEGDE BROODJES', 0, 2.561, z, 2.53, .125, '#ede7d7', bold, .013);
  s.text('’t Smullerke', 0, 3.055, .575, 2.12, .18, '#e1c97e', 'italic bold @ Georgia, serif');
  buffet(s, d + .1, h - .14, '#b49d80');
}
export function verhulst(s: Shopfront) {
  const h = s.width / 2, m = s.model, brick = '#aa7c65', edge = '#8e665c', n = 5, span = s.width / n;
  s.room('#c7b99b', '#96846c', (c) => {
    shelves(c, 128, 679, ['#817b72', '#bdb8a8', '#a99674'], 'bags', 3);
  }, 3.45);
  for (let i = 0; i < n; i++) {
    const a = -h + i * span + .13, b = a + span - .26, x = (a + b) / 2;
    if (i === 2) s.door(x - .58, x + .58, 2.69, '#6e6759');
    else {
      bay(s, a + .07, b - .07, .42, 2.63, '#7d7266');
      stock(s, a + .16, b - .16, .52, 'optics', '#766c5c');
    }
    s.arch(a, b, 2.39, .60, 3.48, brick, edge);
    pier(s, a - .12, .26, 3.51, brick);
    for (let level = 0; level < 2; level++) {
      const y = 3.45 + level * 2.88;
      m.box(x, y + 1.45, .105, span, 2.90, .17, brick);
      // Tall rounded rectangles in two stacked rows are the optician's characteristic upper elevation.
      const rw = (b - a) * .64, rh = 2.19;
      s.art(x, y + 1.43, .199, rw + .20, rh + .20, (c) => {
        c.fillStyle = edge;
        c.beginPath();
        c.roundRect(-rw / 2 - .07, -rh / 2 - .07, rw + .14, rh + .14, .36);
        c.fill();
        c.fillStyle = '#c0baad';
        c.beginPath();
        c.roundRect(-rw / 2 - .02, -rh / 2 - .02, rw + .04, rh + .04, .32);
        c.fill();
        const glass = c.createLinearGradient(0, -rh / 2, 0, rh / 2);
        glass.addColorStop(0, '#718386');
        glass.addColorStop(.52, '#788383');
        glass.addColorStop(.56, '#525953');
        glass.addColorStop(1, '#515149');
        c.fillStyle = glass;
        c.beginPath();
        c.roundRect(-rw / 2, -rh / 2, rw, rh, .30);
        c.fill();
        c.fillStyle = '#9c978a';
        c.fillRect(-.023, -rh / 2, .046, rh);
      });
    }
  }
  s.projectingSign(h * .35, 3.38, .88, .48, 1.10, (c) => {
    c.fillStyle = '#514c43';
    c.fillRect(-.24, -.55, .48, 1.10);
    lettering(c, 'OPTIEK', bold, .101, chalk, .43, 0, -.17);
    lettering(c, 'VERHULST', sans, .073, chalk, .44, 0, .026);
  });
}
export function kyoto(s: Shopfront) {
  const h = s.width / 2, wood = '#504332', paper = '#e0d1b3';
  s.room('#b6a387', '#685a4b', (c) => {
    cafeTables(c, '#64503f');
    counterWall(c, '#805d43', '#af986f', 576, 227);
  });
  const door = h * .50;
  bay(s, -h + .12, door - .09, .53, 2.50, wood);
  s.door(door, h - .13, 2.5, wood);
  s.block(-h, h, 2.53, 3.16, wood);
  s.text('KYOTO', -.14, 2.89, .575, 1.74, .34, '#eadfc9', serif, .026);
  for (let i = 0; i < 9; i++) {
    const x = -h + .24 + i * (h + door - .51) / 8;
    s.model.box(x, 1.03, .54, .026, .87, .024, '#816c4c');
  }
  for (const x of [-h + .46, door - .54]) {
    s.model.disk(x, 2.10, .375, .104, .104, .237, '#b65343');
    s.model.disk(x, 2.236, .375, .068, .068, .032, charcoal);
  }
  s.art(h * .63, 1.82, .38, .26, .56, (c) => {
    c.fillStyle = paper;
    c.fillRect(-.13, -.28, .26, .56);
    lettering(c, '寿', serif, .16, '#685044', .21, 0, -.13);
    lettering(c, '司', serif, .16, '#685044', .21, 0, .10);
  });
}
export function tienspoort(s: Shopfront) {
  const h = s.width / 2, d = h * .55, blue = '#3a528c';
  s.room(
    '#cac2ab',
    '#9a8f76',
    (c) => shelves(c, 120, 690, ['#c59772', '#627e8e', '#b4ac6e', '#827487'], 'books', 4),
    3.38,
  );
  bay(s, -h + .10, d - .12, .24, 2.50, '#a6a8a2');
  s.door(d, h - .12, 2.50, '#787f7e');
  s.block(-h, h, 2.55, 3.33, blue);
  s.moulding(-h, h, 3.33, alabaster);
  s.text('HET WINKELTJE', -h * .21, 2.94, .57, h * 1.39, .38, chalk, bold, .008);
  for (const [i, t] of ['Dagbladhandel', 'Dranken & voeding', 'Lotto speelpunt'].entries()) {
    s.text(t, h * .70, 3.10 - i * .13, .574, h * .51, .116, chalk, sans);
  }
  const a = -h + .19, b = d - .19;
  for (let j = 0; j < 2; j++) {
    for (let i = 0; i < 9; i++) {
      const x = a + (b - a) * (i + .5) / 9, y = .51 + j * .33;
      s.model.box(
        x,
        y,
        .458,
        Math.min(.26, (b - a) / 9 * .80),
        .27,
        .033,
        ['#c19f50', '#a56e62', '#708f9c', '#c3bc94'][(i + j * 3) % 4],
      );
      s.model.box(x, y + .069, .480, .13, .024, .016, '#ede3ce');
    }
  }
}

export function huisderrechten(s: Shopfront) {
  const h = s.width / 2, shutter = '#b76436', stone = '#aaa698', cream = '#c7c0af', grille = '#424644';
  s.block(-h, h, .06, 6.42, cream, .21);
  const bayWidth = s.width / 3;
  for (let i = 0; i < 3; i++) {
    const x = -h + (i + .5) * bayWidth, a = x - bayWidth * .425, b = x + bayWidth * .425;
    pier(s, a - .11, .20, 3.54, stone);
    s.block(a, b, .12, 2.77, shutter, .37);
    for (let slat = .16; slat < 2.77; slat += .099) s.model.box(x, slat, .383, b - a, .019, .027, '#a95934');
    s.model.box(x, 2.91, .411, b - a, .26, .23, '#b06039');
    s.moulding(a - .09, b + .09, 3.11, stone);
    const w = bayWidth * .61;
    s.block(x - w / 2, x + w / 2, 3.66, 6.11, '#627071', .34);
    s.model.box(x, 4.89, .365, .071, 2.48, .08, cream);
    s.model.box(x, 5.30, .365, w, .073, .08, cream);
    s.model.box(x, 3.65, .53, w + .39, .125, .79, stone);
    s.model.box(x, 4.39, .89, w + .32, .049, .048, grille);
    for (let j = 0; j < 9; j++) {
      const rx = x - (w + .22) / 2 + (w + .22) * j / 8;
      s.model.rod([rx, 3.73, .886], [rx, 4.38, .886], .014, grille);
      if (j % 2 === 0) s.model.rod([rx, 3.81, .881], [rx + .105, 4.09, .881], .012, grille);
    }
    for (const side of [-1, 1]) s.model.box(x + side * (w + .31) / 2, 4.39, .63, .043, .045, .53, grille);
  }
  s.moulding(-h, h, 3.45, stone);
  s.projectingSign(-h + .22, 3.10, 1.03, .79, 1.24, (c) => {
    c.fillStyle = '#eee2c9';
    c.fillRect(-.395, -.62, .79, 1.24);
    for (const [i, t] of ['V', 'R', 'G'].entries()) lettering(c, t, serif, .32, '#99532e', .70, 0, -.37 + i * .37);
  });
}
