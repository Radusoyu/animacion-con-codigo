// Todo lo que apetece cambiar está aquí.
export const COLORES = {
  // pelaje
  naranja: '#e2731c', oxido: '#a93d10', miel: '#f3ab4b', crema: '#f2d9ac', marfil: '#fbf0dc', tinta: '#120d12',
  // cara
  iris: '#eba01a', irisClaro: '#ffe25a', irisBorde: '#5a3a0c', nariz: '#b4493f', rosado: '#dd9080', lengua: '#d6485a', encia: '#8e2432', granate: '#4b0a1c', negroBoca: '#14040a',
  // flores, hojas y metal
  carmin: '#b3122f', rosa: '#ea4a70', rosaClaro: '#ffc4c2', hoja: '#1e6a55', hojaClara: '#4d9d74', hojaOscura: '#0c3436', oro: '#d79a3c',
};
export const TERCIOPELO = '#0b2a30';
export const TIGRE = { x: 540, y: 800, escala: 1.03, disco: { x: 540, y: 690, radio: 476 } };

// Segundos en que se cose cada parte [empieza, acaba]
export const TIEMPOS = { disco: [-1.3, 0.7], hojas: [-1.0, 1.0], flores: [-1.3, 0.8], rayas: [-1.3, 1.1], pelo: [-0.85, 1.75], cuerpo: [0.7, 1.55], bigotes: 1.8, oculto: 1.95 };

// Lo que hace el tigre
export const ACTO = { abreOjos: [2.0, 2.2], cogeAire: [2.1, 2.42], ruge: 2.45, calla: [2.95, 3.3], remata: 3.55 };
export const CALIDAD = { muestras: 56, escala: 1.25 };   // más muestras = más limpio y más lento
