// Inspirado en https://uiverse.io/amir_6539/red-duck-82
// Generar las texturas durante la compilación evita trabajo de JS en el navegador.
const size = 768;
function texture(count: number, radius: number) {
  let seed = 6539 + count;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const stars = Array.from({ length: count }, () => {
    const x = Math.floor(random() * size);
    const y = Math.floor(random() * size);
    const opacity = (0.35 + random() * 0.65).toFixed(2);
    return `<circle cx="${x}" cy="${y}" r="${radius}" opacity="${opacity}"/>`;
  });
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" fill="white">${stars.join('')}</svg>`;
  return svg;
}

export function getStaticPaths() {
  return [
    { params: { layer: 'small' }, props: { count: 200, radius: 0.65 } },
    { params: { layer: 'medium' }, props: { count: 55, radius: 1 } },
    { params: { layer: 'large' }, props: { count: 16, radius: 1.5 } },
  ];
}

export function GET({ props }: { props: { count: number; radius: number } }) {
  return new Response(texture(props.count, props.radius), {
    headers: { 'Content-Type': 'image/svg+xml' },
  });
}