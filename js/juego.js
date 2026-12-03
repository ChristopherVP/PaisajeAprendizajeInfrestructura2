'use strict';
/* La Red del Grid · lógica del juego.
   Depende de: datos.js (MISIONES, PREGUNTAS_EXTRA, REFERENCIAS, URLS) e ilustraciones.js (ESCENAS). */

// ---------- Configuración ----------
const PENALIZACION_XP = 25;
const AVANCE_RIVAL = 7;
const XP_MISION = 200;
const PAUSA_ACIERTO_MS = 1100;
const TIEMPO_PREGUNTA_S = 20;
const TIEMPO_UNION_S = 45;

const PISTAS = { menu: 'audio/musica/audio.mp3', carrera: 'audio/musica/audio2.mp3' };
const EFECTOS = { correcto: 'audio/sfx/correcto.wav', error: 'audio/sfx/error.wav' };

// En la película el escenario es "el Grid", dividido en zonas: aquí las llamamos sectores.
const SECTORES = [
  { nombre: 'La Arena de las Motos de Luz', tema: 'QoS y QoE', imagen: 'img/sectores/sector1.png',
    misiones: ['Conceptos: QoS y QoE', 'Factores que degradan la calidad', 'Medir la experiencia: MOS y PESQ'], corte: [1, 2], objeto: 'Disco de identidad' },
  { nombre: 'La Ciudad del Grid', tema: 'Monitoreo de infraestructura TI', imagen: 'img/sectores/sector2.jpg',
    misiones: ['Qué es monitorizar', 'Activos críticos y alertas', 'Datos, información y SIEM', 'Nagios y sus límites', 'Agentes, métricas y series de tiempo', 'Diseñar el monitoreo'], corte: [2, 3], objeto: 'Casco de luz' },
  { nombre: 'La Torre de E/S', tema: 'Análisis de tráfico con Wireshark', imagen: 'img/sectores/sector3.png',
    misiones: ['Sniffers y modo promiscuo', 'Componentes y filtros', 'TCP en tres pasos'], corte: [2, 4], objeto: 'Llave del portal' },
  { nombre: 'El Portal', tema: 'Infraestructura física y en la nube', imagen: 'img/sectores/sector4.jpg',
    misiones: ['El centro de datos', 'Pilas de monitoreo', 'Series de tiempo y la nube'], corte: [2, 3], objeto: 'Corona del Grid' },
];
/* Misiones por sector: ver DISTRIBUCION en teoria.js (el sector 2 tiene 6). */
const misionesDe = (sector) => SECTORES[sector].misiones.length;
const ICONO_DISCO = '<svg viewBox="0 0 100 100"><g fill="none" stroke="currentColor" stroke-width="3"><circle cx="50" cy="50" r="42"/><circle cx="50" cy="50" r="28" stroke-dasharray="6 5"/><circle cx="50" cy="50" r="10"/></g></svg>';

// ---------- Estado ----------
const estado = {
  desbloqueadas: 0, sector: 0, mision: 0, pregunta: 1, xp: 0, objetos: [],
  preguntas: [], total: 4, resueltas: 0, avanceRival: 0, lento: false,
  enCarrera: false, intentos: 0, izquierdaElegida: null, pares: [], segundos: 0, segundosTotales: 20,
};
const temporizadores = { rival: null, pregunta: null, siguiente: null, cuenta: null };
Object.assign(estado, Progreso.cargar());   // recupera el progreso guardado en este navegador

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => document.querySelectorAll(selector);
const preguntaActual = () => estado.preguntas[estado.pregunta - 1];
const indiceMision = () => globalDe(estado.sector, estado.mision);
/** Ilustración interactiva de una misión (las de sector 2 se numeraron cuando tenía 3 misiones; las nuevas no tienen). */
const escenaDe = (sector, mision) => {
  if (sector === 1) return [ESCENAS[3], ESCENAS[4], null, ESCENAS[5], null, null][mision] ?? null;
  return ESCENAS[sector * 3 + mision] ?? null;
};

// Miniaturas del sector 2: las 3 originales + 3 nuevas (4 = agentes y series, 5 = diseño, 6 = datos e información).
const ARCHIVO_MINIATURA_S2 = [1, 2, 6, 3, 4, 5];
const imagenMision = (sector, mision) => `img/misiones/mision-${sector + 1}-${sector === 1 ? ARCHIVO_MINIATURA_S2[mision] : mision + 1}.svg`;

function barajar(lista) {
  const copia = [...lista];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

/** Convierte cada [n] en un enlace a su artículo (o a una búsqueda del título si no hay enlace directo). */
function citar(texto) {
  return texto.replace(/\[(\d{1,2})\]/g, (coincidencia, n) => {
    const url = TODAS_URLS[n - 1];
    if (!url) return coincidencia;
    const titulo = REF_ES_BUSQUEDA[n - 1] ? 'Buscar la fuente' : 'Abrir el artículo';
    return `<a class="c" href="${url}" target="_blank" rel="noopener" title="${titulo}">[${n}]</a>`;
  });
}

/** Progreso global: misiones superadas sobre el total. */
const porcentajeTotal = () => Math.round((estado.desbloqueadas / TOTAL_MISIONES) * 100);

function detenerTemporizadores() {
  Object.values(temporizadores).forEach((id) => { clearInterval(id); clearTimeout(id); });
}

/** Sale de cualquier carrera o minijuego en marcha sin tocar el progreso. */
function salirDeJuego() {
  detenerTemporizadores();
  estado.enCarrera = false;
  $('#carrera').hidden = true;
}

// ---------- Audio ----------
let sonidoActivo = true;
let pistaActual = null;
let contextoAudio = null;
const pistas = Object.fromEntries(Object.entries(PISTAS).map(([nombre, ruta]) => {
  const audio = new Audio(ruta);
  audio.loop = true; audio.volume = 0.4; audio.preload = 'auto';
  return [nombre, audio];
}));
const efectos = Object.fromEntries(Object.entries(EFECTOS).map(([nombre, ruta]) => [nombre, new Audio(ruta)]));

function reproducirMusica(nombre) {
  pistaActual = nombre;
  if (!sonidoActivo) return;
  Object.entries(pistas).forEach(([clave, audio]) => { if (clave !== nombre) audio.pause(); });
  if (!pistas[nombre].paused) return;
  pistas[nombre].play()
    .then(() => document.body.removeAttribute('data-audio'))
    .catch((error) => {
      document.body.dataset.audio = 'bloqueado';   // la portada muestra el aviso "toca para activar la música"
      console.warn('El navegador bloqueó el audio hasta que interactúes:', error);
    });
}

function detenerMusica() { Object.values(pistas).forEach((audio) => audio.pause()); }

function sonar(nombre) {
  if (!sonidoActivo) return;
  const copia = efectos[nombre].cloneNode();   // clon: permite solapar sonidos seguidos
  copia.volume = 0.8;
  copia.play().catch((error) => console.warn('No se pudo reproducir el efecto', nombre, error));
}

function pitido(frecuencia, duracion, tipo, volumen) {
  if (!sonidoActivo) return;
  try {
    contextoAudio = contextoAudio || new (window.AudioContext || window.webkitAudioContext)();
    const oscilador = contextoAudio.createOscillator();
    const ganancia = contextoAudio.createGain();
    oscilador.type = tipo; oscilador.frequency.value = frecuencia; ganancia.gain.value = volumen;
    oscilador.connect(ganancia); ganancia.connect(contextoAudio.destination);
    oscilador.start();
    ganancia.gain.exponentialRampToValueAtTime(0.0001, contextoAudio.currentTime + duracion);
    oscilador.stop(contextoAudio.currentTime + duracion);
  } catch (error) {
    console.warn('Audio no disponible', error);
  }
}

// ---------- Utilidades de interfaz ----------
function mostrar(html) {
  const escenario = $('#escenario');
  escenario.innerHTML = html;
  escenario.classList.remove('entrando', 'temblando');
  void escenario.offsetWidth;   // reinicia la animación de entrada
  escenario.classList.add('entrando');
}

function actualizarHud() {
  $('#xp').textContent = estado.xp;
  Progreso.guardarEstado(estado);
  const piezas = PIEZAS.filter((pieza) => estado.objetos.includes(pieza.nombre)).length;
  const objetos = OBJETOS_SECTOR.filter((_, i) => estado.objetos.includes(SECTORES[i].objeto)).map((o, i) => o.icono).join(' ');
  $('#inventario').textContent = `🎒 Piezas ${piezas}/${PIEZAS.length}${objetos ? ` · ${objetos}` : ''}`;
  $('#inventario').title = estado.objetos.length ? estado.objetos.join(' · ') : 'Todavía no tienes piezas';
  const total = porcentajeTotal();
  $('#progreso-total').innerHTML = `<i style="width:${total}%"></i><span>Grid restaurado: ${total} %</span>`;
}

function flotante(texto, tipo) {
  const aviso = document.createElement('div');
  aviso.className = 'flotante ' + tipo;
  aviso.textContent = texto;
  document.body.appendChild(aviso);
  setTimeout(() => aviso.remove(), 1400);
}

// ---------- Carrera ----------
/** Pista CIRCULAR (óvalo con dos carriles concéntricos). El progreso 0–100 % es una vuelta completa saliendo de la meta (abajo). */
const PISTA = { cx: 300, cy: 125, rx: 250, ry: 92 };
const CARRILES = { rival: { rx: PISTA.rx, ry: PISTA.ry }, yo: { rx: PISTA.rx - 52, ry: PISTA.ry - 34 } };
const NS = 'http://www.w3.org/2000/svg';

function trazoOvalo({ rx, ry }) {   // empieza abajo (meta) y gira en sentido horario
  const { cx, cy } = PISTA;
  return `M${cx} ${cy + ry}A${rx} ${ry} 0 1 1 ${cx} ${cy - ry}A${rx} ${ry} 0 1 1 ${cx} ${cy + ry}`;
}

/** Posición y rumbo de una moto en el óvalo para un porcentaje de vuelta. */
function puntoEnPista(carril, porcentaje) {
  const t = Math.PI / 2 + (porcentaje / 100) * 2 * Math.PI;
  const x = PISTA.cx + carril.rx * Math.cos(t);
  const y = PISTA.cy + carril.ry * Math.sin(t);
  const rumbo = Math.atan2(carril.ry * Math.cos(t), -carril.rx * Math.sin(t));
  return { x, y, rumbo };
}

/** Coloca un <g> con la imagen de la moto; el sprite azul mira a la izquierda y el rojo a la derecha, y nunca queda boca abajo. */
function colocarMoto(selector, carril, porcentaje, miraIzquierda) {
  const { x, y, rumbo } = puntoEnPista(carril, porcentaje);
  const haciaIzquierda = Math.cos(rumbo) < 0;
  const giro = haciaIzquierda ? rumbo - Math.PI : rumbo;
  const espejo = haciaIzquierda === miraIzquierda ? 1 : -1;
  $(selector).setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(giro * 180 / Math.PI).toFixed(1)}) scale(${espejo} 1)`);
}

function construirCarrera() {
  const carrera = $('#carrera');
  carrera.hidden = false;
  const marcas = Array.from({ length: estado.total }, (_, i) => {
    const { x, y, rumbo } = puntoEnPista(CARRILES.yo, (i + 1) / estado.total * 100 - 6);
    return `<rect class="obstaculo" id="obstaculo-${i}" x="-5" y="-14" width="10" height="28" rx="2" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(rumbo * 180 / Math.PI + 90).toFixed(1)})"/>`;
  }).join('');
  carrera.innerHTML = `
    <div class="pista circular" id="pista">
      <div class="pista-fondo" style="background-image:url(${SECTORES[estado.sector].imagen})"></div>
      <svg viewBox="0 0 600 250" role="img" aria-label="Pista circular: tu moto azul contra la moto roja del rival">
        <path class="asfalto" d="${trazoOvalo({ rx: PISTA.rx - 26, ry: PISTA.ry - 17 })}"/>
        <path class="carril-rival" d="${trazoOvalo(CARRILES.rival)}"/>
        <path class="carril-yo" d="${trazoOvalo(CARRILES.yo)}"/>
        <path class="estela" id="estela-rival" pathLength="100" stroke-dasharray="0 100" d="${trazoOvalo(CARRILES.rival)}"/>
        <path class="estela yo" id="estela-yo" pathLength="100" stroke-dasharray="0 100" d="${trazoOvalo(CARRILES.yo)}"/>
        <rect class="meta" x="${PISTA.cx - 4}" y="${PISTA.cy + CARRILES.yo.ry - 22}" width="8" height="${PISTA.ry - CARRILES.yo.ry + 44}"/>
        ${marcas}
        <g id="moto-rival" class="moto-svg rival"><image href="img/motos/moto-roja.png" x="-30" y="-18" width="60" height="48"/></g>
        <g id="moto-yo" class="moto-svg"><image href="img/motos/moto-azul.png" x="-34" y="-20" width="68" height="40"/></g>
        <text x="${PISTA.cx}" y="${PISTA.cy + 4}" text-anchor="middle" class="centro-pista" id="centro-pista"></text>
      </svg>
    </div>
    <div class="tiempo"><i id="barra-tiempo"></i></div>
    <small>Tú: azul (carril interior) · Rival: rojo · Gana quien complete la vuelta · Cada error o tiempo agotado: −${PENALIZACION_XP} XP y el rival avanza +${AVANCE_RIVAL}%</small>`;
  actualizarCarrera();
}

function actualizarCarrera() {
  const miProgreso = estado.resueltas / estado.total * 100;
  colocarMoto('#moto-rival', CARRILES.rival, estado.avanceRival, false);
  colocarMoto('#moto-yo', CARRILES.yo, miProgreso, true);
  $('#estela-rival').setAttribute('stroke-dasharray', `${estado.avanceRival} 100`);
  $('#estela-yo').setAttribute('stroke-dasharray', `${miProgreso} 100`);
  $('#centro-pista').textContent = `${estado.resueltas}/${estado.total}`;
  $('#moto-yo').classList.toggle('lenta', estado.lento);
}

function avanzarRival() {
  const segundosParaLlegar = 80 - 2 * indiceMision();
  estado.avanceRival = Math.min(100, estado.avanceRival + 100 / (segundosParaLlegar * 10));
  actualizarCarrera();
  if (estado.avanceRival >= 100) perder();
}

function iniciarTemporizador() {
  clearInterval(temporizadores.pregunta);
  estado.segundosTotales = preguntaActual().k === 'm' ? TIEMPO_UNION_S : TIEMPO_PREGUNTA_S;
  estado.segundos = estado.segundosTotales;
  temporizadores.pregunta = setInterval(() => {
    estado.segundos -= 0.1;
    $('#barra-tiempo').style.width = Math.max(0, estado.segundos / estado.segundosTotales * 100) + '%';
    if (estado.segundos <= 0) tiempoAgotado();
  }, 100);
}

function registrarError(mensaje) {
  estado.xp = Math.max(0, estado.xp - PENALIZACION_XP);
  estado.avanceRival = Math.min(100, estado.avanceRival + AVANCE_RIVAL);
  estado.lento = true;
  flotante(`${mensaje} −${PENALIZACION_XP} XP · rival +${AVANCE_RIVAL}%`, 'mal');
  sonar('error');
  actualizarHud(); actualizarCarrera();
  const escenario = $('#escenario');
  escenario.classList.remove('temblando'); void escenario.offsetWidth; escenario.classList.add('temblando');
  if (estado.avanceRival >= 100) perder();
}

/** Guarda un error de la carrera en el historial, con la respuesta correcta y el porqué. */
function anotarFallo(p, elegida, correctaTexto) {
  if (!p) return;
  const correcta = correctaTexto ?? (p.k === 'm' ? p.p.map(([a, b]) => `${a} ↔ ${b}`).join(' · ') : p.o[p.a]);
  Progreso.registrarFallo({
    sector: estado.sector, mision: estado.mision, origen: 'Carrera', pregunta: p.q, elegida, correcta,
    porque: Progreso.porQue(estado.sector, { enunciado: p.q, correcta, explicacion: p.w }),
  });
}

function tiempoAgotado() {
  clearInterval(temporizadores.pregunta);
  $('#mensaje').innerHTML = '<p class="aviso">⏱ Se acabó el tiempo. Inténtalo de nuevo.</p>';
  anotarFallo(preguntaActual(), '(sin responder: se acabó el tiempo)');
  registrarError('¡Tiempo agotado!');
  if (estado.enCarrera) iniciarTemporizador();   // la pregunta sigue hasta acertarla
}

function registrarAcierto(puntos) {
  clearInterval(temporizadores.pregunta);
  estado.xp += puntos;
  estado.resueltas++;
  $('#obstaculo-' + (estado.resueltas - 1))?.classList.add('ok');
  flotante(`+${puntos} XP` + (estado.lento ? ' · ¡recuperado! ⚡' : ''), 'ok');
  if (estado.lento) { estado.lento = false; estado.avanceRival = Math.max(0, estado.avanceRival - 3); }
  sonar('correcto');
  if (estado.resueltas >= estado.total) clearInterval(temporizadores.rival);
  actualizarHud(); actualizarCarrera();
  // Sin botón "Siguiente": al acertar, la siguiente pregunta aparece sola.
  temporizadores.siguiente = setTimeout(() => {
    if (!estado.enCarrera) return;
    estado.pregunta++;
    mostrarPregunta();
  }, PAUSA_ACIERTO_MS);
}

// ---------- Pantallas de preguntas ----------
const encabezado = (p) => `Pregunta ${estado.pregunta}/${estado.total}` +
  (p.k === 'f' ? ' · Completa la palabra' : p.k === 'm' ? ' · Une con líneas' : '');
const miniatura = () => `<img class="miniatura-pregunta" src="${imagenMision(estado.sector, estado.mision)}" alt="">`;

function mostrarPregunta() {
  actualizarHud();
  const pregunta = preguntaActual();
  if (!pregunta) { ganar(); return; }
  estado.intentos = 0;
  if (pregunta.k === 'm') mostrarUnir(pregunta); else mostrarOpciones(pregunta);
  iniciarTemporizador();
}

function mostrarOpciones(p) {
  const enunciado = p.k === 'f' ? p.q.replace('___', '<span id="hueco" class="hueco">_____</span>') : p.q;
  const orden = barajar(p.o.map((_, i) => i));
  mostrar(`<div class="card">${miniatura()}<h3>${encabezado(p)}</h3><p class="q">${enunciado}</p>
    <div class="opciones">${orden.map((i) => `<button class="opcion" data-opcion="${i}">${p.o[i]}</button>`).join('')}</div>
    <div id="mensaje"></div></div>`);
}

function elegirOpcion(boton) {
  if (!estado.enCarrera) return;
  const p = preguntaActual();
  if (+boton.dataset.opcion === p.a) {
    $$('[data-opcion]').forEach((b) => { b.disabled = true; });
    boton.classList.add('ok');
    if (p.k === 'f') { const hueco = $('#hueco'); hueco.textContent = p.o[p.a]; hueco.classList.add('ok'); }
    $('#mensaje').innerHTML = `<p class="bien">✔ ${p.w || '¡Correcto!'}</p>`;
    registrarAcierto(estado.intentos ? 50 : 100);
  } else {
    estado.intentos++;
    boton.disabled = true;
    boton.classList.add('mal');
    anotarFallo(p, boton.textContent);
    $('#mensaje').innerHTML = `<p class="aviso">✖ No es esa: −${PENALIZACION_XP} XP. Prueba otra opción. <small>(Guardado en tu historial 📓)</small></p>`;
    registrarError('Obstáculo');
  }
}

function mostrarUnir(p) {
  estado.izquierdaElegida = null;
  estado.pares = [];
  const derecha = barajar(p.p.map((par, i) => ({ texto: par[1], indice: i })));
  mostrar(`<div class="card">${miniatura()}<h3>${encabezado(p)}</h3><p class="q">${p.q}</p>
    <div class="union" id="union"><svg id="lineas"></svg>
      <div class="col">${p.p.map((par, i) => `<button class="opcion" data-izq="${i}">${par[0]}</button>`).join('')}</div>
      <div class="col">${derecha.map((d) => `<button class="opcion" data-der="${d.indice}">${d.texto}</button>`).join('')}</div>
    </div><div id="mensaje"></div></div>`);
}

function elegirIzquierda(boton) {
  if (!estado.enCarrera || boton.disabled) return;
  $$('[data-izq]').forEach((b) => b.classList.remove('sel'));
  estado.izquierdaElegida = +boton.dataset.izq;
  boton.classList.add('sel');
}

function elegirDerecha(boton) {
  if (!estado.enCarrera || estado.izquierdaElegida === null || boton.disabled) return;
  const derecha = +boton.dataset.der;
  const izquierdaBtn = $(`[data-izq="${estado.izquierdaElegida}"]`);
  if (estado.izquierdaElegida === derecha) {
    izquierdaBtn.disabled = true; boton.disabled = true;
    izquierdaBtn.classList.remove('sel'); izquierdaBtn.classList.add('ok'); boton.classList.add('ok');
    estado.pares = [...estado.pares, [estado.izquierdaElegida, derecha]];
    estado.izquierdaElegida = null;
    dibujarLineas();
    if (estado.pares.length === preguntaActual().p.length) {
      $('#mensaje').innerHTML = '<p class="bien">✔ ¡Todas las conexiones son correctas!</p>';
      registrarAcierto(150);
    }
  } else {
    const pregunta = preguntaActual();
    const izquierda = estado.izquierdaElegida;
    anotarFallo(pregunta, `${pregunta.p[izquierda][0]} ↔ ${boton.textContent}`, `${pregunta.p[izquierda][0]} ↔ ${pregunta.p[izquierda][1]}`);
    izquierdaBtn.classList.remove('sel');
    estado.izquierdaElegida = null;
    boton.classList.add('mal');
    setTimeout(() => boton.classList.remove('mal'), 500);
    registrarError('Obstáculo');
  }
}

function dibujarLineas() {
  const contenedor = $('#union');
  if (!contenedor) return;
  const base = contenedor.getBoundingClientRect();
  $('#lineas').innerHTML = estado.pares.map(([izq, der]) => {
    const a = $(`[data-izq="${izq}"]`).getBoundingClientRect();
    const b = $(`[data-der="${der}"]`).getBoundingClientRect();
    return `<line x1="${a.right - base.left}" y1="${a.top + a.height / 2 - base.top}" x2="${b.left - base.left}" y2="${b.top + b.height / 2 - base.top}"/>`;
  }).join('');
}

// ---------- Navegación ----------
function mostrarPortada() {
  salirDeJuego();
  document.body.classList.add('en-portada');
  const hayProgreso = estado.desbloqueadas > 0 || estado.xp > 0 || Progreso.promedioGeneral() !== null;
  reproducirMusica('menu');   // si el navegador la bloquea, arranca con el primer toque o tecla
  mostrar(`<div class="portada"><span class="etiqueta">ARCADE EDUCATIVO</span>
    <h2 class="titulo-grande">LA RED DEL GRID</h2>
    <p class="lead">Corre en motos de luz, responde bajo presión y recorre cuatro sectores para dominar la infraestructura de TI.</p>
    <div class="botones-portada"><button class="btn btn-start" data-ir="empezar">${hayProgreso ? 'CONTINUAR' : 'START'}</button>
    <button class="btn alt btn-instr" data-ir="instrucciones">INSTRUCCIONES</button></div>
    ${hayProgreso ? '<p><button class="btn alt peligro" data-ir="reiniciar-todo" type="button">↺ REINICIAR TODO</button></p>' : ''}
    <p class="aviso-audio" role="status">🔊 Toca la pantalla o pulsa una tecla para activar la música</p></div>`);
}

function mostrarSectores() {
  detenerTemporizadores();
  estado.enCarrera = false;
  $('#carrera').hidden = true;
  reproducirMusica('menu');
  actualizarHud();
  mostrar(`<h3 class="ttl">Elige tu sector</h3><p class="mu">Nota final ponderada: <b class="rank">${formatoNota(Progreso.notaFinal())}</b> · promedio de lo jugado: ${formatoNota(Progreso.promedioGeneral())}</p><div class="cuadricula">${SECTORES.map((s, i) => {
    const abierto = INICIO_SECTOR[i] <= estado.desbloqueadas;
    const hechas = Math.max(0, Math.min(misionesDe(i), estado.desbloqueadas - INICIO_SECTOR[i]));
    return `<button class="tarjeta${abierto ? '' : ' bloqueada'}" data-sector="${i}"
      style="background-image:linear-gradient(rgba(2,6,13,.35),rgba(2,6,13,.88)),url(${s.imagen})"${abierto ? '' : ' disabled'}>
      <b>${abierto ? '' : '🔒 '}${s.nombre}</b><span>${s.tema}</span>
      <small>${abierto ? `${OBJETOS_SECTOR[i].icono} ${hechas}/${misionesDe(i)} piezas · ${s.objeto}`
    : `Requiere: ${SECTORES[i - 1].objeto} ${OBJETOS_SECTOR[i - 1].icono}`}</small></button>`;
  }).join('')}</div>`);
}

function mostrarMisiones(sector) {
  estado.sector = sector;
  const datos = SECTORES[sector];
  mostrar(`<h3 class="ttl">${datos.nombre}</h3>
    <p class="mu">${datos.tema} · Promedio del tema: <b class="rank">${formatoNota(Progreso.promedioTema(sector))}</b></p>
    <div class="cuadricula">${datos.misiones.map((titulo, k) => {
    const global = globalDe(sector, k);
    const abierta = global <= estado.desbloqueadas;
    const marca = global < estado.desbloqueadas ? '✔ ' : abierta ? '▶ ' : '🔒 ';
    const nota = Progreso.notaMision(global);
    return `<button class="tarjeta con-miniatura${abierta ? '' : ' bloqueada'}" data-mision="${k}"${abierta ? '' : ' disabled'}>
      <img class="miniatura" src="${imagenMision(sector, k)}" alt=""><b>${marca}Misión ${k + 1}</b><span>${titulo}</span>
      <small>${abierta ? `${PIEZAS[global].icono} ${PIEZAS[global].nombre} · 🎮 ${nota === null ? 'sin jugar' : nota + '/20'}`
    : `Requiere: ${PIEZAS[global - 1].icono} ${PIEZAS[global - 1].nombre}`}</small></button>`;
  }).join('')}</div><button class="btn alt" data-ir="sectores">◀ Sectores</button>`);
}

function mostrarTeoria(sector, mision) {
  detenerTemporizadores();
  estado.sector = sector; estado.mision = mision; estado.enCarrera = false;
  $('#carrera').hidden = true;
  const datos = SECTORES[sector];
  const global = globalDe(sector, mision);
  const guion = BRIEFINGS[global];
  const pieza = PIEZAS[global];
  const escena = escenaDe(sector, mision);
  const esUltima = mision === misionesDe(sector) - 1;
  const tengo = estado.objetos.includes(pieza.nombre);
  const enlaces = [].concat(guion.masInfo ?? []);
  const mas = enlaces.length
    ? `<p class="mas-info">📎 <b>Más información:</b> ${enlaces.map((e) => `<a href="${e.url}" target="_blank" rel="noopener">${escapar(e.titulo)} ↗</a>`).join(' · ')}</p>`
    : '';
  const llegada = mision === 0 ? `<p class="drama"><b>${OBJETOS_SECTOR[sector].icono} ${escapar(datos.objeto)}:</b> ${citar(OBJETOS_SECTOR[sector].llegada)}</p>` : '';
  mostrar(`<div class="card teoria"><span class="etiqueta">${escapar(datos.nombre)} · Misión ${mision + 1}/${misionesDe(sector)}</span>
    <h2>${escapar(datos.misiones[mision])}</h2>
    ${llegada}
    <p class="drama">📖 ${citar(guion.historia)}</p>
    <p class="pieza-meta ${tengo ? 'lograda' : ''}">${pieza.icono} Pieza de esta misión: <b>${pieza.nombre}</b>${tengo ? ' · ¡ya la tienes!' : ' · gana la carrera para conseguirla y desbloquear la siguiente misión'}</p>
    <h3>Teoría clave (con fuentes IEEE)</h3>
    <figure class="figura-teoria">${guion.figura}<figcaption>${citar(guion.pie)}</figcaption></figure>
    ${guion.parrafos.map((p) => `<p class="parrafo">${citar(p)}</p>`).join('')}
    ${mas}
    ${escena ? `<details class="explora"><summary>🔍 Explora la ilustración</summary>
      <figure class="escena" id="escena">${escena.svg}<figcaption id="leyenda" aria-live="polite">${escena.pista}</figcaption></figure></details>` : ''}
    <button class="btn" data-ir="mision">Continuar a la misión ▶</button> <button class="btn alt" data-sector="${sector}">◀ Misiones</button></div>`);
}

/** Pantalla dramática de la misión: se lee DESPUÉS de la teoría y justo ANTES de iniciar la carrera. */
function mostrarMision() {
  detenerTemporizadores();
  const { sector, mision } = estado;
  estado.enCarrera = false;
  $('#carrera').hidden = true;
  const datos = SECTORES[sector];
  const global = globalDe(sector, mision);
  const pieza = PIEZAS[global];
  const esUltima = mision === misionesDe(sector) - 1;
  mostrar(`<div class="card teoria mision"><span class="etiqueta">${escapar(datos.nombre)} · Misión ${mision + 1}/${misionesDe(sector)}</span>
    <h2>⚔️ ${escapar(datos.misiones[mision])}</h2>
    <p class="drama">El Grid te espera. Tu moto de luz está en la línea de salida y el programa rival ya calienta motores. Lo que acabas de aprender es tu único escudo: cada pregunta es un obstáculo y tienes poco tiempo para esquivarlo.</p>
    <ul class="reglas">
      <li>🏁 Responde las <b>4 preguntas</b> antes de que el rival complete la vuelta a la pista circular.</li>
      <li>⏱️ Cada pregunta tiene tiempo límite. Si fallas o se acaba: <b>−${PENALIZACION_XP} XP</b>, tu moto se frena y el rival avanza <b>+${AVANCE_RIVAL}%</b>.</li>
      <li>${pieza.icono} Si ganas, consigues la pieza <b>${pieza.nombre}</b>${esUltima ? ` y forjas: <b>${datos.objeto}</b>` : ''}, y se abre la siguiente misión.</li>
      <li>🎮 Opcional: el minijuego de esta misión te califica sobre 20 y guarda tu mejor nota.</li>
    </ul>
    <button class="btn" data-ir="iniciar">Iniciar carrera ▶</button> <button class="btn" data-mini="${sector}:${mision}">🎮 ${RedGrid.juegos[global]?.nombre ?? 'Minijuego'} · nota /20</button> <button class="btn alt" data-ir="teoria">◀ Volver a la teoría</button></div>`);
}

function resaltarPunto(punto) {
  $$('#escena [data-h]').forEach((p) => p.classList.remove('on'));
  punto.classList.add('on');
  const escena = escenaDe(estado.sector, estado.mision);
  $('#leyenda').textContent = escena.puntos[+punto.dataset.h].x;
}

function cuentaRegresiva() {
  detenerTemporizadores();
  $('#carrera').hidden = true;
  const clasePreguntas = bancoPreguntas(estado.sector);
  estado.preguntas = clasePreguntas.slice(estado.mision * 4, estado.mision * 4 + 4);
  estado.total = estado.preguntas.length;
  let numero = 3;
  mostrar('<div class="card ctr"><h3>Preparados en la línea de salida</h3><div class="cuenta" id="cuenta">3</div></div>');
  reproducirMusica('carrera');
  pitido(440, 0.2, 'square', 0.05);
  temporizadores.cuenta = setInterval(() => {
    numero--;
    if (numero > 0) { $('#cuenta').textContent = numero; pitido(440, 0.2, 'square', 0.05); }
    else if (numero === 0) { $('#cuenta').textContent = '¡GO!'; pitido(880, 0.4, 'square', 0.06); }
    else { clearInterval(temporizadores.cuenta); comenzarCarrera(); }
  }, 800);
}

function comenzarCarrera() {
  Object.assign(estado, { pregunta: 1, resueltas: 0, avanceRival: 0, lento: false, enCarrera: true });
  construirCarrera();
  temporizadores.rival = setInterval(avanzarRival, 100);
  mostrarPregunta();
}

function ganar() {
  estado.enCarrera = false;
  detenerTemporizadores();
  $('#carrera').hidden = true;
  const { sector, mision } = estado;
  const datos = SECTORES[sector];
  const global = indiceMision();
  const pieza = PIEZAS[global];
  const esUltima = mision === misionesDe(sector) - 1;
  const esPrimeraVez = global === estado.desbloqueadas;
  estado.xp += XP_MISION;
  if (esPrimeraVez) estado.desbloqueadas++;
  const nuevos = [pieza.nombre, ...(esUltima ? [datos.objeto] : [])].filter((n) => !estado.objetos.includes(n));
  estado.objetos = [...estado.objetos, ...nuevos];
  actualizarHud();
  reproducirMusica('menu');
  mostrar(`<div class="card ctr botin"><img class="trofeo" src="${imagenMision(sector, mision)}" alt="">
    <h2>MISIÓN ${mision + 1}: COMPLETADA</h2><p class="lead">${escapar(datos.misiones[mision])}</p>
    <div class="objeto-nuevo"><span class="objeto-icono">${pieza.icono}</span>
      <b class="rank">${nuevos.includes(pieza.nombre) ? '¡Pieza conseguida!' : 'Pieza que ya tenías'}: ${pieza.nombre}</b>
      <p>${pieza.relato}</p></div>
    <p>+${XP_MISION} XP · Grid restaurado: ${porcentajeTotal()} %</p>
    <button class="btn" data-ir="desbloqueo">Continuar ▶</button>
    <button class="btn alt" data-mini="${sector}:${mision}">🎮 Minijuego de la misión (nota /20)</button></div>`);
  [1, 1.25, 1.5, 2].forEach((factor, i) => setTimeout(() => pitido(523 * factor, 0.25, 'triangle', 0.08), i * 180));
}

/** Segundo paso tras ganar: muestra qué se desbloqueó (nueva misión, nuevo sector o final). */
function mostrarDesbloqueo() {
  detenerTemporizadores();
  const { sector, mision } = estado;
  const datos = SECTORES[sector];
  const esUltima = mision === misionesDe(sector) - 1;
  const esFinal = sector === SECTORES.length - 1 && esUltima;
  if (esFinal) {
    mostrar(`<div class="card ctr desbloqueo"><span class="etiqueta">¡TODO EL GRID RESTAURADO!</span>
      <div class="sello">${OBJETOS_SECTOR[sector].icono}</div><h2>${datos.objeto} forjado</h2>
      <p>${citar(OBJETOS_SECTOR[sector].desbloqueo)}</p>
      <button class="btn" data-ir="fin">Ver resultado final ▶</button></div>`);
  } else if (esUltima) {
    const siguiente = SECTORES[sector + 1];
    mostrar(`<div class="card ctr desbloqueo"><span class="etiqueta">🔓 NUEVO SECTOR DESBLOQUEADO</span>
      <div class="sello">${OBJETOS_SECTOR[sector].icono}</div><h2>${datos.objeto} forjado</h2>
      <p>${citar(OBJETOS_SECTOR[sector].desbloqueo)}</p>
      <div class="tarjeta-nueva" style="background-image:linear-gradient(rgba(2,6,13,.3),rgba(2,6,13,.85)),url(${siguiente.imagen})">
        <b>${siguiente.nombre}</b><span>${siguiente.tema}</span></div>
      <button class="btn" data-ir="sectores">Ir al mapa de sectores ▶</button></div>`);
  } else {
    const proxima = mision + 1;
    const pieza = PIEZAS[globalDe(sector, mision)];
    mostrar(`<div class="card ctr desbloqueo"><span class="etiqueta">🔓 NUEVA MISIÓN DESBLOQUEADA</span>
      <div class="sello">${pieza.icono}</div><h2>Misión ${proxima + 1}: ${escapar(datos.misiones[proxima])}</h2>
      <img class="trofeo" src="${imagenMision(sector, proxima)}" alt="">
      <p>La pieza <b>${pieza.nombre}</b> abrió el paso. Faltan ${misionesDe(sector) - proxima} pieza${misionesDe(sector) - proxima > 1 ? 's' : ''} para forjar el <b>${datos.objeto}</b>.</p>
      <button class="btn" data-ir="siguiente-mision">Leer la historia de la misión ▶</button></div>`);
  }
  [660, 880, 1320].forEach((frecuencia, i) => setTimeout(() => pitido(frecuencia, 0.3, 'sine', 0.08), i * 160));
}

function perder() {
  estado.enCarrera = false;
  detenerTemporizadores();
  mostrar(`<div class="card ctr"><h2>El rival cruzó la meta</h2>
    <p>Perdiste la carrera, pero puedes intentarlo otra vez. Responde más rápido y evita los errores.</p>
    <button class="btn" data-ir="reintentar">Reintentar carrera</button> <button class="btn alt" data-ir="sectores">Mapa de sectores</button></div>`);
  pitido(90, 0.6, 'sawtooth', 0.07);
}

function mostrarFinal() {
  $('#carrera').hidden = true;
  const rango = estado.xp >= 5500 ? 'Usuario Maestro' : estado.xp >= 4000 ? 'Programa Élite' : 'Aprendiz del Grid';
  mostrar(`<div class="card ctr"><div class="disco">${ICONO_DISCO}</div><h2>Has restaurado el Grid</h2>
    <p class="rank">${rango} · ${estado.xp} XP</p><p>${OBJETOS_SECTOR.map((o, i) => `${o.icono} ${SECTORES[i].objeto}`).join(' · ')}</p>
    <p>Nota final ponderada: <b class="rank">${formatoNota(Progreso.notaFinal())}</b> <small class="mu">(promedio de lo jugado: ${formatoNota(Progreso.promedioGeneral())})</small></p>
    <p>Revisa las referencias al final de la página.</p><button class="btn alt" data-ir="notas">📊 Ver mis notas</button> <button class="btn" data-ir="reiniciar">Jugar de nuevo (borra el progreso)</button></div>`);
}

/** Borra todo el progreso (estado, notas e historial), en memoria y en el almacenamiento. */
function reiniciarProgreso() {
  salirDeJuego();
  Object.assign(estado, { desbloqueadas: 0, xp: 0, objetos: [], sector: 0, mision: 0 });
  Progreso.reiniciar();
  actualizarHud();
}

// ---------- Eventos ----------
const ACCIONES = {
  empezar: () => { document.body.classList.remove('en-portada'); reproducirMusica('menu'); mostrarSectores(); },
  sectores: mostrarSectores,
  mision: mostrarMision,
  teoria: () => mostrarTeoria(estado.sector, estado.mision),
  iniciar: cuentaRegresiva,
  reintentar: cuentaRegresiva,
  'siguiente-mision': () => mostrarTeoria(estado.sector, estado.mision + 1),
  fin: mostrarFinal,
  desbloqueo: mostrarDesbloqueo,
  inicio: () => mostrarPortada(),
  reiniciar: () => { reiniciarProgreso(); mostrarSectores(); },
  'reiniciar-todo': () => {
    if (!window.confirm('¿Reiniciar TODO? Se borrarán misiones, piezas, XP, notas e historial de errores. No se puede deshacer.')) return;
    reiniciarProgreso();
    mostrarPortada();
  },
};

$('#escenario').addEventListener('click', (evento) => {
  const punto = evento.target.closest('[data-h]');
  if (punto) { resaltarPunto(punto); return; }
  const boton = evento.target.closest('button');
  if (!boton) return;
  const d = boton.dataset;
  if (d.ir) ACCIONES[d.ir]?.();
  else if (d.sector !== undefined) mostrarMisiones(+d.sector);
  else if (d.mision !== undefined) mostrarTeoria(estado.sector, +d.mision);
  else if (d.opcion !== undefined) elegirOpcion(boton);
  else if (d.izq !== undefined) elegirIzquierda(boton);
  else if (d.der !== undefined) elegirDerecha(boton);
});

$('#escenario').addEventListener('keydown', (evento) => {
  if ((evento.key === 'Enter' || evento.key === ' ') && evento.target.matches('[data-h]')) {
    evento.preventDefault();
    resaltarPunto(evento.target);
  }
});

$('#boton-sonido').addEventListener('click', (evento) => {
  sonidoActivo = !sonidoActivo;
  evento.currentTarget.textContent = sonidoActivo ? '🔊' : '🔇';
  evento.currentTarget.setAttribute('aria-pressed', String(!sonidoActivo));
  if (sonidoActivo && pistaActual) reproducirMusica(pistaActual); else detenerMusica();
});

$('#boton-sectores').addEventListener('click', mostrarSectores);
window.addEventListener('resize', dibujarLineas);

