/** Project measured shop endpoints into the city and face the displays towards the street. */
export function street(plan: { x: number; z: number; yaw: number }) {
  const c = Math.cos(plan.yaw),
    s = Math.sin(plan.yaw);
  // Along the building line, then out into the street.
  function point(u: number, d = 0) {
    return { x: plan.x + c * u + s * d, z: plan.z - s * u + c * d };
  }
  function display(name: string | number, trade: string | number, a: number, b: number, u: number, d: number) {
    return {
      name: String(name),
      trade: String(trade),
      ...point((a + u) / 2, (b + d) / 2),
      yaw: plan.yaw + Math.atan2(b - d, u - a),
      width: Math.hypot(u - a, d - b),
    };
  }
  return { point, display };
}
