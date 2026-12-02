uniform float uOpacity;
// Whole-layer fade, used when clusters replace the points.
uniform float uFade;

varying vec3 vColor;
varying float vHovered;

void main() {
  float r = length(gl_PointCoord - 0.5) * 2.0;
  if (r > 1.0) discard;

  float aa = fwidth(r);
  float edge = 1.0 - smoothstep(1.0 - aa, 1.0, r);
  // A rim of constant on-screen width (~1.5 px, 2.5 px when hovered) around a translucent
  // fill: overlapping clusters stay distinguishable and dense areas read as darker.
  float rimWidth = aa * mix(1.5, 2.5, vHovered);
  float rim = smoothstep(1.0 - rimWidth - aa, 1.0 - rimWidth, r);
  float fill = mix(0.32, 0.55, vHovered) * (0.8 + 0.2 * (1.0 - r));

  vec3 color = mix(vColor, vec3(1.0), 0.3 * vHovered);
  gl_FragColor = vec4(color, max(fill, rim) * edge * uOpacity * uFade);
}
