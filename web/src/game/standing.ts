import { gazeFor } from './crowd.ts';
import { MathUtils, Object3D, Quaternion, Vector3 } from 'three';

// Initialise while the figure is upright in metres, before attaching it to
// the street. That keeps the changes relative to the person's own axes.
export function standingMotion(figure: Object3D, seed: number) {
  const joint = (name: string) => figure.getObjectByName(name)!;
  const pelvis = joint('pelvis'),
    waist = joint('waist'),
    torso = joint('torso'),
    neck = joint('neck');
  const legs = [joint('legupL'), joint('legupR')];
  const saved = [pelvis, waist, torso, neck, ...legs, joint('ikhandL'), joint('ikhandR')].map((bone) => ({
    bone,
    position: new Vector3(),
    rotation: new Quaternion(),
  }));
  function direction(bone: Object3D, x: number, y: number, z: number) {
    const inverse = bone.parent!.matrixWorld.clone().invert();
    return new Vector3(x, y, z).applyMatrix4(inverse).sub(new Vector3().applyMatrix4(inverse));
  }
  const lateral = direction(pelvis, 1, 0, 0),
    shift = direction(waist, 1, 0, 0),
    rise = direction(torso, 0, 1, 0);
  const twist = direction(waist, 0, 1, 0).normalize(),
    yaw = direction(neck, 0, 1, 0).normalize(),
    pitch = direction(neck, 1, 0, 0).normalize();
  const length = joint('legupL').getWorldPosition(new Vector3()).y - joint('ikfootL').getWorldPosition(new Vector3()).y;
  const roll = legs.map((leg) => direction(leg, 0, 0, 1).normalize());
  const turn = new Quaternion();
  const random = (n: number) => MathUtils.euclideanModulo(Math.sin(seed * 17.331 + n * 93.171) * 8291.179, 1);
  // Pause for a different length of time between glances. A look moves
  // more quickly than a change of support from one leg to the other.
  function cue(channel: number, hold: number, duration: number) {
    let source = 0,
      target = random(channel) * 2 - 1,
      index = 0,
      time = duration + hold * random(channel + 0.2);
    return (dt: number) => {
      time += dt;
      if (time >= duration + hold) {
        time = 0;
        source = target;
        index++;
        target = random(channel + index * 7) * 2 - 1;
        hold = (channel === 1 ? 2.8 : 1.2) * (1 + random(channel + index * 7 + 0.1));
      }
      return MathUtils.lerp(source, target, MathUtils.smoothstep(time, 0, duration));
    };
  }
  const balance = cue(1, 4, 1.15),
    look = cue(2, 2, 0.56),
    tilt = cue(3, 2.4, 0.74);
  let time = random(0.7) * 24,
    applied = false;
  const glance = gazeFor(seed);
  const rate = 0.88 + 0.24 * random(0.3);
  return {
    rate,
    restore() {
      if (!applied) return;
      for (const { bone, position, rotation } of saved) {
        bone.position.copy(position);
        bone.quaternion.copy(rotation);
      }
      applied = false;
    },
    apply(dt: number, weight: number, walk = 0, towards?: number, nod = 0) {
      if (!weight && !walk) return;
      for (const { bone, position, rotation } of saved) {
        position.copy(bone.position);
        rotation.copy(bone.quaternion);
      }
      applied = true;
      time += dt * rate;
      if (towards !== undefined) {
        neck.quaternion.premultiply(turn.setFromAxisAngle(yaw, towards * 0.84));
        if (nod) neck.quaternion.premultiply(turn.setFromAxisAngle(pitch, nod));
        waist.quaternion.premultiply(turn.setFromAxisAngle(twist, towards * 0.16));
      } else if (walk) {
        const look = walk * (0.78 + 0.22 * Math.sin(time * 1.6));
        neck.quaternion.premultiply(turn.setFromAxisAngle(yaw, glance.turn * look));
        neck.quaternion.premultiply(turn.setFromAxisAngle(pitch, glance.tilt * look));
      }
      if (!weight) return;
      const breath = Math.sin(time * 1.52 + 0.19 * Math.sin(0.63 * time));
      const lean = balance(dt) * weight,
        gaze = towards === undefined ? look(dt) * weight : 0;
      const dx = 0.031 * lean;
      pelvis.position.addScaledVector(lateral, dx);
      waist.position.addScaledVector(shift, dx);
      // Counter the hip offset over the length of this person’s legs.
      legs.forEach((leg, i) => leg.quaternion.premultiply(turn.setFromAxisAngle(roll[i], -dx / length)));
      torso.position.addScaledVector(rise, 0.0045 * breath * weight);
      waist.quaternion.premultiply(turn.setFromAxisAngle(twist, 0.034 * lean + 0.033 * gaze));
      neck.quaternion.premultiply(turn.setFromAxisAngle(yaw, 0.28 * gaze));
      neck.quaternion.premultiply(turn.setFromAxisAngle(pitch, (0.042 + 0.071 * tilt(dt) + 0.008 * breath) * weight));
    },
  };
}
