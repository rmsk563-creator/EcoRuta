import { jsPDF } from 'jspdf';
import logo from '../../../assets/logo-ecoruta.png?inline';
import { formatKm, methodology, type ReportDocument } from '../../data/reports';

// Helvetica WinAnsi preserves Spanish accents. Use CO2 in the selectable PDF text.
const printable = (text: string) => text.replaceAll('₂','2').replaceAll('×','x').replaceAll('–','-');
const left = 16, right = 194;
const width = right-left;
const floor = 274;

export function buildPdf(report: ReportDocument, image?: { data: string; width: number; height: number }) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4', compress: true });
  doc.setCreationDate("D:19700101000000+00'00'");
  doc.setProperties({ title: 'Informe EcoRuta', creator: 'EcoRuta' });
  let y = 17;
  const font = (size: number, bold = false) => { doc.setFont('helvetica', bold ? 'bold' : 'normal'); doc.setFontSize(size); doc.setTextColor('#17362d'); };
  const header = () => {
    if (image) {
      const scale = 13/Math.max(image.width,image.height);
      doc.addImage(image.data,'PNG',left,y,image.width*scale,image.height*scale);
    }
    font(12,true); doc.text('EcoRuta',left+(image ? 17 : 0),y+8);
    y += 22;
  };
  const space = (height: number) => {
    if (y+height <= floor) return;
    doc.addPage(); y = 17; header();
  };
  const text = (value: string, size = 10, bold = false) => {
    font(size,bold);
    const lines: string[] = doc.splitTextToSize(printable(value),width);
    const step = size*.43;
    for (const line of lines) {
      space(step+2); font(size,bold); doc.text(line,left,y); y += step;
    }
    y += 2;
  };
  const section = (title: string) => { space(17); y+=3; text(title,13,true); };
  header();
  text(report.title,25,true);
  if (report.label) text(report.label,13);
  if (report.partial) text('Periodo en curso. Comparación con el periodo anterior completo.');
  if (report.generated) text(`Fecha de generación: ${report.generated}`);
  y+=4;
  const cardWidth = (width-5)/2;
  for (let i=0;i<report.metrics.length;i+=2) {
    space(22);
    report.metrics.slice(i,i+2).forEach((metric,index) => {
      const x=left+index*(cardWidth+5);
      doc.setFillColor('#e9f4ed'); doc.roundedRect(x,y,cardWidth,19,3,3,'F');
      font(9); doc.text(printable(metric.label),x+4,y+6);
      font(14,true); doc.text(printable(metric.value),x+4,y+14);
    });
    y+=21;
  }
  const bars = (title: string, rows: { label?: string; value: number }[]) => {
    if (!rows.length) return;
    section(title);
    const max=rows.reduce((largest,row)=>Math.max(largest,row.value),1);
    rows.forEach(row => {
      space(8);
      font(8); doc.text(printable(row.label ?? ''),left,y);
      doc.setFillColor('#277b59'); doc.rect(left+37,y-2,Math.max(.2,row.value/max*110),3,'F');
      doc.text(formatKm(row.value),right,y,{align:'right'});
      y+=7;
    });
  };
  bars('Distribución por modalidad',report.modes);
  bars('Evolución de distancia GPS',report.chart);
  if (report.comparison) { section('Comparación'); text(report.comparison); }
  if (report.goals.length) { section('Cumplimiento de metas'); report.goals.forEach(item => text(item)); }
  if (report.badges.length) { section('Insignias del periodo · todas las modalidades'); report.badges.forEach(item => text(item)); }
  if (report.streak) { section('Constancia'); text(report.streak); }
  section('Metodología ambiental');
  text(methodology);
  text('La distancia GPS y el tiempo activo excluyen los valores estimados de las rutas planificadas. El factor de emisiones es aproximado.');
  const pages = doc.getNumberOfPages();
  for (let page=1;page<=pages;page++) {
    doc.setPage(page); font(9);
    doc.text(`${page} / ${pages}`,right,287,{align:'right'});
  }
  return doc;
}

export async function renderPdf(report: ReportDocument) {
  const image = new Image();
  image.src = logo;
  await image.decode();
  return buildPdf(report,{data:logo,width:image.naturalWidth,height:image.naturalHeight}).output('blob');
}
