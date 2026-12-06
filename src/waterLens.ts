import type { LensPose } from './lensSpring'

const margin = 48

const vertexShader = `
attribute vec2 a_position;
varying vec2 v_point;
void main() {
  v_point = a_position * vec2(.5, -.5) + .5;
  gl_Position = vec4(a_position, 0., 1.);
}`

const fragmentShader = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 v_point;
uniform sampler2D u_labels;
uniform vec2 u_size, u_rail, u_light;
uniform vec3 u_tones;
uniform vec4 u_lens;
uniform float u_held;

vec2 capsuleVector(vec2 centered, vec2 size) {
  vec2 halfLine = (size - min(size.x, size.y)) * .5;
  return centered - clamp(centered, -halfLine, halfLine);
}

void main() {
  vec2 center = u_lens.xy + u_lens.zw * .5;
  vec2 point = v_point * u_size - ${margin}. - center;
  vec2 outward = capsuleVector(point, u_lens.zw);
  float radius = min(u_lens.z, u_lens.w) * .5;
  float distanceToAxis = length(outward);
  float depth = radius - distanceToAxis;
  if (depth < -1.) discard;

  // The curved rim increases the surface angle. Trace one ray through water (n ≈ 1.33).
  vec2 rimDirection = outward / max(distanceToAxis, .001);
  float curvature = smoothstep(0., radius, distanceToAxis);
  float bevel = pow(curvature, 2.8);
  vec3 normal = normalize(vec3(rimDirection * (curvature * .28 + bevel * 2.8), 1.));
  vec3 ray = refract(vec3(0., 0., -1.), normal, .75);
  vec2 samplePoint = center + point / mix(1.035, 1.13, u_held) + ray.xy / -ray.z * (16. + 10. * u_held);
  float railDistance = length(capsuleVector(samplePoint - u_rail * .5, u_rail)) - u_rail.y * .5;
  float insideRail = 1. - smoothstep(-.8, .7, railDistance);
  float railEdge = exp(-abs(railDistance + .8) * 1.12);
  float material = mix(u_tones.y, u_tones.x, insideRail);
  material = mix(material, mix(.23, .86, step(.5, u_tones.x)), railEdge * .23);
  vec2 uv = samplePoint / u_rail;
  float insideTexture = step(0., uv.x) * step(0., uv.y) * step(uv.x, 1.) * step(uv.y, 1.);
  float ink = texture2D(u_labels, uv).a * insideTexture * u_held;

  // Grazing angles reflect more light. Two directional sources keep the rim achromatic.
  float fresnel = .0204 + .9796 * pow(1. - normal.z, 5.);
  vec2 topDirection = normalize(vec2(u_light.x, -1. + u_light.y * .35));
  float top = pow(max(dot(rimDirection, topDirection), 0.), 6.);
  float bottom = pow(max(dot(rimDirection, -topDirection), 0.), 9.);
  float crestOffset = (depth - 1.05) / .95;
  float skirtOffset = (depth - 3.4) / 2.4;
  float crest = exp(-crestOffset * crestOffset);
  float skirt = exp(-skirtOffset * skirtOffset);
  float reflection = min(.83, fresnel * (.35 + top * .56 + bottom * .32) + crest * (.13 + top * .42 + bottom * .25));
  // On white, the bright reflection disappears into the rail. Put the
  // refracted shadow at the outer contour so the full silhouette stays visible.
  float daylight = smoothstep(.45, .9, u_tones.x);
  float outerEdge = exp(-depth * depth / .82);
  material *= 1. - skirt * (.095 + .12 * bottom) * (1. - .72 * daylight);
  material = mix(material, 1., reflection);
  material *= 1. - daylight * outerEdge * (.31 + .09 * bottom - .07 * top);
  material = mix(material, 1., daylight * crest * (.45 + .35 * top));
  material = mix(material, u_tones.z, ink);
  float alpha = smoothstep(-.7, .7, depth) * mix(.91, 1., u_held);
  gl_FragColor = vec4(vec3(material), alpha);
}`

function compile(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type)
  if (!shader) return null
  gl.shaderSource(shader, source)
  gl.compileShader(shader)
  if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader
  gl.deleteShader(shader)
  return null
}

function drawLabels(context: CanvasRenderingContext2D, rail: HTMLElement, buttons: Iterable<HTMLButtonElement>) {
  const railBox = rail.getBoundingClientRect()
  const left = railBox.left + rail.clientLeft
  const top = railBox.top + rail.clientTop
  for (const button of buttons) {
    const text = button.querySelector('span')
    const icon = button.querySelector('svg')
    if (text) {
      const box = text.getBoundingClientRect()
      const font = getComputedStyle(text)
      context.font = `${font.fontWeight} ${font.fontSize} ${font.fontFamily}`
      const metrics = context.measureText(text.textContent)
      const baseline = (metrics.fontBoundingBoxAscent - metrics.fontBoundingBoxDescent) / 2 || parseFloat(font.fontSize) * .28
      context.textAlign = 'center'
      context.fillText(text.textContent, box.left - left + box.width / 2, box.top - top + box.height / 2 + baseline)
    }
    if (icon) {
      const box = icon.getBoundingClientRect()
      const view = icon.viewBox.baseVal
      if (!view.width || !view.height) continue
      context.save()
      context.translate(box.left - left, box.top - top)
      context.scale(box.width / view.width, box.height / view.height)
      context.lineWidth = Number(icon.getAttribute('stroke-width')) || 1.7
      context.lineCap = 'round'
      context.lineJoin = 'round'
      for (const shape of icon.querySelectorAll('path, circle')) {
        if (shape.tagName === 'path') {
          context.stroke(new Path2D(shape.getAttribute('d') ?? ''))
        } else {
          const circle = shape as SVGCircleElement
          context.beginPath()
          context.arc(circle.cx.baseVal.value, circle.cy.baseVal.value, circle.r.baseVal.value, 0, 2 * Math.PI)
          context.stroke()
        }
      }
      context.restore()
    }
  }
}

export function createWaterLens(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext('webgl', { alpha: true, antialias: false, premultipliedAlpha: false })
  const labels = document.createElement('canvas')
  const context = labels.getContext('2d')
  if (!gl || !context) return undefined

  const vertex = compile(gl, gl.VERTEX_SHADER, vertexShader)
  const fragment = compile(gl, gl.FRAGMENT_SHADER, fragmentShader)
  const program = gl.createProgram()
  const buffer = gl.createBuffer()
  const texture = gl.createTexture()
  const dispose = () => {
    gl.deleteShader(vertex)
    gl.deleteShader(fragment)
    gl.deleteProgram(program)
    gl.deleteBuffer(buffer)
    gl.deleteTexture(texture)
  }
  if (!vertex || !fragment || !program || !buffer || !texture) { dispose(); return undefined }
  gl.attachShader(program, vertex)
  gl.attachShader(program, fragment)
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { dispose(); return undefined }
  gl.useProgram(program)
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
  const position = gl.getAttribLocation(program, 'a_position')
  gl.enableVertexAttribArray(position)
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0)
  gl.bindTexture(gl.TEXTURE_2D, texture)
  canvas.style.setProperty('--water-margin', `${margin}px`)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  const size = gl.getUniformLocation(program, 'u_size')
  const railSize = gl.getUniformLocation(program, 'u_rail')
  const tones = gl.getUniformLocation(program, 'u_tones')
  const lens = gl.getUniformLocation(program, 'u_lens')
  const light = gl.getUniformLocation(program, 'u_light')
  const held = gl.getUniformLocation(program, 'u_held')

  return {
    sync(rail: HTMLElement, buttons: Iterable<HTMLButtonElement>) {
      const width = rail.clientWidth
      const height = rail.clientHeight
      if (!width || !height) return
      // Supersample the curved rim even on 1× screens. The magnified lettering
      // needs its own higher-resolution texture during refraction.
      const density = Math.min(3, Math.max(2, (window.devicePixelRatio || 1) * 1.5))
      const labelDensity = Math.min(4, gl.getParameter(gl.MAX_TEXTURE_SIZE) / Math.max(width, height))
      const outputWidth = width + margin * 2
      const outputHeight = height + margin * 2
      labels.width = Math.ceil(width * labelDensity)
      labels.height = Math.ceil(height * labelDensity)
      context.setTransform(labels.width / width, 0, 0, labels.height / height, 0, 0)
      drawLabels(context, rail, buttons)
      canvas.width = Math.ceil(outputWidth * density)
      canvas.height = Math.ceil(outputHeight * density)
      gl.viewport(0, 0, canvas.width, canvas.height)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, labels)
      gl.uniform2f(size, outputWidth, outputHeight)
      gl.uniform2f(railSize, width, height)
      const css = getComputedStyle(rail)
      const tone = (property: string) => Number(css.getPropertyValue(property)) / 255
      gl.uniform3f(tones, tone('--nav-rail-tone'), tone('--nav-frame-tone'), tone('--nav-ink-tone'))
    },
    paint(pose: LensPose, dragging: boolean) {
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.uniform4f(lens, pose[0], pose[1], pose[2], pose[3])
      gl.uniform2f(light, (pose[4] - 50) / 53, pose[5] / 28)
      gl.uniform1f(held, Number(dragging))
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    },
    dispose,
  }
}
