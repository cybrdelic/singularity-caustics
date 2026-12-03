
export const CAUSTIC_SHADER = `
struct Uniforms {
  time: f32,
  resolution: vec2<f32>, // Offset 8 (align 8)
  intensity: f32,
  scale: f32,
  paramA: f32,
  paramB: f32,
  distortion: f32,
  typeId: f32, // 0: Fold, 1: Cusp, 2: Swallowtail, 3: Elliptic, 4: Hyperbolic, 5: Water
};

@group(0) @binding(0) var<uniform> uniforms: Uniforms;

struct VertexOutput {
  @builtin(position) position: vec4<f32>,
  @location(0) color: vec4<f32>,
  @location(1) normal: vec3<f32>,
  @location(2) worldPos: vec3<f32>,
};

// Returns vec3(height, grad_x, grad_y)
fn get_height_and_grad(p: vec2<f32>, t: f32) -> vec3<f32> {
  let x = p.x;
  let y = p.y;
  let a = uniforms.paramA;
  let b = uniforms.paramB;

  // Catastrophe Potentials (Generating Functions)
  
  // Fold (A2): Z = x^3/3
  if (uniforms.typeId < 0.5) {
    return vec3<f32>((x*x*x)/3.0, x * x, 0.0);
  }
  
  let x2 = x*x;
  let x3 = x2*x;
  let x4 = x2*x2;

  // Let the second aperture axis unfold the folds. Keep the exact gradient
  // of the potential, and avoid pow(x, n) for negative source coordinates.
  let coupling = 0.35;
  if (uniforms.typeId < 1.5) {
    let unfolding = a + coupling*y;
    return vec3<f32>(
      x4/4.0 + unfolding*x2/2.0 + y*y/2.0,
      x3 + unfolding*x,
      y + coupling*x2/2.0
    );
  }
  if (uniforms.typeId < 2.5) {
    let unfolding = b + coupling*y;
    return vec3<f32>(
      x4*x/5.0 + a*x3/3.0 + unfolding*x2/2.0 + y*y/2.0,
      x4 + a*x2 + unfolding*x,
      y + coupling*x2/2.0
    );
  }

  // Elliptic Umbilic (D4-): Z = x^3 - 3xy^2
  if (uniforms.typeId < 3.5) {
    return vec3<f32>(
        x*x*x - 3.0*x*y*y,
        3.0 * x * x - 3.0 * y * y,
        -6.0 * x * y
    );
  }
  
  // Hyperbolic Umbilic (D4+): Z = x^3 + y^3
  if (uniforms.typeId < 4.5) {
    return vec3<f32>(
        x*x*x + y*y*y,
        3.0 * x * x,
        3.0 * y * y
    );
  }

  // Deep Water Caustics (Fractal Sum of Sines)
  if (uniforms.typeId > 4.5) {
    var h = 0.0;
    var gx = 0.0;
    var gy = 0.0;
    
    let base_freq = 2.0 + (a * 0.5); 
    let base_amp = 0.015 + (b * 0.005); 
    let speed = 0.8;
    
    var freq = base_freq;
    var amp = base_amp;
    var angle = 0.0;
    let time = t * speed;

    for (var i = 0; i < 7; i++) {
        let dir = vec2<f32>(cos(angle), sin(angle));
        let phase = dot(dir, vec2<f32>(x, y)) * freq + time * (1.0 + f32(i)*0.13) + f32(i) * 12.34;
        
        // Height
        h += amp * sin(phase);

        // Gradient
        let d_val = amp * freq * cos(phase);
        gx += d_val * dir.x;
        gy += d_val * dir.y;

        freq *= 1.45;
        amp *= 0.65;
        angle += 2.399; 
    }
    // Amplify gradient for caustic calc, but keep height reasonable
    return vec3<f32>(h * 2.0, gx * 5.0, gy * 5.0);
  }

  return vec3<f32>(0.0, 0.0, 0.0);
}

// ---------------------------------------------------------
// SHARED 3D PROJECTION
// ---------------------------------------------------------

fn project_3d(pos: vec3<f32>, aspect: f32) -> vec4<f32> {
    // Isometric-ish Camera Setup
    let tilt = 0.7; // ~40 degrees tilt
    let zoom = 1.3;
    let camDist = 3.5;
    
    let c = cos(tilt);
    let s = sin(tilt);
    
    // 1. Rotate World to View (Rotate around X axis)
    // y' = y*cos - z*sin
    // z' = y*sin + z*cos
    let rx = pos.x;
    let ry = pos.y * c - pos.z * s;
    let rz = pos.y * s + pos.z * c;
    
    // 2. Perspective Projection
    let factor = zoom / (camDist - rz);
    
    // Fix aspect ratio on X axis
    // Force Z to 0.5 to stay within WebGPU clip space [0, 1]
    // Since we handle occlusion via draw order (painter's algo), this prevents near-plane clipping
    return vec4<f32>(rx * factor / aspect, ry * factor, 0.5, 1.0);
}

// ---------------------------------------------------------
// CAUSTIC RENDERER (Particles on Floor)
// ---------------------------------------------------------

@vertex
fn vs_main(@builtin(vertex_index) vertexIndex: u32) -> VertexOutput {
  let gridSize = 1000.0;
  let row = floor(f32(vertexIndex) / gridSize);
  let col = f32(vertexIndex) % gridSize;
  
  let u = (col / gridSize) * 2.0 - 1.0;
  let v = (row / gridSize) * 2.0 - 1.0;
  
  let sourcePos = vec2<f32>(u, v) * 2.0; 
  
  // Get Physics Data
  let data = get_height_and_grad(sourcePos, uniforms.time);
  let grad = vec2<f32>(data.y, data.z); 
  
  // Ray propagation to floor
  let distortionMult = select(1.0, 5.0, uniforms.typeId > 4.5);
  let floorUV = sourcePos - (uniforms.distortion * distortionMult) * grad;
  
  // Position on the floor plane
  let worldX = floorUV.x * uniforms.scale;
  let worldY = floorUV.y * uniforms.scale;
  let worldZ = -1.2; // Fixed depth for the pool floor
  
  var output: VertexOutput;
  let aspect = uniforms.resolution.x / uniforms.resolution.y;
  
  output.position = project_3d(vec3<f32>(worldX, worldY, worldZ), aspect);
  
  // Color calculation
  let dist = length(sourcePos);
  let maskRadius = select(2.5, 6.0, uniforms.typeId > 4.5);
  let alpha = (1.0 - smoothstep(maskRadius - 0.5, maskRadius, dist)) * uniforms.intensity * 0.08;
  
  let deflection = length(grad);
  let isWater = uniforms.typeId > 4.5;
  
  // Base light color (Warm sunlight)
  var r = 0.9;
  var g = 0.85;
  var b = 0.7;

  // Dispersion effect at edges of caustics
  if (isWater) {
     r += 0.2 * sin(deflection * 10.0);
     g += 0.1 * sin(deflection * 10.0 + 2.0);
     b += 0.4 * sin(deflection * 10.0 + 4.0);
  } else {
     r = 0.5 + 0.5 * sin(deflection * 5.0 + uniforms.time);
     g = 0.5 + 0.5 * cos(deflection * 5.0 + 1.0);
     b = 1.0;
  }

  // Pre-multiply alpha
  output.color = vec4<f32>(r * alpha, g * alpha, b * alpha, alpha);
  return output;
}

@fragment
fn fs_main(@location(0) color: vec4<f32>) -> @location(0) vec4<f32> {
  return color;
}

// ---------------------------------------------------------
// SURFACE RENDERER (Solid Water Mesh at Surface)
// ---------------------------------------------------------

@vertex
fn vs_surface(@location(0) pos: vec2<f32>) -> VertexOutput {
    let u = pos.x; 
    let v = pos.y; 
    
    // Scale domain to match simulation
    let sourcePos = vec2<f32>(u, v) * 2.0; 
    
    let data = get_height_and_grad(sourcePos, uniforms.time);
    let height = data.x;
    let gx = data.y;
    let gy = data.z;
    
    // Calculate Normal
    let normal = normalize(vec3<f32>(-gx, -gy, 1.0));
    
    // World Position
    let worldX = sourcePos.x * uniforms.scale;
    let worldY = sourcePos.y * uniforms.scale;
    let worldZ = height * 0.4; // Scaled wave height
    
    var output: VertexOutput;
    let aspect = uniforms.resolution.x / uniforms.resolution.y;
    
    output.position = project_3d(vec3<f32>(worldX, worldY, worldZ), aspect);
    output.normal = normal;
    output.worldPos = vec3<f32>(worldX, worldY, worldZ);
    
    return output;
}

@fragment
fn fs_surface(@location(1) normal: vec3<f32>, @location(2) worldPos: vec3<f32>) -> @location(0) vec4<f32> {
    // Light Source (Sun)
    let lightDir = normalize(vec3<f32>(0.2, 0.5, 1.0));
    let viewDir = normalize(vec3<f32>(0.0, 0.5, 1.0)); // Approximate view
    
    // Specular
    let halfDir = normalize(lightDir + viewDir);
    let NdotH = max(dot(normal, halfDir), 0.0);
    let specular = pow(NdotH, 120.0) * 1.5; // Sharper, brighter highlights
    
    // Fresnel
    let NdotV = max(dot(normal, viewDir), 0.0);
    let fresnel = pow(1.0 - NdotV, 4.0);
    
    // Water Color (Very transparent/glassy)
    let deepColor = vec3<f32>(0.0, 0.02, 0.05); // Almost black
    let skyColor = vec3<f32>(0.1, 0.25, 0.4);   // Faint sky
    
    let surfaceColor = mix(deepColor, skyColor, fresnel * 0.5);
    
    // Composition
    // Base alpha is very low (0.01) so we can see the floor caustics
    // Alpha mainly comes from specular reflections
    let alpha = clamp(0.01 + fresnel * 0.1 + specular, 0.0, 1.0);
    
    let finalRGB = surfaceColor + vec3<f32>(specular);
    
    // Output premultiplied
    return vec4<f32>(finalRGB * alpha, alpha);
}
`;
