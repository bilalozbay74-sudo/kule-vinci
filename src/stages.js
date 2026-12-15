import { CONFIG } from './config.js';

export const STAGES = Object.freeze([
  { id: 'noon',      name: 'Öğlen',  skyTop: '#4aa8ff', skyBottom: '#bfe6ff', blockColor: '#f2b134', body: null },
  { id: 'afternoon', name: 'İkindi', skyTop: '#f0a948', skyBottom: '#ffe2a8', blockColor: '#e8893a', body: null },
  { id: 'evening',   name: 'Akşam',  skyTop: '#5b3c88', skyBottom: '#ff8a5c', blockColor: '#d9644a', body: null },
  { id: 'night',     name: 'Gece',   skyTop: '#0b1033', skyBottom: '#23306b', blockColor: '#6c7fd8', body: null },
  { id: 'moon',      name: 'Ay',     skyTop: '#000004', skyBottom: '#0d0d1c', blockColor: '#c9c9d4', body: { color: '#d8d8e0', radius: 0.30 } },
  { id: 'mars',      name: 'Mars',   skyTop: '#05010a', skyBottom: '#1c0a08', blockColor: '#d0573a', body: { color: '#c1440e', radius: 0.32 } },
  { id: 'venus',     name: 'Venüs',  skyTop: '#07050a', skyBottom: '#2a2210', blockColor: '#e6c36a', body: { color: '#e8cf8a', radius: 0.36 } },
  { id: 'mercury',   name: 'Merkür', skyTop: '#06060a', skyBottom: '#1a1a22', blockColor: '#9a9aa6', body: { color: '#8c8c96', radius: 0.26 } },
  { id: 'sun',       name: 'Güneş',  skyTop: '#2a0a00', skyBottom: '#ff7a00', blockColor: '#ffd23f', body: { color: '#ffb300', radius: 0.55 } },
]);

export const TOTAL_BLOCKS = STAGES.length * CONFIG.BLOCKS_PER_STAGE;

export function ropeStartForStage(stageIndex, baseLength) {
  return baseLength * (1 + CONFIG.ROPE_STAGE_STEP * stageIndex);
}
