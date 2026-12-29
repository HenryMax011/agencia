/*! AgencyOS Cinema Kit v1 */
/*
 * Runtime WebGL realista dos sites cinematográficos gerados pelo AI Studio.
 * Script clássico sobre Three.js r149 (global THREE). Expõe window.AOSCinema.mount(options).
 * Recursos: ruído procedural, mapas de normais/rugosidade/oclusão, céu HDR procedural (IBL),
 * sombras suaves, reflexo planar, dispersão de luz, partículas, luz volumétrica,
 * desfoque de movimento e correção de cor.
 */
;(function (global) {
  'use strict'

  if (global.AOSCinema) return

  var VERSION = '1.0.0'

  var FEATURES = [
    'Ruído procedural',
    'Mapa de normais',
    'Mapa de rugosidade',
    'Oclusão de ambiente',
    'Céu HDRI',
    'Sombras suaves',
    'Reflexo planar',
    'Dispersão de luz',
    'Partículas',
    'Luz volumétrica',
    'Desfoque de movimento',
    'Correção de cor',
  ]

  var DEFAULTS = {
    canvas: '#aos-cinema',
    preset: 'water',
    hero: 'monolith',
    material: 'stone',
    particles: 'dust',
    seed: 'agencyos',
    background: '#0b0d10',
    sky: { zenith: '#1f3354', horizon: '#e9b98a', ground: '#141414' },
    sun: { elevation: 8, azimuth: 180, color: '#ffd2a1', intensity: 1 },
    objectColor: '#c9b9a6',
    groundColor: '#4a4038',
    fog: { density: 0.008, height: 0.12 },
    rays: 1,
    motionBlur: 0.6,
    grade: {
      exposure: 1,
      contrast: 1.12,
      saturation: 1.02,
      warmth: 0.2,
      vignette: 0.32,
      grain: 0.035,
      shadowTint: '#2a3550',
      highlightTint: '#ffe2bd',
      tintStrength: 0.18,
    },
    camera: null,
  }

  var CAMERA_PATHS = {
    water: [
      { at: 0, pos: [0, 1.6, 17], look: [0, 2.4, 0] },
      { at: 0.35, pos: [-8, 2.6, 9], look: [0, 2.2, 0] },
      { at: 0.7, pos: [7, 1.3, 5.5], look: [0, 3, 0] },
      { at: 1, pos: [0, 6, 14], look: [0, 1, -20] },
    ],
    terrain: [
      { at: 0, pos: [0, 3.2, 20], look: [0, 2.4, 0] },
      { at: 0.35, pos: [-10, 4.6, 10], look: [0, 2, 0] },
      { at: 0.7, pos: [9, 2.2, 6], look: [0, 3, -2] },
      { at: 1, pos: [0, 10, 16], look: [0, 2, -30] },
    ],
    studio: [
      { at: 0, pos: [0, 2.4, 14], look: [0, 2.2, 0] },
      { at: 0.35, pos: [-7, 3.4, 8], look: [0, 2, 0] },
      { at: 0.7, pos: [6, 1.6, 6], look: [0, 2.6, 0] },
      { at: 1, pos: [0, 5.5, 11], look: [0, 1.4, -6] },
    ],
  }

  var PARTICLES = {
    dust: { color: [1, 0.86, 0.66], glow: 1.6, size: 0.05, vel: [0.06, 0.02, 0], flicker: 0 },
    embers: { color: [1, 0.42, 0.12], glow: 5, size: 0.07, vel: [0.05, 0.55, 0], flicker: 0.7 },
    snow: { color: [1, 1, 1], glow: 1.2, size: 0.06, vel: [0.12, -0.45, 0], flicker: 0 },
    fireflies: { color: [0.75, 1, 0.4], glow: 6, size: 0.09, vel: [0.02, 0.04, 0.02], flicker: 1 },
    none: null,
  }

  // —— utilidades ——

  function clamp(v, a, b) {
    return Math.min(b, Math.max(a, v))
  }

  function mod(a, n) {
    return ((a % n) + n) % n
  }

  function smoothstep(a, b, x) {
    var t = clamp((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)
  }

  function lerp(a, b, t) {
    return a + (b - a) * t
  }

  function hashString(str) {
    var h = 2166136261
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i)
      h = Math.imul(h, 16777619)
    }
    return h >>> 0
  }

  function rng(seed) {
    var s = seed >>> 0
    return function () {
      s = (s + 0x6d2b79f5) >>> 0
      var t = s
      t = Math.imul(t ^ (t >>> 15), t | 1)
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296
    }
  }

  function isObject(value) {
    return value && typeof value === 'object' && !Array.isArray(value)
  }

  function merge(base, extra) {
    var out = {}
    var key
    for (key in base) out[key] = isObject(base[key]) ? merge(base[key], {}) : base[key]
    if (!isObject(extra)) return out
    for (key in extra) {
      if (extra[key] === undefined || extra[key] === null) continue
      out[key] = isObject(base[key]) && isObject(extra[key]) ? merge(base[key], extra[key]) : extra[key]
    }
    return out
  }

  // —— 1. Ruído procedural (Perlin 3D com período opcional, fbm e ridged) ——

  function fade(t) {
    return t * t * t * (t * (t * 6 - 15) + 10)
  }

  function grad(hash, x, y, z) {
    var h = hash & 15
    var u = h < 8 ? x : y
    var v = h < 4 ? y : h === 12 || h === 14 ? x : z
    return ((h & 1) === 0 ? u : -u) + ((h & 2) === 0 ? v : -v)
  }

  function createNoise(seed) {
    var random = rng(seed)
    var p = new Uint8Array(256)
    var i
    for (i = 0; i < 256; i++) p[i] = i
    for (i = 255; i > 0; i--) {
      var j = Math.floor(random() * (i + 1))
      var t = p[i]
      p[i] = p[j]
      p[j] = t
    }

    function hash(x, y, z) {
      return p[(p[(p[x & 255] + y) & 255] + z) & 255]
    }

    function noise(x, y, z, px, py) {
      var fx = Math.floor(x)
      var fy = Math.floor(y)
      var fz = Math.floor(z)
      var xf = x - fx
      var yf = y - fy
      var zf = z - fz
      var x0 = px ? mod(fx, px) : fx
      var x1 = px ? mod(fx + 1, px) : fx + 1
      var y0 = py ? mod(fy, py) : fy
      var y1 = py ? mod(fy + 1, py) : fy + 1
      var z0 = fz
      var z1 = fz + 1
      var u = fade(xf)
      var v = fade(yf)
      var w = fade(zf)
      var n000 = grad(hash(x0, y0, z0), xf, yf, zf)
      var n100 = grad(hash(x1, y0, z0), xf - 1, yf, zf)
      var n010 = grad(hash(x0, y1, z0), xf, yf - 1, zf)
      var n110 = grad(hash(x1, y1, z0), xf - 1, yf - 1, zf)
      var n001 = grad(hash(x0, y0, z1), xf, yf, zf - 1)
      var n101 = grad(hash(x1, y0, z1), xf - 1, yf, zf - 1)
      var n011 = grad(hash(x0, y1, z1), xf, yf - 1, zf - 1)
      var n111 = grad(hash(x1, y1, z1), xf - 1, yf - 1, zf - 1)
      return lerp(
        lerp(lerp(n000, n100, u), lerp(n010, n110, u), v),
        lerp(lerp(n001, n101, u), lerp(n011, n111, u), v),
        w,
      )
    }

    function fbm(x, y, z, octaves, px, py) {
      var sum = 0
      var amp = 0.5
      var freq = 1
      var norm = 0
      for (var o = 0; o < octaves; o++) {
        sum += amp * noise(x * freq, y * freq, z * freq, px ? px * freq : 0, py ? py * freq : 0)
        norm += amp
        amp *= 0.5
        freq *= 2
      }
      return sum / norm
    }

    function ridged(x, y, z, octaves) {
      var sum = 0
      var amp = 0.5
      var freq = 1
      var norm = 0
      for (var o = 0; o < octaves; o++) {
        var n = 1 - Math.abs(noise(x * freq, y * freq, z * freq))
        sum += amp * n * n
        norm += amp
        amp *= 0.5
        freq *= 2
      }
      return sum / norm
    }

    return { noise: noise, fbm: fbm, ridged: ridged }
  }

  // —— 2, 3, 4. Mapas de normais, rugosidade e oclusão gerados do relevo procedural ——

  var NORMAL_STRENGTH = { stone: 9, ground: 7, metal: 1.4, ceramic: 2, sand: 5, water: 4 }

  function dataTexture(THREE, data, size, srgb, anisotropy) {
    var tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat)
    tex.wrapS = THREE.RepeatWrapping
    tex.wrapT = THREE.RepeatWrapping
    tex.magFilter = THREE.LinearFilter
    tex.minFilter = THREE.LinearMipmapLinearFilter
    tex.generateMipmaps = true
    tex.anisotropy = anisotropy
    if (srgb) tex.encoding = THREE.sRGBEncoding
    tex.needsUpdate = true
    return tex
  }

  function buildSurface(THREE, noise, kind, hex, size, anisotropy) {
    var base = new THREE.Color(hex)
    var n = size * size
    var height = new Float32Array(n)
    var rough = new Float32Array(n)
    var tint = new Float32Array(n)
    var x, y, i

    for (y = 0; y < size; y++) {
      for (x = 0; x < size; x++) {
        i = y * size + x
        var u = x / size
        var v = y / size
        var hv, rv, tv
        if (kind === 'metal') {
          var streak = noise.fbm(u * 2, v * 96, 1.3, 3, 2, 96)
          var patch = noise.fbm(u * 4, v * 4, 4.1, 4, 4, 4)
          hv = 0.5 + streak * 0.06 + patch * 0.1
          rv = 0.22 + 0.18 * (patch * 0.5 + 0.5) + streak * 0.04
          tv = 0.92 + patch * 0.1
        } else if (kind === 'ceramic') {
          var c1 = noise.fbm(u * 3, v * 3, 2.2, 5, 3, 3)
          var c2 = noise.noise(u * 32, v * 32, 8.4, 32, 32)
          hv = 0.5 + c1 * 0.15 + c2 * 0.02
          rv = 0.3 + (c1 * 0.5 + 0.5) * 0.22
          tv = 0.94 + c1 * 0.1
        } else if (kind === 'sand') {
          var warp = noise.fbm(u * 4, v * 4, 3.7, 4, 4, 4)
          var ripple = Math.sin((v * 24 + warp * 1.6) * Math.PI * 2) * 0.5 + 0.5
          var grain = noise.noise(u * 64, v * 64, 0.5, 64, 64)
          hv = 0.4 + ripple * 0.35 + warp * 0.3 + grain * 0.08
          rv = 0.82 + grain * 0.1
          tv = 0.85 + warp * 0.2 + grain * 0.05
        } else if (kind === 'water') {
          hv = noise.fbm(u * 4, v * 4, 9.1, 5, 4, 4) * 0.5 + 0.5
          rv = 0.05
          tv = 1
        } else {
          var s1 = noise.fbm(u * 5, v * 5, 0.5, 6, 5, 5)
          var speck = noise.noise(u * 48, v * 48, 2.2, 48, 48)
          var crack =
            kind === 'ground' ? 0 : 1 - smoothstep(0, 0.025, Math.abs(noise.fbm(u * 2, v * 2, 5.5, 3, 2, 2)))
          hv = 0.55 + s1 * 0.45 - crack * 0.12
          rv = 0.7 + (1 - (s1 * 0.5 + 0.5)) * 0.25 + speck * 0.05
          tv = 0.72 + s1 * 0.35 + speck * 0.08 - crack * 0.12
        }
        height[i] = hv
        rough[i] = clamp(rv, 0.02, 1)
        tint[i] = tv
      }
    }

    var strength = (NORMAL_STRENGTH[kind] || 4) * (size / 256)
    var radius = Math.max(2, Math.round(size / 64))
    var albedo = new Uint8Array(n * 4)
    var normal = new Uint8Array(n * 4)
    var roughness = new Uint8Array(n * 4)
    var occlusion = new Uint8Array(n * 4)

    for (y = 0; y < size; y++) {
      for (x = 0; x < size; x++) {
        i = y * size + x
        var o = i * 4
        var xl = mod(x - 1, size)
        var xr = mod(x + 1, size)
        var yd = mod(y - 1, size)
        var yu = mod(y + 1, size)
        var dx = (height[y * size + xr] - height[y * size + xl]) * strength
        var dy = (height[yu * size + x] - height[yd * size + x]) * strength
        var len = Math.sqrt(dx * dx + dy * dy + 1)
        normal[o] = (-dx / len * 0.5 + 0.5) * 255
        normal[o + 1] = (-dy / len * 0.5 + 0.5) * 255
        normal[o + 2] = (1 / len * 0.5 + 0.5) * 255
        normal[o + 3] = 255

        var sum = 0
        for (var k = 0; k < 8; k++) {
          var ang = (k * Math.PI) / 4
          var sx = mod(x + Math.round(Math.cos(ang) * radius), size)
          var sy = mod(y + Math.round(Math.sin(ang) * radius), size)
          sum += height[sy * size + sx]
        }
        var cavity = Math.max(0, sum / 8 - height[i])
        var ao = clamp(1 - cavity * 4, 0.35, 1)
        var aoByte = ao * 255
        occlusion[o] = aoByte
        occlusion[o + 1] = aoByte
        occlusion[o + 2] = aoByte
        occlusion[o + 3] = 255

        var rByte = rough[i] * 255
        roughness[o] = rByte
        roughness[o + 1] = rByte
        roughness[o + 2] = rByte
        roughness[o + 3] = 255

        var shade = tint[i] * (0.8 + 0.2 * ao)
        albedo[o] = clamp(base.r * shade, 0, 1) * 255
        albedo[o + 1] = clamp(base.g * shade, 0, 1) * 255
        albedo[o + 2] = clamp(base.b * shade, 0, 1) * 255
        albedo[o + 3] = 255
      }
    }

    return {
      map: dataTexture(THREE, albedo, size, true, anisotropy),
      normalMap: dataTexture(THREE, normal, size, false, anisotropy),
      roughnessMap: dataTexture(THREE, roughness, size, false, anisotropy),
      aoMap: dataTexture(THREE, occlusion, size, false, anisotropy),
    }
  }

  function surfaceMaterial(THREE, surface, kind, repeat, extra) {
    ;['map', 'normalMap', 'roughnessMap', 'aoMap'].forEach(function (key) {
      surface[key].repeat.set(repeat, repeat)
    })
    var params = {
      map: surface.map,
      normalMap: surface.normalMap,
      roughnessMap: surface.roughnessMap,
      aoMap: surface.aoMap,
      aoMapIntensity: 1,
      roughness: 1,
      metalness: kind === 'metal' ? 1 : 0,
      envMapIntensity: kind === 'metal' ? 1.25 : 0.9,
    }
    for (var key in extra || {}) params[key] = extra[key]
    return new THREE.MeshStandardMaterial(params)
  }

  // —— geometria procedural ——

  function withUv2(geometry) {
    geometry.setAttribute('uv2', geometry.attributes.uv)
    return geometry
  }

  function displaceVector(geometry, noise, freq, amp) {
    var pos = geometry.attributes.position
    for (var i = 0; i < pos.count; i++) {
      var x = pos.getX(i)
      var y = pos.getY(i)
      var z = pos.getZ(i)
      pos.setXYZ(
        i,
        x + noise.noise(x * freq + 11.3, y * freq, z * freq) * amp,
        y + noise.noise(x * freq, y * freq + 23.7, z * freq) * amp,
        z + noise.noise(x * freq, y * freq, z * freq + 37.1) * amp,
      )
    }
    geometry.computeVertexNormals()
    return geometry
  }

  function displaceRadial(geometry, noise, freq, amp) {
    var pos = geometry.attributes.position
    for (var i = 0; i < pos.count; i++) {
      var x = pos.getX(i)
      var y = pos.getY(i)
      var z = pos.getZ(i)
      var s = 1 + noise.fbm(x * freq, y * freq, z * freq, 5) * amp
      pos.setXYZ(i, x * s, y * s, z * s)
    }
    geometry.computeVertexNormals()
    return geometry
  }

  function shadowed(mesh) {
    mesh.castShadow = true
    mesh.receiveShadow = true
    return mesh
  }

  function buildHero(THREE, type, material, noise, animators) {
    var group = new THREE.Group()
    var mesh

    if (type === 'arch') {
      var arch = new THREE.TorusGeometry(3, 0.42, 48, 180, Math.PI)
      mesh = shadowed(new THREE.Mesh(withUv2(displaceVector(arch, noise, 1.8, 0.03)), material))
      mesh.position.y = -0.2
      group.add(mesh)
      ;[-3, 3].forEach(function (x) {
        var base = new THREE.BoxGeometry(1.3, 0.6, 1.3, 6, 3, 6)
        var foot = shadowed(new THREE.Mesh(withUv2(displaceVector(base, noise, 2.2, 0.04)), material))
        foot.position.set(x, -0.1, 0)
        group.add(foot)
      })
    } else if (type === 'spheres') {
      var spheres = [
        [0, 2.2, 0, 1.6],
        [-2.6, 1.2, 1.2, 0.9],
        [2.4, 1.6, -0.8, 1.1],
        [1.5, 0.6, 2, 0.5],
        [-1.4, 3.8, -1.6, 0.45],
      ]
      spheres.forEach(function (s, index) {
        var geo = withUv2(new THREE.SphereGeometry(s[3], 96, 64))
        var ball = shadowed(new THREE.Mesh(geo, material))
        ball.position.set(s[0], s[1], s[2])
        group.add(ball)
        animators.push(function (t) {
          ball.position.y = s[1] + Math.sin(t * 0.6 + index * 1.7) * 0.15
        })
      })
    } else if (type === 'rings') {
      ;[
        [2.6, 0.16, 0, 0],
        [2.1, 0.13, Math.PI / 2.4, 0.4],
        [1.6, 0.1, Math.PI / 1.6, 1.2],
      ].forEach(function (r, index) {
        var geo = withUv2(new THREE.TorusGeometry(r[0], r[1], 32, 200))
        var ring = shadowed(new THREE.Mesh(geo, material))
        ring.position.y = 3
        ring.rotation.set(r[2], r[3], 0)
        group.add(ring)
        animators.push(function (t) {
          ring.rotation.y = r[3] + t * (0.08 + index * 0.05)
          ring.rotation.x = r[2] + Math.sin(t * 0.2 + index) * 0.15
        })
      })
      var core = shadowed(new THREE.Mesh(withUv2(new THREE.SphereGeometry(0.55, 64, 48)), material))
      core.position.y = 3
      group.add(core)
    } else if (type === 'rocks') {
      ;[
        [0, 1.1, 0, 2.2, 1.5, 1.8],
        [-3.2, 0.5, 1.4, 1.2, 0.9, 1.1],
        [3, 0.4, -1, 1.4, 0.8, 1.2],
        [1.6, 0.2, 2.4, 0.7, 0.5, 0.6],
      ].forEach(function (r, index) {
        var geo = new THREE.SphereGeometry(1, 96, 64)
        displaceRadial(geo, noise, 1.3 + index * 0.2, 0.45)
        var rock = shadowed(new THREE.Mesh(withUv2(geo), material))
        rock.position.set(r[0], r[1], r[2])
        rock.scale.set(r[3], r[4], r[5])
        rock.rotation.y = index * 1.3
        group.add(rock)
      })
    } else if (type === 'columns') {
      for (var c = 0; c < 6; c++) {
        var col = new THREE.CylinderGeometry(0.42, 0.48, 6, 64, 24)
        var pos = col.attributes.position
        for (var i = 0; i < pos.count; i++) {
          var x = pos.getX(i)
          var z = pos.getZ(i)
          var r = Math.sqrt(x * x + z * z)
          if (r < 0.01) continue
          var s = 1 + 0.04 * Math.cos(Math.atan2(z, x) * 20)
          pos.setX(i, x * s)
          pos.setZ(i, z * s)
        }
        col.computeVertexNormals()
        var column = shadowed(new THREE.Mesh(withUv2(col), material))
        var cx = -5 + c * 2
        column.position.set(cx, 2.7, -1.5)
        group.add(column)
        var capital = shadowed(
          new THREE.Mesh(withUv2(new THREE.BoxGeometry(1.25, 0.35, 1.25, 4, 2, 4)), material),
        )
        capital.position.set(cx, 5.85, -1.5)
        group.add(capital)
      }
      var beam = shadowed(new THREE.Mesh(withUv2(new THREE.BoxGeometry(12.4, 0.6, 1.4, 24, 2, 4)), material))
      beam.position.set(0, 6.3, -1.5)
      group.add(beam)
    } else if (type !== 'none') {
      ;[
        [0, 2.6, 0, 1.6, 6, 0.7, 0.15],
        [-3.3, 1.5, -1.5, 1, 3.6, 0.5, -0.35],
        [2.9, 1, 1.2, 0.9, 2.6, 0.45, 0.5],
      ].forEach(function (m) {
        var geo = new THREE.BoxGeometry(m[3], m[4], m[5], 8, 32, 4)
        var slab = shadowed(new THREE.Mesh(withUv2(displaceVector(geo, noise, 1.6, 0.035)), material))
        slab.position.set(m[0], m[1] - 0.3, m[2])
        slab.rotation.y = m[6]
        group.add(slab)
      })
    }
    return group
  }

  function buildTerrain(THREE, noise, opts) {
    var geo = new THREE.PlaneGeometry(opts.size, opts.size, opts.segments, opts.segments)
    geo.rotateX(-Math.PI / 2)
    var pos = geo.attributes.position
    for (var i = 0; i < pos.count; i++) {
      var x = pos.getX(i)
      var z = pos.getZ(i)
      var r = Math.sqrt(x * x + z * z)
      var mountain = noise.ridged(x * 0.012, z * 0.012, 3.3, 5)
      var detail = noise.fbm(x * 0.07, z * 0.07, 7.7, 4)
      var f = smoothstep(opts.basin, opts.basin * 2.6, r)
      pos.setY(i, -1.6 + f * (2.2 + mountain * opts.amplitude) + detail * 0.7 * f)
    }
    geo.computeVertexNormals()

    var normals = geo.attributes.normal
    var colors = new Float32Array(pos.count * 3)
    var ground = opts.ground
    var rock = ground.clone().multiplyScalar(0.45)
    var tmp = new THREE.Color()
    for (i = 0; i < pos.count; i++) {
      var rockiness = 1 - smoothstep(0.72, 0.93, normals.getY(i))
      var wet = 1 - smoothstep(-0.2, 0.5, pos.getY(i))
      tmp.copy(ground).lerp(rock, rockiness).multiplyScalar(1 - wet * 0.45)
      colors[i * 3] = tmp.r
      colors[i * 3 + 1] = tmp.g
      colors[i * 3 + 2] = tmp.b
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3))
    return withUv2(geo)
  }

  // —— 7. Reflexo planar (câmera espelhada + plano de corte oblíquo) ——

  function createMirror(THREE, mesh, opts) {
    var target = new THREE.WebGLRenderTarget(1, 1, { type: opts.textureType })
    var textureMatrix = new THREE.Matrix4()
    var virtualCamera = new THREE.PerspectiveCamera()
    var plane = new THREE.Plane()
    var normal = new THREE.Vector3()
    var mirrorPos = new THREE.Vector3()
    var cameraPos = new THREE.Vector3()
    var rotation = new THREE.Matrix4()
    var lookAt = new THREE.Vector3()
    var clipPlane = new THREE.Vector4()
    var view = new THREE.Vector3()
    var lookTarget = new THREE.Vector3()
    var q = new THREE.Vector4()
    var material = mesh.material

    material.onBeforeCompile = function (shader) {
      shader.uniforms.tReflect = { value: target.texture }
      shader.uniforms.uTextureMatrix = { value: textureMatrix }
      shader.uniforms.uReflectStrength = { value: opts.strength }
      shader.uniforms.uDistort = { value: opts.distortion }
      shader.uniforms.uBlur = { value: opts.blur }
      shader.uniforms.uTexel = { value: opts.texel }
      shader.vertexShader =
        'uniform mat4 uTextureMatrix;\nvarying vec4 vReflectUv;\n' +
        shader.vertexShader.replace(
          '#include <project_vertex>',
          '#include <project_vertex>\nvReflectUv = uTextureMatrix * vec4( transformed, 1.0 );',
        )
      shader.fragmentShader =
        'uniform sampler2D tReflect;\nuniform float uReflectStrength;\nuniform float uDistort;\nuniform float uBlur;\nuniform vec2 uTexel;\nvarying vec4 vReflectUv;\n' +
        shader.fragmentShader.replace(
          '#include <output_fragment>',
          [
            'vec2 reflectUv = vReflectUv.xy / vReflectUv.w;',
            'reflectUv += ( normal.xy - normalize( vNormal ).xy ) * uDistort;',
            'vec2 blurStep = uTexel * uBlur;',
            'vec3 reflected = texture2D( tReflect, reflectUv ).rgb * 0.4;',
            'reflected += texture2D( tReflect, reflectUv + vec2( blurStep.x, 0.0 ) ).rgb * 0.15;',
            'reflected += texture2D( tReflect, reflectUv - vec2( blurStep.x, 0.0 ) ).rgb * 0.15;',
            'reflected += texture2D( tReflect, reflectUv + vec2( 0.0, blurStep.y ) ).rgb * 0.15;',
            'reflected += texture2D( tReflect, reflectUv - vec2( 0.0, blurStep.y ) ).rgb * 0.15;',
            'float facing = clamp( dot( normal, normalize( vViewPosition ) ), 0.0, 1.0 );',
            'float reflectAmount = clamp( uReflectStrength * ( 0.3 + 0.7 * pow( 1.0 - facing, 3.0 ) ), 0.0, 1.0 );',
            'outgoingLight = mix( outgoingLight, reflected, reflectAmount );',
            '#include <output_fragment>',
          ].join('\n'),
        )
    }

    function update(renderer, scene, camera) {
      mirrorPos.setFromMatrixPosition(mesh.matrixWorld)
      cameraPos.setFromMatrixPosition(camera.matrixWorld)
      rotation.extractRotation(mesh.matrixWorld)
      normal.set(0, 0, 1).applyMatrix4(rotation)
      view.subVectors(mirrorPos, cameraPos)
      if (view.dot(normal) > 0) return

      view.reflect(normal).negate()
      view.add(mirrorPos)
      rotation.extractRotation(camera.matrixWorld)
      lookAt.set(0, 0, -1).applyMatrix4(rotation).add(cameraPos)
      lookTarget.subVectors(mirrorPos, lookAt)
      lookTarget.reflect(normal).negate()
      lookTarget.add(mirrorPos)

      virtualCamera.position.copy(view)
      virtualCamera.up.set(0, 1, 0).applyMatrix4(rotation).reflect(normal)
      virtualCamera.lookAt(lookTarget)
      virtualCamera.far = camera.far
      virtualCamera.updateMatrixWorld()
      virtualCamera.projectionMatrix.copy(camera.projectionMatrix)

      textureMatrix.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1)
      textureMatrix.multiply(virtualCamera.projectionMatrix)
      textureMatrix.multiply(virtualCamera.matrixWorldInverse)
      textureMatrix.multiply(mesh.matrixWorld)

      plane.setFromNormalAndCoplanarPoint(normal, mirrorPos)
      plane.applyMatrix4(virtualCamera.matrixWorldInverse)
      clipPlane.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant)
      var e = virtualCamera.projectionMatrix.elements
      q.x = (Math.sign(clipPlane.x) + e[8]) / e[0]
      q.y = (Math.sign(clipPlane.y) + e[9]) / e[5]
      q.z = -1
      q.w = (1 + e[10]) / e[14]
      clipPlane.multiplyScalar(2 / clipPlane.dot(q))
      e[2] = clipPlane.x
      e[6] = clipPlane.y
      e[10] = clipPlane.z + 1 - 0.003
      e[14] = clipPlane.w

      mesh.visible = false
      var previousTarget = renderer.getRenderTarget()
      var shadowAuto = renderer.shadowMap.autoUpdate
      renderer.shadowMap.autoUpdate = false
      renderer.setRenderTarget(target)
      renderer.clear()
      renderer.render(scene, virtualCamera)
      renderer.shadowMap.autoUpdate = shadowAuto
      renderer.setRenderTarget(previousTarget)
      mesh.visible = true
    }

    return {
      update: update,
      setSize: function (width, height) {
        target.setSize(width, height)
        opts.texel.set(1 / width, 1 / height)
      },
      dispose: function () {
        target.dispose()
      },
    }
  }

  // —— shaders ——

  var SKY_VERTEX = [
    'varying vec3 vWorld;',
    'void main() {',
    '  vec4 world = modelMatrix * vec4( position, 1.0 );',
    '  vWorld = world.xyz;',
    '  gl_Position = projectionMatrix * viewMatrix * world;',
    '  gl_Position.z = gl_Position.w * 0.99999;',
    '}',
  ].join('\n')

  // 5 + 8. Céu HDR procedural com espalhamento Rayleigh/Mie; também ilumina a cena via PMREM.
  var SKY_FRAGMENT = [
    'uniform vec3 uZenith;',
    'uniform vec3 uHorizon;',
    'uniform vec3 uGround;',
    'uniform vec3 uSunColor;',
    'uniform vec3 uSunDir;',
    'uniform float uSunDisk;',
    'uniform float uMie;',
    'uniform float uIntensity;',
    'varying vec3 vWorld;',
    'void main() {',
    '  vec3 dir = normalize( vWorld - cameraPosition );',
    '  float up = clamp( dir.y, 0.0, 1.0 );',
    '  vec3 sky = mix( uHorizon, uZenith, pow( up, 0.5 ) );',
    '  float mu = dot( dir, uSunDir );',
    '  float rayleigh = 0.75 * ( 1.0 + mu * mu );',
    '  float g = 0.8;',
    '  float mie = ( 1.0 - g * g ) / pow( max( 1.0 + g * g - 2.0 * g * mu, 1e-4 ), 1.5 ) * 0.0795;',
    '  vec3 color = sky * rayleigh;',
    '  color += uSunColor * mie * uMie * ( 0.35 + 0.65 * ( 1.0 - up ) );',
    '  color = mix( color, uGround, 1.0 - smoothstep( -0.12, 0.0, dir.y ) );',
    '  color += uSunColor * smoothstep( 0.99955, 0.9998, mu ) * uSunDisk;',
    '  gl_FragColor = vec4( color * uIntensity, 1.0 );',
    '}',
  ].join('\n')

  var PARTICLE_VERTEX = [
    'uniform float uTime;',
    'uniform float uSize;',
    'uniform float uPixelRatio;',
    'uniform float uFlicker;',
    'uniform vec3 uVelocity;',
    'uniform vec3 uBoxMin;',
    'uniform vec3 uBoxSize;',
    'attribute float aSeed;',
    'varying float vAlpha;',
    'void main() {',
    '  vec3 p = position + uVelocity * uTime;',
    '  p.x += sin( uTime * 0.4 + aSeed * 12.0 ) * 0.35;',
    '  p.y += sin( uTime * 0.3 + aSeed * 7.0 ) * 0.25;',
    '  p = mod( p - uBoxMin, uBoxSize ) + uBoxMin;',
    '  vec4 mv = modelViewMatrix * vec4( p, 1.0 );',
    '  gl_Position = projectionMatrix * mv;',
    '  gl_PointSize = uSize * ( 0.5 + aSeed ) * uPixelRatio * ( 420.0 / max( 0.1, -mv.z ) );',
    '  float blink = mix( 1.0, 0.5 + 0.5 * sin( uTime * ( 1.5 + aSeed * 3.0 ) + aSeed * 40.0 ), uFlicker );',
    '  vAlpha = blink * smoothstep( 0.4, 2.0, -mv.z );',
    '}',
  ].join('\n')

  var PARTICLE_FRAGMENT = [
    'uniform vec3 uColor;',
    'varying float vAlpha;',
    'void main() {',
    '  float d = length( gl_PointCoord - 0.5 );',
    '  float a = 1.0 - smoothstep( 0.0, 0.5, d );',
    '  a *= a * vAlpha;',
    '  gl_FragColor = vec4( uColor * a, a );',
    '}',
  ].join('\n')

  var QUAD_VERTEX = [
    'varying vec2 vUv;',
    'void main() {',
    '  vUv = uv;',
    '  gl_Position = vec4( position.xy, 0.0, 1.0 );',
    '}',
  ].join('\n')

  // 10. Luz volumétrica: raios crepusculares por espalhamento radial a partir do sol na tela.
  var RAYS_FRAGMENT = [
    'uniform sampler2D tColor;',
    'uniform sampler2D tDepth;',
    'uniform vec2 uSunUv;',
    'uniform float uAspect;',
    'uniform float uDensity;',
    'uniform float uDecay;',
    'varying vec2 vUv;',
    'vec3 lightMask( vec2 uv ) {',
    '  float sky = step( 0.99999, texture2D( tDepth, uv ).x );',
    '  vec2 d = uv - uSunUv;',
    '  d.x *= uAspect;',
    '  float w = exp( -dot( d, d ) * 6.0 );',
    '  return min( texture2D( tColor, uv ).rgb, vec3( 12.0 ) ) * sky * w;',
    '}',
    'void main() {',
    '  vec2 delta = ( vUv - uSunUv ) * uDensity / float( SAMPLES );',
    '  vec2 coord = vUv;',
    '  float illumination = 1.0;',
    '  vec3 sum = vec3( 0.0 );',
    '  for ( int i = 0; i < SAMPLES; i++ ) {',
    '    coord -= delta;',
    '    sum += lightMask( coord ) * illumination;',
    '    illumination *= uDecay;',
    '  }',
    '  gl_FragColor = vec4( sum / float( SAMPLES ), 1.0 );',
    '}',
  ].join('\n')

  // 8, 10, 11, 12. Neblina com dispersão do sol, raios, desfoque de movimento e correção de cor.
  var COMPOSITE_FRAGMENT = [
    'uniform sampler2D tColor;',
    'uniform sampler2D tDepth;',
    'uniform sampler2D tRays;',
    'uniform mat4 uInvViewProj;',
    'uniform mat4 uPrevViewProj;',
    'uniform vec3 uCamPos;',
    'uniform vec3 uSunDir;',
    'uniform vec3 uSunColor;',
    'uniform vec3 uFogColor;',
    'uniform float uFogDensity;',
    'uniform float uFogHeight;',
    'uniform float uRays;',
    'uniform float uMotion;',
    'uniform float uExposure;',
    'uniform float uContrast;',
    'uniform float uSaturation;',
    'uniform float uWarmth;',
    'uniform float uVignette;',
    'uniform float uGrain;',
    'uniform float uTintStrength;',
    'uniform vec3 uShadowTint;',
    'uniform vec3 uHighlightTint;',
    'uniform vec2 uResolution;',
    'uniform float uTime;',
    'varying vec2 vUv;',
    'vec3 aces( vec3 x ) {',
    '  return clamp( ( x * ( 2.51 * x + 0.03 ) ) / ( x * ( 2.43 * x + 0.59 ) + 0.14 ), 0.0, 1.0 );',
    '}',
    'vec3 toSrgb( vec3 c ) {',
    '  return mix( pow( c, vec3( 0.41666 ) ) * 1.055 - 0.055, c * 12.92, step( c, vec3( 0.0031308 ) ) );',
    '}',
    'float luma( vec3 c ) {',
    '  return dot( c, vec3( 0.2126, 0.7152, 0.0722 ) );',
    '}',
    'float hash( vec2 p ) {',
    '  return fract( sin( dot( p, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 );',
    '}',
    'void main() {',
    '  float depth = texture2D( tDepth, vUv ).x;',
    '  vec4 clip = vec4( vUv * 2.0 - 1.0, depth * 2.0 - 1.0, 1.0 );',
    '  vec4 worldH = uInvViewProj * clip;',
    '  vec3 world = worldH.xyz / worldH.w;',
    '  vec4 prev = uPrevViewProj * vec4( world, 1.0 );',
    '  vec2 velocity = vec2( 0.0 );',
    '  if ( prev.w > 0.0 ) velocity = ( vUv - ( prev.xy / prev.w * 0.5 + 0.5 ) ) * uMotion;',
    '  float speed = length( velocity );',
    '  if ( speed > 0.035 ) velocity *= 0.035 / speed;',
    '  vec3 color = vec3( 0.0 );',
    '  for ( int i = 0; i < MB_SAMPLES; i++ ) {',
    '    float t = float( i ) / float( MB_SAMPLES - 1 ) - 0.5;',
    '    color += texture2D( tColor, vUv + velocity * t ).rgb;',
    '  }',
    '  color /= float( MB_SAMPLES );',
    '  if ( depth < 0.99999 ) {',
    '    vec3 toPoint = world - uCamPos;',
    '    float dist = length( toPoint );',
    '    vec3 dir = toPoint / max( dist, 1e-4 );',
    '    float heightFactor = exp( -max( world.y, 0.0 ) * uFogHeight );',
    '    float fog = 1.0 - exp( -dist * uFogDensity * heightFactor );',
    '    float mu = max( dot( dir, uSunDir ), 0.0 );',
    '    vec3 inscatter = uFogColor + uSunColor * ( pow( mu, 8.0 ) * 0.9 + pow( mu, 48.0 ) * 1.6 );',
    '    color = mix( color, inscatter, clamp( fog, 0.0, 1.0 ) );',
    '  }',
    '  color += texture2D( tRays, vUv ).rgb * uRays;',
    '  color *= uExposure;',
    '  color *= vec3( 1.0 + uWarmth * 0.12, 1.0 + uWarmth * 0.02, 1.0 - uWarmth * 0.12 );',
    '  color = aces( color );',
    '  vec3 tint = mix( uShadowTint, uHighlightTint, smoothstep( 0.0, 1.0, luma( color ) ) );',
    '  color = mix( color, color * tint / max( luma( tint ), 1e-3 ), uTintStrength );',
    '  color = toSrgb( clamp( color, 0.0, 1.0 ) );',
    '  color = ( color - 0.5 ) * uContrast + 0.5;',
    '  color = mix( vec3( luma( color ) ), color, uSaturation );',
    '  vec2 vc = vUv - 0.5;',
    '  vc.x *= uResolution.x / uResolution.y;',
    '  color *= mix( 1.0, 1.0 - smoothstep( 0.25, 1.05, length( vc ) ), uVignette );',
    '  color += ( hash( vUv * uResolution + fract( uTime ) * 100.0 ) - 0.5 ) * uGrain;',
    '  gl_FragColor = vec4( clamp( color, 0.0, 1.0 ), 1.0 );',
    '}',
  ].join('\n')

  // —— montagem ——

  function resolveCanvas(target) {
    var canvas = typeof target === 'string' ? document.querySelector(target) : target
    if (!canvas || canvas.tagName !== 'CANVAS') {
      canvas = document.createElement('canvas')
      canvas.id = 'aos-cinema'
      document.body.insertBefore(canvas, document.body.firstChild)
    }
    canvas.setAttribute('aria-hidden', 'true')
    var style = canvas.style
    style.position = 'fixed'
    style.top = '0'
    style.left = '0'
    style.width = '100vw'
    style.height = '100vh'
    style.zIndex = '-1'
    style.pointerEvents = 'none'
    style.display = 'block'
    style.opacity = '0'
    style.transition = 'opacity 1.2s ease'
    return canvas
  }

  function markActive(background) {
    var root = document.documentElement
    root.classList.add('aos-cinema-on')
    var style = document.createElement('style')
    style.id = 'aos-cinema-style'
    style.textContent =
      'html.aos-cinema-on{background:' +
      background +
      ' !important}html.aos-cinema-on body{background:transparent !important}' +
      'html.aos-cinema-on main>section{backdrop-filter:none !important;-webkit-backdrop-filter:none !important}' +
      'html.aos-cinema-on main>section:first-child{background:transparent !important}'
    document.head.appendChild(style)
  }

  function fallback(canvas, error) {
    if (error) console.warn('[AOSCinema] WebGL indisponível, usando fundo estático.', error)
    if (canvas) canvas.style.display = 'none'
    document.documentElement.classList.add('aos-cinema-fallback')
    return null
  }

  function linear(THREE, hex) {
    return new THREE.Color(hex).convertSRGBToLinear()
  }

  function sunDirection(THREE, elevation, azimuth) {
    var phi = THREE.MathUtils.degToRad(clamp(elevation, -5, 85))
    var theta = THREE.MathUtils.degToRad(azimuth)
    return new THREE.Vector3(
      Math.cos(phi) * Math.sin(theta),
      Math.sin(phi),
      Math.cos(phi) * Math.cos(theta),
    ).normalize()
  }

  function mount(userOptions) {
    var THREE = global.THREE
    var o = merge(DEFAULTS, userOptions || {})
    var canvas = resolveCanvas(o.canvas)
    if (!THREE || !THREE.WebGLRenderer) return fallback(canvas, 'THREE não carregado')

    var renderer
    try {
      renderer = new THREE.WebGLRenderer({
        canvas: canvas,
        antialias: false,
        powerPreference: 'high-performance',
        stencil: false,
      })
    } catch (error) {
      return fallback(canvas, error)
    }
    if (!renderer.capabilities.isWebGL2) {
      renderer.dispose()
      return fallback(canvas, 'WebGL2 necessário')
    }

    try {
      return createExperience(THREE, renderer, canvas, o)
    } catch (error) {
      console.error('[AOSCinema]', error)
      renderer.dispose()
      return fallback(canvas)
    }
  }

  function createExperience(THREE, renderer, canvas, o) {
    var reduced = global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches
    var low =
      (global.matchMedia && global.matchMedia('(max-width: 767px), (pointer: coarse)').matches) ||
      (navigator.hardwareConcurrency || 8) <= 4
    var dpr = Math.min(global.devicePixelRatio || 1, low ? 1.25 : 1.75)
    var halfFloat =
      renderer.extensions.has('EXT_color_buffer_float') ||
      renderer.extensions.has('EXT_color_buffer_half_float')
    var textureType = halfFloat ? THREE.HalfFloatType : THREE.UnsignedByteType
    var anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy())
    var noise = createNoise(hashString(String(o.seed)))
    var preset = CAMERA_PATHS[o.preset] ? o.preset : 'water'
    var animators = []
    var disposables = []

    renderer.setPixelRatio(1)
    renderer.setClearColor(0x000000, 1)
    renderer.outputEncoding = THREE.LinearEncoding
    renderer.toneMapping = THREE.NoToneMapping
    // 6. Sombras suaves
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFSoftShadowMap

    var scene = new THREE.Scene()
    var camera = new THREE.PerspectiveCamera(42, 1, 0.1, 1000)

    var sunDir = sunDirection(THREE, Number(o.sun.elevation), Number(o.sun.azimuth))
    var sunColor = linear(THREE, o.sun.color)
    var zenith = linear(THREE, o.sky.zenith)
    var horizon = linear(THREE, o.sky.horizon)
    var groundSky = linear(THREE, o.sky.ground)
    var sunStrength = clamp(Number(o.sun.intensity) || 1, 0.2, 3)
    var daylight = 0.35 + 0.65 * smoothstep(-2, 14, Number(o.sun.elevation))

    // 5. Céu HDR: malha de fundo + mapa de ambiente pré-filtrado (PMREM) para a iluminação.
    function skyMaterial(disk, intensity) {
      return new THREE.ShaderMaterial({
        uniforms: {
          uZenith: { value: zenith },
          uHorizon: { value: horizon },
          uGround: { value: groundSky },
          uSunColor: { value: sunColor },
          uSunDir: { value: sunDir },
          uSunDisk: { value: disk },
          uMie: { value: 0.45 * sunStrength },
          uIntensity: { value: intensity },
        },
        vertexShader: SKY_VERTEX,
        fragmentShader: SKY_FRAGMENT,
        side: THREE.BackSide,
        depthWrite: false,
      })
    }

    var sky = new THREE.Mesh(new THREE.SphereGeometry(800, 48, 24), skyMaterial(60 * sunStrength, 0.95))
    sky.frustumCulled = false
    sky.renderOrder = -1000
    scene.add(sky)

    var pmrem = new THREE.PMREMGenerator(renderer)
    var envScene = new THREE.Scene()
    var envSky = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), skyMaterial(4, 0.45))
    envScene.add(envSky)
    var envTarget = pmrem.fromScene(envScene, 0, 0.1, 1000)
    scene.environment = envTarget.texture
    pmrem.dispose()
    disposables.push(envTarget)

    var sun = new THREE.DirectionalLight(sunColor, 3.2 * sunStrength * daylight)
    sun.position.copy(sunDir).multiplyScalar(80)
    sun.castShadow = true
    sun.shadow.mapSize.set(low ? 1024 : 2048, low ? 1024 : 2048)
    sun.shadow.camera.left = -22
    sun.shadow.camera.right = 22
    sun.shadow.camera.top = 22
    sun.shadow.camera.bottom = -22
    sun.shadow.camera.near = 1
    sun.shadow.camera.far = 200
    sun.shadow.bias = -0.0004
    sun.shadow.normalBias = 0.03
    scene.add(sun)
    scene.add(sun.target)

    // Objetos com ruído procedural e mapas gerados (1–4).
    var heroKind = ['stone', 'metal', 'ceramic'].indexOf(o.material) >= 0 ? o.material : 'stone'
    var heroSurface = buildSurface(THREE, noise, heroKind, o.objectColor, low ? 256 : 512, anisotropy)
    var heroMaterial = surfaceMaterial(THREE, heroSurface, heroKind, heroKind === 'metal' ? 1 : 2)
    scene.add(buildHero(THREE, o.hero, heroMaterial, noise, animators))

    var mirrorTexel = new THREE.Vector2(1, 1)
    var mirror = null
    var waterNormal = null
    var groundColor = linear(THREE, o.groundColor)

    if (preset === 'studio') {
      var floorSurface = buildSurface(THREE, noise, 'ceramic', o.groundColor, low ? 256 : 512, anisotropy)
      var floorMaterial = surfaceMaterial(THREE, floorSurface, 'ceramic', 40)
      var floor = new THREE.Mesh(withUv2(new THREE.PlaneGeometry(240, 240)), floorMaterial)
      floor.rotation.x = -Math.PI / 2
      floor.position.y = -0.3
      floor.receiveShadow = true
      scene.add(floor)
      mirror = createMirror(THREE, floor, {
        textureType: textureType,
        strength: 0.55,
        distortion: 0.02,
        blur: 1.5,
        texel: mirrorTexel,
      })
    } else {
      var terrainSurface = buildSurface(THREE, noise, 'ground', '#c4c4c4', low ? 256 : 512, anisotropy)
      var terrainMaterial = surfaceMaterial(THREE, terrainSurface, 'ground', 28, { vertexColors: true })
      var terrain = new THREE.Mesh(
        buildTerrain(THREE, noise, {
          size: 300,
          segments: low ? 120 : 220,
          basin: preset === 'water' ? 45 : 10,
          amplitude: preset === 'water' ? 16 : 10,
          ground: groundColor,
        }),
        terrainMaterial,
      )
      terrain.receiveShadow = true
      scene.add(terrain)

      var waterSurface = buildSurface(THREE, noise, 'water', '#ffffff', low ? 128 : 256, anisotropy)
      waterNormal = waterSurface.normalMap
      waterNormal.repeat.set(36, 36)
      var water = new THREE.Mesh(
        new THREE.PlaneGeometry(800, 800),
        new THREE.MeshStandardMaterial({
          color: groundColor.clone().multiplyScalar(0.18),
          roughness: 0.06,
          metalness: 0,
          normalMap: waterNormal,
          normalScale: new THREE.Vector2(0.55, 0.55),
          envMapIntensity: 1,
        }),
      )
      water.rotation.x = -Math.PI / 2
      water.receiveShadow = true
      scene.add(water)
      mirror = createMirror(THREE, water, {
        textureType: textureType,
        strength: 0.92,
        distortion: 0.035,
        blur: 0.6,
        texel: mirrorTexel,
      })
    }

    // 9. Partículas
    var particleType = PARTICLES[o.particles] === undefined ? PARTICLES.dust : PARTICLES[o.particles]
    var particleUniforms = null
    var particles = null
    if (particleType) {
      var count = reduced ? 400 : low ? 700 : 1800
      var positions = new Float32Array(count * 3)
      var seeds = new Float32Array(count)
      var random = rng(hashString(String(o.seed)) ^ 0x9e3779b9)
      for (var i = 0; i < count; i++) {
        positions[i * 3] = -20 + random() * 40
        positions[i * 3 + 1] = -0.2 + random() * 12
        positions[i * 3 + 2] = -20 + random() * 40
        seeds[i] = random()
      }
      var particleGeometry = new THREE.BufferGeometry()
      particleGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
      particleGeometry.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1))
      var glow = new THREE.Color(particleType.color[0], particleType.color[1], particleType.color[2])
      if (o.particles === 'dust') glow.multiply(sunColor.clone().multiplyScalar(1.4))
      glow.multiplyScalar(particleType.glow)
      particleUniforms = {
        uTime: { value: 0 },
        uSize: { value: particleType.size },
        uPixelRatio: { value: dpr },
        uFlicker: { value: particleType.flicker },
        uVelocity: { value: new THREE.Vector3().fromArray(particleType.vel) },
        uBoxMin: { value: new THREE.Vector3(-20, -0.2, -20) },
        uBoxSize: { value: new THREE.Vector3(40, 12, 40) },
        uColor: { value: glow },
      }
      particles = new THREE.Points(
        particleGeometry,
        new THREE.ShaderMaterial({
          uniforms: particleUniforms,
          vertexShader: PARTICLE_VERTEX,
          fragmentShader: PARTICLE_FRAGMENT,
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        }),
      )
      particles.frustumCulled = false
      scene.add(particles)
    }

    // Pós-processamento
    var depthTexture = new THREE.DepthTexture(1, 1)
    depthTexture.type = THREE.UnsignedIntType
    var mainTarget = new THREE.WebGLRenderTarget(1, 1, { type: textureType })
    mainTarget.depthTexture = depthTexture
    var raysTarget = new THREE.WebGLRenderTarget(1, 1, { type: textureType, depthBuffer: false })
    disposables.push(mainTarget, raysTarget, depthTexture)

    var quadCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
    var quadGeometry = new THREE.PlaneGeometry(2, 2)

    var raysUniforms = {
      tColor: { value: mainTarget.texture },
      tDepth: { value: depthTexture },
      uSunUv: { value: new THREE.Vector2(0.5, 0.5) },
      uAspect: { value: 1 },
      uDensity: { value: 0.92 },
      uDecay: { value: 0.965 },
    }
    var raysScene = new THREE.Scene()
    var raysQuad = new THREE.Mesh(
      quadGeometry,
      new THREE.ShaderMaterial({
        uniforms: raysUniforms,
        defines: { SAMPLES: low ? 32 : 56 },
        vertexShader: QUAD_VERTEX,
        fragmentShader: RAYS_FRAGMENT,
        depthTest: false,
        depthWrite: false,
      }),
    )
    raysQuad.frustumCulled = false
    raysScene.add(raysQuad)

    var grade = o.grade
    var compositeUniforms = {
      tColor: { value: mainTarget.texture },
      tDepth: { value: depthTexture },
      tRays: { value: raysTarget.texture },
      uInvViewProj: { value: new THREE.Matrix4() },
      uPrevViewProj: { value: new THREE.Matrix4() },
      uCamPos: { value: new THREE.Vector3() },
      uSunDir: { value: sunDir },
      uSunColor: { value: sunColor.clone().multiplyScalar(1.2 * sunStrength) },
      uFogColor: { value: horizon.clone().multiplyScalar(0.75) },
      uFogDensity: { value: clamp(Number(o.fog.density), 0, 0.08) },
      uFogHeight: { value: clamp(Number(o.fog.height), 0, 1) },
      uRays: { value: 0 },
      uMotion: { value: reduced ? 0 : clamp(Number(o.motionBlur), 0, 1.5) },
      uExposure: { value: clamp(Number(grade.exposure), 0.3, 3) },
      uContrast: { value: clamp(Number(grade.contrast), 0.7, 1.5) },
      uSaturation: { value: clamp(Number(grade.saturation), 0, 2) },
      uWarmth: { value: clamp(Number(grade.warmth), -1, 1) },
      uVignette: { value: clamp(Number(grade.vignette), 0, 1) },
      uGrain: { value: clamp(Number(grade.grain), 0, 0.2) },
      uTintStrength: { value: clamp(Number(grade.tintStrength), 0, 1) },
      uShadowTint: { value: linear(THREE, grade.shadowTint) },
      uHighlightTint: { value: linear(THREE, grade.highlightTint) },
      uResolution: { value: new THREE.Vector2(1, 1) },
      uTime: { value: 0 },
    }
    var compositeScene = new THREE.Scene()
    var compositeQuad = new THREE.Mesh(
      quadGeometry,
      new THREE.ShaderMaterial({
        uniforms: compositeUniforms,
        defines: { MB_SAMPLES: low ? 6 : 10 },
        vertexShader: QUAD_VERTEX,
        fragmentShader: COMPOSITE_FRAGMENT,
        depthTest: false,
        depthWrite: false,
      }),
    )
    compositeQuad.frustumCulled = false
    compositeScene.add(compositeQuad)

    // Câmera guiada pelo progresso de scroll 0–1 (capítulos = takes contínuos).
    var path = Array.isArray(o.camera) && o.camera.length >= 2 ? o.camera : CAMERA_PATHS[preset]
    path = path.slice().sort(function (a, b) {
      return a.at - b.at
    })
    function curve(key) {
      return new THREE.CatmullRomCurve3(
        path.map(function (k) {
          return new THREE.Vector3().fromArray(k[key])
        }),
        false,
        'centripetal',
      )
    }
    var posCurve = curve('pos')
    var lookCurve = curve('look')
    var camPos = new THREE.Vector3()
    var camLook = new THREE.Vector3()

    function sampleCamera(progress) {
      var p = clamp(progress, 0, 1)
      var n = path.length
      var index = 0
      while (index < n - 2 && p > path[index + 1].at) index++
      var a = path[index].at
      var b = path[index + 1].at
      var local = b > a ? clamp((p - a) / (b - a), 0, 1) : 0
      local = lerp(local, local * local * (3 - 2 * local), 0.5)
      var u = (index + local) / (n - 1)
      posCurve.getPoint(u, camPos)
      lookCurve.getPoint(u, camLook)
    }

    var manualProgress = null
    var targetProgress = 0
    var progress = 0
    var pointer = new THREE.Vector2()
    var pointerSmooth = new THREE.Vector2()

    function readScroll() {
      var doc = document.documentElement
      var max = Math.max(1, doc.scrollHeight - global.innerHeight)
      targetProgress = clamp((global.scrollY || doc.scrollTop || 0) / max, 0, 1)
    }

    function onPointer(event) {
      pointer.set((event.clientX / global.innerWidth) * 2 - 1, -((event.clientY / global.innerHeight) * 2 - 1))
    }

    var viewProj = new THREE.Matrix4()
    var prevViewProj = new THREE.Matrix4()
    var sunProbe = new THREE.Vector3()
    var forward = new THREE.Vector3()
    var width = 1
    var height = 1

    function resize() {
      width = Math.max(1, global.innerWidth)
      height = Math.max(1, global.innerHeight)
      var w = Math.max(1, Math.floor(width * dpr))
      var h = Math.max(1, Math.floor(height * dpr))
      renderer.setSize(w, h, false)
      canvas.style.width = '100vw'
      canvas.style.height = '100vh'
      camera.aspect = width / height
      camera.updateProjectionMatrix()
      mainTarget.setSize(w, h)
      raysTarget.setSize(Math.max(1, Math.floor(w / 2)), Math.max(1, Math.floor(h / 2)))
      if (mirror) mirror.setSize(Math.max(1, Math.floor(w / 2)), Math.max(1, Math.floor(h / 2)))
      compositeUniforms.uResolution.value.set(w, h)
      raysUniforms.uAspect.value = width / height
      if (particleUniforms) particleUniforms.uPixelRatio.value = dpr
    }

    var elapsed = 0
    var frameTimes = []
    var first = true

    function render(dt) {
      elapsed += dt
      if (manualProgress === null) readScroll()
      var goal = manualProgress === null ? targetProgress : manualProgress
      progress = first || reduced ? goal : progress + (goal - progress) * (1 - Math.exp(-dt * 3.5))
      pointerSmooth.lerp(pointer, 1 - Math.exp(-dt * 2.5))

      sampleCamera(progress)
      camera.position.copy(camPos)
      camera.position.x += pointerSmooth.x * 0.6
      camera.position.y += pointerSmooth.y * 0.3
      camera.lookAt(camLook)
      camera.updateMatrixWorld()
      sky.position.copy(camera.position)

      for (var a = 0; a < animators.length; a++) animators[a](elapsed)
      if (particleUniforms) particleUniforms.uTime.value = elapsed
      if (waterNormal) waterNormal.offset.set(elapsed * 0.006, elapsed * 0.004)
      scene.updateMatrixWorld()

      if (mirror) mirror.update(renderer, scene, camera)

      renderer.setRenderTarget(mainTarget)
      renderer.clear()
      renderer.render(scene, camera)

      sunProbe.copy(sunDir).multiplyScalar(500).add(camera.position).project(camera)
      raysUniforms.uSunUv.value.set(sunProbe.x * 0.5 + 0.5, sunProbe.y * 0.5 + 0.5)
      camera.getWorldDirection(forward)
      var onScreen = 1 - smoothstep(1.1, 1.8, Math.max(Math.abs(sunProbe.x), Math.abs(sunProbe.y)))
      compositeUniforms.uRays.value =
        clamp(Number(o.rays), 0, 2) * 0.6 * smoothstep(0, 0.35, forward.dot(sunDir)) * onScreen
      renderer.setRenderTarget(raysTarget)
      renderer.render(raysScene, quadCamera)

      viewProj.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
      if (first) prevViewProj.copy(viewProj)
      compositeUniforms.uInvViewProj.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse)
      compositeUniforms.uPrevViewProj.value.copy(prevViewProj)
      compositeUniforms.uCamPos.value.copy(camera.position)
      compositeUniforms.uTime.value = elapsed
      renderer.setRenderTarget(null)
      renderer.render(compositeScene, quadCamera)
      prevViewProj.copy(viewProj)
      if (first) canvas.style.opacity = '1'
      first = false
    }

    // Qualidade adaptativa: reduz a resolução se o aparelho não sustentar ~30 fps.
    function adapt(dt) {
      frameTimes.push(dt)
      if (frameTimes.length < 90) return
      var avg = frameTimes.reduce(function (s, v) {
        return s + v
      }, 0) / frameTimes.length
      frameTimes.length = 0
      if (avg > 0.034 && dpr > 1) {
        dpr = Math.max(1, dpr - 0.25)
        resize()
      }
    }

    var raf = 0
    var last = 0
    var running = true

    function loop(now) {
      if (!running) return
      raf = global.requestAnimationFrame(loop)
      var dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60
      last = now
      render(dt)
      adapt(dt)
    }

    function onResize() {
      resize()
      if (reduced) render(0)
    }

    function onScroll() {
      if (reduced) render(0)
    }

    resize()
    readScroll()
    global.addEventListener('resize', onResize)
    if (reduced) {
      global.addEventListener('scroll', onScroll, { passive: true })
      render(0)
    } else {
      global.addEventListener('pointermove', onPointer, { passive: true })
      raf = global.requestAnimationFrame(loop)
    }

    markActive(o.background)

    var instance = {
      renderer: renderer,
      scene: scene,
      camera: camera,
      features: FEATURES.slice(),
      setProgress: function (value) {
        manualProgress = typeof value === 'number' ? clamp(value, 0, 1) : null
        if (reduced) render(0)
      },
      dispose: function () {
        running = false
        global.cancelAnimationFrame(raf)
        global.removeEventListener('resize', onResize)
        global.removeEventListener('scroll', onScroll)
        global.removeEventListener('pointermove', onPointer)
        if (mirror) mirror.dispose()
        disposables.forEach(function (item) {
          item.dispose()
        })
        scene.traverse(function (obj) {
          if (obj.geometry) obj.geometry.dispose()
        })
        renderer.dispose()
      },
    }
    global.AOSCinema.instance = instance
    return instance
  }

  global.AOSCinema = { version: VERSION, features: FEATURES, mount: mount, instance: null }
})(window);
/*! /AgencyOS Cinema Kit */
