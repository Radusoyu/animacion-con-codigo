// Plantilla: borra esto y dibuja tu película. pinta(t) depende solo de t.
const g = document.getElementById('c').getContext('2d');
window.listo = Promise.resolve();
window.pinta = (t) => { g.fillStyle = '#17161c'; g.fillRect(0, 0, 1080, 1920); g.fillStyle = '#B9A7F0'; g.beginPath(); g.arc(540, 960 + 200 * Math.sin(t * 2), 160, 0, 7); g.fill(); };
