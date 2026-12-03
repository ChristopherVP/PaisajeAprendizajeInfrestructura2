'use strict';
/* Minijuegos 1–6 (Sectores 1 y 2). Cada uno devuelve { empezarRonda, actualizar, dibujar, pulsar?, tocar? }.
   api = { pincel, pulsadas, puntero() → {x,y}|null, jugando(), resolver(indice, motivo?) }. */
(() => {
  const { ANCHO, ALTO, TAU, COLORES, limitar, aleatorio, fondo, ficha, disco, moto, registrar, chispas } = RedGrid;
  const eje = (api, menos, mas) => (api.pulsadas.has(mas) ? 1 : 0) - (api.pulsadas.has(menos) ? 1 : 0);

  // ---------- 1. Moto de luz (Snake) ----------
  function crearMotoDeLuz(api) {
    const CELDA = 24, COLUMNAS = ANCHO / CELDA, FILAS = ALTO / CELDA, PASO_S = 0.22;   // más lento: da tiempo a pensar
    const DIRECCIONES = { izq: { x: -1, y: 0 }, der: { x: 1, y: 0 }, arr: { x: 0, y: -1 }, abj: { x: 0, y: 1 } };
    const nombreDe = (d) => (d.x < 0 ? 'izq' : d.x > 0 ? 'der' : d.y < 0 ? 'arr' : 'abj');
    const envolver = (v, max) => (v + max) % max;   // los bordes comunican con el lado opuesto
    const distancia = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
    let estela = [{ x: 6, y: 7 }, { x: 5, y: 7 }, { x: 4, y: 7 }];
    let dir = DIRECCIONES.der;
    let dirPendiente = dir;
    let comida = [];
    let acumulado = 0;

    function celdaLibre(colocadas) {
      let candidata = null;
      for (let n = 0; n < 200; n++) {
        candidata = { x: Math.floor(Math.random() * COLUMNAS), y: Math.floor(Math.random() * FILAS) };
        const libre = !estela.some((s) => s.x === candidata.x && s.y === candidata.y);
        if (libre && distancia(candidata, estela[0]) >= 5 && colocadas.every((c) => distancia(c, candidata) >= 4)) break;
      }
      return candidata;
    }

    function avanzar() {
      dir = dirPendiente;
      const cabeza = { x: envolver(estela[0].x + dir.x, COLUMNAS), y: envolver(estela[0].y + dir.y, FILAS) };
      const chocaConsigo = estela.slice(0, -1).some((s) => s.x === cabeza.x && s.y === cabeza.y);
      const comido = comida.find((f) => f.x === cabeza.x && f.y === cabeza.y);
      const base = chocaConsigo ? estela.slice(0, 3) : estela;   // chocar con tu estela solo la recorta: sin castigo
      estela = [cabeza, ...(comido ? base : base.slice(0, -1))];
      if (comido) api.resolver(comido.indice);
    }

    return {
      empezarRonda(opciones) {
        comida = opciones.reduce((colocadas, _, indice) => [...colocadas, { ...celdaLibre(colocadas), indice }], []);
        acumulado = 0;
      },
      actualizar(dt) {
        acumulado += dt;
        while (acumulado >= PASO_S && api.jugando()) { acumulado -= PASO_S; avanzar(); }
      },
      pulsar(accion) {
        const nueva = DIRECCIONES[accion];
        if (!nueva || (nueva.x === -dir.x && nueva.y === -dir.y)) return;   // no se puede dar media vuelta
        dirPendiente = nueva;
      },
      dibujar() {
        const p = api.pincel;
        fondo(p);
        comida.forEach((f) => ficha(p, f.x * CELDA + CELDA / 2, f.y * CELDA + CELDA / 2, CELDA / 2 - 1, f.indice));
        p.save();   // estela de luz
        p.strokeStyle = '#19e6ff'; p.lineWidth = 6; p.lineJoin = 'round'; p.lineCap = 'round';
        p.shadowColor = '#19e6ff'; p.shadowBlur = 12;
        p.beginPath();
        estela.forEach((s, i) => {
          const x = s.x * CELDA + CELDA / 2, y = s.y * CELDA + CELDA / 2, previo = estela[i - 1];
          const salto = previo && (Math.abs(previo.x - s.x) > 1 || Math.abs(previo.y - s.y) > 1);
          if (i === 0 || salto) p.moveTo(x, y); else p.lineTo(x, y);
        });
        p.stroke();
        p.restore();
        moto(p, 'azul', estela[0].x * CELDA + CELDA / 2, estela[0].y * CELDA + CELDA / 2, 48, nombreDe(dir));
      },
    };
  }

  // ---------- 2. Carriles del Grid (corredor de carriles) ----------
  function crearCarriles(api) {
    const MOTO_X = 96, VELOCIDAD = 58;   // la compuerta tarda ~7 s en llegar
    let carriles = 3, carril = 1, y = ALTO / 2, compuertaX = ANCHO + 40;
    const yDeCarril = (i) => (ALTO * (i + 1)) / (carriles + 1);

    return {
      empezarRonda(opciones) {
        carriles = opciones.length;
        carril = Math.floor(carriles / 2);
        y = yDeCarril(carril);
        compuertaX = ANCHO + 40;
      },
      actualizar(dt) {
        y += (yDeCarril(carril) - y) * Math.min(1, dt * 14);
        compuertaX -= VELOCIDAD * dt;
        if (compuertaX <= MOTO_X) api.resolver(carril);   // el carril donde estás al cruzar es tu respuesta
      },
      pulsar(accion) {
        if (accion === 'arr') carril = Math.max(0, carril - 1);
        if (accion === 'abj') carril = Math.min(carriles - 1, carril + 1);
      },
      dibujar() {
        const p = api.pincel;
        fondo(p);
        p.save();
        p.strokeStyle = 'rgba(25,230,255,.25)'; p.setLineDash([12, 10]);
        for (let i = 0; i < carriles - 1; i++) {
          const marca = (yDeCarril(i) + yDeCarril(i + 1)) / 2;
          p.beginPath(); p.moveTo(0, marca); p.lineTo(ANCHO, marca); p.stroke();
        }
        p.restore();
        for (let i = 0; i < carriles; i++) {
          p.save();
          p.strokeStyle = COLORES[i]; p.lineWidth = 3; p.shadowColor = COLORES[i]; p.shadowBlur = 12;
          p.beginPath(); p.moveTo(compuertaX, yDeCarril(i) - 30); p.lineTo(compuertaX, yDeCarril(i) + 30); p.stroke();
          p.restore();
          ficha(p, compuertaX + 30, yDeCarril(i), 20, i);
        }
        p.save();   // estela de luz detrás de tu moto
        p.shadowColor = '#19e6ff'; p.shadowBlur = 16; p.strokeStyle = '#19e6ff'; p.lineWidth = 4;
        p.beginPath(); p.moveTo(0, y); p.lineTo(MOTO_X - 34, y); p.stroke();
        p.restore();
        moto(p, 'azul', MOTO_X, y, 70, 'der');
      },
    };
  }

  // ---------- 3. Lluvia de datos (Kaboom) ----------
  function crearLluvia(api) {
    const VEL_MOTO = 260, RADIO = 20;
    let x = ANCHO / 2;
    let datos = [];

    return {
      empezarRonda(opciones) {
        datos = opciones.map((_, indice) => ({
          indice, x: (ANCHO * (indice + 1)) / (opciones.length + 1) + aleatorio(-25, 25),
          y: -20 - indice * 80 - aleatorio(0, 40), vy: aleatorio(34, 52),
        }));
      },
      actualizar(dt) {
        const movimiento = eje(api, 'izq', 'der');
        const puntero = api.puntero();
        if (movimiento !== 0) x += movimiento * VEL_MOTO * dt;
        else if (puntero) x += (puntero.x - x) * Math.min(1, dt * 12);
        x = limitar(x, 38, ANCHO - 38);
        datos = datos.map((d) => { const y = d.y + d.vy * dt; return { ...d, y: y > ALTO + RADIO ? -RADIO : y }; });
        const atrapado = datos.find((d) => d.y > ALTO - 90 && d.y < ALTO - 20 && Math.abs(d.x - x) < 46);
        if (atrapado) api.resolver(atrapado.indice);
      },
      dibujar() {
        const p = api.pincel;
        fondo(p);
        datos.forEach((d) => ficha(p, d.x, d.y, RADIO, d.indice));
        moto(p, 'azul', x, ALTO - 38, 80, 'der');
      },
    };
  }

  // ---------- 4. Disco de identidad (Space Invaders) ----------
  function crearDisco(api) {
    const VEL_JUGADOR = 250, VEL_DISCO = 380, RADIO = 22, Y_JUGADOR = ALTO - 30;
    let jugador = ANCHO / 2, lanzado = null, objetivos = [], lanzarPendiente = false, giro = 0;

    return {
      empezarRonda(opciones) {
        lanzado = null;
        objetivos = opciones.map((_, indice) => ({
          indice, x: (ANCHO * (indice + 1)) / (opciones.length + 1), y: 60 + (indice % 2) * 55,
          vx: (indice % 2 ? -1 : 1) * aleatorio(22, 40),
        }));
      },
      actualizar(dt) {
        const movimiento = eje(api, 'izq', 'der');
        const puntero = api.puntero();
        if (movimiento !== 0) jugador += movimiento * VEL_JUGADOR * dt;
        else if (puntero) jugador += (puntero.x - jugador) * Math.min(1, dt * 12);
        jugador = limitar(jugador, 20, ANCHO - 20);
        giro += dt * 14;
        if ((api.pulsadas.has('fuego') || lanzarPendiente) && !lanzado) lanzado = { x: jugador, y: Y_JUGADOR - 16 };
        lanzarPendiente = false;
        objetivos = objetivos.map((o) => {
          const x = o.x + o.vx * dt;
          return x < RADIO + 8 || x > ANCHO - RADIO - 8 ? { ...o, vx: -o.vx } : { ...o, x };
        });
        if (lanzado) {
          lanzado = { ...lanzado, y: lanzado.y - VEL_DISCO * dt };
          const impacto = objetivos.find((o) => Math.hypot(o.x - lanzado.x, o.y - lanzado.y) < RADIO + 6);
          if (impacto) { lanzado = null; api.resolver(impacto.indice); } else if (lanzado.y < 0) lanzado = null;
        }
      },
      tocar() { lanzarPendiente = true; },
      dibujar() {
        const p = api.pincel;
        fondo(p);
        objetivos.forEach((o) => ficha(p, o.x, o.y, RADIO, o.indice));
        if (lanzado) disco(p, lanzado.x, lanzado.y, 9, giro);
        p.save();   // el programa que lanza el disco
        p.shadowColor = '#19e6ff'; p.shadowBlur = 12; p.fillStyle = '#19e6ff';
        p.beginPath(); p.arc(jugador, Y_JUGADOR - 8, 7, 0, TAU); p.fill();
        p.fillRect(jugador - 9, Y_JUGADOR - 1, 18, 16);
        p.restore();
        if (!lanzado) disco(p, jugador, Y_JUGADOR - 22, 6, giro);
      },
    };
  }

  // ---------- 5. Rompe-muros del Grid (Breakout) ----------
  // Entre la pala y el muro de respuestas hay bloques de relleno: el disco los rompe y rebota,
  // así que pasa tiempo antes de que llegue a una respuesta y puedes pensar con calma.
  function crearRompemuros(api) {
    const PALA_W = 96, PALA_H = 10, PALA_Y = ALTO - 26, RADIO = 8, VELOCIDAD_BOLA = 215, VEL_PALA = 320, ESPERA_S = 1.2;
    const COLS_RELLENO = 8, FILAS_RELLENO = 2, ALTO_RELLENO = 18, Y_RELLENO = 104;
    let pala = ANCHO / 2, bloques = [], rellenos = [], espera = ESPERA_S, giro = 0;
    let bola = { x: ANCHO / 2, y: PALA_Y - RADIO - 1, vx: 0, vy: 0 };
    const sobrePala = () => ({ x: pala, y: PALA_Y - RADIO - 1, vx: 0, vy: 0 });
    const toca = (b, x, y) => x + RADIO > b.x && x - RADIO < b.x + b.w && y + RADIO > b.y && y - RADIO < b.y + b.h;

    return {
      empezarRonda(opciones) {
        const ancho = ANCHO / opciones.length;
        bloques = opciones.map((_, indice) => ({ indice, x: indice * ancho + 6, y: 34, w: ancho - 12, h: 46 }));
        const w = ANCHO / COLS_RELLENO;
        rellenos = Array.from({ length: FILAS_RELLENO * COLS_RELLENO }, (_, n) => ({
          x: (n % COLS_RELLENO) * w + 2, y: Y_RELLENO + Math.floor(n / COLS_RELLENO) * (ALTO_RELLENO + 4), w: w - 4, h: ALTO_RELLENO,
          fila: Math.floor(n / COLS_RELLENO),
        }));
        espera = ESPERA_S;
        bola = sobrePala();
      },
      inspeccionar: () => ({ pala, bola, bloques, rellenos: rellenos.length, PALA_W }),   // para pruebas automáticas
      actualizar(dt) {
        const movimiento = eje(api, 'izq', 'der');
        const puntero = api.puntero();
        if (movimiento !== 0) pala += movimiento * VEL_PALA * dt;
        else if (puntero) pala += (puntero.x - pala) * Math.min(1, dt * 14);
        pala = limitar(pala, PALA_W / 2, ANCHO - PALA_W / 2);
        giro += dt * 12;

        if (espera > 0) {   // el disco espera sobre la pala y sale con un ángulo al azar
          espera -= dt;
          bola = sobrePala();
          if (espera <= 0) {
            const angulo = aleatorio(-0.5, 0.5);
            bola = { ...bola, vx: VELOCIDAD_BOLA * Math.sin(angulo), vy: -VELOCIDAD_BOLA * Math.cos(angulo) };
          }
          return;
        }
        let { x, y, vx, vy } = bola;
        x += vx * dt; y += vy * dt;
        if (x < RADIO) { x = RADIO; vx = Math.abs(vx); }
        if (x > ANCHO - RADIO) { x = ANCHO - RADIO; vx = -Math.abs(vx); }
        if (y < RADIO) { y = RADIO; vy = Math.abs(vy); }
        const tocaPala = vy > 0 && y + RADIO >= PALA_Y && y + RADIO <= PALA_Y + PALA_H + 8 && Math.abs(x - pala) <= PALA_W / 2 + RADIO;
        if (tocaPala) {   // el borde de la pala desvía más el disco
          const angulo = limitar((x - pala) / (PALA_W / 2), -1, 1);
          vx = VELOCIDAD_BOLA * Math.sin(angulo); vy = -VELOCIDAD_BOLA * Math.cos(angulo);
        }
        const relleno = rellenos.find((b) => toca(b, x, y));
        if (relleno) {   // el bloque se rompe y el disco rebota por el lado menos penetrado
          const dx = x - (relleno.x + relleno.w / 2), dy = y - (relleno.y + relleno.h / 2);
          const penetraX = relleno.w / 2 + RADIO - Math.abs(dx), penetraY = relleno.h / 2 + RADIO - Math.abs(dy);
          if (penetraX < penetraY) vx = Math.sign(dx || 1) * Math.abs(vx); else vy = Math.sign(dy || 1) * Math.abs(vy);
          rellenos = rellenos.filter((b) => b !== relleno);
          chispas(relleno.x + relleno.w / 2, relleno.y + relleno.h / 2, relleno.fila ? '#ff8a1f' : '#19e6ff', 8);
        }
        bola = { x, y, vx, vy };
        const roto = bloques.find((b) => toca(b, x, y));
        if (roto) { api.resolver(roto.indice); return; }
        if (y > ALTO + RADIO) { espera = ESPERA_S; bola = sobrePala(); }   // disco perdido: sin castigo
      },
      dibujar() {
        const p = api.pincel;
        fondo(p);
        rellenos.forEach((b) => {
          p.save();
          const color = b.fila ? '#ff8a1f' : '#19e6ff';
          p.strokeStyle = color; p.lineWidth = 2; p.shadowColor = color; p.shadowBlur = 6; p.fillStyle = 'rgba(8,32,52,.9)';
          p.fillRect(b.x, b.y, b.w, b.h); p.strokeRect(b.x, b.y, b.w, b.h);
          p.restore();
        });
        bloques.forEach((b) => {
          p.save();
          p.strokeStyle = COLORES[b.indice]; p.lineWidth = 3; p.shadowColor = COLORES[b.indice]; p.shadowBlur = 12;
          p.fillStyle = 'rgba(2,6,13,.85)';
          p.fillRect(b.x, b.y, b.w, b.h); p.strokeRect(b.x, b.y, b.w, b.h);
          p.shadowBlur = 0; p.fillStyle = COLORES[b.indice];
          p.font = '800 26px Orbitron, system-ui, sans-serif'; p.textAlign = 'center'; p.textBaseline = 'middle';
          p.fillText(['A', 'B', 'C'][b.indice], b.x + b.w / 2, b.y + b.h / 2 + 1);
          p.restore();
        });
        p.save();
        p.shadowColor = '#19e6ff'; p.shadowBlur = 12; p.fillStyle = '#19e6ff';
        p.fillRect(pala - PALA_W / 2, PALA_Y, PALA_W, PALA_H);
        p.restore();
        disco(p, bola.x, bola.y, RADIO, giro);
      },
    };
  }

  // ---------- 6. Laberinto del Grid (Maze) ----------
  // Por turnos: no hay enemigos ni prisa. Cada ronda genera un laberinto nuevo y las respuestas están en los callejones sin salida.
  function crearLaberinto(api) {
    const CELDA = 32, COLUMNAS = 15, FILAS = 11, Y0 = 4, PASO_REPETIDO_S = 0.16, PASO_TRAS_PULSAR_S = 0.24;
    const DIRS = { izq: { x: -1, y: 0 }, der: { x: 1, y: 0 }, arr: { x: 0, y: -1 }, abj: { x: 0, y: 1 } };
    const nombreDir = (d) => (d.x < 0 ? 'izq' : d.x > 0 ? 'der' : d.y < 0 ? 'arr' : 'abj');
    const clave = (a, b) => (a.y < b.y || (a.y === b.y && a.x < b.x) ? `${a.x},${a.y}|${b.x},${b.y}` : `${b.x},${b.y}|${a.x},${a.y}`);
    const dentro = (c) => c.x >= 0 && c.y >= 0 && c.x < COLUMNAS && c.y < FILAS;
    const mismo = (a, b) => a.x === b.x && a.y === b.y;
    let pasos = new Set(), jugador = { x: 7, y: 5 }, rumbo = DIRS.der, fichas = [], rastro = [], espera = 0;
    const hayPaso = (a, b) => dentro(b) && pasos.has(clave(a, b));
    const vecinos = (c) => Object.values(DIRS).map((d) => ({ x: c.x + d.x, y: c.y + d.y })).filter((v) => hayPaso(c, v));

    /** Laberinto perfecto por búsqueda en profundidad: hay un único camino entre dos casillas cualesquiera. */
    function generar() {
      const visitadas = new Set(['7,5']);
      const pila = [{ x: 7, y: 5 }];
      pasos = new Set();
      while (pila.length > 0) {
        const actual = pila[pila.length - 1];
        const libres = barajar(Object.values(DIRS).map((d) => ({ x: actual.x + d.x, y: actual.y + d.y })))
          .filter((c) => dentro(c) && !visitadas.has(`${c.x},${c.y}`));
        if (libres.length === 0) { pila.pop(); continue; }
        const siguiente = libres[0];
        pasos = new Set([...pasos, clave(actual, siguiente)]);
        visitadas.add(`${siguiente.x},${siguiente.y}`);
        pila.push(siguiente);
      }
    }

    /** Distancia (en pasos) desde el inicio a cada casilla, por búsqueda en anchura. */
    function distancias(origen) {
      const dist = new Map([[`${origen.x},${origen.y}`, 0]]);
      const cola = [origen];
      while (cola.length > 0) {
        const actual = cola.shift();
        vecinos(actual).filter((v) => !dist.has(`${v.x},${v.y}`)).forEach((v) => { dist.set(`${v.x},${v.y}`, dist.get(`${actual.x},${actual.y}`) + 1); cola.push(v); });
      }
      return dist;
    }

    function colocarFichas(cantidad) {
      const dist = distancias(jugador);
      const callejones = [...dist.entries()].map(([k, d]) => ({ x: +k.split(',')[0], y: +k.split(',')[1], d }))
        .filter((c) => vecinos(c).length === 1 && c.d >= 8 && c.d <= 60);   // ni demasiado cerca ni a una caminata eterna
      const candidatas = barajar(callejones.length >= cantidad * 2 ? callejones : [...dist.entries()].map(([k, d]) => ({ x: +k.split(',')[0], y: +k.split(',')[1], d })).filter((c) => c.d >= 8));
      const elegidas = [];
      for (const separacion of [8, 6, 4, 2, 0]) {
        candidatas.forEach((c) => {
          if (elegidas.length < cantidad && elegidas.every((e) => Math.abs(e.x - c.x) + Math.abs(e.y - c.y) >= separacion)) elegidas.push(c);
        });
        if (elegidas.length >= cantidad) break;
      }
      return elegidas.slice(0, cantidad).map((c, indice) => ({ x: c.x, y: c.y, indice }));
    }

    function mover(direccion) {
      const d = DIRS[direccion];
      if (!d) return;
      rumbo = d;
      const destino = { x: jugador.x + d.x, y: jugador.y + d.y };
      if (!hayPaso(jugador, destino)) return;   // chocar con un muro no cuesta nada
      jugador = destino;
      rastro = [...rastro, destino].slice(-18);
      const ficha_ = fichas.find((f) => mismo(f, jugador));
      if (ficha_) { api.chispas(jugador.x * CELDA + CELDA / 2, Y0 + jugador.y * CELDA + CELDA / 2, '#3dff9a', 16); api.resolver(ficha_.indice); }
    }
    const centro = (c) => ({ x: c.x * CELDA + CELDA / 2, y: Y0 + c.y * CELDA + CELDA / 2 });

    return {
      empezarRonda(opciones) {
        jugador = { x: 7, y: 5 }; rumbo = DIRS.der; rastro = [jugador]; espera = 0;
        generar();
        fichas = colocarFichas(opciones.length);
      },
      inspeccionar: () => ({ jugador, fichas, hayPaso, vecinos }),   // para pruebas automáticas
      pulsar(accion) { mover(accion); espera = PASO_TRAS_PULSAR_S; },
      actualizar(dt) {   // mantener pulsada una flecha camina de seguido, a un ritmo tranquilo
        espera -= dt;
        if (espera > 0) return;
        const mantenida = ['arr', 'abj', 'izq', 'der'].find((a) => api.pulsadas.has(a));
        if (mantenida) { mover(mantenida); espera = PASO_REPETIDO_S; }
      },
      tocar(punto) {   // un toque o clic empuja un paso hacia donde tocaste
        const yo = centro(jugador);
        const dx = punto.x - yo.x, dy = punto.y - yo.y;
        mover(Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'izq' : 'der') : (dy < 0 ? 'arr' : 'abj'));
      },
      dibujar() {
        const p = api.pincel;
        fondo(p);
        p.save();   // paredes de neón
        p.strokeStyle = '#19e6ff'; p.lineWidth = 3; p.lineCap = 'round'; p.shadowColor = '#19e6ff'; p.shadowBlur = 8;
        p.beginPath();
        for (let y = 0; y < FILAS; y++) {
          for (let x = 0; x < COLUMNAS; x++) {
            const c = { x, y }, px = x * CELDA, py = Y0 + y * CELDA;
            if (y === 0) { p.moveTo(px, py); p.lineTo(px + CELDA, py); }
            if (x === 0) { p.moveTo(px, py); p.lineTo(px, py + CELDA); }
            if (!hayPaso(c, { x: x + 1, y })) { p.moveTo(px + CELDA, py); p.lineTo(px + CELDA, py + CELDA); }
            if (!hayPaso(c, { x, y: y + 1 })) { p.moveTo(px, py + CELDA); p.lineTo(px + CELDA, py + CELDA); }
          }
        }
        p.stroke();
        p.restore();
        if (rastro.length > 1) {   // estela de luz de tu moto
          p.save();
          p.strokeStyle = 'rgba(25,230,255,.55)'; p.lineWidth = 5; p.lineJoin = 'round'; p.shadowColor = '#19e6ff'; p.shadowBlur = 10;
          p.beginPath();
          rastro.forEach((c, i) => { const { x, y } = centro(c); if (i === 0) p.moveTo(x, y); else p.lineTo(x, y); });
          p.stroke();
          p.restore();
        }
        fichas.forEach((f) => { const { x, y } = centro(f); ficha(p, x, y, 12, f.indice); });
        const { x, y } = centro(jugador);
        moto(p, 'azul', x, y, 34, nombreDir(rumbo));
      },
    };
  }

  registrar(0, { nombre: 'Moto de luz', clasico: 'Snake', acciones: ['arr', 'izq', 'abj', 'der'], crear: crearMotoDeLuz,
    ayuda: 'Flechas o WASD: guía tu moto azul y su estela de luz hasta la ficha con la respuesta correcta. Los bordes te llevan al lado opuesto.' });
  registrar(1, { nombre: 'Carriles del Grid', clasico: 'Corredor de carriles', acciones: ['arr', 'abj'], crear: crearCarriles,
    ayuda: '↑ ↓ o W S: cambia de carril. Tu respuesta es el carril en el que estés al cruzar la compuerta.' });
  registrar(2, { nombre: 'Lluvia de datos', clasico: 'Kaboom!', acciones: ['izq', 'der'], crear: crearLluvia,
    ayuda: '← → o el mouse: mueve tu moto y atrapa la ficha con la respuesta correcta antes de que caiga.' });
  registrar(3, { nombre: 'Disco de identidad', clasico: 'Space Invaders', acciones: ['izq', 'fuego', 'der'], crear: crearDisco,
    ayuda: '← → o el mouse mueven al programa; ESPACIO o un toque lanza el disco. Impacta la ficha con la respuesta correcta.' });
  registrar(4, { nombre: 'Rompe-muros del Grid', clasico: 'Breakout', acciones: ['izq', 'der'], crear: crearRompemuros,
    ayuda: '← → o el mouse mueven la pala. El disco rompe primero los bloques de relleno (ganas tiempo para pensar) y luego puedes romper el bloque de la respuesta correcta.' });
  registrar(5, { nombre: 'Laberinto del Grid', clasico: 'Laberinto (Maze)', acciones: ['arr', 'izq', 'abj', 'der'], crear: crearLaberinto,
    ayuda: 'Flechas o WASD (o toca hacia dónde ir): recorre el laberinto por turnos, sin prisa, hasta el callejón de la respuesta correcta. Los muros no cuestan nada.' });
})();
