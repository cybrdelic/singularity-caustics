
import { CAUSTIC_SHADER } from './shaders';
import { SimulationParams, CatastropheType } from '../types';

export class CausticRenderer {
  private canvas: HTMLCanvasElement;
  private device: any = null;
  private context: any = null;
  
  // Caustics (Points)
  private pipeline: any = null;
  
  // Surface (Solid Water Mesh)
  private surfacePipeline: any = null;
  private surfaceVertexBuffer: any = null;
  private surfaceIndexBuffer: any = null;
  private surfaceIndexCount: number = 0;

  private uniformBuffer: any = null;
  private bindGroup: any = null;
  private animationId: number | null = null;
  
  private params: SimulationParams = {
    type: CatastropheType.EllipticUmbilic,
    intensity: 1.0,
    scale: 0.5,
    paramA: 0,
    paramB: 0,
    distortion: 0.5,
    pointCount: 1000000,
    showSurface: false
  };

  private disposed = false;

  constructor(canvas: HTMLCanvasElement, private readonly reportError: (reason: unknown) => void) {
    this.canvas = canvas;
  }

  async init() {
    if (!(navigator as any).gpu) {
      throw new Error("WebGPU not supported on this browser.");
    }

    const adapter = await (navigator as any).gpu.requestAdapter();
    if (this.disposed) return;
    if (!adapter) {
      throw new Error("No GPU adapter found.");
    }

    const device = await adapter.requestDevice();
    if (this.disposed) {
      device.destroy();
      return;
    }
    this.device = device;
    device.lost.then((info: { message: string }) => {
      if (this.disposed) return;
      this.dispose();
      this.reportError(new Error(info.message || 'The GPU device was lost.'));
    });
    
    this.device.addEventListener('uncapturederror', (event: any) => {
      this.dispose();
      this.reportError(event.error);
    });

    this.context = this.canvas.getContext('webgpu');

    if (!this.context || !this.device) {
      throw new Error("Could not initialize WebGPU context.");
    }

    const presentationFormat = (navigator as any).gpu.getPreferredCanvasFormat();
    this.context.configure({
      device: this.device,
      format: presentationFormat,
      alphaMode: 'premultiplied',
    });

    const shaderModule = this.device.createShaderModule({
      label: 'Caustic Shader',
      code: CAUSTIC_SHADER,
    });

    const compilation = await shaderModule.getCompilationInfo();
    if (this.disposed) return;
    const errors = compilation.messages.filter((message: { type: string }) => message.type === 'error');
    if (errors.length) throw new Error(errors.map((error: { message: string }) => error.message).join('\n'));

    // 1. Uniforms
    const uniformBufferSize = 64; 
    this.uniformBuffer = this.device.createBuffer({
      size: uniformBufferSize,
      usage: (window as any).GPUBufferUsage.UNIFORM | (window as any).GPUBufferUsage.COPY_DST,
    });

    const bindGroupLayout = this.device.createBindGroupLayout({
      entries: [{
        binding: 0,
        visibility: (window as any).GPUShaderStage.VERTEX | (window as any).GPUShaderStage.FRAGMENT,
        buffer: { type: 'uniform' },
      }],
    });

    const pipelineLayout = this.device.createPipelineLayout({
      bindGroupLayouts: [bindGroupLayout],
    });

    this.bindGroup = this.device.createBindGroup({
      layout: bindGroupLayout,
      entries: [{
        binding: 0,
        resource: { buffer: this.uniformBuffer },
      }],
    });

    // 2. Caustic Pipeline (Points)
    this.pipeline = this.device.createRenderPipeline({
      label: 'Caustic Pipeline',
      layout: pipelineLayout,
      vertex: {
        module: shaderModule,
        entryPoint: 'vs_main',
      },
      fragment: {
        module: shaderModule,
        entryPoint: 'fs_main',
        targets: [{
          format: presentationFormat,
          blend: {
            // Additive blending for light accumulation
            color: { srcFactor: 'one', dstFactor: 'one', operation: 'add' },
            alpha: { srcFactor: 'one', dstFactor: 'one', operation: 'add' },
          },
        }],
      },
      primitive: {
        topology: 'point-list',
      },
    });

    // 3. Surface Pipeline (Solid Mesh)
    this.initSurfaceGeometry();

    this.surfacePipeline = this.device.createRenderPipeline({
      label: 'Surface Pipeline',
      layout: pipelineLayout,
      vertex: {
        module: shaderModule,
        entryPoint: 'vs_surface',
        buffers: [{
           arrayStride: 8, // vec2<f32>
           attributes: [{
             shaderLocation: 0,
             offset: 0,
             format: 'float32x2'
           }]
        }]
      },
      fragment: {
        module: shaderModule,
        entryPoint: 'fs_surface',
        targets: [{
          format: presentationFormat,
          blend: {
             // Standard Transparency (Premultiplied Alpha)
             // Result = Src + Dst * (1 - SrcAlpha)
             color: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha', operation: 'add' },
             alpha: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha', operation: 'add' },
          }
        }],
      },
      primitive: {
        topology: 'triangle-list', 
        cullMode: 'none', 
      },
      depthStencil: undefined 
    });

    this.startAnimation();
  }

  // Create a grid mesh for the surface
  private initSurfaceGeometry() {
     const resolution = 150; 
     const vertices = [];
     const indices = [];

     for (let y = 0; y <= resolution; y++) {
         for (let x = 0; x <= resolution; x++) {
             // UV coordinates -1 to 1
             const u = (x / resolution) * 2 - 1;
             const v = (y / resolution) * 2 - 1;
             vertices.push(u, v);
         }
     }

     const rowSize = resolution + 1;
     
     // Create Triangle List Indices
     for (let y = 0; y < resolution; y++) {
         for (let x = 0; x < resolution; x++) {
             const tl = y * rowSize + x;       
             const tr = y * rowSize + (x + 1); 
             const bl = (y + 1) * rowSize + x; 
             const br = (y + 1) * rowSize + (x + 1); 
             
             indices.push(tl, bl, tr);
             indices.push(tr, bl, br);
         }
     }

     this.surfaceIndexCount = indices.length;

     // Upload to GPU
     const vArray = new Float32Array(vertices);
     this.surfaceVertexBuffer = this.device.createBuffer({
         size: vArray.byteLength,
         usage: (window as any).GPUBufferUsage.VERTEX,
         mappedAtCreation: true
     });
     new Float32Array(this.surfaceVertexBuffer.getMappedRange()).set(vArray);
     this.surfaceVertexBuffer.unmap();

     const iArray = new Uint32Array(indices);
     this.surfaceIndexBuffer = this.device.createBuffer({
         size: iArray.byteLength,
         usage: (window as any).GPUBufferUsage.INDEX,
         mappedAtCreation: true
     });
     new Uint32Array(this.surfaceIndexBuffer.getMappedRange()).set(iArray);
     this.surfaceIndexBuffer.unmap();
  }

  updateParams(newParams: Partial<SimulationParams>) {
    this.params = { ...this.params, ...newParams };
  }

  resize(width: number, height: number) {
    this.canvas.width = Math.max(1, Math.min(width, this.device?.limits.maxTextureDimension2D ?? width));
    this.canvas.height = Math.max(1, Math.min(height, this.device?.limits.maxTextureDimension2D ?? height));
  }

  private startAnimation() {
    const frame = (time: number) => {
      if (this.disposed) return;
      try {
        this.render(time * 0.001);
        this.animationId = requestAnimationFrame(frame);
      } catch (error) {
        this.dispose();
        this.reportError(error);
      }
    };
    this.animationId = requestAnimationFrame(frame);
  }

  private render(time: number) {
    if (!this.device || !this.context || !this.pipeline || !this.uniformBuffer || !this.bindGroup) return;

    const typeIdMap: Record<CatastropheType, number> = {
      [CatastropheType.Fold]: 0,
      [CatastropheType.Cusp]: 1,
      [CatastropheType.Swallowtail]: 2,
      [CatastropheType.EllipticUmbilic]: 3,
      [CatastropheType.HyperbolicUmbilic]: 4,
      [CatastropheType.Water]: 5,
    };

    // Correct alignment for STD140 / WGSL
    const uniforms = new Float32Array([
      time,
      0, // Padding
      this.canvas.width,
      this.canvas.height,
      this.params.intensity,
      this.params.scale,
      this.params.paramA,
      this.params.paramB,
      this.params.distortion,
      typeIdMap[this.params.type],
      0, 0 // Extra Padding
    ]);

    this.device.queue.writeBuffer(this.uniformBuffer, 0, uniforms);

    const commandEncoder = this.device.createCommandEncoder();
    const textureView = this.context.getCurrentTexture().createView();

    const renderPassDescriptor: any = {
      colorAttachments: [{
        view: textureView,
        clearValue: { r: 0.0, g: 0.03, b: 0.08, a: 1.0 }, // Deep Blue Background
        loadOp: 'clear',
        storeOp: 'store',
      }],
    };

    const passEncoder = commandEncoder.beginRenderPass(renderPassDescriptor);
    
    // 1. Draw Caustics (The light on the floor)
    passEncoder.setPipeline(this.pipeline);
    passEncoder.setBindGroup(0, this.bindGroup);
    passEncoder.draw(this.params.pointCount, 1, 0, 0);

    // 2. Draw Surface (The water itself) - Optional
    if (this.params.showSurface) {
        passEncoder.setPipeline(this.surfacePipeline);
        passEncoder.setBindGroup(0, this.bindGroup);
        passEncoder.setVertexBuffer(0, this.surfaceVertexBuffer);
        passEncoder.setIndexBuffer(this.surfaceIndexBuffer, 'uint32');
        passEncoder.drawIndexed(this.surfaceIndexCount, 1, 0, 0, 0);
    }

    passEncoder.end();

    this.device.queue.submit([commandEncoder.finish()]);
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    if (this.animationId !== null) cancelAnimationFrame(this.animationId);
    this.animationId = null;
    this.uniformBuffer?.destroy();
    this.surfaceVertexBuffer?.destroy();
    this.surfaceIndexBuffer?.destroy();
    this.context?.unconfigure();
    this.device?.destroy();
  }
}
