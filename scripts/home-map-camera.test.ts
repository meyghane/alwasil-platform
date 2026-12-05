import test from 'node:test';
import assert from 'node:assert/strict';
import { border, localView, project, touchFrame, zoomBetween } from '../src/components/home/mapCamera';

test('a 5/10/20 km radius fits a narrow mobile map, with more zoom at smaller radii', () => {
 const center = {lat:48.74, lng:2.40}, box = {w:320,h:360};
 const zooms = [5,10,20].map(km => {
  const view = localView(center, km, box);
  const mid = project(center, view.zoom);
  assert.deepEqual(view.center, center);
  for (const p of border(center, km, view.zoom)) {
   assert.ok(Math.abs(mid.x-p.x) <= (box.w-88)/2 + 1e-6);
   assert.ok(Math.abs(mid.y-p.y) <= (box.h-88)/2 + 1e-6);
  }
  return view.zoom;
 });
 assert.ok(zooms[0] > zooms[1] && zooms[1] > zooms[2] && zooms[2] > 8);
});

test('pinching zooms around the midpoint rather than the center of the page', () => {
 const before = touchFrame([{x:-20,y:10},{x:20,y:10}])!;
 const after = touchFrame([{x:-30,y:20},{x:50,y:20}])!;
 const view = { center:{lat:48.74,lng:2.40},zoom:11 };
 const next = zoomBetween(view, before.offset, after.offset, Math.log2(after.span/before.span));
 assert.equal(next.zoom, 12);
 const oldCenter = project(view.center, view.zoom);
 const newCenter = project(next.center, next.zoom);
 assert.ok(Math.abs((oldCenter.x+before.offset.x)*2-newCenter.x-after.offset.x)<1e-6);
 assert.ok(Math.abs((oldCenter.y+before.offset.y)*2-newCenter.y-after.offset.y)<1e-6);
});

test('single finger panning keeps zoom and moves the center', () => {
 const view = { center:{lat:48.74,lng:2.40},zoom:11 };
 const next = zoomBetween(view, {x:0,y:0}, {x:60,y:40}, 0);
 assert.equal(next.zoom, view.zoom);
 assert.ok(next.center.lng < view.center.lng && next.center.lat > view.center.lat);
});
