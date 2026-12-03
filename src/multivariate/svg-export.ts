/** Locate the actual plot rather than a gradient legend or a color swatch. */
export function mainPlotSvg(plot: Element): SVGSVGElement {
  if (plot.tagName.toLowerCase() === 'svg') return plot as SVGSVGElement;
  const candidates = Array.from(plot.querySelectorAll('svg')) as SVGSVGElement[];
  const best = candidates.sort((a,b) =>
    Number(b.getAttribute('width')) * Number(b.getAttribute('height')) -
    Number(a.getAttribute('width')) * Number(a.getAttribute('height')))[0];
  if (!best) throw new Error('Graphique SVG absent / Missing SVG plot.');
  return best;
}
/** Export chart title, existing legends and plot as one standalone vector image. */
export function composePlotSvg(svg: SVGSVGElement, title: string): SVGSVGElement {
  const ns='http://www.w3.org/2000/svg',width=Number(svg.getAttribute('width')||760),height=Number(svg.getAttribute('height')||400);
  const outer=document.createElementNS(ns,'svg');outer.setAttribute('xmlns',ns);outer.setAttribute('width',String(width));
  const label=document.createElementNS(ns,'text');label.setAttribute('x','15');label.setAttribute('y','23');label.setAttribute('font-family','sans-serif');label.setAttribute('font-size','15');label.setAttribute('fill','#263238');label.textContent=title;outer.appendChild(label);
  let offset=36,cursor=15,rowHeight=0;
  const figure=svg.parentElement?.tagName.toLowerCase()==='figure'?svg.parentElement:null;
  if(figure){
    for(const legend of Array.from(figure.querySelectorAll('svg')) as SVGSVGElement[]){
      if(legend===svg||svg.contains(legend))continue;
      const w=Number(legend.getAttribute('width')||15),h=Number(legend.getAttribute('height')||15);
      if(w>100){if(cursor>15){offset+=rowHeight+8;cursor=15;rowHeight=0;}const copy=legend.cloneNode(true) as SVGSVGElement;copy.setAttribute('x','15');copy.setAttribute('y',String(offset));outer.appendChild(copy);offset+=h+10;}
      else{
        const name=legend.parentElement?.textContent?.trim()||'';const itemWidth=w+12+name.length*7;
        if(cursor+itemWidth>width){offset+=rowHeight+8;cursor=15;rowHeight=0;}
        const copy=legend.cloneNode(true) as SVGSVGElement;copy.setAttribute('x',String(cursor));copy.setAttribute('y',String(offset));outer.appendChild(copy);
        const text=document.createElementNS(ns,'text');text.setAttribute('x',String(cursor+w+5));text.setAttribute('y',String(offset+h-2));text.setAttribute('font-size','12');text.setAttribute('font-family','sans-serif');text.setAttribute('fill','#263238');text.textContent=name;outer.appendChild(text);cursor+=itemWidth;rowHeight=Math.max(rowHeight,h);
      }
    }
  }
  offset+=rowHeight?rowHeight+10:0;
  const main=svg.cloneNode(true) as SVGSVGElement;main.setAttribute('x','0');main.setAttribute('y',String(offset));outer.appendChild(main);
  outer.setAttribute('height',String(height+offset));outer.setAttribute('viewBox',`0 0 ${width} ${height+offset}`);outer.style.background='white';return outer;
}
export const correlationCircleDimensions={width:600,height:600,marginLeft:55,marginRight:55,marginTop:55,marginBottom:55};
