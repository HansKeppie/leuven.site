type Context = CanvasRenderingContext2D;

function paper(c: Context, color: string) {
  c.fillStyle = color;
  c.fillRect(0, 0, 512, 768);
}

function line(c: Context, words: string, x: number, y: number, font: string, color: string, width = 448) {
  c.font = font;
  c.fillStyle = color;
  c.fillText(words, x, y, width);
}

function shape(c: Context, color: string, path: string) {
  c.fillStyle = color;
  c.fill(new Path2D(path));
}

function beslotenland(c: Context) {
  const ink = '#17203b', paperTone = '#fff3d4';
  paper(c, paperTone);
  line(c, 'STRIPSPECIAALZAAK', 31, 57, 'bold 28px monospace', ink);
  c.fillStyle = ink;
  c.fillRect(30, 82, 452, 332);
  c.fillStyle = '#4599cc';
  c.fillRect(39, 91, 434, 314);
  // A page turning into a mountain range inside a comic panel.
  shape(c, '#f4c252', 'M39 312 L126 205 L180 266 L250 153 L329 271 L375 213 L473 325 V405 H39Z');
  shape(c, ink, 'M39 354 Q138 311 243 352 Q289 283 418 260 L441 334 Q334 345 246 388 Q149 346 39 382Z');
  shape(c, paperTone, 'M56 344 Q160 299 240 344 L243 371 Q154 330 56 359Z M251 343 Q302 284 405 265 L416 310 Q324 324 252 369Z');
  shape(c, paperTone, 'M81 125 Q107 98 151 114 Q183 124 163 154 Q147 175 114 170 L84 189 L93 161 Q65 152 81 125Z');
  line(c, '…', 100, 152, 'bold 36px Georgia', ink);
  line(c, 'Het Besloten', 28, 520, 'bold 90px Georgia', ink);
  line(c, 'Land', 25, 641, 'bold 154px Georgia', ink);
  line(c, 'PARIJSSTRAAT 16', 31, 722, 'bold 32px monospace', ink);
}

function roodhuys(c: Context) {
  const cream = '#fff0d6', red = '#9b302f';
  paper(c, cream);
  line(c, 'KERAMIEK', 41, 63, 'bold 33px Arial', red);
  c.fillStyle = red;
  c.fillRect(41, 84, 430, 3);
  shape(c, '#eab283', 'M56 446 Q228 422 454 449 Q414 470 225 469 Q95 470 56 446Z');
  shape(c, red, 'M182 140 Q250 154 330 136 L314 190 C299 246 423 249 405 348 Q393 417 316 452 H189 Q90 396 106 321 C119 258 201 239 197 193Z');
  shape(c, '#462e32', 'M182 140 Q238 119 330 136 Q268 159 182 140Z');
  const vessel = new Path2D('M126 320 C185 289 286 346 377 303 M123 350 C208 316 287 377 384 332 M136 381 C220 341 289 408 372 363');
  c.strokeStyle = '#e8a389';
  c.lineWidth = 9;
  c.stroke(vessel);
  line(c, '’t Rood', 37, 549, 'italic 95px Georgia', red);
  line(c, 'Huys', 37, 649, 'italic 119px Georgia', red);
  line(c, 'Parijsstraat 62', 40, 725, '34px Georgia', '#462e32');
}

function metafoor(c: Context) {
  const yellow = '#f6d57f', night = '#182d32';
  paper(c, night);
  line(c, 'CAFÉ', 35, 75, 'bold 38px Georgia', yellow);
  line(c, 'De Metafoor', 31, 170, 'bold 83px Georgia', '#ffedca');
  c.fillStyle = '#d16345';
  c.beginPath();
  c.arc(276, 410, 159, 0, Math.PI * 2);
  c.fill();
  // Two overlapping goblets cut out against the copper sun.
  for (const [x, y, angle] of [[115, 313, -.18], [273, 247, .18]]) {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    shape(c, '#fff0ce', 'M0 0 H102 L92 96 Q83 131 55 134 V187 L90 199 V206 H11 V199 L46 187 V134 Q17 126 11 96Z');
    shape(c, '#b36b34', 'M13 46 Q34 36 57 45 Q74 51 90 43 L82 91 Q68 130 45 122 Q22 115 19 90Z');
    c.restore();
  }
  c.fillStyle = yellow;
  c.fillRect(35, 630, 442, 3);
  line(c, 'Parijsstraat 34', 34, 716, 'italic 49px Georgia', yellow);
}

function mleuven(c: Context) {
  const black = '#191922', lemon = '#edf36a', lilac = '#baa8ff';
  paper(c, lemon);
  line(c, 'MUSEUM', 31, 65, 'bold 37px Arial', black);
  // Three folded planes: a sculptural study in positive and negative space.
  shape(c, black, 'M31 143 L237 94 L237 344 L31 412Z');
  shape(c, lilac, 'M237 94 L347 193 L347 439 L237 344Z');
  shape(c, black, 'M347 193 L480 134 L480 383 L347 439Z');
  for (let i = 0; i < 7; i++) {
    const y = 132 + i * 27;
    shape(c, lemon, 'M65 ' + (y + 22) + ' L204 ' + (y - 12) + ' v5 L65 ' + (y + 27) + 'Z');
  }
  line(c, 'M Leuven', 26, 594, 'bold 118px Arial', black);
  c.fillStyle = black;
  c.fillRect(31, 631, 450, 6);
  line(c, 'Leopold Vanderkelenstraat 28', 31, 716, 'bold 29px Arial', black);
}

function schouwburg(c: Context) {
  const midnight = '#232044', velvet = '#c43d4d', gold = '#ffdb91';
  paper(c, midnight);
  line(c, '30CC', 33, 75, 'bold 55px Georgia', gold);
  const slit = new Path2D('M39 119 H473 V484 H39Z');
  c.save();
  c.clip(slit);
  shape(c, gold, 'M314 119 H333 L369 484 H116Z');
  shape(c, velvet, 'M39 119 H262 Q219 244 112 326 Q130 372 165 484 H39Z M473 119 H289 Q328 244 399 312 Q381 366 367 484 H473Z');
  c.strokeStyle = '#802e46';
  c.lineWidth = 8;
  c.stroke(new Path2D('M99 118 Q110 236 77 310 M155 118 Q151 238 92 317 M213 118 Q192 248 105 319 M354 118 Q358 238 415 302 M409 118 Q401 223 431 303'));
  c.restore();
  c.strokeStyle = gold;
  c.lineWidth = 3;
  c.stroke(slit);
  line(c, 'Schouwburg', 28, 603, 'bold 94px Georgia', '#fff0d8');
  line(c, 'Bondgenotenlaan 21', 33, 713, '35px Georgia', gold);
}

export const westPosterArt = { beslotenland, roodhuys, metafoor, mleuven, schouwburg };
