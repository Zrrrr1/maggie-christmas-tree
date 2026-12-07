// Transparent luminous lettering, with no dark plate, shadow or particle mask.
export async function addHeartName(THREE, heartGroup, options = {}) {
  const text = options.name || 'Maggie';
  const font = new FontFace('Maggie Cormorant', 'url(./fonts/cormorant-maggie.ttf)', {
    style: 'italic', weight: '500',
  });
  await font.load();
  document.fonts.add(font);

  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 448;
  const context = canvas.getContext('2d');
  context.clearRect(0, 0, canvas.width, canvas.height);
  context.font = 'italic 500 250px "Maggie Cormorant"';
  context.textAlign = 'center';
  context.textBaseline = 'alphabetic';
  context.fillStyle = options.nameColor || '#fff2ce';
  const initialWidth = context.measureText(text).width;
  if (initialWidth > 880) context.font = `italic 500 ${250 * 880 / initialWidth}px "Maggie Cormorant"`;
  const metrics = context.measureText(text);
  const baseline = canvas.height / 2 + (metrics.actualBoundingBoxAscent - metrics.actualBoundingBoxDescent) / 2;
  context.fillText(text, canvas.width / 2, baseline);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    depthTest: false,
    opacity: 0.96,
    toneMapped: false,
  });
  const name = new THREE.Sprite(material);
  name.name = `${text} — Cormorant Garamond Italic`;
  const width = options.nameWidth || 1.85;
  name.scale.set(width, width * canvas.height / canvas.width, 1);
  name.position.set(0, 0.02, 0);
  name.renderOrder = 3;
  heartGroup.add(name);
  return name;
}
