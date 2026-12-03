import { createEffect, onCleanup, type Accessor } from 'solid-js';
import { unwrap } from 'solid-js/store';
import type { Feature } from 'geojson';
import type { ID3Element } from '../global';
import { ID, selection, selectFromFeature } from '../multivariate/store';

export default function bindData(el: SVGElement & ID3Element, data: Accessor<Feature>) {
  const click = (event: MouseEvent) => selectFromFeature(data()?.properties?.[ID], event);
  el.addEventListener('click', click);
  createEffect(() => {
    const key = data()?.properties?.[ID];
    if (key) el.setAttribute('data-stats-id', key);
    el.classList.toggle('mv-selected', !!key && selection().includes(key));
  });
  onCleanup(() => el.removeEventListener('click', click));
  el.__data__ = unwrap(data()); // eslint-disable-line no-param-reassign, no-underscore-dangle
}
