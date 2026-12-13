import { paintedSign } from './mechelsestraatSignArt.ts';

type Canvas = CanvasRenderingContext2D;

function rect(c: Canvas, color: string, x: number, y: number, w: number, h: number) {
  c.fillStyle = color;
  c.fillRect(x, y, w, h);
}

function oval(c: Canvas, color: string, x: number, y: number, rx: number, ry: number) {
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, 2 * Math.PI);
  c.fillStyle = color;
  c.fill();
}

function poly(c: Canvas, fill: string, ...p: number[]) {
  c.beginPath();
  c.moveTo(p[0], p[1]);
  for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
  c.closePath();
  c.fillStyle = fill;
  c.fill();
}

function shelf(c: Canvas, x: number, y: number, span: number, count: number, row: number) {
  const colors = ['#60432d', '#77734d', '#354c3c', '#9d673e', '#695f32', '#c4b397'];
  for (let j = 0; j < count; j++) {
    const n = (j * 17 + row * 13) % 29;
    const px = x + (j + .58) * span / count;
    const w = Math.min(7, span / count * .62), h = 12 + n % 9;
    const col = colors[n % colors.length];
    rect(c, col, px - w / 2, y - h, w, h);
    rect(c, col, px - w / 4, y - h - 5, w / 2, 6);
    rect(c, '#e4d7b6', px - w * .42, y - h * .65, w * .84, 5);
    rect(c, '#c2b898', px - w * .3, y - h - 6, w * .6, 2);
    rect(c, '#ffffff38', px - w / 2, y - h + 2, 1, h - 3);
  }
  rect(c, '#332821', x, y, span, 5);
  rect(c, '#af9163', x, y, span, 1.5);
}

function counter(c: Canvas, left: number, right: number, top: number, color: string) {
  rect(c, color, left, top, right - left, 54);
  for (let x = left + 6; x < right - 35; x += 44) {
    c.strokeStyle = '#281f1e88';
    c.lineWidth = 2.4;
    c.strokeRect(x, top + 8, 34, 36);
  }
  rect(c, '#c1a482', left - 3, top - 4, right - left + 6, 4);
  rect(c, '#302321', left - 3, top, right - left + 6, 2);
  for (let n = 0; n < 3; n++) {
    const x = left + (right - left) * .68 + n * 9;
    rect(c, '#c4ad83', x, top - 18 - n % 2 * 4, 2.8, 16);
    oval(c, ['#ab5743', '#d2c699', '#628176'][n], x + 1.2, top - 21 - n % 2 * 4, 3.2, 4);
  }
}

function pendant(c: Canvas, x: number, y: number, size: number, shade: string) {
  rect(c, '#453a31', x, 0, 1.3, y);
  poly(c, shade, x - 3, y, x + 3, y, x + size, y + size * .72, x - size, y + size * .72);
  oval(c, '#f3db9b', x, y + size * .72, size, size * .16);
  const glow = c.createRadialGradient(x, y + size, 1, x, y + size, 1.75 * size);
  glow.addColorStop(0, '#ffde8a48'); glow.addColorStop(1, '#ffcd7000');
  c.fillStyle = glow; c.fillRect(x - size * 2, y - size, size * 4, size * 4);
}

function booth(c: Canvas, x: number, y: number, span: number, color: string) {
  rect(c, color, x, y, span, 25);
  for (let u = x + 6; u < x + span; u += 14) rect(c, '#231f2439', u, y + 2, 2, 20);
  rect(c, '#322c2c', x, y + 25, span, 9);
  for (let u = x + 26; u < x + span - 10; u += 65) {
    rect(c, '#332e2b', u - 1.5, y + 23, 3, 21);
    poly(c, '#bda486', u - 15, y + 18, u + 16, y + 18, u + 21, y + 23, u - 21, y + 23);
    rect(c, '#ded5ac', u, y + 10, 4, 7);
  }
}

function frames(c: Canvas, x: number, y: number, n: number) {
  for (let i = 0; i < n; i++) {
    const u = x + i * 27, v = y + (i % 3) * 4;
    rect(c, '#715530', u, v, 21, 24);
    rect(c, '#c0ad89', u + 2, v + 2, 17, 20);
    poly(c, '#5d6357', u + 3, v + 19, u + 6, v + 12, u + 10, v + 15, u + 16, v + 8, u + 18, v + 19);
  }
}

function hearth(c: Canvas) {
  rect(c, '#584233', 590, 34, 235, 138);
  for (let y = 37; y < 165; y += 14) for (let i = 0; i < 7; i++)
    rect(c, i % 2 ? '#675040' : '#70523b', 591 + i * 33 + (y % 4) * 2, y, 29, 11);
  rect(c, '#261e19', 644, 99, 119, 70);
  rect(c, '#ab8d62', 621, 93, 165, 6);
  for (let i = 0; i < 16; i++) {
    const x = 648 + i * 7;
    poly(c, i % 2 ? '#d99445' : '#e5b266', x, 161, x + 4, 145 - (i * 13) % 20, x + 9, 161);
  }
}

function mirror(c: Canvas, x: number, y: number, radius: number) {
  c.save();
  c.translate(x, y);
  for (let i = 0; i < 24; i++) {
    c.rotate(Math.PI / 12);
    poly(c, i % 2 ? '#be995a' : '#cbb172', -1.5, radius - 1, 0, radius + 9 + (i % 2) * 6, 2.5, radius);
  }
  oval(c, '#a78b59', 0, 0, radius, radius);
  oval(c, '#86908b', 0, 0, radius - 3, radius - 3);
  c.restore();
}

// Continuous across all panes. The scale of the back wall and the projected
// floor and ceiling edges set it several metres behind the physical doorway.
export function marketRoom(id: string, width: number, h: number) {
  return paintedSign(width, h, c => {
    c.translate(-width / 2, -h / 2);
    c.scale(width / 980, h / 250);
    const light = id === 'den-brosser' || id === 'metropole' || id === 'moorinneken';
    const nightclub = id === 'bar-nine' || id === 'ambiorix';
    const wall = light ? '#d0bf9e' : nightclub ? '#463535' : '#8b7158';
    rect(c, '#493e35', 0, 0, 980, 250);
    poly(c, light ? '#bcb29c' : '#65503d', 0, 0, 980, 0, 829, 45, 154, 45);
    poly(c, light ? '#89806c' : '#5a4839', 0, 250, 980, 250, 830, 162, 154, 162);
    poly(c, wall, 0, 8, 154, 45, 154, 162, 0, 233);
    poly(c, wall, 980, 8, 829, 45, 829, 162, 980, 233);
    rect(c, wall, 153, 44, 677, 121);
    for (let x = -300; x < 1400; x += 62) {
      poly(c, '#30251f44', x, 250, x + 2, 250, 470 + (x - 470) * .16, 163);
    }
    const finish = c.createLinearGradient(0, 0, 0, 200);
    finish.addColorStop(0, '#221a1899'); finish.addColorStop(.4, '#21191400'); finish.addColorStop(1, '#21191423');
    c.fillStyle = finish; c.fillRect(0, 5, 980, 210);

    switch (id) {
      case 'moorinneken':
        for (let j = 0; j < 4; j++) shelf(c, 190, 74 + j * 24, 155, 15, j);
        rect(c, '#f6d69d', 390, 52, 396, 4);
        booth(c, 420, 132, 390, '#4b403c');
        break;
      case 'notre-dame':
        rect(c, '#76624d', 150, 45, 678, 8);
        for (let j = 0; j < 3; j++) shelf(c, 195, 83 + j * 24, 285, 23, j);
        counter(c, 151, 522, 142, '#614839');
        mirror(c, 634, 87, 30); booth(c, 588, 142, 240, '#713e3a');
        [260, 488, 693].forEach(x => pendant(c, x, 43, 13, '#c4b59b'));
        break;
      case 'gambrinus':
        // Oak panelling runs under the paintings. The fitted banquettes sit
        // below a continuous picture rail and face small marble café tables.
        rect(c, '#70503c', 153, 99, 677, 65);
        for (let x = 167; x < 820; x += 38) {
          c.strokeStyle = '#937252'; c.lineWidth = 2;
          c.strokeRect(x, 105, 28, 45);
        }
        for (const [x, w] of [[191, 118], [344, 153], [536, 121]]) {
          rect(c, '#5d4c37', x, 54, w, 46); rect(c, '#b8a47a', x + 3, 57, w - 6, 40);
          rect(c, '#a3a89a', x + 6, 60, w - 12, 32);
          poly(c, '#6d7762', x + 6, 86, x + w * .30, 70, x + w * .52, 83,
            x + w * .78, 70, x + w - 6, 80, x + w - 6, 93, x + 6, 93);
        }
        booth(c, 177, 139, 441, '#714736'); shelf(c, 690, 118, 100, 13, 2);
        pendant(c, 415, 34, 15, '#ae9a69');
        break;
      case 'rubens':
        rect(c, '#c6b698', 153, 44, 677, 121);
        frames(c, 194, 70, 5); frames(c, 660, 66, 4);
        rect(c, '#8a6c54', 355, 52, 228, 78);
        for (let j = 0; j < 3; j++) shelf(c, 361, 75 + j * 23, 215, 15, j);
        counter(c, 348, 610, 144, '#7a614c');
        booth(c, 620, 143, 180, '#6e574c'); pendant(c, 269, 42, 13, '#c4b498');
        break;
      case 'den-engel':
        hearth(c); frames(c, 148, 68, 7);
        shelf(c, 334, 99, 208, 21, 3); counter(c, 300, 526, 132, '#755638');
        for (let x = 185; x < 540; x += 105) pendant(c, x, 40, 14, '#9d8353');
        break;
      case 'bar-louis':
        rect(c, '#454542', 153, 44, 677, 117);
        [195, 277, 335, 453, 559, 672, 742].forEach((x, i) => mirror(c, x, 72 + i % 3 * 11, 12 + i % 3 * 4));
        booth(c, 131, 135, 376, '#47706d'); counter(c, 555, 814, 141, '#8a7554');
        break;
      case 'bar-nine':
        for (const [x, y, r] of [[145, 17, 26], [302, 38, 17], [506, 20, 33], [778, 26, 22]]) {
          rect(c, '#332b2b', x, 0, 2, y); oval(c, '#ab5552', x, y + r, r, r);
          for (let i = -2; i <= 2; i++) {
            c.beginPath(); c.ellipse(x, y + r, Math.max(2, Math.abs(i) * r / 3), r, 0, 0, Math.PI * 2);
            c.strokeStyle = '#6f3538'; c.lineWidth = 1.7; c.stroke();
          }
        }
        shelf(c, 161, 116, 288, 18, 1); counter(c, 139, 501, 145, '#53413b');
        booth(c, 574, 136, 250, '#803c40');
        break;
      case 'ambiorix':
        rect(c, '#393839', 148, 45, 683, 119);
        for (const [x, y, n] of [[187, 61, 6], [509, 68, 4], [661, 49, 5]]) frames(c, x, y, n);
        shelf(c, 352, 116, 385, 27, 1); counter(c, 251, 771, 140, '#75513a');
        for (const x of [300, 475, 685]) pendant(c, x, 35, 10, '#594d40');
        break;
      case 'rector':
        for (const x of [195, 381, 600, 788]) {
          rect(c, '#b8afa0', x, 36, 16, 132);
          rect(c, '#e3d6ba', x, 36, 4, 132);
        }
        shelf(c, 398, 104, 196, 16, 0); counter(c, 378, 610, 142, '#5f483e');
        booth(c, 625, 140, 180, '#77534c'); frames(c, 226, 72, 4);
        break;
      case 'weerelt':
        rect(c, '#7b3931', 150, 43, 680, 7);
        frames(c, 195, 70, 5); frames(c, 617, 63, 5);
        for (let j = 0; j < 2; j++) shelf(c, 325, 92 + j * 24, 254, 21, j);
        counter(c, 237, 628, 143, '#835b3f');
        for (const x of [181, 453, 714]) pendant(c, x, 39, 13, '#453f36');
        break;
      case 'den-brosser':
        oval(c, '#416651', 490, 35, 226, 25);
        rect(c, '#415948', 162, 61, 168, 68); frames(c, 185, 73, 4);
        shelf(c, 525, 103, 194, 17, 1); counter(c, 501, 750, 143, '#555d4c');
        rect(c, '#dbccb6', 484, 42, 16, 135); booth(c, 164, 146, 211, '#89745c');
        break;
      case 'metropole':
        for (const x of [236, 331, 427, 523, 619, 715]) {
          rect(c, '#eee3b9', x - 13, 53, 26, 81); rect(c, '#fff0ca', x - 7, 54, 14, 80);
        }
        for (let j = 0; j < 3; j++) shelf(c, 207, 84 + 23 * j, 553, 32, j);
        counter(c, 183, 782, 140, '#604437');
        break;
      case 'den-belge':
        for (const x of [185, 402, 620]) {
          rect(c, '#4c3b32', x, 52, 147, 84);
          for (let j = 0; j < 3; j++) shelf(c, x + 3, 78 + 24 * j, 141, 15, j);
        }
        counter(c, 309, 754, 142, '#735038'); pendant(c, 220, 38, 20, '#a89865');
        break;
      case 'de-kroeg':
        rect(c, '#413b37', 471, 57, 178, 78);
        rect(c, '#667e78', 477, 63, 166, 65);
        poly(c, '#71835d', 477, 109, 643, 88, 643, 126, 477, 126);
        oval(c, '#3c3431', 725, 92, 26, 26); oval(c, '#a1795c', 725, 92, 18, 18);
        oval(c, '#4f5344', 725, 92, 12, 12);
        shelf(c, 153, 117, 230, 19, 0); counter(c, 142, 451, 144, '#6d4e39');
        break;
    }
    // Window seats nearest the viewer cast shadows onto a floor whose joints
    // converge toward the back wall. Folded menus and small brass feet catch the light.
    const darkBar = ['den-engel', 'gambrinus', 'den-belge', 'de-kroeg', 'weerelt'].includes(id);
    const diningRoom = ['notre-dame', 'rubens', 'moorinneken', 'bar-louis', 'metropole'].includes(id);
    if (darkBar) {
      for (let i = 1; i < 7; i++) {
        const k = i / 7, ax = 154 * k, ay = 14 + 38 * k;
        poly(c, '#5d4838', ax, ay, ax + 4, ay, ax + 4, 223 - 62 * k, ax, 226 - 62 * k);
        poly(c, '#b08051', 980 - ax, ay, 982 - ax, ay, 982 - ax, 225 - 62 * k, 980 - ax, 224 - 62 * k);
      }
    }
    const frontTables = diningRoom ? [80, 865] : darkBar ? [95, 824] : [118];
    for (const [i, x] of frontTables.entries()) {
      const y = 185 + 10 * i;
      oval(c, '#211c1c44', x, y + 32, 63, 5);
      rect(c, '#3c3830', x - 2, y + 1, 5, 28);
      oval(c, '#493e31', x, y + 30, 17, 3);
      oval(c, diningRoom ? '#b7a88f' : '#896b4f', x, y, 56, 7.5);
      oval(c, '#d6c9aa', x - 12, y - 2, 9.5, 2.5);
      poly(c, '#cfc7ad', x + 17, y - 2, x + 20, y - 10, x + 26, y - 1);
      if (darkBar) {
        rect(c, '#c8a05d', x - 13, y - 14, 5, 10); rect(c, '#e9d8b4', x - 13, y - 15, 5, 2);
      }
    }
    // Light spilling in from the street falls strongest nearest the window.
    const daylight = c.createRadialGradient(385, 281, 15, 385, 281, 290);
    daylight.addColorStop(0, '#d1c5a447'); daylight.addColorStop(.47, '#c5b59c14'); daylight.addColorStop(1, '#e1c59000');
    c.fillStyle = daylight; c.fillRect(0, 0, 980, 250);
    // Fine-grained plaster, imperfect joinery and soft scuffs break up the large
    // fields of paint without importing or projecting photographic material.
    for (let i = 0; i < 3800; i++) {
      const x = (Math.imul(i + 73, 2654435761) >>> 0) % 980;
      const y = (Math.imul(i + 203, 2246822519) >>> 0) % 250;
      rect(c, i % 2 ? '#f5e1bf0a' : '#251e1a0c', x, y, 1 + i % 4, .8);
    }
    const shade = c.createLinearGradient(0, 0, 980, 0);
    shade.addColorStop(0, '#192127a8'); shade.addColorStop(.19, '#24303520');
    shade.addColorStop(.77, '#24303500'); shade.addColorStop(1, '#20242b96');
    c.fillStyle = shade; c.fillRect(0, 0, 980, 250);
  }, 1280);
}
