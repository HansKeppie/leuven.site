// Print four issues of eight original little series. The same sheet is
// cut up for the window, the racks, the wall posters and the display tables.
import { chromium } from 'playwright';
import { writeFile } from 'node:fs/promises';

const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
try {
  const page = await browser.newPage();
  const url = await page.evaluate(() => {
    const sheet = document.createElement('canvas');
    sheet.width = 1024;
    sheet.height = 704;
    const c = sheet.getContext('2d');
    const titles = ['SPOOR 7', 'ORBIET', 'DE DIJLE', 'ZIGZAG', 'BOVEN', 'DE BAAI', 'RIET', 'NACHTBUS'];
    const tones = [
      ['#f69a50', '#a12d3a', '#272438'],
      ['#30507e', '#e48266', '#161530'],
      ['#7ecaca', '#24718b', '#153243'],
      ['#c5b4df', '#703748', '#211b2b'],
      ['#ed6670', '#733967', '#272643'],
      ['#ffd67d', '#df532f', '#3b2338'],
      ['#b2d489', '#3a775e', '#152b32'],
      ['#6397bd', '#475283', '#1d1b3d'],
    ];
    const cream = '#fff1c6';
    const disk = (x, y, r, color) => {
      c.fillStyle = color;
      c.beginPath();
      c.arc(x, y, r, 0, Math.PI * 2);
      c.fill();
    };
    const fill = (path, color) => {
      c.fillStyle = color;
      c.fill(new Path2D(path));
    };
    for (let row = 0; row < 4; row++)
      for (let col = 0; col < 8; col++) {
        const [sky, mid, ink] = tones[(col + row * 3) % 8];
        c.save();
        c.translate(col * 128, row * 176);
        c.beginPath();
        c.rect(0, 0, 128, 176);
        c.clip();
        const wash = c.createLinearGradient(0, 24, 0, 140);
        wash.addColorStop(0, sky);
        wash.addColorStop(1, cream);
        c.fillStyle = wash;
        c.fillRect(0, 0, 128, 176);
        for (let y = 39; y < 146; y += 4) for (let x = y % 8; x < 128; x += 4) disk(x, y, y / 146, ink + '51');
        disk(94 - 18 * row, 80 + row * 6, 32, cream);
        fill('M-3 105L22 74L28 87L53 64L61 83L70 78L79 95L99 70L130 96V182H-3Z', mid);
        fill('M-3 94L38 123L69 113L130 84V183H-3Z', ink);
        c.save();
        if (row % 2) {
          c.translate(128, 0);
          c.scale(-1, 1);
        }
        if (col === 0 || col === 7) {
          for (let i = 0; i < 10; i++) {
            const y = 61 + ((i * 43 + row * 7) % 38);
            c.fillStyle = ink;
            c.fillRect(13 * i, y, 13, 61);
            for (let j = 0; j < 5; j++) disk(13 * i + 6, y + 5 + j * 7, 1.5, cream);
          }
          fill('M8 121L94 78L115 83L119 117L84 137L9 137Z', sky);
          fill('M6 121L83 88V113L6 131ZM92 86L111 89V104L92 109Z', ink);
          disk(94, 117, 4, cream);
          disk(112, 111, 3, cream);
        } else if (col === 1 || col === 4) {
          c.translate(9 * row, 0);
          if (col === 4) {
            fill('M41 109C-58 17 130 23 55 109Z', ink);
            fill('M42 102C-4 30 88 30 52 102Z', mid);
            fill('M46 102Q31 14 51 102Z', cream);
            c.fillStyle = ink;
            c.fillRect(42, 112, 13, 9);
          } else {
            fill('M8 139L87 50L55 120L40 106Z', ink);
            fill('M42 99Q59 49 98 43Q97 75 55 105Z', cream);
            disk(76, 67, 10, ink);
            disk(77, 66, 6, mid);
            fill('M44 106L4 149L53 111Z', mid);
          }
        } else if (col === 2 || col === 5) {
          fill('M-4 108Q65 139 133 97V173H-4Z', sky);
          for (let y = 118; y < 170; y += 5) {
            c.fillStyle = y % 2 ? mid : cream;
            c.fillRect((y * 23) % 95, y, 30, 2);
          }
          fill('M37 125H92L78 135H49ZM58 122V59L60 57L62 122Z', ink);
          fill('M54 68L28 116L54 113ZM63 60Q98 88 91 114L65 109Z', cream);
        } else {
          for (let i = 0; i < 7; i++) {
            c.save();
            c.translate(20 + i * 15, 54 + ((i * 19 + row * 7) % 46));
            c.rotate(((i % 3) - 1) * 0.52);
            c.scale(i === 2 ? 1.5 : 0.6, i === 2 ? 1.5 : 0.6);
            fill('M-18 -9Q-4 -9 0 -3Q7 -14 22 -13L5 0L2 11L-3 1Z', ink);
            c.restore();
          }
          fill('M2 142L16 76L14 124L29 98L27 135L53 105L30 154Z', ink);
        }
        c.restore();
        c.fillStyle = ink;
        c.fillRect(0, 0, 128, 35);
        c.fillRect(0, 150, 128, 26);
        c.fillStyle = cream;
        c.textAlign = 'center';
        c.font = '900 italic 23px Arial';
        c.fillText(titles[col], 64, 28, 109);
        c.font = 'bold 9px Arial';
        c.fillText('L E U V E N    /    0' + (row + 1), 64, 164);
        c.strokeStyle = cream;
        c.lineWidth = 1.5;
        c.strokeRect(5, 5, 118, 166);
        c.restore();
      }
    return sheet.toDataURL('image/png');
  });
  await writeFile('cities/leuven/static/game/materials/stripboeken.png', Buffer.from(url.split(',')[1], 'base64'));
} finally {
  await browser.close();
}
