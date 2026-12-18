import {
  PerspectiveCamera,
  Scene,
  type Mesh,
  type ShaderMaterial,
  type WebGLRenderer,
  type WebGLRenderTarget,
} from 'three';
import { expect, it } from 'vitest';
import { Post } from '../../../web/src/engine/post.ts';

function pipeline() {
  let target: WebGLRenderTarget | null = null;
  const passes: { material: ShaderMaterial; target: WebGLRenderTarget | null }[] = [];
  const renderer = {
    setRenderTarget(to: WebGLRenderTarget | null) {
      target = to;
    },
    clear() {},
    render(scene: Scene) {
      const quad = scene.children[0] as Mesh | undefined;
      if (quad) passes.push({ material: quad.material as ShaderMaterial, target });
    },
  };
  const post = new Post(renderer as unknown as WebGLRenderer);
  post.aoOn = false;
  const camera = new PerspectiveCamera(65, 1, 0.1, 1500);
  function frame(contactAO: boolean, mistGain?: number) {
    passes.length = 0;
    post.render(new Scene(), camera, { contactAO, mistGain, night: 0, soft: 0, dist: 5, time: 0, expo: 1, flash: 0 });
    return passes;
  }
  return { post, frame };
}

it('steps between AO texel centres at odd and even resolutions, reusing the matching depth surface', () => {
  const { post, frame } = pipeline();
  for (const [w, h] of [
    [320, 680],
    [721, 405],
    [1119, 710],
  ]) {
    post.size(w, h, w, h);
    const [ambient, blur] = frame(true);
    expect(ambient.material.uniforms.contact.value).toBe(1);
    expect(ambient.material.uniforms.px.value.toArray()).toEqual([1 / w, 1 / h]);
    expect(blur.material.uniforms.d.value).toBe(post.rt.depthTexture);
    expect(blur.material.uniforms.t.value).toBe(ambient.target!.texture);
    expect(blur.material.uniforms.px.value.toArray()).toEqual([1 / Math.floor(w / 2), 1 / Math.floor(h / 2)]);
    expect(blur.target!.width).toBe(ambient.target!.width);
    expect(blur.target!.height).toBe(ambient.target!.height);
  }
});
it('does not apply the previous contact pass when occlusion is turned off', () => {
  const { post, frame } = pipeline();
  post.size(320, 680, 320, 680);
  const on = frame(true);
  const count = on.length;
  const grade = on.find((p) => p.material.uniforms.aoK)!.material;
  expect(grade.uniforms.aoK.value).toBeGreaterThan(0);
  expect(frame(false)).toHaveLength(count - 2);
  expect(grade.uniforms.aoK.value).toBe(0);
  post.aoOn = true;
  const map = frame(false);
  expect(map[0].material.uniforms.contact.value).toBe(0);
  expect(grade.uniforms.aoK.value).toBe(1);
});

it('fades shafts inside the doorway independently of wet reflections without another draw', () => {
  const { post, frame } = pipeline();
  post.size(721, 405, 721, 405);
  const count = frame(true).length;
  for (const [gain, expected] of [[0, 0], [0.42, 0.42], [undefined, 1]]) {
    const passes = frame(true, gain);
    const grade = passes.find((p) => p.material.uniforms.mistGain)!.material;
    expect(grade.uniforms.mistGain.value).toBe(expected);
    expect(grade.uniforms.reflections.value).toBe(1);
    expect(passes).toHaveLength(count);
  }
  post.reflOn = false;
  const grade = frame(true).find((p) => p.material.uniforms.mistGain)!.material;
  expect(grade.uniforms.mistGain.value).toBe(0);
});
