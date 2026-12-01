import {drawPitchRiver} from './pitch-river.mjs';

let pitchTracks;
export async function preparePitch() {
  const response=await fetch('/pitch-tracks.json');
  if(!response.ok)throw Error('Cannot load pitch tracks');
  pitchTracks=await response.json();
}

// now, start and end use the original recording clock, including on the replay.
export function sourceRiver(c,source,start,end,now,box) {
  drawPitchRiver(c,{data:pitchTracks,source,start,end,now,...box});
}

export function clipRiver(c,t,clip,box) {
  sourceRiver(c,clip.asset,clip.sourceStart,clip.sourceEnd,clip.sourceStart+t-clip.filmStart,box);
}
