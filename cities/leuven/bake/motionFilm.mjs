import { writeFile } from 'node:fs/promises';

// Record four views on successive game frames without slowing or stepping physics.
// Only replace the camera passed to the final draw, after all simulation updates.
export async function film(page, options = {}) {
  await page.evaluate(({ distance = 3.25, height = 0.84, rise = 0.2, fov = 40 }) => {
    const { post, canvas } = window.lb.e,
      draw = post.render;
    const sheet = document.createElement('canvas');
    const w = (sheet.width = 720),
      h = (sheet.height = 2 * Math.round((w * innerHeight) / innerWidth / 2));
    const ctx = sheet.getContext('2d', { alpha: false });
    const stream = sheet.captureStream(0),
      recorder = new MediaRecorder(stream, { mimeType: 'video/webm', videoBitsPerSecond: 3000000 });
    const parts = [];
    recorder.ondataavailable = (e) => parts.push(e.data);
    const view = (window.film = { distance, height, rise, fov, index: 0 });
    recorder.start();
    post.render = function (scene, cam, ...args) {
      const subject = view.subject?.(scene);
      if (!subject?.visible) return draw.call(this, scene, cam, ...args);
      const side = view.index % 4,
        angle = (side * Math.PI) / 2,
        copy = cam.clone();
      const p = (x, y, z) => subject.localToWorld(cam.position.clone().set(x, y, z));
      copy.position.copy(p(Math.sin(angle) * view.distance, view.height + view.rise, Math.cos(angle) * view.distance));
      copy.lookAt(p(0, view.height, 0));
      copy.fov = view.fov;
      // For a counter or a stall, clip foreground scenery at the test camera.
      // Keep the entire figure, including the feet and the backpack, in frame.
      if (view.clearance) copy.near = Math.max(cam.near, view.distance - view.clearance);
      copy.updateProjectionMatrix();
      copy.updateMatrixWorld(true);
      const result = draw.call(this, scene, copy, ...args);
      ctx.drawImage(canvas, ((side % 2) * w) / 2, (Math.floor(side / 2) * h) / 2, w / 2, h / 2);
      if (side === 3) stream.getVideoTracks()[0].requestFrame();
      view.index++;
      return result;
    };
    view.stop = async () => {
      post.render = draw;
      const done = new Promise((resolve) => (recorder.onstop = resolve));
      recorder.stop();
      await done;
      stream.getTracks().forEach((track) => track.stop());
      const file = new Blob(parts, { type: recorder.mimeType }),
        reader = new FileReader();
      const read = new Promise((resolve) => (reader.onload = () => resolve(reader.result)));
      reader.readAsDataURL(file);
      return read;
    };
  }, options);
  return async (path) => {
    const data = await page.evaluate(() => window.film.stop());
    await writeFile(path, Buffer.from(data.split(',')[1], 'base64'));
  };
}
