// Read the actual tyre, motor or freewheel levels and sample both audio channels.
export async function streetMeters(browser, origin, errors, drop, bikes = false) {
  const p = await browser.newPage({ viewport: { width: 960, height: 680 } });
  p.on('pageerror', (e) => errors.push(e.message));
  await p.addInitScript((bikes) => {
    localStorage.setItem('leuven.multiplayer', 'off');
    localStorage.setItem('lb.quality', '"medium"');
    sessionStorage.setItem('lb.force', '1');
    localStorage.setItem('leuven.street.audio.v1', JSON.stringify({ effects: 0, ambience: 0.45 }));
    const t = (window.road = { tracks: [] });
    const nodes = new WeakMap(),
      feed = new WeakMap();
    const connect = AudioNode.prototype.connect,
      start = AudioBufferSourceNode.prototype.start;
    AudioNode.prototype.connect = function (node, ...args) {
      nodes.set(this, node);
      feed.set(node, this);
      return connect.call(this, node, ...args);
    };
    AudioBufferSourceNode.prototype.start = function (...args) {
      const tyre = nodes.get(nodes.get(this)),
        filter = nodes.get(tyre),
        pan = nodes.get(filter);
      const motor = feed.get(feed.get(filter));
      const matched = bikes ? motor instanceof AudioBufferSourceNode && motor.loop : motor instanceof OscillatorNode;
      if (this.loop && pan instanceof PannerNode && matched) {
        const ctx = this.context,
          split = ctx.createChannelSplitter(2);
        connect.call(pan, split);
        const meters = [0, 1].map((side) => {
          const meter = ctx.createAnalyser();
          meter.fftSize = 1024;
          split.connect(meter, side);
          return meter;
        });
        const data = new Float32Array(1024);
        const level = (m) => {
          m.getFloatTimeDomainData(data);
          return Math.sqrt(data.reduce((s, n) => s + n * n, 0) / data.length);
        };

        const rows = [];
        t.tracks.push(rows);
        const timer = setInterval(() => {
          const x = pan.positionX.value,
            z = pan.positionZ.value;
          const car = t.scene?.children
            .filter(
              (c) => c.visible && (bikes ? c.name === 'cycling' : c.name === 'driving' || c.name.startsWith('Bus ')),
            )
            .map((c) => ({
              id: c.id,
              name: c.name,
              crank: bikes ? c.getObjectByName('Cranks')?.rotation.z : undefined,
              wheel: bikes ? c.getObjectByName('Rear wheel')?.rotation.z : undefined,
              support: bikes ? c.getObjectByName('Shoe 1')?.rotation.z : undefined,
              d: Math.hypot(c.position.x - x, c.position.z - z),
            }))
            .sort((a, b) => a.d - b.d)[0];
          rows.push({
            time: ctx.currentTime,
            x,
            z,
            tyre: tyre.gain.value,
            cutoff: filter.frequency.value,
            ...(bikes
              ? { tick: nodes.get(motor).gain.value, rate: motor.playbackRate.value }
              : { motor: nodes.get(motor).gain.value, hz: motor.frequency.value }),
            ...car,
            left: level(meters[0]),
            right: level(meters[1]),
          });
        }, 65);
        this.addEventListener('ended', () => {
          clearInterval(timer);
          split.disconnect();
        });
      }
      return start.apply(this, args);
    };
  }, bikes);
  await p.goto(origin + '/?roam=' + drop, { waitUntil: 'domcontentloaded' });
  await p.waitForSelector('.street-head span:text("Free roam")');
  await p.keyboard.press('h');
  await p.evaluate(() => {
    const { post } = window.lb.e,
      draw = post.render;
    post.render = function (scene, ...args) {
      window.road.scene = scene;
      return draw.call(this, scene, ...args);
    };
  });
  return p;
}
