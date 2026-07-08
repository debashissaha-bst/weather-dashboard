

let canvas = null;
let ctx = null;
let animationId = null;
let particles = [];
let weatherState = 'clear-day';
let width = window.innerWidth;
let height = window.innerHeight;


class RainParticle {
  constructor() {
    this.reset();
  }
  reset() {
    this.x = Math.random() * width;
    this.y = Math.random() * -height;
    this.length = Math.random() * 20 + 15;
    this.speed = Math.random() * 10 + 12;
    this.opacity = Math.random() * 0.4 + 0.2;
    this.weight = Math.random() * 1 + 1.5;
  }
  update() {
    this.y += this.speed;
    this.x += this.weight; 
    if (this.y > height || this.x > width) {
      this.reset();
    }
  }
  draw() {
    ctx.beginPath();
    ctx.strokeStyle = `rgba(186, 230, 253, ${this.opacity})`;
    ctx.lineWidth = 1.5;
    ctx.moveTo(this.x, this.y);
    ctx.lineTo(this.x + this.weight * 2, this.y + this.length);
    ctx.stroke();
  }
}

class SnowParticle {
  constructor() {
    this.reset();
  }
  reset() {
    this.x = Math.random() * width;
    this.y = Math.random() * -height;
    this.r = Math.random() * 3 + 1;
    this.speed = Math.random() * 1 + 1;
    this.density = Math.random() * 20;
    this.opacity = Math.random() * 0.5 + 0.3;
  }
  update(tick) {
    this.y += this.speed;
    this.x += Math.sin(tick * 0.02 + this.density) * 0.5; 
    if (this.y > height) {
      this.reset();
    }
  }
  draw() {
    ctx.beginPath();
    ctx.fillStyle = `rgba(255, 255, 255, ${this.opacity})`;
    ctx.arc(this.x, this.y, this.r, 0, Math.PI * 2);
    ctx.fill();
  }
}

class StarParticle {
  constructor() {
    this.x = Math.random() * width;
    this.y = Math.random() * height;
    this.r = Math.random() * 1.2 + 0.5;
    this.twinkleSpeed = Math.random() * 0.02 + 0.005;
    this.phase = Math.random() * Math.PI * 2;
  }
  update() {
    this.phase += this.twinkleSpeed;
  }
  draw() {
    const alpha = (Math.sin(this.phase) + 1) / 2 * 0.7 + 0.3;
    ctx.beginPath();
    ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
    ctx.arc(this.x, this.y, this.r, 0, Math.PI * 2);
    ctx.fill();
  }
}

class CloudParticle {
  constructor() {
    this.reset();
    this.x = Math.random() * width;
  }
  reset() {
    this.x = -200;
    this.y = Math.random() * (height * 0.5);
    this.r = Math.random() * 80 + 60;
    this.speed = Math.random() * 0.15 + 0.05;
    this.opacity = Math.random() * 0.06 + 0.03;
  }
  update() {
    this.x += this.speed;
    if (this.x - this.r > width) {
      this.reset();
    }
  }
  draw() {
    ctx.beginPath();
    const grad = ctx.createRadialGradient(this.x, this.y, 10, this.x, this.y, this.r);
    grad.addColorStop(0, `rgba(255, 255, 255, ${this.opacity})`);
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = grad;
    ctx.arc(this.x, this.y, this.r, 0, Math.PI * 2);
    ctx.fill();
  }
}

class SunRayParticle {
  constructor() {
    this.reset();
  }
  reset() {
    this.x = Math.random() * width;
    this.y = Math.random() * height;
    this.r = Math.random() * 150 + 100;
    this.speed = Math.random() * 0.1 + 0.05;
    this.opacity = Math.random() * 0.03 + 0.01;
    this.growPhase = Math.random() * Math.PI * 2;
  }
  update() {
    this.y -= this.speed;
    this.growPhase += 0.005;
    if (this.y + this.r < 0) {
      this.y = height + this.r;
    }
  }
  draw() {
    const scale = (Math.sin(this.growPhase) + 1) / 2 * 0.3 + 0.85;
    ctx.beginPath();
    const grad = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, this.r * scale);
    grad.addColorStop(0, `rgba(251, 191, 36, ${this.opacity})`);
    grad.addColorStop(1, 'rgba(251, 191, 36, 0)');
    ctx.fillStyle = grad;
    ctx.arc(this.x, this.y, this.r * scale, 0, Math.PI * 2);
    ctx.fill();
  }
}

class FogParticle {
  constructor() {
    this.reset();
    this.x = Math.random() * width;
  }
  reset() {
    this.x = Math.random() * width;
    this.y = height - (Math.random() * height * 0.4);
    this.vx = Math.random() * 0.4 - 0.2;
    this.vy = Math.random() * 0.2 - 0.1;
    this.r = Math.random() * 120 + 80;
    this.opacity = Math.random() * 0.04 + 0.02;
  }
  update() {
    this.x += this.vx;
    this.y += this.vy;
    if (this.x < -this.r) this.x = width + this.r;
    if (this.x > width + this.r) this.x = -this.r;
    if (this.y < height - height * 0.5) this.y = height;
    if (this.y > height) this.y = height - height * 0.5;
  }
  draw() {
    ctx.beginPath();
    const grad = ctx.createRadialGradient(this.x, this.y, 10, this.x, this.y, this.r);
    grad.addColorStop(0, `rgba(226, 232, 240, ${this.opacity})`);
    grad.addColorStop(1, 'rgba(226, 232, 240, 0)');
    ctx.fillStyle = grad;
    ctx.arc(this.x, this.y, this.r, 0, Math.PI * 2);
    ctx.fill();
  }
}


export function initThemeEngine() {
  canvas = document.getElementById('weather-canvas');
  if (!canvas) return;
  
  ctx = canvas.getContext('2d');
  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);
  
  
  let tick = 0;
  function animate() {
    tick++;
    ctx.clearRect(0, 0, width, height);

    
    if (weatherState === 'stormy' && Math.random() < 0.003) {
      triggerLightningFlash();
    }

    particles.forEach(p => {
      p.update(tick);
      p.draw();
    });

    animationId = requestAnimationFrame(animate);
  }
  animate();
}


function resizeCanvas() {
  width = window.innerWidth;
  height = window.innerHeight;
  if (canvas) {
    canvas.width = width;
    canvas.height = height;
  }
  setupParticles(weatherState);
}


function triggerLightningFlash() {
  const overlay = document.getElementById('bg-overlay');
  if (!overlay) return;
  overlay.style.backgroundColor = 'rgba(255, 255, 255, 0.85)';
  setTimeout(() => {
    overlay.style.backgroundColor = '';
    setTimeout(() => {
      if (Math.random() < 0.5) {
        overlay.style.backgroundColor = 'rgba(255, 255, 255, 0.7)';
        setTimeout(() => overlay.style.backgroundColor = '', 60);
      }
    }, 80);
  }, 100);
}


function setupParticles(state) {
  particles = [];
  let count = 0;
  
  switch (state) {
    case 'clear-day':
      count = 20;
      for (let i = 0; i < count; i++) particles.push(new SunRayParticle());
      break;
    case 'clear-night':
      count = 80;
      for (let i = 0; i < count; i++) particles.push(new StarParticle());
      break;
    case 'cloudy':
      count = 15;
      for (let i = 0; i < count; i++) particles.push(new CloudParticle());
      break;
    case 'rainy':
      count = 120;
      for (let i = 0; i < count; i++) particles.push(new RainParticle());
      break;
    case 'stormy':
      count = 140;
      for (let i = 0; i < count; i++) particles.push(new RainParticle());
      break;
    case 'snowy':
      count = 60;
      for (let i = 0; i < count; i++) particles.push(new SnowParticle());
      break;
    case 'fog':
      count = 25;
      for (let i = 0; i < count; i++) particles.push(new FogParticle());
      break;
  }
}


export function setWeatherTheme(state) {
  weatherState = state;
  
  
  document.body.className = '';
  document.body.classList.add(`weather-${state}`);
  
  setupParticles(state);
}
