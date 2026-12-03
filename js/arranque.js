'use strict';
/* Arranque del juego: se carga el último para que todo lo anterior ya exista. */

$('#ciclos').innerHTML = '<img src="img/motos/moto-azul.png" alt=""><img src="img/motos/moto-roja.png" alt="">';
$('.penalizacion').textContent = `Cada error: −${PENALIZACION_XP} XP`;
$('#referencias').innerHTML = TODAS_REFS.map((r, i) =>
  `<p>[${i + 1}] ${escapar(r)} ${TODAS_URLS[i] ? `<a href="${TODAS_URLS[i]}" target="_blank" rel="noopener">${REF_ES_BUSQUEDA[i] ? 'Buscar la fuente ↗' : 'Abrir fuente ↗'}</a>` : '<small>(documento propio)</small>'}</p>`).join('');

// Botones de la barra superior: volver al inicio (sin perder el progreso) y ver notas.
$('#boton-inicio').addEventListener('click', mostrarPortada);
$('#boton-notas').addEventListener('click', mostrarNotas);

// Los navegadores bloquean el audio hasta que el usuario hace algo. Si el intento de la portada fue bloqueado,
// la música arranca con el primer toque, clic o tecla (en cualquier parte de la página).
const EVENTOS_GESTO = ['pointerdown', 'keydown', 'touchstart'];
function activarMusicaConGesto() {
  if (!sonidoActivo || !pistaActual) return;
  const pista = pistas[pistaActual];
  if (!pista.paused) { quitarEscuchasDeGesto(); return; }
  pista.play()
    .then(() => { document.body.removeAttribute('data-audio'); quitarEscuchasDeGesto(); })
    .catch((error) => console.warn('Audio aún bloqueado; se reintentará con el siguiente gesto:', error));
}
function quitarEscuchasDeGesto() {
  EVENTOS_GESTO.forEach((tipo) => document.removeEventListener(tipo, activarMusicaConGesto, true));
}
EVENTOS_GESTO.forEach((tipo) => document.addEventListener(tipo, activarMusicaConGesto, true));

actualizarHud();
mostrarPortada();

// Splash de bienvenida: breve (≈2,4 s). Se puede saltar con un toque, clic o tecla; ese gesto además permite iniciar la música.
(() => {
  const splash = $('#splash');
  if (!splash) return;
  $('.splash-disco').innerHTML = ICONO_DISCO;
  let cerrado = false;
  const cerrar = () => {
    if (cerrado) return;
    cerrado = true;
    splash.classList.add('fuera');
    ['pointerdown', 'keydown'].forEach((tipo) => document.removeEventListener(tipo, cerrar));
    setTimeout(() => splash.remove(), 700);
  };
  ['pointerdown', 'keydown'].forEach((tipo) => document.addEventListener(tipo, cerrar));
  setTimeout(cerrar, 2400);
})();
