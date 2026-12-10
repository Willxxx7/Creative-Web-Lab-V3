export function wave(x,z,t,amplitude,frequency){return amplitude*Math.sin(x*frequency+t)*Math.cos(z*frequency+t*.5)}
export function clamp(n,min,max){return Math.max(min,Math.min(max,n))}
