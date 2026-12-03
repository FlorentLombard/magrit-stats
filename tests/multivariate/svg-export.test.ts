// @vitest-environment jsdom
import {describe,it,expect} from 'vitest';
import * as Plot from '@observablehq/plot';
import {mainPlotSvg,composePlotSvg,correlationCircleDimensions} from '../../src/multivariate/svg-export';
describe('Scientific figure exports',()=>{
 it('exports the plot rather than its continuous legend',()=>{
  const figure=document.createElement('figure');figure.innerHTML='<svg width="240" height="50" viewBox="0 0 240 50"></svg><svg width="600" height="600" viewBox="0 0 600 600"><circle cx="300" cy="300" r="100"/></svg>';
  const main=mainPlotSvg(figure);expect(main.querySelector('circle')).not.toBeNull();
  const combined=composePlotSvg(main,'Correlation circle');expect(combined.getAttribute('width')).toBe('600');expect(Number(combined.getAttribute('height'))).toBeGreaterThan(650);expect(combined.querySelectorAll('svg')).toHaveLength(2);expect(combined.textContent).toContain('Correlation circle');
 });
 it('preserves categorical legend labels in the vector export',()=>{
  const figure=document.createElement('figure');figure.innerHTML='<div><span><svg width="15" height="15" fill="#4477aa"><rect width="15" height="15"/></svg>Cluster 1</span></div><svg width="760" height="400"><circle cx="50" cy="50" r="3"/></svg>';
  const combined=composePlotSvg(mainPlotSvg(figure),'Profiles');expect(combined.textContent).toContain('Cluster 1');expect(combined.querySelector('rect')?.parentElement?.getAttribute('fill')).toBe('#4477aa');
 });
 it('uses equal SVG scales so the unit correlation circle is round',()=>{
  const plot=Plot.plot({...correlationCircleDimensions,x:{domain:[-1.15,1.15]},y:{domain:[-1.15,1.15]},marks:[Plot.line([[0,0],[1,1]])]});
  const sx=plot.scale('x')!,sy=plot.scale('y')!;
  expect(Math.abs(sx.apply!(1)-sx.apply!(0))).toBeCloseTo(Math.abs(sy.apply!(1)-sy.apply!(0)),10);
 });
});
