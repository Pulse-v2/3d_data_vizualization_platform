// Shared by the point cloud, the picking pass, the highlight overlay and clusters; features
// are switched on per material with defines.
// `position` and the matrices are injected by three.js (ShaderMaterial).

uniform float uSize;           // point diameter in world units
uniform float uScale;          // drawingBufferHeight / (2 * tan(fov / 2))
uniform float uPixelRatio;     // device pixels per CSS pixel
uniform float uMinPixels;      // CSS px: lower bound so far-away points stay visible
uniform float uMaxPixels;      // CSS px: upper bound so points near the camera don't balloon
uniform float uSizeMultiplier;

attribute vec3 pointColor;

#ifdef USE_SIZE_ATTRIBUTE
// Per-point diameter in world units (clusters); replaces `uSize`.
attribute float pointSize;
#endif

#ifdef CLUSTER
uniform float uHoveredIndex; // -1 when nothing is hovered
varying float vHovered;
#endif

#ifdef USE_MORPH
// Layout transition: every point flies from `positionFrom` to `position`. Points start
// at slightly different times (a stagger), so a mode switch reads as motion, not a jump.
attribute vec3 positionFrom;
uniform float uPositionMix;    // linear 0 → 1; eased per point below
uniform float uIndexOffset;    // index of vertex 0 (the highlight overlay draws one point)
#endif

#ifdef USE_COLOR_MORPH
attribute vec3 pointColorFrom;
uniform float uColorMix;       // eased 0 → 1
#endif

#ifdef USE_VISIBILITY
// Filter mask, 1 = visible, 0 = filtered out. The cloud fades between the previous and the
// current mask; picking only ever uses the current one.
attribute float pointVisible;
attribute float pointVisibleFrom;
uniform float uVisibilityMix;  // eased 0 → 1
#endif

#ifdef USE_FOCUS
// Selection spotlight: points far from the selected one are dimmed.
uniform vec3 uFocusPoint;
uniform float uFocusStrength;  // 0 = off, 1 = full effect
varying float vFocus;
#endif

varying vec3 vColor;
varying float vFade;

#ifdef PICKING
varying vec3 vPickColor;
#endif

const float STAGGER = 0.35;    // share of the transition spent waiting for the last point

float easeInOutCubic(float t) {
  return t < 0.5 ? 4.0 * t * t * t : 1.0 - pow(-2.0 * t + 2.0, 3.0) / 2.0;
}

void dropVertex() {
  // Outside the clip volume: dropped before rasterization — neither drawn nor pickable.
  gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  gl_PointSize = 0.0;
}

void main() {
  float visible = 1.0;
#ifdef USE_VISIBILITY
#ifdef PICKING
  visible = pointVisible;
#else
  // Uniform branches are uniform across all vertices, so skipping idle work is free.
  visible = uVisibilityMix >= 1.0 ? pointVisible : mix(pointVisibleFrom, pointVisible, uVisibilityMix);
#endif
  if (visible < 0.01) {
    dropVertex();
    return;
  }
#endif

  vec3 p = position;
#ifdef USE_MORPH
  if (uPositionMix < 1.0) {
    float index = float(gl_VertexID) + uIndexOffset;
    // Golden-ratio sequence: evenly spread start times without a lookup table.
    float delay = fract(index * 0.6180339887) * STAGGER;
    float t = clamp((uPositionMix - delay) / (1.0 - STAGGER), 0.0, 1.0);
    p = mix(positionFrom, position, easeInOutCubic(t));
  }
#endif

  vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mvPosition;

  float worldSize = uSize;
#ifdef USE_SIZE_ATTRIBUTE
  worldSize = pointSize;
#endif

  // Perspective size attenuation: world-size → device pixels at this depth, clamped.
  float size = clamp(worldSize * uScale / -mvPosition.z, uMinPixels * uPixelRatio, uMaxPixels * uPixelRatio);
  // Points being filtered in or out grow from / shrink to nothing.
  gl_PointSize = size * uSizeMultiplier * visible;
  vFade = visible;

  vColor = pointColor;
#ifdef USE_COLOR_MORPH
  if (uColorMix < 1.0) vColor = mix(pointColorFrom, pointColor, uColorMix);
#endif

#ifdef USE_FOCUS
  vFocus = 1.0;
  if (uFocusStrength > 0.0) {
    float falloff = 1.0 - smoothstep(1.5, 4.5, distance(p, uFocusPoint));
    vFocus = mix(1.0, mix(0.35, 1.0, falloff), uFocusStrength);
  }
#endif

#ifdef CLUSTER
  vHovered = abs(float(gl_VertexID) - uHoveredIndex) < 0.5 ? 1.0 : 0.0;
#endif

#ifdef PICKING
  // Encode (index + 1) into 24 bits of RGB; 0 means "no point".
  float id = float(gl_VertexID + 1);
  vPickColor = vec3(mod(id, 256.0), mod(floor(id / 256.0), 256.0), floor(id / 65536.0)) / 255.0;
#endif
}
