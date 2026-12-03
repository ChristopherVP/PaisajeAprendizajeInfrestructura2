'use strict';
/* Minijuegos 10–15 (Sectores 3 y 4). Mismo contrato que juegos-a.js. */
(() => {
  const { ANCHO, ALTO, TAU, COLORES, limitar, aleatorio, fondo, ficha, disco, moto, registrar, chispas } = RedGrid;
  const eje = (api, menos, mas) => (api.pulsadas.has(mas) ? 1 : 0) - (api.pulsadas.has(menos) ? 1 : 0);
  const DIRECCIONES = { izq: { x: -1, y: 0 }, der: { x: 1, y: 0 }, arr: { x: 0, y: -1 }, abj: { x: 0, y: 1 } };
  const nombreDe = (d) => (d.x < 0 ? 'izq' : d.x > 0 ? 'der' : d.y < 0 ? 'arr' : 'abj');

  // ---------- 7. Vuelo del programa (Flappy Bird) ----------
  // Cada hueco del muro es una respuesta; el ORDEN de las letras cambia en cada ronda (A puede quedar arriba o abajo).
  // Al cruzar un hueco la respuesta se resuelve en el acto. Chocar con el muro o con un bloque cuenta como fallo.
  function crearVuelo(api) {
    const X = 110, R = 16, GRAVEDAD = 800, IMPULSO = -250, VELOCIDAD = 78, GROSOR = 34, MITAD_HUECO = 42, LADO_BLOQUE = 26;
    let cantidad = 3, y = ALTO / 2, vy = 0, paredX = ANCHO + 30, orden = [0, 1, 2], bloques = [];
    const centroHueco = (posicion) => (ALTO * (posicion + 1)) / (cantidad + 1);
    const huecoEn = (altura) => {
      for (let i = 0; i < cantidad; i++) if (Math.abs(altura - centroHueco(i)) <= MITAD_HUECO - R * 0.4) return i;
      return -1;
    };
    const barajado = (n) => {   // nuevo orden aleatorio de las respuestas en los huecos (no muta, crea uno nuevo)
      const lista = Array.from({ length: n }, (_, i) => i);
      for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [lista[i], lista[j]] = [lista[j], lista[i]]; }
      return lista;
    };
    /** Bloques de datos flotando antes del muro: se esquivan subiendo o bajando (ninguno tapa por completo el paso). */
    const crearBloques = () => [ANCHO - 130, ANCHO - 250].map((dx) => ({
      dx, y: 50 + Math.random() * (ALTO - 100), color: COLORES[Math.floor(Math.random() * 3)],
    }));
    const aletear = () => { vy = IMPULSO; };

    return {
      empezarRonda(opciones) {
        cantidad = opciones.length; y = ALTO / 2; vy = 0; paredX = ANCHO + 30;
        orden = barajado(cantidad); bloques = crearBloques();
      },
      pulsar(accion) { if (accion === 'arr' || accion === 'fuego') aletear(); },
      tocar() { aletear(); },
      // Para pruebas automáticas: centros[i] = altura del hueco que contiene la respuesta i
      inspeccionar: () => ({
        y, vy, paredX, cantidad, orden,
        centros: Array.from({ length: cantidad }, (_, i) => centroHueco(orden.indexOf(i))),
        bloques: bloques.map((b) => ({ x: paredX - ANCHO - 30 + b.dx, y: b.y })),
      }),
      actualizar(dt) {
        vy += GRAVEDAD * dt; y += vy * dt;
        if (y < R) { y = R; vy = 0; }
        if (y > ALTO - R) { y = ALTO - R; vy = 0; }
        paredX -= VELOCIDAD * dt;
        const origen = paredX - (ANCHO + 30);   // los bloques viajan con el muro
        const choqueBloque = bloques.some((b) => {
          const bx = origen + b.dx;
          return Math.abs(bx - X) < LADO_BLOQUE / 2 + R * 0.8 && Math.abs(b.y - y) < LADO_BLOQUE / 2 + R * 0.8;
        });
        if (choqueBloque) { chispas(X, y, '#ff3b5c', 24); api.resolver(-1, 'chocaste con un bloque'); return; }
        const solapa = paredX < X + R && paredX + GROSOR > X - R;
        if (solapa) {
          const hueco = huecoEn(y);
          if (hueco < 0) { chispas(X, y, '#ff3b5c', 24); api.resolver(-1, 'chocaste con el muro'); return; }
          chispas(X, y, COLORES[orden[hueco]], 20);
          api.resolver(orden[hueco]);   // acertar (o fallar) se decide al instante al cruzar el hueco
        }
      },
      dibujar() {
        const p = api.pincel;
        fondo(p);
        p.save();
        p.fillStyle = 'rgba(8,32,52,.95)'; p.strokeStyle = '#19e6ff'; p.lineWidth = 2; p.shadowColor = '#19e6ff'; p.shadowBlur = 8;
        let desde = 0;
        for (let i = 0; i < cantidad; i++) {
          const hasta = centroHueco(i) - MITAD_HUECO;
          p.fillRect(paredX, desde, GROSOR, hasta - desde); p.strokeRect(paredX, desde, GROSOR, hasta - desde);
          desde = centroHueco(i) + MITAD_HUECO;
        }
        p.fillRect(paredX, desde, GROSOR, ALTO - desde); p.strokeRect(paredX, desde, GROSOR, ALTO - desde);
        p.restore();
        const origen = paredX - (ANCHO + 30);
        bloques.forEach((b) => {
          p.save(); p.shadowColor = b.color; p.shadowBlur = 12; p.fillStyle = 'rgba(8,24,40,.95)'; p.strokeStyle = b.color; p.lineWidth = 3;
          p.fillRect(origen + b.dx - LADO_BLOQUE / 2, b.y - LADO_BLOQUE / 2, LADO_BLOQUE, LADO_BLOQUE);
          p.strokeRect(origen + b.dx - LADO_BLOQUE / 2, b.y - LADO_BLOQUE / 2, LADO_BLOQUE, LADO_BLOQUE);
          p.restore();
        });
        for (let i = 0; i < cantidad; i++) ficha(p, paredX + GROSOR / 2, centroHueco(i), 17, orden[i]);
        moto(p, 'azul', X, y, 56, 'der');
      },
    };
  }

  // ---------- 8. Pong del Grid (Pong) ----------
  function crearPong(api) {
    const PALA_X = 22, PALA_H = 78, PALA_W = 10, R = 8, VEL = 215, VEL_PALA = 280, META_X = ANCHO - 16;
    let pala = ALTO / 2, bola = { x: ANCHO / 2, y: ALTO / 2, vx: -VEL, vy: 0 }, cantidad = 3, giro = 0;
    const saque = () => {   // la bola sale hacia ti: hay que devolverla apuntando a una zona
      const angulo = aleatorio(-0.5, 0.5);
      return { x: ANCHO / 2, y: ALTO / 2 + aleatorio(-60, 60), vx: -VEL * Math.cos(angulo), vy: VEL * Math.sin(angulo) };
    };
    const zonaAlto = () => ALTO / cantidad;

    return {
      empezarRonda(opciones) { cantidad = opciones.length; bola = saque(); },
      actualizar(dt) {
        const movimiento = eje(api, 'arr', 'abj');
        const puntero = api.puntero();
        if (movimiento !== 0) pala += movimiento * VEL_PALA * dt;
        else if (puntero) pala += (puntero.y - pala) * Math.min(1, dt * 14);
        pala = limitar(pala, PALA_H / 2, ALTO - PALA_H / 2);
        giro += dt * 12;
        let { x, y, vx, vy } = bola;
        x += vx * dt; y += vy * dt;
        if (y < R) { y = R; vy = Math.abs(vy); }
        if (y > ALTO - R) { y = ALTO - R; vy = -Math.abs(vy); }
        if (vx < 0 && x - R <= PALA_X + PALA_W && x > PALA_X - PALA_W && Math.abs(y - pala) <= PALA_H / 2 + R) {
          const angulo = limitar((y - pala) / (PALA_H / 2), -1, 1) * 0.95;   // donde golpeas decide hacia qué zona sale
          vx = VEL * Math.cos(angulo); vy = VEL * Math.sin(angulo); x = PALA_X + PALA_W + R;
        }
        if (x < -R) { bola = saque(); return; }   // se te pasó: nuevo saque, sin castigo
        bola = { x, y, vx, vy };
        if (x + R >= META_X) api.resolver(Math.min(cantidad - 1, Math.floor(y / zonaAlto())));
      },
      dibujar() {
        const p = api.pincel;
        fondo(p);
        for (let i = 0; i < cantidad; i++) {
          p.save();
          p.fillStyle = COLORES[i]; p.shadowColor = COLORES[i]; p.shadowBlur = 12;
          p.fillRect(META_X, i * zonaAlto() + 3, 6, zonaAlto() - 6);
          p.restore();
          ficha(p, META_X - 24, i * zonaAlto() + zonaAlto() / 2, 18, i);
        }
        p.save();
        p.fillStyle = '#19e6ff'; p.shadowColor = '#19e6ff'; p.shadowBlur = 12;
        p.fillRect(PALA_X, pala - PALA_H / 2, PALA_W, PALA_H);
        p.restore();
        disco(p, bola.x, bola.y, R + 2, giro);
      },
    };
  }

  // ---------- 9. Escapa de Sark (Pac-Man) ----------
  function crearSark(api) {
    const CELDA = 24, COLUMNAS = ANCHO / CELDA, FILAS = ALTO / CELDA, PASO_JUGADOR = 0.17, PASO_SARK = 0.44, GRACIA_S = 3;
    const BLOQUES = [[3, 3, 4, 1], [13, 3, 4, 1], [9, 5, 2, 5], [3, 10, 4, 1], [13, 10, 4, 1], [0, 7, 3, 1], [17, 7, 3, 1]];
    const muros = new Set();
    BLOQUES.forEach(([bx, by, bw, bh]) => { for (let x = bx; x < bx + bw; x++) for (let y = by; y < by + bh; y++) muros.add(`${x},${y}`); });
    const libre = (x, y) => x >= 0 && y >= 0 && x < COLUMNAS && y < FILAS && !muros.has(`${x},${y}`);
    const distancia = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
    const mismo = (a, b) => a.x === b.x && a.y === b.y;
    const clave = (c) => c.y * COLUMNAS + c.x;
    let jugador, sark, dir, dirPendiente, dirSark, fichas, relojJugador, relojSark, gracia;

    /** Siguiente casilla del camino más corto de origen a destino (búsqueda en anchura). */
    function pasoHacia(origen, destino) {
      const previo = new Map([[clave(origen), null]]);
      const cola = [origen];
      while (cola.length > 0) {
        const actual = cola.shift();
        if (mismo(actual, destino)) break;
        Object.values(DIRECCIONES).forEach((d) => {
          const vecina = { x: actual.x + d.x, y: actual.y + d.y };
          if (libre(vecina.x, vecina.y) && !previo.has(clave(vecina))) { previo.set(clave(vecina), actual); cola.push(vecina); }
        });
      }
      if (!previo.has(clave(destino))) return origen;
      let nodo = destino;
      for (;;) {
        const anterior = previo.get(clave(nodo));
        if (anterior === null) return origen;
        if (mismo(anterior, origen)) return nodo;
        nodo = anterior;
      }
    }

    function colocarFichas(cantidad) {
      const colocadas = [];
      for (let indice = 0; indice < cantidad; indice++) {
        let celda = null;
        for (let n = 0; n < 300; n++) {
          celda = { x: Math.floor(Math.random() * COLUMNAS), y: Math.floor(Math.random() * FILAS), indice };
          if (libre(celda.x, celda.y) && distancia(celda, jugador) >= 7 && distancia(celda, sark) >= 5
            && colocadas.every((c) => distancia(c, celda) >= 5)) break;
        }
        colocadas.push(celda);
      }
      return colocadas;
    }

    function revisarAtrapado() { if (mismo(jugador, sark)) api.resolver(-1, 'Sark te atrapó'); }

    return {
      empezarRonda(opciones) {
        jugador = { x: 10, y: 13 }; sark = { x: 10, y: 1 };
        dir = null; dirPendiente = null; dirSark = DIRECCIONES.abj;
        relojJugador = 0; relojSark = 0; gracia = GRACIA_S;
        fichas = colocarFichas(opciones.length);
      },
      pulsar(accion) { if (DIRECCIONES[accion]) dirPendiente = DIRECCIONES[accion]; },
      actualizar(dt) {
        gracia -= dt; relojJugador += dt; relojSark += dt;
        while (relojJugador >= PASO_JUGADOR && api.jugando()) {
          relojJugador -= PASO_JUGADOR;
          const giro = dirPendiente && libre(jugador.x + dirPendiente.x, jugador.y + dirPendiente.y) ? dirPendiente : dir;
          dir = giro;
          if (dir && libre(jugador.x + dir.x, jugador.y + dir.y)) jugador = { x: jugador.x + dir.x, y: jugador.y + dir.y };
          const comida = fichas.find((f) => mismo(f, jugador));
          if (comida) { api.resolver(comida.indice); return; }
          revisarAtrapado();
        }
        while (relojSark >= PASO_SARK && gracia <= 0 && api.jugando()) {
          relojSark -= PASO_SARK;
          const siguiente = pasoHacia(sark, jugador);
          dirSark = { x: Math.sign(siguiente.x - sark.x), y: Math.sign(siguiente.y - sark.y) };
          sark = { x: siguiente.x, y: siguiente.y };
          revisarAtrapado();
        }
      },
      dibujar() {
        const p = api.pincel;
        fondo(p);
        p.save();
        p.fillStyle = 'rgba(8,32,52,.95)'; p.strokeStyle = 'rgba(25,230,255,.7)'; p.lineWidth = 2;
        muros.forEach((k) => {
          const [x, y] = k.split(',').map(Number);
          p.fillRect(x * CELDA + 1, y * CELDA + 1, CELDA - 2, CELDA - 2); p.strokeRect(x * CELDA + 1, y * CELDA + 1, CELDA - 2, CELDA - 2);
        });
        p.restore();
        fichas.forEach((f) => ficha(p, f.x * CELDA + CELDA / 2, f.y * CELDA + CELDA / 2, 11, f.indice));
        moto(p, 'roja', sark.x * CELDA + CELDA / 2, sark.y * CELDA + CELDA / 2, 40, nombreDe(dirSark.x || dirSark.y ? dirSark : DIRECCIONES.abj));
        moto(p, 'azul', jugador.x * CELDA + CELDA / 2, jugador.y * CELDA + CELDA / 2, 40, nombreDe(dir ?? DIRECCIONES.arr));
      },
    };
  }

  // ---------- 10. Cruza el Grid (Frogger) ----------
  function crearCruce(api) {
    const CELDA = 40, COLUMNAS = ANCHO / CELDA, FILAS = ALTO / CELDA, ANCHO_VEHICULO = 50;
    const INICIO = { x: COLUMNAS / 2, y: FILAS - 1 };
    const FILAS_TRAFICO = [1, 2, 3, 5, 6, 7];   // la fila 4 es una isla segura a mitad de camino
    let jugador = INICIO, columnasMeta = [], vehiculos = [], golpe = 0;
    const columnaDeMeta = (i, total) => Math.floor((COLUMNAS * (i + 1)) / (total + 1));

    return {
      empezarRonda(opciones) {
        jugador = INICIO; golpe = 0;
        columnasMeta = opciones.map((_, i) => columnaDeMeta(i, opciones.length));
        vehiculos = FILAS_TRAFICO.flatMap((fila, k) => [0, 1].map((j) => ({
          fila, dir: k % 2 ? -1 : 1, vel: 28 + k * 8, x: (j * (ANCHO / 2) + k * 53) % ANCHO,
        })));
      },
      inspeccionar: () => ({ jugador, columnasMeta, vehiculos }),   // para pruebas automáticas
      pulsar(accion) {
        const d = DIRECCIONES[accion];
        if (!d) return;
        const x = jugador.x + d.x, y = jugador.y + d.y;
        if (x < 0 || x >= COLUMNAS || y >= FILAS || y < 0) return;
        const meta = columnasMeta.indexOf(x);
        if (y === 0 && meta < 0) return;   // la fila de meta solo se pisa en las fichas
        jugador = { x, y };
        if (y === 0) { chispas(x * CELDA + CELDA / 2, CELDA / 2, '#3dff9a', 22); api.resolver(meta); }
      },
      actualizar(dt) {
        golpe = Math.max(0, golpe - dt);
        vehiculos = vehiculos.map((v) => {
          let x = v.x + v.dir * v.vel * dt;
          if (v.dir > 0 && x > ANCHO) x = -ANCHO_VEHICULO;
          if (v.dir < 0 && x < -ANCHO_VEHICULO) x = ANCHO;
          return { ...v, x };
        });
        const caja = { x: jugador.x * CELDA + 9, y: jugador.y * CELDA + 9, w: CELDA - 18, h: CELDA - 18 };
        const atropellado = vehiculos.some((v) => v.fila === jugador.y
          && caja.x < v.x + ANCHO_VEHICULO && caja.x + caja.w > v.x);
        if (atropellado) { jugador = INICIO; golpe = 0.4; }   // te atropellan: vuelves a la salida, sin castigo
      },
      dibujar() {
        const p = api.pincel;
        fondo(p);
        p.save();
        FILAS_TRAFICO.forEach((fila) => {
          p.fillStyle = 'rgba(8,24,40,.9)'; p.fillRect(0, fila * CELDA, ANCHO, CELDA);
          p.fillStyle = 'rgba(255,59,92,.07)'; p.fillRect(0, fila * CELDA + 2, ANCHO, CELDA - 4);
          p.strokeStyle = 'rgba(25,230,255,.18)'; p.setLineDash([14, 10]);
          p.beginPath(); p.moveTo(0, fila * CELDA + CELDA); p.lineTo(ANCHO, fila * CELDA + CELDA); p.stroke();
        });
        p.fillStyle = 'rgba(8,32,52,.95)'; p.strokeStyle = '#19e6ff'; p.lineWidth = 2;
        p.fillRect(0, 0, ANCHO, CELDA); p.strokeRect(0, 0, ANCHO, CELDA);
        p.fillStyle = 'rgba(25,230,255,.12)'; p.fillRect(0, 4 * CELDA, ANCHO, CELDA); p.fillRect(0, 8 * CELDA, ANCHO, CELDA);   // islas seguras
        p.restore();
        columnasMeta.forEach((c, i) => ficha(p, c * CELDA + CELDA / 2, CELDA / 2, 16, i));
        vehiculos.forEach((v) => moto(p, 'roja', v.x + ANCHO_VEHICULO / 2, v.fila * CELDA + CELDA / 2, ANCHO_VEHICULO, v.dir > 0 ? 'der' : 'izq'));
        p.save();
        if (golpe > 0) p.globalAlpha = 0.5;
        moto(p, 'azul', jugador.x * CELDA + CELDA / 2, jugador.y * CELDA + CELDA / 2, 40, 'arr');
        p.restore();
      },
    };
  }

  // ---------- 11. Cacería de programas (Duck Hunt) ----------
  function crearCaceria(api) {
    const RADIO = 24, VEL_MIRA = 300;
    let blancos = [], mira = { x: ANCHO / 2, y: ALTO / 2 }, fallo = 0;
    const alturaDe = (b) => b.base + Math.sin(b.fase) * 28;

    function disparar(punto) {
      const impacto = blancos.find((b) => Math.hypot(b.x - punto.x, alturaDe(b) - punto.y) < RADIO + 6);
      if (impacto) { chispas(impacto.x, alturaDe(impacto), '#ff8a1f', 26); api.resolver(impacto.indice); } else fallo = 0.18;   // fallar un tiro no cuesta nada
    }

    return {
      empezarRonda(opciones) {
        blancos = opciones.map((_, indice) => ({
          indice, x: aleatorio(60, ANCHO - 60), base: 80 + indice * 85, fase: aleatorio(0, 6),
          vx: (Math.random() < 0.5 ? -1 : 1) * aleatorio(38, 66),
        }));
      },
      pulsar(accion) { if (accion === 'fuego') disparar(mira); },
      tocar(punto) { mira = { ...punto }; disparar(mira); },
      actualizar(dt) {
        fallo = Math.max(0, fallo - dt);
        const puntero = api.puntero();
        if (puntero) mira = { ...puntero };
        else mira = { x: limitar(mira.x + eje(api, 'izq', 'der') * VEL_MIRA * dt, 0, ANCHO), y: limitar(mira.y + eje(api, 'arr', 'abj') * VEL_MIRA * dt, 0, ALTO) };
        blancos = blancos.map((b) => {
          let x = b.x + b.vx * dt;
          if (x < -RADIO) x = ANCHO + RADIO;
          if (x > ANCHO + RADIO) x = -RADIO;
          return { ...b, x, fase: b.fase + dt * 2 };
        });
      },
      dibujar() {
        const p = api.pincel;
        fondo(p);
        blancos.forEach((b) => { ficha(p, b.x, alturaDe(b), RADIO, b.indice); disco(p, b.x, alturaDe(b), RADIO + 7, b.fase * 2); });
        p.save();   // mira
        p.strokeStyle = fallo > 0 ? '#ff3b5c' : '#ff8a1f'; p.lineWidth = 2; p.shadowColor = p.strokeStyle; p.shadowBlur = 10;
        p.beginPath(); p.arc(mira.x, mira.y, 14, 0, TAU);
        p.moveTo(mira.x - 22, mira.y); p.lineTo(mira.x - 6, mira.y); p.moveTo(mira.x + 6, mira.y); p.lineTo(mira.x + 22, mira.y);
        p.moveTo(mira.x, mira.y - 22); p.lineTo(mira.x, mira.y - 6); p.moveTo(mira.x, mira.y + 6); p.lineTo(mira.x, mira.y + 22);
        p.stroke();
        p.restore();
      },
    };
  }

  // ---------- 12. Asteroides del Portal (Asteroids) ----------
  function crearAsteroides(api) {
    const GIRO = 2.8, EMPUJE = 200, ROZAMIENTO = 0.7, VEL_BALA = 360, VIDA_BALA = 1.3, RADIO = 26;
    const envolver = (v, max) => ((v % max) + max) % max;
    let nave, rocas = [], balas = [], recarga = 0;

    return {
      empezarRonda(opciones) {
        nave = { x: ANCHO / 2, y: ALTO / 2, vx: 0, vy: 0, ang: -Math.PI / 2 };
        balas = []; recarga = 0;
        rocas = opciones.map((_, indice) => {
          const angulo = aleatorio(0, TAU), velocidad = aleatorio(14, 30);
          return { indice, x: (ANCHO * (indice + 1)) / (opciones.length + 1), y: indice % 2 ? 70 : ALTO - 70,
            vx: Math.cos(angulo) * velocidad, vy: Math.sin(angulo) * velocidad };
        });
      },
      actualizar(dt) {
        const ang = nave.ang + eje(api, 'izq', 'der') * GIRO * dt;
        let { vx, vy } = nave;
        if (api.pulsadas.has('arr')) { vx += Math.cos(ang) * EMPUJE * dt; vy += Math.sin(ang) * EMPUJE * dt; if (Math.random() < 0.5) chispas(nave.x - Math.cos(ang) * 14, nave.y - Math.sin(ang) * 14, '#ff8a1f', 1); }
        const roce = Math.exp(-ROZAMIENTO * dt);
        vx *= roce; vy *= roce;
        nave = { x: envolver(nave.x + vx * dt, ANCHO), y: envolver(nave.y + vy * dt, ALTO), vx, vy, ang };
        recarga -= dt;
        if (api.pulsadas.has('fuego') && recarga <= 0) {
          balas = [...balas, { x: nave.x + Math.cos(ang) * 18, y: nave.y + Math.sin(ang) * 18,
            vx: Math.cos(ang) * VEL_BALA + vx, vy: Math.sin(ang) * VEL_BALA + vy, vida: VIDA_BALA }];
          recarga = 0.28;
        }
        balas = balas.map((b) => ({ ...b, x: envolver(b.x + b.vx * dt, ANCHO), y: envolver(b.y + b.vy * dt, ALTO), vida: b.vida - dt }))
          .filter((b) => b.vida > 0);
        rocas = rocas.map((r) => ({ ...r, x: envolver(r.x + r.vx * dt, ANCHO), y: envolver(r.y + r.vy * dt, ALTO) }));
        for (const bala of balas) {
          const impacto = rocas.find((r) => Math.hypot(r.x - bala.x, r.y - bala.y) < RADIO + 3);
          if (impacto) { chispas(impacto.x, impacto.y, '#ff8a1f', 34); chispas(impacto.x, impacto.y, '#19e6ff', 18); api.resolver(impacto.indice); return; }
        }
      },
      dibujar() {
        const p = api.pincel;
        fondo(p);
        rocas.forEach((r) => {   // roca irregular de neón con la letra de la respuesta
          p.save();
          p.translate(r.x, r.y);
          p.strokeStyle = COLORES[r.indice]; p.fillStyle = 'rgba(14,10,24,.92)'; p.lineWidth = 3; p.shadowColor = COLORES[r.indice]; p.shadowBlur = 14;
          p.beginPath();
          for (let k = 0; k < 11; k++) {
            const ang = (k / 11) * TAU, radio = RADIO + 8 + ((k * 7 + r.indice * 3) % 5) * 1.6 - 3;
            if (k === 0) p.moveTo(Math.cos(ang) * radio, Math.sin(ang) * radio); else p.lineTo(Math.cos(ang) * radio, Math.sin(ang) * radio);
          }
          p.closePath(); p.fill(); p.stroke();
          p.restore();
          ficha(p, r.x, r.y, 15, r.indice);
        });
        p.save();   // línea de mira punteada para apuntar con calma
        p.strokeStyle = 'rgba(255,138,31,.35)'; p.setLineDash([4, 8]); p.lineWidth = 1.5;
        p.beginPath(); p.moveTo(nave.x, nave.y); p.lineTo(nave.x + Math.cos(nave.ang) * 150, nave.y + Math.sin(nave.ang) * 150); p.stroke();
        p.restore();
        p.save();
        p.fillStyle = '#ff8a1f'; p.shadowColor = '#ff8a1f'; p.shadowBlur = 8;
        balas.forEach((b) => { p.beginPath(); p.arc(b.x, b.y, 3, 0, TAU); p.fill(); });
        p.restore();
        p.save();
        p.translate(nave.x, nave.y); p.rotate(nave.ang);
        p.fillStyle = '#19e6ff'; p.shadowColor = '#19e6ff'; p.shadowBlur = 12;
        p.beginPath(); p.moveTo(18, 0); p.lineTo(-12, -12); p.lineTo(-6, 0); p.lineTo(-12, 12); p.closePath(); p.fill();
        if (api.pulsadas.has('arr')) { p.fillStyle = '#ff8a1f'; p.beginPath(); p.moveTo(-8, 0); p.lineTo(-20, -4); p.lineTo(-20, 4); p.closePath(); p.fill(); }
        p.restore();
      },
    };
  }

  registrar(9, { nombre: 'Vuelo del programa', clasico: 'Flappy Bird', acciones: ['arr', 'fuego'], botones: ['arr'], crear: crearVuelo,
    ayuda: '↑, W, ESPACIO o un toque: aletea para subir. Cruza por el hueco de la respuesta correcta (las letras cambian de lugar en cada ronda) y esquiva los bloques: al cruzar un hueco se decide la ronda; chocar con el muro o un bloque cuenta como fallo.' });
  registrar(10, { nombre: 'Pong del Grid', clasico: 'Pong', acciones: ['arr', 'abj'], crear: crearPong,
    ayuda: '↑ ↓ o el mouse mueven tu barra. Devuelve el disco apuntando: según dónde lo golpees saldrá hacia una zona A, B o C.' });
  registrar(11, { nombre: 'Escapa de Sark', clasico: 'Pac-Man', acciones: ['arr', 'izq', 'abj', 'der'], crear: crearSark,
    ayuda: 'Flechas o WASD: llega a la ficha correcta antes de que la moto roja de Sark te atrape. Si te atrapa, la ronda no suma.' });
  registrar(12, { nombre: 'Cruza el Grid', clasico: 'Frogger', acciones: ['arr', 'izq', 'abj', 'der'], crear: crearCruce,
    ayuda: 'Flechas o WASD (un paso por pulsación): esquiva las motos rojas y llega a la ficha correcta de la fila superior.' });
  registrar(13, { nombre: 'Cacería de programas', clasico: 'Duck Hunt', acciones: ['arr', 'izq', 'abj', 'der', 'fuego'], crear: crearCaceria,
    ayuda: 'Mueve la mira con el mouse (clic o toque dispara) o con las flechas y ESPACIO. Dispara al programa con la respuesta correcta.' });
  registrar(14, { nombre: 'Asteroides del Portal', clasico: 'Asteroids', acciones: ['arr', 'izq', 'der', 'fuego'], crear: crearAsteroides,
    ayuda: '← → giran la nave, ↑ acelera, ESPACIO dispara. Destruye la roca con la respuesta correcta; los bordes te llevan al lado opuesto.' });
})();
