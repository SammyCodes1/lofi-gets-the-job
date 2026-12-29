export function createParticles() {
  const list = [];

  return {
    burst(x, y, color) {
      for (let i = 0; i < 12; i++) {
        const angle = (i / 12) * Math.PI * 2 + Math.random() * 0.2;
        const speed = 50 + Math.random() * 80;
        list.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0.42,
          max: 0.42,
          color,
          r: 2 + Math.random() * 2.4,
        });
      }
    },
    update(dt) {
      for (const particle of list) {
        particle.life -= dt;
        particle.x += particle.vx * dt;
        particle.y += particle.vy * dt;
      }
      for (let i = list.length - 1; i >= 0; i--) {
        if (list[i].life <= 0) list.splice(i, 1);
      }
    },
    draw(ctx) {
      for (const particle of list) {
        ctx.globalAlpha = Math.max(0, particle.life / particle.max);
        ctx.fillStyle = particle.color;
        ctx.beginPath();
        ctx.arc(particle.x, particle.y, particle.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    },
    clear() {
      list.length = 0;
    },
  };
}
