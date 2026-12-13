// Original artwork for 512 × 768 portrait street prints.
type Paper = CanvasRenderingContext2D;

function block(c: Paper, colour: string, x: number, y: number, w: number, h: number) {
  c.fillStyle = colour;
  c.fillRect(x, y, w, h);
}

function type(c: Paper, words: string, x: number, y: number, font: string, colour: string) {
  c.font = font;
  c.fillStyle = colour;
  c.fillText(words, x, y);
}

function shape(c: Paper, outline: string, colour: string) {
  c.fillStyle = colour;
  c.fill(new Path2D(outline));
}

function line(c: Paper, outline: string, colour: string, weight: number) {
  c.strokeStyle = colour;
  c.lineWidth = weight;
  c.stroke(new Path2D(outline));
}

function disc(c: Paper, x: number, y: number, radius: number, colour: string) {
  c.beginPath();
  c.arc(x, y, radius, 0, Math.PI * 2);
  c.fillStyle = colour;
  c.fill();
}

// Brasserie address and on-site brewing: https://domusleuven.be/
function domus(c: Paper) {
  const cream = '#fff0bd', ink = '#39231e', copper = '#ce6d37';
  block(c, ink, 0, 0, 512, 768);
  type(c, 'DOMUS', 29, 142, 'bold 117px Georgia, serif', cream);
  block(c, copper, 31, 166, 450, 5);
  type(c, 'HUISBROUWERIJ', 33, 211, 'bold 32px sans-serif', cream);
  // A pair of copper brew kettles and the pipework linking them.
  for (const [x, y, scale] of [[37, 267, 1.15], [285, 329, .92]]) {
    c.save();
    c.translate(x, y);
    c.scale(scale, scale);
    shape(c, 'M73 0H107V64C108 81 186 94 186 152V270Q186 293 163 293H27Q5 293 5 270V152C5 94 72 82 73 64Z', copper);
    shape(c, 'M20 154C20 115 59 103 83 86C66 107 52 122 50 154Z', cream);
    block(c, ink, 5, 159, 181, 7);
    block(c, ink, 5, 249, 181, 5);
    for (let x = 14; x < 186; x += 16) disc(c, x, 172, 2.5, cream);
    c.restore();
  }
  line(c, 'M140 266V242H372V331', copper, 13);
  block(c, cream, 31, 660, 450, 2);
  type(c, 'Tiensestraat 8', 32, 721, '35px Georgia, serif', cream);
}

// Press shop and address: https://cajephi.be/over-ons/ and https://cajephi.be/contact/
function cajephi(c: Paper) {
  const ink = '#1b2931', ivory = '#fff4da', red = '#d94235';
  block(c, ivory, 0, 0, 512, 768);
  block(c, red, 0, 0, 512, 30);
  type(c, 'Cajephi', 27, 154, 'bold 128px Georgia, serif', ink);
  block(c, ink, 30, 181, 452, 8);
  type(c, 'DAGBLADEN', 32, 238, 'bold 45px sans-serif', red);
  c.save();
  c.translate(100, 292);
  c.rotate(.14);
  shape(c, 'M8 16L289 -9L352 35V297L305 278L8 313Z', ink);
  shape(c, 'M0 0L279 -22V265L0 296Z', '#d2dacf');
  shape(c, 'M286 -19L342 21V271L286 246Z', '#b5c3b9');
  line(c, 'M15 22L264 1M15 55L264 34', ink, 7);
  shape(c, 'M16 79L124 70V156L16 166Z', red);
  shape(c, 'M20 160L56 108L80 132L97 108L122 153Z', ink);
  for (let y = 78; y < 246; y += 17) {
    line(c, 'M141 ' + y + 'l119 -11', ink, 4);
    if (y > 167) line(c, 'M17 ' + (y + 11) + 'l104 -9', ink, 4);
  }
  c.restore();
  block(c, ink, 31, 649, 450, 3);
  type(c, 'Bondgenotenlaan 83', 31, 718, 'bold 36px Georgia, serif', ink);
}

// Hogeschoolplein café and terrace: https://theo.kuleuven.be/en/research/centres/centr_loceoc/loceoc-events/conference-balamand/food_site
function dewerf(c: Paper) {
  const blue = '#1d3e64', yellow = '#ffd459', pink = '#ff9e8d';
  block(c, yellow, 0, 0, 512, 768);
  type(c, 'De Werf', 29, 133, 'bold 110px Georgia, serif', blue);
  // Overhead view of an open terrace parasol spilling out of the frame.
  const centre = [198, 385];
  for (let i = 0; i < 12; i++) {
    const angle = i * Math.PI / 6;
    const corner = (a: number) => [centre[0] + Math.cos(a) * 239, centre[1] + Math.sin(a) * 239].join(' ');
    shape(c, 'M198 385L' + corner(angle) + 'L' + corner(angle + Math.PI / 6) + 'Z', i % 2 ? pink : blue);
  }
  disc(c, 198, 385, 15, yellow);
  block(c, blue, 0, 646, 512, 122);
  type(c, 'Hogeschoolplein 5', 30, 723, 'bold 44px Georgia, serif', yellow);
}

// https://optiekverhulst.be/contact/
function verhulst(c: Paper) {
  const ink = '#13152d', mint = '#c9ffe3', orange = '#ff693e';
  block(c, mint, 0, 0, 512, 768);
  type(c, 'OPTIEK', 31, 86, 'bold 42px sans-serif', ink);
  type(c, 'VERHULST', 24, 166, 'bold 82px sans-serif', ink);
  c.save();
  c.translate(252, 390);
  c.rotate(-.27);
  for (const x of [-108, 108]) {
    disc(c, x, 0, 102, ink);
    disc(c, x, 0, 85, mint);
    for (let y = -60; y <= 60; y += 15) {
      const extent = Math.sqrt(76 * 76 - y * y);
      line(c, 'M' + (x - extent) + ' ' + y + 'h' + (2 * extent), orange, 6);
    }
    disc(c, x, 0, 37, ink);
    disc(c, x + 7, -9, 9, mint);
  }
  line(c, 'M-14 -14Q0 -29 14 -14M-205 -14L-260 -48M205 -14L260 -48', ink, 15);
  c.restore();
  block(c, ink, 0, 627, 512, 141);
  type(c, 'Tiensestraat', 31, 683, 'bold 39px sans-serif', mint);
  type(c, '187–193', 32, 733, '40px monospace', mint);
}

// https://www.leocaerts.be/nl/p/contact/7/
function leocaerts(c: Paper) {
  const purple = '#3a254a', lilac = '#dfc7ec', gold = '#ffb645';
  block(c, purple, 0, 0, 512, 768);
  type(c, 'MUZIEKHANDEL', 30, 69, 'bold 29px sans-serif', gold);
  type(c, 'Leo Caerts', 26, 163, 'bold 90px Georgia, serif', lilac);
  // A guitar neck extends past the edge of the print.
  c.save();
  c.translate(203, 462);
  c.rotate(.48);
  shape(c, 'M-31 -137C-81 -157 -119 -115 -98 -68Q-85 -36 -122 -10C-183 41 -149 143 -57 155C47 176 115 128 113 61C112 7 68 -5 72 -50C78 -119 38 -146 14 -123Q0 -91 -31 -137Z', gold);
  disc(c, -8, -20, 45, purple);
  disc(c, -8, -20, 36, lilac);
  disc(c, -8, -20, 31, purple);
  block(c, lilac, -25, -299, 34, 247);
  for (let y = -283; y < -52; y += 19) block(c, purple, -25, y, 34, 2);
  block(c, purple, -43, 69, 70, 14);
  for (let x = -20; x < 8; x += 5) line(c, 'M' + x + ' -293V75', '#a97d88', 1.4);
  c.restore();
  block(c, gold, 32, 662, 448, 3);
  type(c, 'Naamsestraat 90–94', 30, 726, 'bold 38px Georgia, serif', lilac);
}

export const eastPosterArt = { domus, cajephi, dewerf, verhulst, leocaerts };
