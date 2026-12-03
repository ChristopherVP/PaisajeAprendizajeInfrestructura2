'use strict';
/* Minijuegos 7–9 del Sector 2 (Monitoreo, ahora de 6 misiones): clásicos tranquilos, pensados para razonar sin prisa.
   Mismo contrato que juegos-a.js: crear(api) → { empezarRonda, actualizar, dibujar, pulsar?, tocar? }.
   Se registran en las posiciones 6, 7 y 8 (misiones 4, 5 y 6 del sector 2). */
(() => {
  const { ANCHO, ALTO, TAU, COLORES, limitar, aleatorio, fondo, ficha, disco, moto, registrar, chispas } = RedGrid;
  const eje = (api, menos, mas) => (api.pulsadas.has(mas) ? 1 : 0) - (api.pulsadas.has(menos) ? 1 : 0);
  const LETRAS = ['A', 'B', 'C'];

  // ---------- 7. Aterrizaje en el Grid (Lunar Lander) ----------
  // Gravedad suave: aterriza despacio sobre la plataforma de la respuesta correcta. Si chocas, reapareces sin castigo.
  function crearAterrizaje(api) {
    const SUELO = ALTO - 34, GRAVEDAD = 34, EMPUJE = 88, EMPUJE_LATERAL = 70, VEL_SEGURA = 55, MITAD_NAVE = 14, ROZAMIENTO = 0.6;
    let nave = { x: ANCHO / 2, y: 50, vx: 0, vy: 0 }, plataformas = [], chocada = 0, llama = false;
    const reaparecer = () => { nave = { x: ANCHO / 2, y: 50, vx: 0, vy: 0 }; };

    return {
      empezarRonda(opciones) {
        const ancho = ANCHO / opciones.length;
        plataformas = opciones.map((_, indice) => ({ indice, x: indice * ancho + ancho / 2 - 46, w: 92 }));
        reaparecer(); chocada = 0;
      },
      inspeccionar: () => ({ nave, plataformas, VEL_SEGURA }),   // para pruebas automáticas
      actualizar(dt) {
        if (chocada > 0) { chocada -= dt; if (chocada <= 0) reaparecer(); return; }
        const lateral = eje(api, 'izq', 'der');
        llama = api.pulsadas.has('arr') || api.pulsadas.has('fuego');
        let { x, y, vx, vy } = nave;
        vy += (GRAVEDAD - (llama ? EMPUJE : 0)) * dt;
        vx += lateral * EMPUJE_LATERAL * dt;
        if (lateral === 0) vx -= vx * ROZAMIENTO * dt;
        x += vx * dt; y += vy * dt;
        if (x < MITAD_NAVE) { x = MITAD_NAVE; vx = 0; }
        if (x > ANCHO - MITAD_NAVE) { x = ANCHO - MITAD_NAVE; vx = 0; }
        if (y < MITAD_NAVE) { y = MITAD_NAVE; vy = Math.max(vy, 0); }
        nave = { x, y, vx, vy };
        if (y + MITAD_NAVE >= SUELO) {   // toca el suelo: ¿sobre una plataforma y con suavidad?
          const plataforma = plataformas.find((pl) => x >= pl.x && x <= pl.x + pl.w);
          if (plataforma && vy <= VEL_SEGURA && Math.abs(vx) <= VEL_SEGURA) {
            chispas(x, SUELO, COLORES[plataforma.indice], 20);
            api.resolver(plataforma.indice);
          } else {
            chispas(x, SUELO, '#ff3b5c', 30);
            chocada = 1; // pequeña pausa y vuelve a empezar
          }
        }
      },
      dibujar() {
        const p = api.pincel;
        fondo(p);
        p.save();
        p.fillStyle = 'rgba(8,24,40,.95)'; p.fillRect(0, SUELO, ANCHO, ALTO - SUELO);
        p.strokeStyle = '#19e6ff'; p.lineWidth = 2; p.beginPath(); p.moveTo(0, SUELO); p.lineTo(ANCHO, SUELO); p.stroke();
        plataformas.forEach((pl) => {
          p.shadowColor = COLORES[pl.indice]; p.shadowBlur = 14; p.fillStyle = COLORES[pl.indice];
          p.fillRect(pl.x, SUELO - 6, pl.w, 6);
          p.shadowBlur = 0; p.font = '800 18px Orbitron, system-ui, sans-serif'; p.textAlign = 'center'; p.textBaseline = 'middle';
          p.fillText(LETRAS[pl.indice], pl.x + pl.w / 2, SUELO + 16);
        });
        p.restore();
        if (chocada > 0) return;
        const seguro = nave.vy <= VEL_SEGURA;
        p.save();
        p.fillStyle = seguro ? '#3dff9a' : '#ff3b5c'; p.font = '700 11px system-ui, sans-serif'; p.textAlign = 'left';
        p.fillText(`Velocidad de caída: ${Math.round(nave.vy)} ${seguro ? '✓ segura' : '✗ muy rápida'}`, 10, 20);
        p.restore();
        if (llama) { p.save(); p.fillStyle = '#ff8a1f'; p.shadowColor = '#ff8a1f'; p.shadowBlur = 12; p.beginPath(); p.moveTo(nave.x - 6, nave.y + 14); p.lineTo(nave.x + 6, nave.y + 14); p.lineTo(nave.x, nave.y + 30 + Math.random() * 8); p.fill(); p.restore(); }
        moto(p, 'azul', nave.x, nave.y, 40, nave.vx < -8 ? 'izq' : 'der');   // siempre horizontal
      },
    };
  }

  // ---------- 8. Lluvia de discos (Plinko) ----------
  // Elige dónde soltar el disco y empújalo con suavidad mientras rebota entre los postes hacia la casilla de la respuesta.
  function crearPlinko(api) {
    const R = 9, RADIO_POSTE = 6, GRAVEDAD = 150, REBOTE = 0.55, EMPUJE = 55, Y_SUELO = ALTO - 40, VEL_MOVER = 170;
    let postes = [], casillas = 3, soltado = false, disc = { x: ANCHO / 2, y: 28, vx: 0, vy: 0 }, quieto = 0, giro = 0;

    return {
      empezarRonda(opciones) {
        casillas = opciones.length; soltado = false; quieto = 0;
        disc = { x: ANCHO / 2, y: 28, vx: 0, vy: 0 };
        postes = [];
        for (let fila = 0; fila < 5; fila++) {
          const separacion = 56, desfase = fila % 2 ? separacion / 2 : 0;
          for (let x = desfase + 28; x < ANCHO - 10; x += separacion) postes.push({ x, y: 84 + fila * 38 });
        }
      },
      inspeccionar: () => ({ disc, soltado, casillas }),   // para pruebas automáticas
      pulsar(accion) { if (accion === 'fuego' || accion === 'abj') soltado = true; },
      tocar(punto) { if (!soltado) disc = { ...disc, x: limitar(punto.x, R, ANCHO - R) }; else soltado = true; },
      actualizar(dt) {
        giro += dt * 8;
        const movimiento = eje(api, 'izq', 'der');
        if (!soltado) {   // antes de soltar: mueve el disco por arriba
          disc = { ...disc, x: limitar(disc.x + movimiento * VEL_MOVER * dt, R, ANCHO - R) };
          return;
        }
        let { x, y, vx, vy } = disc;
        vx += movimiento * EMPUJE * dt;   // un empujoncito para corregir el rumbo
        vy += GRAVEDAD * dt;
        x += vx * dt; y += vy * dt;
        if (x < R) { x = R; vx = Math.abs(vx) * REBOTE; }
        if (x > ANCHO - R) { x = ANCHO - R; vx = -Math.abs(vx) * REBOTE; }
        postes.forEach((poste) => {   // rebote contra cada poste (choque entre círculos)
          const dx = x - poste.x, dy = y - poste.y, distancia = Math.hypot(dx, dy), minima = R + RADIO_POSTE;
          if (distancia > 0 && distancia < minima) {
            const nx = dx / distancia, ny = dy / distancia, normal = vx * nx + vy * ny;
            if (normal < 0) { vx = (vx - 2 * normal * nx) * REBOTE; vy = (vy - 2 * normal * ny) * REBOTE; }
            x = poste.x + nx * minima; y = poste.y + ny * minima;
            if (Math.abs(nx) < 0.05) vx += (Math.random() - 0.5) * 30;   // evita quedarse equilibrado sobre un poste
          }
        });
        quieto = Math.hypot(vx, vy) < 8 ? quieto + dt : 0;
        if (quieto > 1.2) vx += (Math.random() < 0.5 ? -1 : 1) * 40;
        disc = { x, y, vx, vy };
        if (y >= Y_SUELO) {
          const indice = limitar(Math.floor((x / ANCHO) * casillas), 0, casillas - 1);
          chispas(x, Y_SUELO, COLORES[indice], 22);
          api.resolver(indice);
        }
      },
      dibujar() {
        const p = api.pincel;
        fondo(p);
        p.save();
        p.fillStyle = '#19e6ff'; p.shadowColor = '#19e6ff'; p.shadowBlur = 8;
        postes.forEach((poste) => { p.beginPath(); p.arc(poste.x, poste.y, RADIO_POSTE, 0, TAU); p.fill(); });
        p.restore();
        const ancho = ANCHO / casillas;
        for (let i = 0; i < casillas; i++) {
          p.save();
          p.strokeStyle = COLORES[i]; p.fillStyle = 'rgba(2,6,13,.85)'; p.lineWidth = 3; p.shadowColor = COLORES[i]; p.shadowBlur = 10;
          p.fillRect(i * ancho + 4, Y_SUELO, ancho - 8, ALTO - Y_SUELO - 4); p.strokeRect(i * ancho + 4, Y_SUELO, ancho - 8, ALTO - Y_SUELO - 4);
          p.shadowBlur = 0; p.fillStyle = COLORES[i]; p.font = '800 22px Orbitron, system-ui, sans-serif'; p.textAlign = 'center'; p.textBaseline = 'middle';
          p.fillText(LETRAS[i], i * ancho + ancho / 2, Y_SUELO + 18);
          p.restore();
        }
        if (!soltado) {
          p.save(); p.fillStyle = '#ff8a1f'; p.font = '700 12px system-ui, sans-serif'; p.textAlign = 'center';
          p.fillText('← → eligen dónde soltar · ESPACIO o ↓ sueltan el disco', ANCHO / 2, 14);
          p.restore();
        }
        disco(p, disc.x, disc.y, R, giro);
      },
    };
  }

  // ---------- 9. Artillería del Grid (Scorched Earth / Artillery) ----------
  // Por turnos: ajusta ángulo y potencia viendo la trayectoria punteada y dispara a la respuesta correcta. Fallar no cuesta nada.
  function crearArtilleria(api) {
    const BASE = { x: 40, y: ALTO - 40 }, GRAVEDAD = 190, V_MIN = 120, V_MAX = 400, RADIO_BLANCO = 20, VEL_AJUSTE = 36;
    let angulo = 45, potencia = 60, objetivos = [], proyectil = null, mensaje = 0;
    const velocidad = () => V_MIN + (V_MAX - V_MIN) * (potencia / 100);
    const rad = () => (angulo * Math.PI) / 180;
    const posicion = (t) => ({ x: BASE.x + Math.cos(rad()) * velocidad() * t, y: BASE.y - Math.sin(rad()) * velocidad() * t + 0.5 * GRAVEDAD * t * t });
    const disparar = () => { if (!proyectil) proyectil = { t: 0, ...posicion(0) }; };

    return {
      empezarRonda(opciones) {
        proyectil = null; angulo = 45; potencia = 60; mensaje = 0;
        const sitios = [[270, 220], [350, 120], [430, 250], [310, 70], [420, 150]];
        objetivos = opciones.map((_, indice) => { const [x, y] = sitios[(indice * 2 + Math.floor(Math.random() * 2)) % sitios.length]; return { indice, x, y }; });
        // evita que dos respuestas queden encimadas
        objetivos = objetivos.map((o, i) => (objetivos.slice(0, i).some((q) => Math.hypot(q.x - o.x, q.y - o.y) < 50)
          ? { ...o, x: 470 - i * 45, y: 90 + i * 70 } : o));
      },
      inspeccionar: () => ({ angulo, potencia, objetivos, velocidad: velocidad(), GRAVEDAD, BASE, RADIO_BLANCO }),   // para pruebas automáticas
      fijar(nuevoAngulo, nuevaPotencia) { angulo = limitar(nuevoAngulo, 10, 80); potencia = limitar(nuevaPotencia, 10, 100); },
      pulsar(accion) { if (accion === 'fuego') disparar(); },
      tocar() { disparar(); },
      actualizar(dt) {
        if (!proyectil) {
          angulo = limitar(angulo + eje(api, 'abj', 'arr') * VEL_AJUSTE * dt, 10, 80);
          potencia = limitar(potencia + eje(api, 'izq', 'der') * VEL_AJUSTE * dt * 1.4, 10, 100);
          return;
        }
        const t = proyectil.t + dt, punto = posicion(t);
        proyectil = { t, ...punto };
        const acertado = objetivos.find((o) => Math.hypot(o.x - punto.x, o.y - punto.y) <= RADIO_BLANCO);
        if (acertado) { chispas(acertado.x, acertado.y, COLORES[acertado.indice], 30); api.resolver(acertado.indice); proyectil = null; return; }
        if (punto.y > ALTO || punto.x > ANCHO + 20) { chispas(Math.min(punto.x, ANCHO), Math.min(punto.y, ALTO - 4), '#ff3b5c', 14); proyectil = null; mensaje = 1.2; }
      },
      dibujar() {
        const p = api.pincel;
        fondo(p);
        p.save();
        p.fillStyle = 'rgba(8,24,40,.95)'; p.fillRect(0, ALTO - 30, ANCHO, 30);
        p.strokeStyle = '#19e6ff'; p.lineWidth = 2; p.beginPath(); p.moveTo(0, ALTO - 30); p.lineTo(ANCHO, ALTO - 30); p.stroke();
        p.restore();
        if (!proyectil) {   // trayectoria punteada: así se razona el tiro antes de disparar
          p.save();
          p.fillStyle = 'rgba(255,138,31,.75)';
          for (let t = 0.1; t < 4; t += 0.12) {
            const punto = posicion(t);
            if (punto.y > ALTO - 30 || punto.x > ANCHO) break;
            p.beginPath(); p.arc(punto.x, punto.y, 2.4, 0, TAU); p.fill();
          }
          p.restore();
        }
        objetivos.forEach((o) => ficha(p, o.x, o.y, RADIO_BLANCO - 4, o.indice));
        p.save();   // cañón
        p.translate(BASE.x, BASE.y); p.rotate(-rad());
        p.fillStyle = '#19e6ff'; p.shadowColor = '#19e6ff'; p.shadowBlur = 10; p.fillRect(0, -5, 34, 10);
        p.restore();
        moto(p, 'azul', BASE.x, BASE.y + 6, 30, 'der');
        if (proyectil) disco(p, proyectil.x, proyectil.y, 7, proyectil.t * 14);
        p.save();
        p.fillStyle = '#e6fbff'; p.font = '700 12px system-ui, sans-serif'; p.textAlign = 'left';
        p.fillText(`Ángulo ${Math.round(angulo)}°  ·  Potencia ${Math.round(potencia)} %  ·  ↑↓ ángulo  ←→ potencia  ESPACIO dispara`, 8, 16);
        if (mensaje > 0) { p.fillStyle = '#ff8a1f'; p.fillText('Fallaste: ajusta y vuelve a disparar (sin castigo)', 8, 34); mensaje -= 1 / 60; }
        p.restore();
      },
    };
  }

  registrar(6, { nombre: 'Aterrizaje en el Grid', clasico: 'Lunar Lander', acciones: ['arr', 'izq', 'der'], crear: crearAterrizaje,
    ayuda: '↑ (o ESPACIO) enciende el propulsor, ← → te mueven de lado. Aterriza despacio (velocidad ✓ segura) sobre la plataforma de la respuesta correcta; si chocas, reapareces sin castigo.' });
  registrar(7, { nombre: 'Lluvia de discos', clasico: 'Plinko', acciones: ['izq', 'der', 'abj', 'fuego'], crear: crearPlinko,
    ayuda: '← → eligen dónde soltar el disco; ESPACIO o ↓ lo sueltan. Mientras cae puedes empujarlo con ← →. Cae en la casilla de la respuesta correcta.' });
  registrar(8, { nombre: 'Artillería del Grid', clasico: 'Artillery (Scorched Earth)', acciones: ['arr', 'abj', 'izq', 'der', 'fuego'], crear: crearArtilleria,
    ayuda: '↑ ↓ cambian el ángulo y ← → la potencia; la línea punteada muestra el tiro. ESPACIO dispara al blanco de la respuesta correcta. Fallar no cuesta nada.' });
})();
