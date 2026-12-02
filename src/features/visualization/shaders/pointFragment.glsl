uniform float uOpacity;
// 0 = flat disc; 1 = close-up "detail" look: a dark rim and a highlight, like a small sphere.
uniform float uDetail;
// Whole-layer fade, used when clusters replace the points.
uniform float uFade;

varying vec3 vColor;
varying float vFade;

#ifdef USE_FOCUS
varying float vFocus;
#endif

void main() {
  // 0 at the centre of the sprite, 1 at its edge.
  float r = length(gl_PointCoord - 0.5) * 2.0;
  if (r > 1.0) discard;

  // Anti-aliased edge, one screen pixel wide regardless of point size.
  float aa = fwidth(r);
  float alpha = 1.0 - smoothstep(1.0 - aa * 1.5, 1.0, r);

  // Slight radial shading so dense clusters keep some depth cue.
  vec3 color = vColor * (0.82 + 0.18 * (1.0 - r * r));

  if (uDetail > 0.0) {
    float rim = smoothstep(0.7, 0.92, r);
    // gl_PointCoord grows downwards: the highlight sits up and to the left.
    float spot = 1.0 - smoothstep(0.0, 0.32, length(gl_PointCoord - vec2(0.36, 0.34)));
    vec3 detailed = mix(color, color * 0.35, rim) + spot * 0.28;
    color = mix(color, detailed, uDetail);
  }

  alpha *= uOpacity * uFade * vFade;

#ifdef USE_FOCUS
  color *= vFocus;
  alpha *= mix(0.6, 1.0, vFocus);
#endif

  gl_FragColor = vec4(color, alpha);
}
