import { Matrix4, Vector4, type Object3D } from 'three';

export const cabinUniforms = {
  cabinFromWorld: { value: new Matrix4() },
  cabinBounds: { value: new Vector4(0, 0, 0, 0) },
};

export function coverCabin(car?: { body: Object3D; slot: number }) {
  const box = cabinUniforms.cabinBounds.value;
  if (!car) {
    box.w = 0;
    return;
  }
  // The floor follows the sprung body. The chassis alone leaves a strip
  // exposed on a grade and lets ripples slide across the passenger seat.
  car.body.updateWorldMatrix(true, false);
  cabinUniforms.cabinFromWorld.value.copy(car.body.matrixWorld).invert();
  // Back panel, windscreen base, half width and headlining in body metres.
  if (car.slot === 3) box.set(-0.37, 1.77, 0.92, 2.04);
  else box.set(-1.6, 1.29, 0.86, 1.67);
}

// Used by falling streaks and by the puddle pass. Beads on the outside
// of the door and tyre spray still use the fixed overhead shelter test.
export const cabinRain = /* glsl */ `
  uniform mat4 cabinFromWorld;
  uniform vec4 cabinBounds;
  bool inCabin(vec3 world){
    if(cabinBounds.w<=0.) return false;
    vec3 local=(cabinFromWorld*vec4(world,1.)).xyz;
    float screen=cabinBounds.y-.6*max(0.,local.y-.91);
    return local.x>cabinBounds.x && local.x<screen && abs(local.z)<cabinBounds.z
        && local.y>.11 && local.y<cabinBounds.w;
  }
`;
