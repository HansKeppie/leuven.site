const seals = [
  ['★', 'Star'],
  ['◆', 'Diamond'],
  ['▲', 'Triangle'],
  ['●', 'Circle'],
] as const;

export function parcel(ticket: number) {
  const [symbol, shape] = seals[ticket % seals.length];
  const number = String((ticket % 100) + 1).padStart(2, '0');
  return { ticket, number, symbol, shape };
}

// Ticket numbers run around the roll. Compare the original index on handoff
// so a stale button from an earlier pair can never deliver a later parcel.
export class BagelPickup {
  readonly parcels: ReturnType<typeof parcel>[];
  private readonly first: number;
  wrong = false;
  constructor(last: number) {
    this.parcels = [parcel(last - 1), parcel(last)];
    this.first = last % 4 === 1 ? last : last - 1;
  }
  get claim() {
    return this.parcels.length === 2 ? this.parcels.find((p) => p.ticket === this.first) : this.parcels[0];
  }
  give(ticket: number) {
    const index = this.parcels.findIndex((p) => p.ticket === ticket);
    if (index === -1) return;
    this.wrong = this.claim?.ticket !== ticket;
    if (!this.wrong) this.parcels.splice(index, 1);
  }
}

// Draw ink on the seal after copying the close-up. Its centre sits 48 mm
// above the point the camera aims at. Match the tilt of the paper as well
// as its size, even if the portrait canvas was cropped from a wide view.
export function stampBagel(
  canvas: HTMLCanvasElement,
  ticket: number,
  pitch: number,
  range: number,
  halfHeight: number,
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const { symbol, number } = parcel(ticket);
  const height = 0.048;
  const depth = range - height * Math.sin(pitch);
  const pixels = canvas.height / (2 * halfHeight * depth);
  ctx.save();
  ctx.translate(canvas.width / 2, canvas.height / 2 - height * Math.cos(pitch) * pixels);
  ctx.scale(pixels / 1000, ((pixels / 1000) * (range * Math.sin(pitch) - height)) / depth);
  ctx.fillStyle = '#243338';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 22px system-ui';
  ctx.fillText(symbol, 0, -13);
  ctx.font = '900 27px system-ui';
  ctx.fillText(number, 0, 10, 37);
  ctx.restore();
}
