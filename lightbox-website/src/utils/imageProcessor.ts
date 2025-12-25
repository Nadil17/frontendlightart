/**
 * Professional Pencil Sketch Generator
 * Uses the industry-standard "Color Dodge" blend method with enhanced shading
 * to create a realistic, high-contrast pencil drawing.
 */

type F32 = Float32Array<ArrayBufferLike>;

export async function generatePencilSketch(imageUrl: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      try {
        const result = createSketch(img);
        resolve(result);
      } catch (error) {
        reject(error);
      }
    };
    img.onerror = reject;
    img.src = imageUrl;
  });
}

function createSketch(img: HTMLImageElement): string {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('Could not get canvas context');

  const { width, height } = img;
  canvas.width = width;
  canvas.height = height;
  ctx.drawImage(img, 0, 0);

  const imageData = ctx.getImageData(0, 0, width, height);
  const data = imageData.data;

  // 1. Create Grayscale
  const gray: F32 = new Float32Array(width * height);
  for (let i = 0; i < data.length; i += 4) {
    // Luminance formula
    gray[i / 4] = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
  }

  // 2. Create Inverted version for blurring
  const inverted: F32 = new Float32Array(width * height);
  for (let i = 0; i < gray.length; i++) {
    inverted[i] = 255 - gray[i];
  }

  // 3. Apply Gaussian Blur (Approximated)
  // Radius scales with image size. Larger radius = broader, softer pencil strokes.
  const radius = Math.max(2, Math.floor(Math.min(width, height) * 0.03));
  const blurred: F32 = multiPassBlur(inverted, width, height, radius);

  // 4. Color Dodge Blend (The core sketch effect)
  const dodge: F32 = new Float32Array(width * height);
  for (let i = 0; i < gray.length; i++) {
    const base = gray[i];
    const blend = blurred[i];
    
    // Color Dodge: base / (1 - blend)
    if (blend === 255) {
      dodge[i] = 255;
    } else {
      dodge[i] = Math.min(255, (base * 255) / (255 - blend));
    }
  }

  // 5. Composite & Texture
  for (let i = 0; i < data.length; i += 4) {
    const idx = i / 4;
    const d = dodge[idx];

    // Gamma correction to darken the sketch lines
    // We use a high gamma (3.5) to strip away the light gray "photo" look
    // and leave only the distinct pencil strokes.
    let final = 255 * Math.pow(d / 255, 3.5);

    // Add Pencil Grain
    // Real pencil sketches have texture. We add noise to the strokes.
    if (final < 250) {
      const noise = (Math.random() - 0.5) * 20;
      final += noise;
    }

    // Clamp
    final = Math.max(0, Math.min(255, final));

    data[i] = final;
    data[i + 1] = final;
    data[i + 2] = final;
    data[i + 3] = 255;
  }

  ctx.putImageData(imageData, 0, 0);
  return canvas.toDataURL('image/jpeg', 0.95);
}

// Fast Multi-pass Box Blur (Approximates Gaussian)
function multiPassBlur(data: F32, width: number, height: number, radius: number): F32 {
  let result: F32 = new Float32Array(data.length);
  result.set(data);
  // 3 passes for high quality
  for (let i = 0; i < 3; i++) {
    result = boxBlurPass(result, width, height, radius);
  }
  return result;
}

function boxBlurPass(data: F32, width: number, height: number, radius: number): F32 {
  const output: F32 = new Float32Array(data.length);
  const temp: F32 = new Float32Array(data.length);
  
  // Horizontal
  for (let y = 0; y < height; y++) {
    let sum = 0;
    const div = radius * 2 + 1;
    
    for (let i = -radius; i <= radius; i++) {
      sum += data[y * width + Math.max(0, Math.min(width - 1, i))];
    }
    
    for (let x = 0; x < width; x++) {
      temp[y * width + x] = sum / div;
      sum -= data[y * width + Math.max(0, x - radius)];
      sum += data[y * width + Math.min(width - 1, x + radius + 1)];
    }
  }
  
  // Vertical
  for (let x = 0; x < width; x++) {
    let sum = 0;
    const div = radius * 2 + 1;
    
    for (let i = -radius; i <= radius; i++) {
      sum += temp[Math.max(0, Math.min(height - 1, i)) * width + x];
    }
    
    for (let y = 0; y < height; y++) {
      output[y * width + x] = sum / div;
      sum -= temp[Math.max(0, y - radius) * width + x];
      sum += temp[Math.min(height - 1, y + radius + 1) * width + x];
    }
  }
  
  return output;
}
