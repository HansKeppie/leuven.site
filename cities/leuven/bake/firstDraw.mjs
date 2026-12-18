// Record only submissions and driver calls. A readback or a sync here
// would change precisely the first-frame costs being compared.
export async function watchFirstDraw(page, name, sharedMaterial) {
  await page.evaluate((target) => {
    const [name, sharedMaterial] = target;
    const e = window.lb.e,
      r = e.r,
      gl = r.getContext();
    const run = e.streetFrame,
      draw = e.post.render,
      direct = r.renderBufferDirect;
    const trace = (window.trace = []);
    let f;
    let mesh, drawing;
    window.disposed = 0;
    e.post.render = function (scene) {
      if (!mesh) {
        mesh = scene.getObjectByName(name);
        if (mesh && !sharedMaterial) {
          const g = mesh.geometry;
          window.indexSize = g.index.array.byteLength;
          window.buffers = new Set([g.index, ...Object.values(g.attributes)].map((a) => (a.data ?? a).array.buffer));
          g.addEventListener('dispose', () => window.disposed++);
        }
      }
      if (f) {
        f.visible = !!mesh?.visible;
        f.rain = window.lb.U.uShower.value;
      }
      return draw.apply(this, arguments);
    };
    // Observe WebGL submissions without introducing a readback or a driver sync.
    for (const key of ['compileShader', 'linkProgram', 'getUniformLocation', 'bufferData']) {
      const original = gl[key];
      gl[key] = function () {
        if (f) {
          if (key === 'bufferData') {
            const data = arguments[1];
            if (window.buffers?.has(data?.buffer)) {
              if (arguments[0] === gl.ELEMENT_ARRAY_BUFFER) f.indices += data.byteLength;
              else f.bytes += data.byteLength;
            }
          } else {
            f[key]++;
            if (key === 'linkProgram') {
              let parent = drawing;
              const names = [];
              for (; parent && names.length < 5; parent = parent.parent) if (parent.name) names.push(parent.name);
              f.programs.push(names.join(' in ') || drawing?.material?.type || 'preparation');
            }
          }
        }
        return original.apply(this, arguments);
      };
    }
    r.renderBufferDirect = function (camera, scene, geometry, material, obj) {
      if (!f) return direct.apply(this, arguments);
      drawing = obj;
      // A crowd can share the same program across many separate
      // instances, including coats that appear just before the hood.
      const match = sharedMaterial
        ? !material.isMeshDepthMaterial && (obj.name === name || material.name === sharedMaterial)
        : obj === mesh;
      if (!match) {
        const result = direct.apply(this, arguments);
        drawing = undefined;
        return result;
      }
      const start = performance.now(),
        shaders = f.compileShader,
        links = f.linkProgram,
        uniforms = f.getUniformLocation;
      const result = direct.apply(this, arguments);
      drawing = undefined;
      f.shaders += f.compileShader - shaders;
      f.links += f.linkProgram - links;
      f.uniforms += f.getUniformLocation - uniforms;
      f.submit += performance.now() - start;
      if (sharedMaterial && obj.name === name) f.hoods = (f.hoods ?? 0) + 1;
      f.draws++;
      return result;
    };
    e.streetFrame = function () {
      f = {
        start: performance.now(),
        tick: document.timeline.currentTime,
        bytes: 0,
        indices: 0,
        compileShader: 0,
        linkProgram: 0,
        links: 0,
        programs: [],
        getUniformLocation: 0,
        shaders: 0,
        uniforms: 0,
        draws: 0,
        submit: 0,
      };
      run.apply(this, arguments);
      f.work = performance.now() - f.start;
      trace.push(f);
      f = undefined;
    };
  }, [name, sharedMaterial]);
}
