uniform vec3 uRingColor;
uniform float uRingOuter;  // where the ring ends, as a fraction of the sprite radius
uniform float uRingWidth;  // ring thickness, as a fraction of the sprite radius
uniform float uTime;       // seconds
uniform float uPulse;      // 1 = "sonar" ripple running outward from the ring, 0 = still

varying vec3 vColor;

const float PULSE_PERIOD = 1.8;

void main() {
  float r = length(gl_PointCoord - 0.5) * 2.0;
  if (r > 1.0) discard;
  float aa = fwidth(r);

  float outer = 1.0 - smoothstep(uRingOuter - aa, uRingOuter, r);
  float ringStart = uRingOuter - uRingWidth;
  float ring = smoothstep(ringStart - aa, ringStart, r) * outer;
  // The point keeps its own colour inside the ring.
  float core = 1.0 - smoothstep(ringStart * 0.7 - aa, ringStart * 0.7, r);

  vec3 color = mix(vColor, uRingColor, ring);
  float alpha = max(ring, core * outer);

  if (uPulse > 0.0) {
    float phase = fract(uTime / PULSE_PERIOD);
    float radius = mix(uRingOuter, 1.0, phase);
    float band = 1.0 - smoothstep(0.0, 0.06 + aa, abs(r - radius));
    float ripple = band * (1.0 - phase) * 0.7 * uPulse * step(uRingOuter, r);
    color = mix(color, uRingColor, ripple);
    alpha = max(alpha, ripple);
  }

  gl_FragColor = vec4(color, alpha);
}
