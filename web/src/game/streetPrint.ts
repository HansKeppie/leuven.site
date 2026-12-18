import { campusSigns } from '../../../shared/gasthuisberg.ts';
import * as THREE from 'three';
import { beausiWordmark } from './beausi.ts';
import { eastPosterArt } from './leuvenPostersEast.ts';
import { westPosterArt } from './leuvenPostersWest.ts';
import type { Poster, StopPole } from '../../../shared/streetDetails.ts';

function print(width: number, height: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const page = document.createElement('canvas');
  page.width = width;
  page.height = height;
  const ctx = page.getContext('2d')!;
  draw(ctx);
  const map = new THREE.CanvasTexture(page);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

export function clinicPrint() {
  return print(768, 192, (c) => {
    c.fillStyle = '#171d20';
    c.fillRect(0, 0, 768, 192);
    c.fillStyle = '#ffcb21';
    c.fillRect(0, 0, 158, 192);
    c.fillStyle = '#191f22';
    c.font = 'bold 122px Arial';
    c.fillText('1', 42, 141);
    c.fillStyle = '#f9f8ed';
    c.font = 'bold 58px Arial';
    c.fillText('Gasthuisberg', 187, 79);
    c.fillStyle = '#ffca44';
    c.font = 'bold 47px Arial';
    c.fillText('11   Binnenringbus', 188, 151);
  });
}

export function stopPrint(stop: StopPole) {
  return print(384, 352, (c) => {
    c.fillStyle = '#ffc920';
    c.fillRect(0, 0, 384, 352);
    c.fillStyle = '#201e19';
    c.font = 'bold 33px Arial';
    c.fillText('De Lijn', 20, 45);
    c.font = '22px Arial';
    c.fillText(stop.id, 280, 43);
    c.fillRect(20, 61, 344, 3);
    const [city, ...name] = stop.name.split(' ');
    c.font = '25px Arial';
    c.fillText(city, 20, 104);
    c.font = 'bold 40px Arial';
    c.fillText(name.join(' ').replace(/ perron ([A-Z])$/, ' · $1'), 18, 156, 348);
    c.fillStyle = '#fff9e9';
    c.fillRect(0, 191, 384, 161);
    c.fillStyle = '#303d48';
    c.fillRect(18, 212, 63, 53);
    c.fillStyle = '#ffffff';
    c.font = 'bold 32px Arial';
    c.fillText(stop.line, 29, 249);
    c.fillStyle = '#222a32';
    c.font = 'bold 23px Arial';
    c.fillText(stop.destination, 94, 247, 274);
    c.fillStyle = '#b7b7aa';
    c.fillRect(18, 283, 348, 2);
    c.font = '18px Arial';
    c.fillStyle = '#454b45';
    c.fillText('DE LIJN', 20, 325);
  });
}

export function binPrint() {
  return print(96, 512, (c) => {
    c.fillStyle = '#161a1c';
    c.fillRect(0, 0, 96, 512);
    c.translate(62, 263);
    c.rotate(-Math.PI / 2);
    c.fillStyle = '#f0f1ee';
    c.font = 'bold 50px Arial';
    c.fillText('leuven', 0, 0);
    c.save();
    c.translate(191, -18);
    c.rotate(Math.PI / 4);
    for (const [x, y] of [
      [-15, -15],
      [2, -15],
      [-15, 2],
      [2, 2],
    ])
      c.fillRect(x, y, 13, 13);
    c.restore();
  });
}

const localPrints = {
  onan: { name: 'Onan', craft: 'Koffiebranderij', street: 'Parijsstraat 28', paper: '#f5bc64', ink: '#34241c' },
  spore: { name: 'Spore Nursery', craft: 'Planten en koffie', street: 'Koning Leopold I-straat 30', paper: '#dde9ba', ink: '#174d43' },
  raets: { name: 'Raets', craft: 'Chocolaterie', street: 'Leopold Vanderkelenstraat', paper: '#fae0dc', ink: '#642c41' },
};

function localPrint(shop: keyof typeof localPrints) {
  const { name, craft, street, paper, ink } = localPrints[shop];
  return print(512, 768, c => {
    c.fillStyle = paper;
    c.fillRect(0, 0, 512, 768);
    c.fillStyle = ink;
    c.font = 'bold 29px Arial';
    c.fillText(craft.toLocaleUpperCase('nl'), 32, 63);
    c.fillRect(32, 86, 448, 3);
    c.save();
    c.translate(256, 285);
    if (shop === 'onan') {
      // Coffee beans, each split by a curved cut in the ink.
      for (const [x, y, angle] of [[-72, -28, -.6], [69, 29, .45], [-52, 94, .96]]) {
        c.save();
        c.translate(x, y);
        c.rotate(angle);
        c.beginPath();
        c.ellipse(0, 0, 52, 81, 0, 0, 2 * Math.PI);
        c.fill();
        c.strokeStyle = paper;
        c.lineWidth = 8;
        c.beginPath();
        c.moveTo(0, -80);
        c.bezierCurveTo(-40, -20, 40, 20, 0, 80);
        c.stroke();
        c.restore();
      }
    } else if (shop === 'spore') {
      // A fern frond with paired, tapered pinnae.
      c.fillRect(-3, -120, 6, 264);
      for (let i = 0; i < 7; i++) {
        const y = 110 - i * 32, width = 145 - i * 17;
        for (const side of [-1, 1]) {
          c.beginPath();
          c.moveTo(0, y);
          c.quadraticCurveTo(side * width * .7, y + 6, side * width, y - 64);
          c.quadraticCurveTo(side * width * .3, y - 47, 0, y);
          c.fill();
        }
      }
    } else {
      // Pralines in fluted paper cups, seen from above.
      for (const x of [-95, 0, 95]) for (const y of [-74, 20, 114]) {
        c.save();
        c.translate(x, y);
        c.rotate(Math.PI / 4);
        c.fillRect(-32, -32, 64, 64);
        c.strokeStyle = paper;
        c.lineWidth = 3;
        for (const offset of [-14, 0, 14]) {
          c.beginPath();
          c.moveTo(-24, offset + 5);
          c.quadraticCurveTo(0, offset - 15, 24, offset + 5);
          c.stroke();
        }
        c.restore();
      }
    }
    c.restore();
    c.font = 'bold 96px Georgia, serif';
    c.fillText(name, 26, 555, 460);
    c.fillRect(32, 624, 448, 3);
    c.font = 'bold 30px Arial';
    c.fillText(street, 32, 683, 448);
    c.font = '25px Arial';
    c.fillText('3000 Leuven', 32, 728);
  });
}

const leuvenPosterArt = { ...eastPosterArt, ...westPosterArt };

export function businessPrint(shop: Poster) {
  if (shop === 'beausi') return print(512, 768, c => {
    c.fillStyle = '#133e34';
    c.fillRect(0, 0, 512, 768);
    c.strokeStyle = '#ceaa69';
    c.lineWidth = 3;
    c.beginPath();
    c.roundRect(22, 23, 468, 722, [205, 205, 4, 4]);
    c.stroke();
    // Two interlocking hammered bands under the arch of the shop window.
    for (const [x, y, angle] of [[225, 238, -.59], [287, 274, .52]]) {
      c.save();
      c.translate(x, y);
      c.rotate(angle);
      for (const [radius, color, width] of [[75, '#b08850', 15], [79, '#f2d794', 4], [69, '#edd3a9', 2]] as const) {
        c.strokeStyle = color;
        c.lineWidth = width;
        c.beginPath();
        c.ellipse(0, 0, radius, radius * .62, 0, 0, 2 * Math.PI);
        c.stroke();
      }
      c.restore();
    }
    c.save();
    c.translate(66, 388);
    beausiWordmark(c);
    c.restore();
    c.textAlign = 'center';
    c.fillStyle = '#f7e6be';
    c.font = '32px Georgia, serif';
    c.fillText('Juwelen op maat', 256, 556);
    c.font = '25px Arial';
    c.fillText('Mechelsestraat 19', 256, 662);
    c.font = '20px Arial';
    c.fillText('3000 Leuven', 256, 696);
  });
  if (shop === 'onan' || shop === 'spore' || shop === 'raets') return localPrint(shop);
  if (shop !== 'boekarest' && shop !== 'barboek') return print(512, 768, leuvenPosterArt[shop]);
  return print(512, 768, (c) => {
    const paper = '#fff1cc',
      ink = '#202e39';
    if (shop === 'boekarest') {
      c.fillStyle = '#b84029';
      c.fillRect(0, 0, 512, 768);
      c.fillStyle = paper;
      c.font = 'bold 27px Arial';
      c.fillText('ONAFHANKELIJKE BOEKHANDEL', 30, 55, 454);
      c.fillRect(30, 79, 452, 3);
      // A stack of sewn book spines, printed in three inks.
      for (let i = 0; i < 4; i++) {
        c.save();
        c.translate(48 + [22, 3, 29, 4][i], 333 - i * 58);
        c.rotate([0.02, -0.05, 0.045, -0.12][i]);
        c.fillStyle = i % 2 ? paper : ink;
        c.fillRect(0, 0, 355 - i * 16, 49);
        c.strokeStyle = i % 2 ? ink : paper;
        c.lineWidth = 3;
        for (const x of [18, 25, 318 - i * 16]) {
          c.beginPath();
          c.moveTo(x, 4);
          c.lineTo(x, 45);
          c.stroke();
        }
        c.restore();
      }
      c.fillStyle = paper;
      c.font = 'bold 97px Georgia, serif';
      c.fillText('Boekarest', 24, 509, 464);
      c.font = '30px Georgia, serif';
      c.fillText('Literatuur, kunst en poëzie', 32, 564, 451);
      c.fillRect(30, 635, 452, 3);
      c.font = 'bold 33px Arial';
      c.fillText('Ladeuzeplein 12', 30, 693);
      c.font = '25px Arial';
      c.fillText('3000 Leuven', 30, 734);
    } else {
      c.fillStyle = '#f6e8c8';
      c.fillRect(0, 0, 512, 768);
      c.fillStyle = '#214e67';
      c.fillRect(0, 0, 512, 425);
      // A porcelain cup on a saucer. Its steam forms the leaves of an open book.
      c.fillStyle = paper;
      c.beginPath();
      c.moveTo(109, 211);
      c.lineTo(355, 211);
      c.bezierCurveTo(348, 377, 119, 377, 109, 211);
      c.fill();
      c.lineWidth = 16;
      c.strokeStyle = paper;
      c.beginPath();
      c.ellipse(358, 248, 39, 31, -0.32, 0, 2 * Math.PI);
      c.stroke();
      c.fillRect(91, 353, 287, 8);
      c.strokeStyle = '#eb9d6c';
      c.lineWidth = 6;
      for (let i = 0; i < 3; i++) {
        c.beginPath();
        c.moveTo(116 + i * 12, 72 - i * 12);
        c.quadraticCurveTo(183, 73 - i * 12, 232, 150 - i * 12);
        c.quadraticCurveTo(282, 79 - i * 12, 348 - i * 12, 66 - i * 12);
        c.stroke();
      }
      c.fillStyle = ink;
      c.font = 'italic bold 109px Georgia, serif';
      c.fillText('Barbóék', 27, 542, 456);
      c.font = '33px Georgia, serif';
      c.fillText('Boeken en koffie', 34, 595);
      c.fillRect(33, 632, 446, 3);
      c.font = 'bold 32px Arial';
      c.fillText('Schrijnmakersstraat 17', 32, 693, 450);
      c.font = '25px Arial';
      c.fillText('3000 Leuven', 33, 735);
    }
  });
}

export const streetPoster = businessPrint;

export function campusPrint() {
  const green = '#006757',
    paper = '#f6f7ed',
    blue = '#164e8a',
    red = '#b42730';
  return print(1024, 944, (c) => {
    campusSigns.forEach(({ name }, i) => {
      c.save();
      c.translate((i % 2) * 512, Math.floor(i / 2) * 472);
      const ink = (text: string, x: number, y: number, size: number, width: number, color = paper) => {
        c.fillStyle = color;
        c.font = 'bold ' + size + 'px Arial';
        c.fillText(text, x, y, width);
      };
      c.fillStyle = green;
      c.fillRect(0, 0, 512, 472);
      ink('UZ LEUVEN', 24, 55, 43, 265);
      ink('Gasthuisberg', 290, 53, 30, 198);
      c.fillStyle = paper;
      c.fillRect(0, 80, 512, 381);
      const ring = name === 'Ring Zuid',
        emergency = name === 'Spoed';
      c.fillStyle = emergency ? red : ring ? green : blue;
      c.fillRect(16, 99, 480, 171);
      if (emergency) {
        c.fillStyle = paper;
        c.fillRect(61, 131, 39, 107);
        c.fillRect(27, 165, 107, 39);
      } else if (!ring) ink('P', 38, 239, 151, 110);
      ink(name, ring ? 39 : 158, 227, 120, ring ? 432 : 320);
      ink(
        ring ? 'P  Oost    •    P  West' : emergency ? 'Kiss & Ride' : 'Toegang ' + name,
        27,
        351,
        65,
        461,
        ring ? blue : green,
      );
      c.fillStyle = emergency ? green : ring ? red : blue;
      c.fillRect(16, 376, 480, 71);
      ink(ring ? 'Spoed' : emergency ? 'Ring Zuid' : 'Fietsenparking', 35, 428, 49, 441);
      c.restore();
    });
  });
}
