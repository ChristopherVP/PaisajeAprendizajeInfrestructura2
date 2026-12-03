'use strict';
/* Motor de minijuegos de repaso (uno por misión, 12 en total, temática Tron).
   Reglas comunes: cada ronda muestra una pregunta con 2–3 respuestas (A/B/C) DENTRO del juego.
   La PRIMERA respuesta que el jugador toque decide la ronda: correcta = suma puntos, incorrecta = no suma.
   Cada ronda empieza con una fase de LECTURA (sin presión: «¡Listo!» o Enter, o arranca sola) y luego se juega.
   Nota final sobre 20 = 80 % aciertos + 20 % mejor racha. Cada fallo va al historial con su explicación.
   Las misiones del último sector se juegan en modo ÉPICO (fondo espacial, chispas, destellos y % de avance en pantalla).
   Los juegos se registran desde juegos-a.js y juegos-b.js con RedGrid.registrar(indiceMision, definicion).
   Depende de juego.js, progreso.js y pantallas.js (escapar). */
const RedGrid = (() => {
  // ---------- Configuración ----------
  const ANCHO = 480;
  const ALTO = 360;
  const RONDAS = 8;
  const TIEMPO_RONDA_S = 45;       // tiempo de juego por ronda (antes 30 s)
  const LECTURA_S = 8;             // tiempo para leer antes de empezar (se puede saltar con «¡Listo!»)
  const PAUSA_ACIERTO_MS = 3000;   // tras acertar, la siguiente ronda llega sola
  const PAUSA_FALLO_MS = 14000;    // tras fallar se espera al jugador para que lea el porqué (límite de seguridad)
  const PUNTOS_ACIERTO = 100;
  const BONO_RACHA = 20;
  const LETRAS = ['A', 'B', 'C'];
  const COLORES = ['#19e6ff', '#ff8a1f', '#3dff9a'];
  const TAU = Math.PI * 2;
  const ACCION_POR_TECLA = {
    ArrowLeft: 'izq', a: 'izq', A: 'izq', ArrowRight: 'der', d: 'der', D: 'der',
    ArrowUp: 'arr', w: 'arr', W: 'arr', ArrowDown: 'abj', s: 'abj', S: 'abj', ' ': 'fuego',
    7: 'h7', 8: 'h8', 9: 'h9', 4: 'h4', 5: 'h5', 6: 'h6', 1: 'h1', 2: 'h2', 3: 'h3',
  };
  const ICONOS = { izq: '◀', der: '▶', arr: '▲', abj: '▼', fuego: '🔥' };
  const NOMBRES_ACCION = { izq: 'Izquierda', der: 'Derecha', arr: 'Arriba', abj: 'Abajo', fuego: 'Disparar / saltar' };

  const juegos = [];
  const registrar = (indice, definicion) => { juegos[indice] = definicion; };

  // ---------- Utilidades de juegos ----------
  const limitar = (valor, minimo, maximo) => Math.max(minimo, Math.min(maximo, valor));
  const aleatorio = (minimo, maximo) => minimo + Math.random() * (maximo - minimo);

  let modoEpico = false;
  const ESTRELLAS = Array.from({ length: 70 }, (_, i) => ({ x: (i * 97) % ANCHO, y: (i * 53) % ALTO, r: 0.8 + (i % 3) * 0.6, v: 5 + (i % 5) * 4 }));
  let particulas = [];

  /** Chispas de neón en (x, y): se dibujan encima del juego y se apagan solas. */
  function chispas(x, y, color = '#19e6ff', cantidad = 22) {
    const nuevas = Array.from({ length: cantidad }, () => {
      const angulo = aleatorio(0, TAU), rapidez = aleatorio(40, 190);
      return { x, y, vx: Math.cos(angulo) * rapidez, vy: Math.sin(angulo) * rapidez, vida: aleatorio(0.4, 0.9), color };
    });
    particulas = [...particulas, ...nuevas].slice(-160);
  }

  function fondoEpico(p) {
    const t = performance.now() / 1000;
    const degradado = p.createLinearGradient(0, 0, 0, ALTO);
    degradado.addColorStop(0, '#1b0630'); degradado.addColorStop(0.55, '#04101c'); degradado.addColorStop(1, '#002a33');
    p.fillStyle = degradado; p.fillRect(0, 0, ANCHO, ALTO);
    p.fillStyle = '#ffffff';
    ESTRELLAS.forEach((e) => { p.globalAlpha = 0.35 + 0.35 * Math.sin(t * 2 + e.x); p.fillRect(e.x, (e.y + t * e.v) % ALTO, e.r, e.r); });
    p.globalAlpha = 1;
    p.strokeStyle = 'rgba(255,138,31,.16)'; p.lineWidth = 1; p.beginPath();
    for (let x = 0; x <= ANCHO; x += 40) { p.moveTo(x, 0); p.lineTo(x, ALTO); }
    for (let y = -40 + ((t * 24) % 40); y <= ALTO; y += 40) { p.moveTo(0, y); p.lineTo(ANCHO, y); }
    p.stroke();
  }

  /** Marco de neón, viñeta, chispas y % de avance. Se dibuja después del juego. */
  function capaEpica(p, avance) {
    const t = performance.now() / 1000;
    const viñeta = p.createRadialGradient(ANCHO / 2, ALTO / 2, ALTO * 0.45, ANCHO / 2, ALTO / 2, ANCHO * 0.62);
    viñeta.addColorStop(0, 'rgba(0,0,0,0)'); viñeta.addColorStop(1, 'rgba(0,0,0,.55)');
    p.fillStyle = viñeta; p.fillRect(0, 0, ANCHO, ALTO);
    p.save();
    p.strokeStyle = t % 2 < 1 ? '#ff8a1f' : '#19e6ff'; p.lineWidth = 3; p.shadowColor = p.strokeStyle; p.shadowBlur = 16;
    p.strokeRect(2, 2, ANCHO - 4, ALTO - 4);
    p.restore();
    p.save();
    p.fillStyle = 'rgba(2,6,13,.8)'; p.strokeStyle = '#3dff9a'; p.lineWidth = 2;
    p.fillRect(ANCHO - 96, 8, 88, 22); p.strokeRect(ANCHO - 96, 8, 88, 22);
    p.fillStyle = '#3dff9a'; p.font = '800 13px Orbitron, system-ui, sans-serif'; p.textAlign = 'center'; p.textBaseline = 'middle';
    p.fillText(`${avance} % ✓`, ANCHO - 52, 19);
    p.restore();
  }

  function dibujarParticulas(p) {
    p.save();
    particulas.forEach((c) => { p.globalAlpha = Math.max(0, c.vida); p.fillStyle = c.color; p.shadowColor = c.color; p.shadowBlur = 8; p.fillRect(c.x - 2, c.y - 2, 4, 4); });
    p.restore();
  }

  function fondo(p) {
    if (modoEpico) { fondoEpico(p); return; }
    p.fillStyle = '#04101c';
    p.fillRect(0, 0, ANCHO, ALTO);
    p.strokeStyle = 'rgba(25,230,255,.10)';
    p.lineWidth = 1;
    p.beginPath();
    for (let x = 0; x <= ANCHO; x += 40) { p.moveTo(x, 0); p.lineTo(x, ALTO); }
    for (let y = 0; y <= ALTO; y += 40) { p.moveTo(0, y); p.lineTo(ANCHO, y); }
    p.stroke();
  }

  /** Ficha con la letra de una respuesta (A/B/C), con el color de esa respuesta. */
  function ficha(p, x, y, radio, indice) {
    p.save();
    p.shadowColor = COLORES[indice];
    p.shadowBlur = 14;
    p.fillStyle = '#02060d';
    p.strokeStyle = COLORES[indice];
    p.lineWidth = 3;
    p.beginPath(); p.arc(x, y, radio, 0, TAU); p.fill(); p.stroke();
    p.shadowBlur = 0;
    p.fillStyle = COLORES[indice];
    p.font = `800 ${Math.round(radio * 1.1)}px Orbitron, system-ui, sans-serif`;
    p.textAlign = 'center'; p.textBaseline = 'middle';
    p.fillText(LETRAS[indice], x, y + 1);
    p.restore();
  }

  /** Disco de identidad (el arma/frisbi de la película). */
  function disco(p, x, y, radio, giro = 0) {
    p.save();
    p.translate(x, y);
    p.shadowColor = '#ff8a1f'; p.shadowBlur = 12; p.strokeStyle = '#ff8a1f'; p.lineWidth = 3;
    p.beginPath(); p.arc(0, 0, radio, 0, TAU); p.stroke();
    p.lineWidth = 2; p.setLineDash([5, 4]); p.rotate(giro);
    p.beginPath(); p.arc(0, 0, radio * 0.6, 0, TAU); p.stroke();
    p.restore();
  }

  // Sprites del proyecto: la moto azul (jugador) mira a la izquierda en el PNG y la roja (rival) a la derecha.
  const cargarImagen = (ruta) => { const imagen = new Image(); imagen.src = ruta; return imagen; };
  const imagenes = { azul: cargarImagen('img/motos/moto-azul.png'), roja: cargarImagen('img/motos/moto-roja.png') };
  const MIRA_A_LA_DERECHA = { azul: false, roja: true };
  const BRILLO = { azul: '#19e6ff', roja: '#ff3b5c' };

  /** Dibuja una moto centrada en (x, y) mirando hacia 'der' | 'izq' | 'arr' | 'abj'. */
  function moto(p, tipo, x, y, ancho, direccion = 'der') {
    const imagen = imagenes[tipo];
    const cargada = imagen.complete && imagen.naturalWidth > 0;
    const alto = cargada ? (ancho * imagen.naturalHeight) / imagen.naturalWidth : ancho * 0.6;
    p.save();
    p.translate(x, y);
    if (direccion === 'arr') p.rotate(-Math.PI / 2);
    if (direccion === 'abj') p.rotate(Math.PI / 2);
    if (direccion === 'izq' ? MIRA_A_LA_DERECHA[tipo] : !MIRA_A_LA_DERECHA[tipo]) p.scale(-1, 1);
    p.shadowColor = BRILLO[tipo]; p.shadowBlur = 12;
    if (cargada) p.drawImage(imagen, -ancho / 2, -alto / 2, ancho, alto);
    else { p.fillStyle = BRILLO[tipo]; p.fillRect(-ancho / 2, -alto / 2, ancho, alto); }
    p.restore();
  }

  // ---------- Preguntas, rondas y nota ----------
  /** 8 preguntas del tema: primero las de la misión y después las del resto del tema. Solo opción múltiple y completar. */
  function seleccionarPreguntas(sector, mision) {
    const todas = bancoPreguntas(sector);
    const jugable = (p) => (p.k === 'q' || p.k === 'f') && Array.isArray(p.o) && p.o.length >= 2;
    const enMision = (i) => i >= mision * 4 && i < mision * 4 + 4;
    const propias = barajar(todas.filter((p, i) => enMision(i) && jugable(p)));
    const resto = barajar(todas.filter((p, i) => !enMision(i) && jugable(p)));
    return [...propias, ...resto].slice(0, RONDAS);
  }

  /** Convierte una pregunta en una ronda con 2 o 3 respuestas barajadas (siempre incluye la correcta). */
  function armarRonda(pregunta) {
    const cantidad = Math.min(pregunta.o.length, Math.random() < 0.5 ? 2 : 3);
    const incorrectas = barajar(pregunta.o.map((_, i) => i).filter((i) => i !== pregunta.a)).slice(0, cantidad - 1);
    const opciones = barajar([pregunta.a, ...incorrectas])
      .map((indice, posicion) => ({ letra: LETRAS[posicion], texto: pregunta.o[indice], correcta: indice === pregunta.a }));
    return { enunciado: pregunta.q, opciones, explicacion: pregunta.w ?? '' };
  }

  /** Nota sobre 20: 80 % por aciertos y 20 % por la mejor racha. */
  function calcularNota20({ aciertos, rachaMax }, totalRondas) {
    if (totalRondas <= 0) throw new Error('totalRondas debe ser mayor que 0');
    const precision = aciertos / totalRondas;
    const consistencia = Math.min(rachaMax, totalRondas) / totalRondas;
    return Math.round((precision * 16 + consistencia * 4) * 10) / 10;
  }
  const rangoPorNota = (nota) => (nota >= 18 ? 'Platino' : nota >= 15 ? 'Oro' : nota >= 12 ? 'Plata' : 'Bronce');

  /** Cartel centrado al pie del lienzo (por ejemplo, durante la lectura). */
  function textoLienzo(p, texto) {
    p.save();
    p.fillStyle = 'rgba(2,6,13,.82)'; p.fillRect(0, ALTO - 34, ANCHO, 34);
    p.fillStyle = '#ff8a1f'; p.font = '700 14px Orbitron, system-ui, sans-serif'; p.textAlign = 'center'; p.textBaseline = 'middle';
    p.fillText(texto, ANCHO / 2, ALTO - 17);
    p.restore();
  }

  // ---------- Motor ----------
  let sesionActual = null;

  function iniciar(sector, mision) {
    const global = globalDe(sector, mision);
    const definicion = juegos[global];
    if (!definicion) { flotante('Este minijuego aún no está disponible', 'mal'); return; }
    sesionActual?.detener();
    salirDeJuego();
    modoEpico = sector === SECTORES.length - 1;   // el último sector se juega a lo grande
    particulas = [];
    Object.assign(estado, { sector, mision });
    reproducirMusica('carrera');

    const rondas = seleccionarPreguntas(sector, mision).map((pregunta) => ({ ...armarRonda(pregunta), original: pregunta }));
    // La partida se muta a propósito: se actualiza varias veces por segundo dentro del bucle de animación.
    const partida = { indice: -1, puntos: 0, aciertos: 0, racha: 0, rachaMax: 0, fallos: [], fase: 'pausa', restante: TIEMPO_RONDA_S, lectura: LECTURA_S };
    const acciones = definicion.acciones ?? [];
    const botones = definicion.botones ?? acciones.filter((a) => !a.startsWith('h'));

    mostrar(`<div class="card mj${modoEpico ? ' epico' : ''}">
      ${modoEpico ? `<p class="epico-banner">⚡ FASE FINAL · ${escapar(SECTORES[sector].nombre)} ⚡</p>` : ''}
      <h3>🎮 ${escapar(definicion.nombre)} · Misión ${mision + 1}: ${escapar(SECTORES[sector].misiones[mision])}</h3>
      <p class="mj-hud" id="mj-hud"></p>
      <div class="mj-progreso" id="mj-progreso" role="progressbar" aria-label="Avance del juego" aria-valuemin="0" aria-valuemax="100"><i id="mj-progreso-barra"></i><span id="mj-progreso-texto"></span></div>
      <p class="q" id="mj-pregunta"></p>
      <ul class="mj-opciones" id="mj-opciones"></ul>
      <canvas id="mj-lienzo" class="mj-lienzo" width="${ANCHO}" height="${ALTO}" role="img"
        aria-label="Área de juego de ${escapar(definicion.nombre)}"></canvas>
      <div class="mj-controles" id="mj-controles">${botones.map((a) =>
        `<button type="button" class="mj-btn" data-accion="${a}" aria-label="${NOMBRES_ACCION[a]}">${ICONOS[a]}</button>`).join('')}</div>
      <div id="mj-mensaje" role="status" aria-live="polite"></div>
      <p class="mu">${escapar(definicion.ayuda)}</p>
      <button class="btn alt" data-mision="${mision}" type="button">◀ Salir a la misión</button></div>`);

    const lienzo = $('#mj-lienzo');
    const controles = $('#mj-controles');
    const pulsadas = new Set();
    let puntero = null;
    let cuadro = 0;
    let pausa = 0;
    let ultimoHud = '';
    let ultimoTiempo = performance.now();
    let destello = { color: '61,255,154', vida: 0 };

    const api = {
      pincel: lienzo.getContext('2d'),
      pulsadas,
      puntero: () => puntero,
      jugando: () => partida.fase === 'jugando',
      resolver,
      chispas,
    };
    const juego = definicion.crear(api);

    /** % de avance: rondas ya cerradas sobre el total (la ronda en curso cuenta al resolverse). */
    const avance = () => Math.round(((partida.fase === 'pausa' ? partida.indice + 1 : Math.max(0, partida.indice)) / rondas.length) * 100);

    function actualizarHud() {
      const etapa = partida.fase === 'lectura' ? `📖 Lee · empieza en ${Math.max(0, Math.ceil(partida.lectura))}s` : `⏱ ${Math.max(0, Math.ceil(partida.restante))}s`;
      const porcentaje = Math.min(100, avance());
      const texto = `Ronda ${Math.min(partida.indice + 1, rondas.length)}/${rondas.length} · ${etapa} · Puntos ${partida.puntos} · Racha ${partida.racha} · Avance ${porcentaje} %`;
      if (texto !== ultimoHud) {
        $('#mj-hud').textContent = texto; ultimoHud = texto;
        $('#mj-progreso-barra').style.width = `${porcentaje}%`;
        $('#mj-progreso-texto').textContent = `Avance ${porcentaje} %`;
        $('#mj-progreso').setAttribute('aria-valuenow', String(porcentaje));
      }
    }

    /** Cierra la ronda. indiceElegido = posición de la respuesta tocada, o -1 si no hubo (tiempo, atrapado...). */
    function resolver(indiceElegido, motivo = 'se acabó el tiempo') {
      if (partida.fase !== 'jugando') return;
      const ronda = rondas[partida.indice];
      const correcta = ronda.opciones.find((o) => o.correcta);
      const elegida = ronda.opciones[indiceElegido];
      partida.fase = 'pausa';
      if (elegida?.correcta) {
        const puntos = PUNTOS_ACIERTO + BONO_RACHA * partida.racha;
        partida.puntos += puntos; partida.aciertos++; partida.racha++;
        partida.rachaMax = Math.max(partida.rachaMax, partida.racha);
        $('#mj-mensaje').innerHTML = `<p class="bien">✔ ¡Correcto! +${puntos} pts. ${escapar(ronda.explicacion)}</p>`;
        sonar('correcto');
      } else {
        partida.racha = 0;
        const porque = Progreso.porQue(sector, { enunciado: ronda.enunciado, correcta: correcta.texto, explicacion: ronda.explicacion });
        const fallo = {
          sector, mision, origen: `Minijuego · ${definicion.nombre}`, pregunta: ronda.enunciado,
          elegida: elegida ? `${elegida.letra}) ${elegida.texto}` : `(sin respuesta: ${motivo})`,
          correcta: correcta.texto, porque,
        };
        partida.fallos = [...partida.fallos, fallo];
        Progreso.registrarFallo(fallo);
        const intro = elegida ? '✖ Sin puntos esta vez.' : `✖ ${motivo.charAt(0).toUpperCase()}${motivo.slice(1)}.`;
        $('#mj-mensaje').innerHTML = `<p class="aviso">${intro} Era ${correcta.letra}) ${escapar(correcta.texto)}.</p><p class="porque">💡 ${escapar(porque)}</p>`;
        sonar('error');
      }
      destello = { color: elegida?.correcta ? '61,255,154' : '255,59,92', vida: 0.45 };
      const ultima = partida.indice >= rondas.length - 1;
      $('#mj-mensaje').insertAdjacentHTML('beforeend',
        `<p><button class="btn" id="mj-siguiente" type="button">${ultima ? 'Ver mi nota' : 'Siguiente ronda'} ▶ (Enter)</button></p>`);
      actualizarHud();
      pausa = setTimeout(siguienteRonda, elegida?.correcta ? PAUSA_ACIERTO_MS : PAUSA_FALLO_MS);
    }

    function siguienteRonda() {
      partida.indice++;
      if (partida.indice >= rondas.length) { terminar(); return; }
      const ronda = rondas[partida.indice];
      partida.fase = 'lectura';   // primero se lee: el juego espera y no corre el reloj
      partida.restante = TIEMPO_RONDA_S;
      partida.lectura = LECTURA_S;
      pulsadas.clear();
      $('#mj-pregunta').textContent = ronda.enunciado;
      $('#mj-opciones').innerHTML = ronda.opciones.map((o, i) =>
        `<li><b class="mj-letra" style="--c:${COLORES[i]}">${o.letra}</b><span>${escapar(o.texto)}</span></li>`).join('');
      $('#mj-mensaje').innerHTML = '<p><button class="btn" id="mj-listo" type="button">▶ ¡Listo! (Enter)</button> <small class="mu">Lee con calma: el juego empieza solo en unos segundos.</small></p>';
      juego.empezarRonda(ronda.opciones);
      actualizarHud();
    }

    /** Termina la lectura y arranca el reloj y el juego de la ronda. */
    function empezarJuego() {
      if (partida.fase !== 'lectura') return;
      partida.fase = 'jugando';
      pulsadas.clear();
      $('#mj-mensaje').textContent = '';
      actualizarHud();
    }

    /** Pasa a la siguiente ronda sin esperar al temporizador (botón o Enter tras la pausa). */
    function avanzarAhora() {
      if (partida.fase !== 'pausa' || !$('#mj-siguiente')) return;
      clearTimeout(pausa);
      siguienteRonda();
    }

    function bucle(ahora) {
      if (!lienzo.isConnected) { detener(); return; }   // el jugador salió a otra pantalla
      const dt = Math.min((ahora - ultimoTiempo) / 1000, 0.05);
      ultimoTiempo = ahora;
      if (partida.fase === 'lectura') {
        partida.lectura -= dt;
        if (partida.lectura <= 0) empezarJuego();
      } else if (partida.fase === 'jugando') {
        partida.restante -= dt;
        if (partida.restante <= 0) resolver(-1); else juego.actualizar(dt);
      }
      particulas = particulas.map((c) => ({ ...c, x: c.x + c.vx * dt, y: c.y + c.vy * dt, vida: c.vida - dt })).filter((c) => c.vida > 0);
      destello.vida = Math.max(0, destello.vida - dt);
      juego.dibujar();
      dibujarParticulas(api.pincel);
      if (modoEpico) capaEpica(api.pincel, Math.min(100, avance()));
      if (destello.vida > 0) { api.pincel.fillStyle = `rgba(${destello.color},${destello.vida * 0.5})`; api.pincel.fillRect(0, 0, ANCHO, ALTO); }
      if (partida.fase === 'lectura') textoLienzo(api.pincel, '📖 Lee la pregunta · pulsa ¡Listo!');
      actualizarHud();
      cuadro = requestAnimationFrame(bucle);
    }

    // --- Entrada: teclado, botones táctiles y puntero ---
    const presionar = (accion) => {
      if (pulsadas.has(accion)) return;
      pulsadas.add(accion);
      if (partida.fase === 'jugando') juego.pulsar?.(accion);
    };
    const soltar = (accion) => pulsadas.delete(accion);
    const alPulsarTecla = (e) => {
      if (e.key === 'Enter') {
        if (partida.fase === 'lectura') { e.preventDefault(); empezarJuego(); }
        else if (partida.fase === 'pausa') { e.preventDefault(); avanzarAhora(); }
        return;
      }
      const accion = ACCION_POR_TECLA[e.key];
      if (!accion || !acciones.includes(accion)) return;
      e.preventDefault();
      puntero = null;
      presionar(accion);
    };
    const alSoltarTecla = (e) => { const accion = ACCION_POR_TECLA[e.key]; if (accion) soltar(accion); };
    const botonDe = (e) => e.target.closest('[data-accion]');
    controles.addEventListener('pointerdown', (e) => { const b = botonDe(e); if (b) { e.preventDefault(); puntero = null; presionar(b.dataset.accion); } });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach((tipo) =>
      controles.addEventListener(tipo, (e) => { const b = botonDe(e); if (b) soltar(b.dataset.accion); }));
    const posicion = (e) => {
      const r = lienzo.getBoundingClientRect();
      return { x: ((e.clientX - r.left) * ANCHO) / r.width, y: ((e.clientY - r.top) * ALTO) / r.height };
    };
    $('#mj-mensaje').addEventListener('click', (e) => {
      if (e.target.closest('#mj-listo')) empezarJuego();
      else if (e.target.closest('#mj-siguiente')) avanzarAhora();
    });
    lienzo.addEventListener('pointermove', (e) => { puntero = posicion(e); });
    lienzo.addEventListener('pointerdown', (e) => { puntero = posicion(e); if (partida.fase === 'jugando') juego.tocar?.(puntero); });
    document.addEventListener('keydown', alPulsarTecla);
    document.addEventListener('keyup', alSoltarTecla);

    const sesion = { detener };
    function detener() {
      cancelAnimationFrame(cuadro);
      clearTimeout(pausa);
      document.removeEventListener('keydown', alPulsarTecla);
      document.removeEventListener('keyup', alSoltarTecla);
      if (sesionActual === sesion) sesionActual = null;
    }
    sesionActual = sesion;

    function terminar() {
      detener();
      const nota = calcularNota20(partida, rondas.length);
      const { mejor, esRecord } = Progreso.registrarNota(global, nota);
      const repaso = partida.fallos.length
        ? `<h3>Para repasar (también está en tu historial)</h3>${partida.fallos.map((f) => `<article class="fallo">
          <p class="q">${escapar(f.pregunta)}</p><p class="aviso">✖ ${escapar(f.elegida)}</p>
          <p class="bien">✔ ${escapar(f.correcta)}</p><p class="porque">💡 ${escapar(f.porque)}</p></article>`).join('')}`
        : '<p class="bien">¡Sin errores! Dominas esta misión.</p>';
      mostrar(`<div class="card ctr"><h2>${rangoPorNota(nota)}</h2>
        <p class="rank">Nota ${nota}/20 · ${partida.puntos} pts</p>
        <p>${partida.aciertos}/${rondas.length} correctas · mejor racha ${partida.rachaMax}</p>
        <p class="mu">${esRecord ? '🏆 ¡Nueva mejor nota! ' : ''}Mejor nota de esta misión: ${mejor}/20</p>
        <p>Promedio del tema: <b class="rank">${formatoNota(Progreso.promedioTema(sector))}</b> ·
          Promedio general: <b class="rank">${formatoNota(Progreso.promedioGeneral())}</b></p>
        <div class="mj-repasoCaja">${repaso}</div>
        <button class="btn" data-mini="${sector}:${mision}" type="button">Jugar otra vez</button>
        <button class="btn alt" data-ir="notas" type="button">📊 Mis notas</button>
        <button class="btn alt" data-sector="${sector}" type="button">◀ Misiones</button></div>`);
      reproducirMusica('menu');
    }

    siguienteRonda();
    ultimoTiempo = performance.now();
    cuadro = requestAnimationFrame(bucle);
  }

  $('#escenario').addEventListener('click', (evento) => {
    const boton = evento.target.closest('[data-mini]');
    if (!boton) return;
    const [sector, mision] = boton.dataset.mini.split(':').map(Number);
    if (Number.isInteger(sector) && Number.isInteger(mision) && sector >= 0 && sector < SECTORES.length
      && mision >= 0 && mision < DISTRIBUCION[sector]) iniciar(sector, mision);
  });

  return { ANCHO, ALTO, TAU, LETRAS, COLORES, limitar, aleatorio, fondo, chispas, ficha, disco, moto, registrar, juegos, iniciar, calcularNota20 };
})();
