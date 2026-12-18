// Nachtbus № 4. Six pages printed only when someone opens the album.
// The orange bus and ink colours echo the jacket on the shop's fourth row.
export const leafWidth = 576,
  leafHeight = 792;
const ink = '#19182f',
  cream = '#fff1c8',
  orange = '#ff9347',
  gold = '#ffda73',
  red = '#b3434a';
export function printNightBus() {
  const sheets: HTMLCanvasElement[] = [];
  let c: CanvasRenderingContext2D;

  function box(x: number, y: number, w: number, h: number, colour: string | CanvasGradient) {
    c.fillStyle = colour;
    c.fillRect(x, y, w, h);
  }
  function path(shape: string, colour: string) {
    c.fillStyle = colour;
    c.fill(new Path2D(shape));
  }
  function line(shape: string, colour: string, width = 4) {
    c.lineWidth = width;
    c.strokeStyle = colour;
    c.stroke(new Path2D(shape));
  }
  function dot(x: number, y: number, r: number, colour: string) {
    c.fillStyle = colour;
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
  }
  function type(text: string, x: number, y: number, size: number, colour: string) {
    c.fillStyle = colour;
    c.font = 'italic 1000 ' + size + 'px system-ui, sans-serif';
    c.textAlign = 'center';
    c.fillText(text, x, y);
  }
  function place(x: number, y: number, size: number, draw: () => void, angle = 0) {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.scale(size, size);
    draw();
    c.restore();
  }
  function page() {
    const paper = document.createElement('canvas');
    paper.width = leafWidth;
    paper.height = leafHeight;
    sheets.push(paper);
    c = paper.getContext('2d', { alpha: false })!;
    box(0, 0, leafWidth, leafHeight, cream);
    type('—   0' + sheets.length + '   —', 288, 777, 18, ink);
  }
  // Coordinates inside a panel run from 0 to 504 horizontally.
  function frame(top: number, height: number, draw: () => void) {
    c.save();
    c.translate(36, top);
    c.beginPath();
    c.rect(0, 0, 504, height);
    c.clip();
    draw();
    c.strokeStyle = ink;
    c.lineWidth = 11;
    c.strokeRect(0, 0, 504, height);
    c.restore();
  }
  function sky(h: number, low: string, high = '#272457') {
    const wash = c.createLinearGradient(0, 0, 0, h);
    wash.addColorStop(0, high);
    wash.addColorStop(1, low);
    box(0, 0, 504, h, wash);
    for (let i = 0; i < 80; i++) {
      const x = (i * 163) % 504,
        y = (i * i * 31 + 41) % (h * 0.81);
      if (i % 11 === 1)
        place(x, y, 0.44 + (i % 3) * 0.25, () => path('M0 -15L3 -3L12 0L3 3L0 15L-3 3L-12 0L-3 -3Z', cream));
      else dot(x, y, 0.65 + (i % 3) * 0.67, cream);
    }
    for (let y = h * 0.72; y < h; y += 9) for (let x = y % 18 < 9 ? 0 : 4; x < 510; x += 9) dot(x, y, 2, ink + '39');
  }
  function moon() {
    path('M-54 -84A100 100 0 1 0 95 31A93 93 0 0 1-54 -84Z', gold);
    path('M-85 21Q-60 92 33 85Q-56 114 -85 21', cream);
  }
  function roofs(base: number, tone: string) {
    for (let i = 0; i < 11; i++) {
      const x = i * 51 - 4,
        y = base - ((i * 41) % 73);
      box(x, y, 52, 500, tone);
      place(x, y, 1, () => path('M0 0L26 -31L52 0Z', tone));
      box(x + 5, y - 25, 10, 26, tone);
      for (let j = 0; j < 4; j++)
        if ((j + i) % 3 !== 1)
          box(x + 11 + 22 * (j % 2), y + 9 + 27 * Math.floor(j / 2), 8, 14, i % 3 ? gold : orange);
    }
  }
  function tower() {
    path('M-42 0V-116L-34 -126V-185L-26 -197V-234L0 -297L26 -234V-197L34 -185V-126L42 -116V0Z', ink);
    for (const x of [-35, 35]) place(x, -111, 1, () => path('M-9 0V-59L0 -91L9 -59V0Z', ink));
    for (let i = -1; i <= 1; i++) box(15 * i - 3, -170, 6, 36, gold);
    line('M-28 -194H28M-28 -190H28M0 -293V-321M0 -319L20 -312L0 -308', ink);
    dot(0, -90, 26, gold);
    line('M0 -110V-90L-10 -105', ink, 5);
    box(-48, -53, 96, 7, ink);
  }
  function bus() {
    for (const x of [68, 316]) {
      dot(x, 151, 35, ink);
      dot(x, 151, 17, red);
      dot(x, 151, 8, cream);
    }
    path('M0 148V31Q0 3 35 3H334Q366 3 374 34L395 124V155H0Z', orange);
    path('M10 28H360L378 103H10Z', ink);
    box(10, 12, 348, 9, red);
    for (let i = 0; i < 5; i++) {
      const x = i * 51 + 21;
      box(x, 38, 43, 54, '#60517b');
      path('M' + x + ' 39h35l-35 42Z', '#8c7092');
    }
    box(283, 31, 5, 121, orange);
    box(7, 116, 384, 13, cream);
    dot(334, 65, 21, gold);
    type('4', 334, 79, 38, ink);
    box(9, 136, 380, 14, red);
    dot(383, 122, 10, cream);
    dot(17, 130, 8, red);
    line('M13 3H335Q371 3 377 44L396 123V156H0V24Q0 6 13 3Z', ink, 6);
  }
  function cat() {
    path('M-35 -31L-34 -77L-11 -56H10L31 -77L37 -30Q33 -1 0 0Q-32 -1 -35 -31Z', ink);
    for (const x of [-15, 15]) {
      dot(x, -33, 9, gold);
      dot(x + 3, -34, 5, ink);
    }
    path('M-4 -21H4L0 -17Z', orange);
    line('M-17 -23L-48 -26M-20 -20L-45 -15M18 -23L47 -26M20 -20L48 -15', ink, 2);
  }
  function sit() {
    line('M-17 -14C-88 3 -104 -41 -76 -44', ink, 16);
    path('M-35 -10Q-29 -80 1 -76Q28 -86 32 -10Q28 4 -14 0L-33 -2Z', ink);
    line('M-18 -62L19 -61', red, 12);
    dot(14, -56, 6, gold);
    place(3, -60, 1, cat);
  }
  page();
  frame(34, 706, () => {
    sky(706, orange, ink);
    dot(366, 351, 96, gold);
    roofs(557, red);
    place(114, 550, 0.81, tower);
    roofs(602, ink);
    type('NACHTBUS', 252, 130, 76, red);
    type('NACHTBUS', 252, 124, 76, cream);
    type('L E U V E N     /     0 4', 252, 183, 25, gold);
    line('M30 672L479 596M-5 698L445 622', orange, 3);
    place(49, 503, 1.04, bus, -0.17);
  });
  page();
  frame(34, 399, () => {
    sky(399, '#f57852');
    place(407, 96, 0.53, moon);
    roofs(313, red);
    box(0, 351, 504, 60, ink);
    box(86, 40, 15, 320, ink);
    box(25, 57, 244, 64, ink);
    type('LEUVEN', 146, 104, 43, cream);
    dot(97, 169, 32, gold);
    type('4', 97, 187, 49, ink);
    place(326, 357, 1.59, sit);
  });
  frame(449, 291, () => {
    sky(291, '#b84d60');
    place(135, 356, 3.8, cat);
    place(
      378,
      146,
      1,
      () => {
        path('M-89 -65H89V-17Q62 0 89 17V65H-89V17Q-63 0 -89 -17Z', cream);
        box(-55, -63, 3, 124, red);
        place(17, 0, 0.54, moon);
        type('4', 17, 12, 48, ink);
      },
      -0.22,
    );
  });
  page();
  frame(34, 205, () => {
    sky(205, '#795187');
    path('M66 110L504 32V185L66 154Z', gold);
    place(-301, -25, 1.26, bus);
    type('PSSSHT', 335, 138, 56, ink);
  });
  frame(255, 485, () => {
    sky(485, red);
    place(-177, 47, 1.81, bus);
    box(135, 104, 190, 228, ink);
    box(145, 114, 169, 210, gold);
    for (let j = 0; j < 3; j++) box(145, 259 + 24 * j, 169, 14, red);
    place(254, 267, 0.87, sit);
    line('M362 306Q320 365 260 366M343 353L307 381', cream, 8);
    box(0, 418, 504, 67, ink);
    line('M39 440H150M210 440H321M381 440H492', cream, 6);
  });
  page();
  frame(34, 706, () => {
    sky(706, '#e76961');
    place(327, 67, 0.47, moon);
    roofs(583, red);
    place(161, 655, 0.9, tower);
    roofs(642, ink);
    line('M9 403L225 272M-20 447L204 311M40 315L214 243', gold);
    place(86, 247, 0.86, bus, -0.53);
    place(229, 262, 0.58, cat, -0.53);
  });
  page();
  frame(34, 336, () => {
    sky(336, '#604687');
    dot(458, 259, 206, gold);
    place(5, 138, 0.72, bus, -0.22);
    line('M53 210L-22 232M18 238L-11 249', cream, 6);
  });
  frame(386, 354, () => {
    sky(354, '#534373');
    dot(253, 566, 401, gold);
    place(225, 229, 1.28, sit);
    place(364, 58, 0.28, bus, -0.39);
    for (const [x, y] of [
      [43, 309],
      [131, 275],
      [352, 271],
      [470, 330],
    ])
      dot(x, y, 19, orange);
    line('M79 237L140 240M246 298L298 292M369 219L406 223', cream, 7);
  });
  page();
  frame(34, 706, () => {
    sky(706, '#fc9269');
    place(256, 308, 2.1, moon);
    place(225, 411, 1.61, () => {
      dot(4, -17, 41, ink);
      place(29, 13, 0.95, cat, 0.18);
      line('M46 8Q-92 45 -44 -33', ink, 14);
      line('M5 -21L48 -14', ink, 18);
      line('M7 -23Q14 -16 21 -20M34 -18Q40 -11 46 -16', cream, 3);
    });
    type('z', 305, 260, 32, cream);
    type('Z', 345, 228, 51, cream);
    type('Z', 397, 169, 70, cream);
    roofs(648, ink);
    box(135, 638, 234, 50, ink);
    type('E I N D E', 252, 672, 30, gold);
  });
  return sheets;
}
