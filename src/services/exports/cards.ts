import logo from '../../../assets/logo-ecoruta.png?inline';
import { achievementGlyphs } from '../../components/AchievementViews';
import type { CardModel } from '../../data/reports';

export const cardSizes = { square: [1080,1080], portrait: [1080,1350], story: [1080,1920] } as const;
export const cardStyles = {
  eco: ['Verde Eco','#0b3528','#f3fff7','#9cf2bb'],
  minimal: ['Claro minimalista','#f1f6f0','#132a21','#197351'],
  ocean: ['Azul Océano','#0c2a45','#eefaff','#91dbff'],
  purple: ['Morado','#281d43','#fcf5ff','#d1baff'],
  dark: ['Oscuro premium','#171e1e','#f8f9f2','#dce191'],
} as const;
export type CardSize = keyof typeof cardSizes;
export type CardStyle = keyof typeof cardStyles;

function wrap(ctx: CanvasRenderingContext2D, content: string, width: number) {
  const lines: string[] = [];
  for (const word of content.split(/\s+/)) {
    const last = lines.at(-1);
    if (last && ctx.measureText(`${last} ${word}`).width <= width) lines[lines.length - 1] += ` ${word}`;
    else lines.push(word);
  }
  return lines;
}

export async function renderCard(data: CardModel, format: CardSize, style: CardStyle) {
  const canvas = document.createElement('canvas');
  [canvas.width,canvas.height] = cardSizes[format];
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('El dispositivo no puede generar la tarjeta.');
  const [,background,ink,accent] = cardStyles[style];
  const inset = 96;
  const top = format === 'story' ? 220 : 86;
  const bottom = canvas.height - (format === 'story' ? 220 : 74);
  ctx.fillStyle = background;
  ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.strokeStyle = accent;
  ctx.globalAlpha = .13;
  ctx.lineWidth = 3;
  ctx.save();
  ctx.beginPath();
  ctx.rect(inset-22,top-22,canvas.width-2*(inset-22),bottom-top+44);
  ctx.clip();
  for (const radius of [150,220,290]) {
    ctx.beginPath();
    ctx.ellipse(875,bottom-138,radius,radius*.72,-.32,0,Math.PI*2);
    ctx.stroke();
  }
  ctx.restore();
  ctx.globalAlpha = .26;
  ctx.lineWidth = 2;
  ctx.strokeRect(inset-22,top-22,canvas.width-2*(inset-22),bottom-top+44);
  ctx.globalAlpha = 1;
  const original = new Image();
  original.src = logo;
  await original.decode();
  const ratio = 70 / Math.max(original.naturalWidth,original.naturalHeight);
  ctx.drawImage(original,inset,top,original.naturalWidth*ratio,original.naturalHeight*ratio);
  const text = (value: string, x: number, y: number, font: string, color: string = ink) => {
    ctx.fillStyle = color;
    ctx.font = font;
    ctx.fillText(value,x,y);
  };
  text('EcoRuta',inset+92,top+49,'650 42px system-ui');
  const leadTop = top + (format === 'story' ? 152 : format === 'portrait' ? 58 : 0);
  text(data.title,inset,leadTop+158,'600 40px system-ui',accent);
  const leadWidth = data.emblem ? 705 : 880;
  ctx.font = '760 86px system-ui';
  const lines = wrap(ctx,data.lead,leadWidth);
  const lineHeight = 96;
  lines.slice(0,3).forEach((line,i) => text(line,inset,leadTop+268+i*lineHeight,'760 86px system-ui'));
  let y = leadTop+300+(Math.min(lines.length,3)-1)*lineHeight;
  if (data.subtitle) {
    ctx.font = '500 33px system-ui';
    for (const line of wrap(ctx,data.subtitle,880).slice(0,2)) { y+=40; text(line,inset,y,'500 33px system-ui'); }
  }
  if (data.emblem) {
    const glyphIndex = data.emblem.level ? (data.emblem.index*2+2)%achievementGlyphs.length : data.emblem.index%achievementGlyphs.length;
    ctx.save();
    ctx.translate(835,leadTop+155);
    ctx.scale(1.8,1.8);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    ctx.stroke(new Path2D(data.emblem.level ? 'M36 3 64 20v31L36 69 8 51V20z' : 'M36 4c18 0 32 14 32 32S54 68 36 68 4 54 4 36 18 4 36 4z'));
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.stroke(new Path2D(achievementGlyphs[glyphIndex]));
    ctx.restore();
  }
  y += 82;
  const rowHeight = Math.min(format === 'square' ? 104 : 126, (bottom-y-95)/Math.max(1,Math.ceil(data.metrics.length/2)));
  data.metrics.slice(0,8).forEach((metric,index) => {
    const x = inset+(index%2)*450;
    const row = y+Math.floor(index/2)*rowHeight;
    text(metric.label,x,row,'550 26px system-ui',accent);
    text(metric.value,x,row+44,'680 37px system-ui');
  });
  y += Math.ceil(data.metrics.length/2)*rowHeight;
  if (data.paths?.length) {
    const scale = Math.min(1, Math.max(.25,(bottom-y-106)/210));
    ctx.save();
    ctx.translate(inset+40,y);
    ctx.scale(scale,scale);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const path of data.paths) {
      ctx.beginPath();
      path.forEach(([x,y],i) => i ? ctx.lineTo(x,y) : ctx.moveTo(x,y));
      ctx.stroke();
    }
    ctx.restore();
  }
  if (data.note) {
    ctx.font = '500 24px system-ui';
    const lines = wrap(ctx,data.note,880);
    lines.forEach((line,i) => text(line,inset,bottom-(lines.length-i-1)*31,'500 24px system-ui'));
  }
  return new Promise<Blob>((resolve,reject) =>
    canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('No se pudo exportar el PNG.')), 'image/png'));
}
