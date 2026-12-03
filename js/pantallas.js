'use strict';
/* Pantallas extra: instrucciones, notas (boletín sobre 20) e historial de errores.
   Depende de juego.js (mostrar, salirDeJuego, SECTORES, ACCIONES, estado...) y progreso.js. */

const escapar = (texto) => String(texto).replace(/[&<>"']/g,
  (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const formatoNota = (nota) => (nota === null ? '—' : `${nota}/20`);

function tablaMinijuegos() {
  return RedGrid.juegos.map((juego, i) => {
    const sector = sectorDeMision(i);
    const mision = i - INICIO_SECTOR[sector];
    return `<tr><td>S${sector + 1} · M${mision + 1}</td><td><b>${escapar(juego.nombre)}</b><br><small>Clásico: ${escapar(juego.clasico)}</small></td>
      <td>${escapar(juego.ayuda)}</td></tr>`;
  }).join('');
}

function mostrarInstrucciones() {
  salirDeJuego();
  document.body.classList.add('en-portada');
  mostrar(`<div class="card instrucciones">
    <h2>Instrucciones</h2>
    <h3>🎯 Objetivo</h3>
    <p>Restaura el Grid dominando cuatro temas de infraestructura de TI: <b>QoS y QoE</b>, <b>monitoreo</b>, <b>análisis de tráfico con Wireshark</b> e <b>infraestructura física y en la nube</b>.</p>
    <h3>🗺️ Cómo se avanza</h3>
    <ol>
      <li>Hay <b>4 sectores (temas)</b> y <b>15 misiones</b>: 3 en QoS/QoE, <b>6 en Monitoreo</b>, 3 en Wireshark y 3 en Infraestructura. Como cada misión vale lo mismo, Monitoreo pesa 40 % de la nota final.</li>
      <li>Cada misión empieza con una <b>historia</b> y una <b>teoría con figuras y citas IEEE [n]</b> (toca la cita para abrir el artículo). Al final de la teoría hay enlaces de <b>Más información</b> con las diapositivas.</li>
      <li>Después de la teoría viene la <b>pantalla de la misión</b> (qué tienes que hacer) y, desde ahí, <b>Iniciar carrera</b>: una <b>carrera de motos de luz en pista circular</b> donde cada pregunta es un obstáculo con tiempo límite. Si fallas o se acaba el tiempo pierdes ${PENALIZACION_XP} XP y el rival avanza.</li>
      <li>Al ganar la carrera consigues una <b>pieza</b> de la película y se muestra una pantalla de <b>desbloqueo</b>: esa pieza abre la siguiente misión.</li>
      <li>Las 3 piezas de un sector se funden en un <b>objeto</b> (💿 Disco de identidad, 🪖 Casco de luz, 🗝️ Llave del portal, 👑 Corona del Grid) que desbloquea el siguiente sector. Arriba ves tus piezas y el % de Grid restaurado.</li>
    </ol>
    <h3>🎮 Minijuegos clásicos (uno por misión)</h3>
    <p>Cada misión tiene un minijuego con temática de la película, para repasar jugando. En cada ronda aparece una pregunta con <b>2 o 3 respuestas (A, B, C)</b> dentro del juego. <b>La primera respuesta que toques decide la ronda</b>: si es correcta suma puntos; si es incorrecta no suma (ni resta). Son 8 rondas: primero tienes tiempo para <b>leer</b> la pregunta (pulsa «¡Listo!» o Enter cuando quieras empezar) y después hasta 45 segundos para jugar. Una barra te muestra el <b>% de avance</b> y, si fallas, lees el porqué antes de seguir. Los juegos del último sector tienen un modo <b>épico</b> con más efectos.</p>
    <table><thead><tr><th>Misión</th><th>Juego</th><th>Cómo se juega</th></tr></thead><tbody>${tablaMinijuegos()}</tbody></table>
    <p class="mu">Controles generales: flechas o WASD, ESPACIO, ratón o toque en pantalla. En el móvil aparecen botones debajo del juego.</p>
    <h3>📊 Calificación</h3>
    <ul>
      <li>Cada minijuego te da una <b>nota sobre 20</b>: 80 % por respuestas correctas y 20 % por tu mejor racha de aciertos seguidos.</li>
      <li>Se guarda tu <b>mejor nota</b> de cada misión. Puedes repetir el juego para mejorarla.</li>
      <li>En <b>📊 Notas</b> ves el promedio de cada tema (sus 3 misiones) y tu <b>promedio general</b>.</li>
    </ul>
    <h3>📓 Historial de errores</h3>
    <p>Cuando fallas en una carrera o en un minijuego, el error queda guardado con tu respuesta, la correcta y <b>por qué</b> no era la tuya. Fallando se aprende: revísalo en <b>📊 Notas → Historial</b>.</p>
    <h3>💾 Progreso y audio</h3>
    <ul>
      <li>Tu progreso (misiones, XP, notas e historial) <b>se guarda solo</b> en este navegador.</li>
      <li>El botón <b>⌂ Inicio</b> te trae aquí sin perder nada: puedes releer las instrucciones y pulsar <b>CONTINUAR</b>.</li>
      <li>El botón 🔊 silencia o activa la música. Los navegadores bloquean el audio automático, así que suena desde tu primer toque o tecla.</li>
    </ul>
    <button class="btn" data-ir="empezar" type="button">▶ ${estado.desbloqueadas > 0 || estado.xp > 0 ? 'CONTINUAR' : 'START'}</button>
    <button class="btn alt" data-ir="inicio" type="button">◀ Volver al inicio</button>
    <p><button class="btn alt peligro" data-ir="reiniciar-todo" type="button">↺ REINICIAR TODO</button></p></div>`);
}

function mostrarNotas() {
  salirDeJuego();
  document.body.classList.remove('en-portada');
  reproducirMusica('menu');
  actualizarHud();
  const general = Progreso.promedioGeneral();
  const secciones = SECTORES.map((sector, s) => `<section class="card tema">
    <h3>${escapar(sector.tema)} <span class="rank">Promedio: ${formatoNota(Progreso.promedioTema(s))}</span> <small class="mu">peso en la nota final: ${Math.round(Progreso.pesoTema(s) * 100)} % (${DISTRIBUCION[s]} de ${TOTAL_MISIONES} misiones)</small></h3>
    <table><thead><tr><th>Misión</th><th>Juego</th><th>Mejor nota</th><th>Intentos</th></tr></thead><tbody>
    ${sector.misiones.map((titulo, m) => {
    const i = globalDe(s, m);
    return `<tr><td>${m + 1}. ${escapar(titulo)}</td><td>${escapar(RedGrid.juegos[i]?.nombre ?? '')}</td>
        <td><b>${formatoNota(Progreso.notaMision(i))}</b></td><td>${Progreso.intentosMision(i)}</td></tr>`;
  }).join('')}</tbody></table></section>`).join('');
  const errores = Progreso.historial().length;
  mostrar(`<h3 class="ttl">Mis notas</h3>
    <p class="ctr">Nota final ponderada: <b class="rank">${formatoNota(Progreso.notaFinal())}</b>
    <small class="mu">(misiones sin jugar cuentan 0 · ${Progreso.calificadas()}/${Progreso.TOTAL_MISIONES} calificadas · promedio de lo jugado: ${formatoNota(general)})</small></p>
    <p class="ctr mu">Cada misión vale lo mismo: el tema con más misiones (Monitoreo, 6 de 15 = 40 %) pesa más en la nota final.</p>
    <div class="boletin">${secciones}</div>
    <p class="ctr"><button class="btn" data-ir="historial" type="button">📓 Historial de errores (${errores})</button>
    <button class="btn alt" data-ir="sectores" type="button">◀ Sectores</button>
    <button class="btn alt peligro" data-ir="reiniciar-todo" type="button">↺ Reiniciar todo</button></p>`);
}

function mostrarHistorial() {
  salirDeJuego();
  document.body.classList.remove('en-portada');
  const lista = Progreso.historial();
  const tarjetas = lista.map((f) => `<article class="fallo">
    <small>${escapar(SECTORES[f.sector]?.tema ?? '')} · Misión ${f.mision + 1} · ${escapar(f.origen)}${f.veces > 1 ? ` · fallada ${f.veces} veces` : ''}</small>
    <p class="q">${escapar(f.pregunta)}</p>
    <p class="aviso">✖ Tu respuesta: ${escapar(f.elegida)}</p>
    <p class="bien">✔ Correcta: ${escapar(f.correcta)}</p>
    <p class="porque">💡 ${escapar(f.porque)}</p></article>`).join('');
  mostrar(`<h3 class="ttl">Historial de errores</h3>
    <p class="mu">Fallando se aprende: aquí está lo que fallaste y por qué.</p>
    ${lista.length ? tarjetas : '<div class="card ctr"><p>Todavía no tienes errores guardados. ¡Sigue así!</p></div>'}
    <p class="ctr"><button class="btn alt" data-ir="notas" type="button">◀ Mis notas</button>
    ${lista.length ? '<button class="btn alt" data-ir="borrar-historial" type="button">🗑 Borrar historial</button>' : ''}</p>`);
}

Object.assign(ACCIONES, {
  instrucciones: mostrarInstrucciones,
  notas: mostrarNotas,
  historial: mostrarHistorial,
  'borrar-historial': () => {
    if (window.confirm('¿Borrar todo el historial de errores?')) Progreso.borrarHistorial();
    mostrarHistorial();
  },
});
