'use strict';
/* Progreso del jugador: estado básico (misiones, XP, objetos), notas sobre 20 por misión e historial de errores.
   Se guarda en localStorage; si el navegador no lo permite, el juego sigue funcionando sin guardar.
   Depende de datos.js (MISIONES) para explicar los errores y de teoria.js (DISTRIBUCION, INICIO_SECTOR, TOTAL_MISIONES).
   Nota final PONDERADA: cada misión vale lo mismo, así que un tema con más misiones (el sector 2 tiene 6 de 15) pesa más. */
const Progreso = (() => {
  const CLAVE = 'redgrid-progreso-v2';
  const CLAVE_ANTERIOR = 'redgrid-progreso-v1';   // versión con 12 misiones: se migra la primera vez
  const MAX_HISTORIAL = 80;
  const PALABRAS_VACIAS = new Set(['para', 'como', 'cual', 'cuales', 'esta', 'este', 'estos', 'estas', 'entre', 'sobre',
    'desde', 'donde', 'cuando', 'tiene', 'tienen', 'solo', 'ante', 'porque', 'segun', 'mediante', 'cada', 'mismo',
    'tambien', 'puede', 'pueden', 'permite', 'forma', 'parte', 'muestra', 'hace', 'hacer', 'sirve', 'tipo', 'otra',
    'otro', 'esto', 'eso', 'ellos', 'ellas', 'unos', 'unas', 'pero', 'cuyo', 'cuya', 'sino', 'hasta']);

  const inicial = () => ({
    desbloqueadas: 0, xp: 0, objetos: [],
    notas: Array(TOTAL_MISIONES).fill(null), intentos: Array(TOTAL_MISIONES).fill(0), historial: [],
  });
  let datos = inicial();

  // ---------- Validación de lo guardado (nunca se confía en el contenido del almacenamiento) ----------
  const entero = (v, min, max, porDefecto) => (Number.isInteger(v) && v >= min && v <= max ? v : porDefecto);
  const notaValida = (v) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 20 ? v : null);
  const texto = (v) => (typeof v === 'string' ? v.slice(0, 600) : '');
  const falloValido = (f) => f && typeof f === 'object' && typeof f.pregunta === 'string' && typeof f.correcta === 'string';

  function sanear(crudo) {
    return {
      desbloqueadas: entero(crudo.desbloqueadas, 0, TOTAL_MISIONES, 0),
      xp: entero(crudo.xp, 0, 1_000_000, 0),
      objetos: Array.isArray(crudo.objetos) ? crudo.objetos.filter((o) => typeof o === 'string').slice(0, 24) : [],
      notas: Array.from({ length: TOTAL_MISIONES }, (_, i) => notaValida(crudo.notas?.[i])),
      intentos: Array.from({ length: TOTAL_MISIONES }, (_, i) => entero(crudo.intentos?.[i], 0, 100_000, 0)),
      historial: Array.isArray(crudo.historial)
        ? crudo.historial.filter(falloValido).slice(0, MAX_HISTORIAL).map((f) => ({
          sector: entero(f.sector, 0, 3, 0), mision: entero(f.mision, 0, 5, 0), origen: texto(f.origen),
          pregunta: texto(f.pregunta), elegida: texto(f.elegida), correcta: texto(f.correcta), porque: texto(f.porque),
          veces: entero(f.veces, 1, 10_000, 1), fecha: entero(f.fecha, 0, Number.MAX_SAFE_INTEGER, 0),
        }))
        : [],
    };
  }

  function persistir() {
    try { localStorage.setItem(CLAVE, JSON.stringify(datos)); }
    catch (error) { console.warn('No se pudo guardar el progreso (se juega igual):', error); }
  }

  /** Pasa lo guardado con 12 misiones (3 por sector) al formato de 15: el sector 2 ganó 3 misiones al final de las suyas. */
  function migrar(viejo) {
    const alargar = (lista, vacio) => {
      const l = Array.isArray(lista) ? lista : [];
      return [...Array.from({ length: 6 }, (_, i) => l[i] ?? vacio), ...Array(3).fill(vacio), ...Array.from({ length: 6 }, (_, i) => l[6 + i] ?? vacio)];
    };
    return {
      ...viejo,
      desbloqueadas: Math.min(Number.isInteger(viejo.desbloqueadas) ? viejo.desbloqueadas : 0, 6),   // las 3 misiones nuevas del sector 2 hay que jugarlas
      notas: alargar(viejo.notas, null), intentos: alargar(viejo.intentos, 0),
    };
  }

  /** Lee lo guardado y devuelve la parte que usa el estado del juego. */
  function cargar() {
    try {
      const actual = localStorage.getItem(CLAVE);
      const anterior = actual === null ? localStorage.getItem(CLAVE_ANTERIOR) : null;
      const crudo = JSON.parse(actual ?? anterior);
      if (crudo && typeof crudo === 'object') {
        datos = sanear(anterior === null ? crudo : migrar(crudo));
        if (anterior !== null) persistir();
      }
    } catch (error) {
      console.warn('No se pudo leer el progreso guardado; se empieza de cero:', error);
    }
    return { desbloqueadas: datos.desbloqueadas, xp: datos.xp, objetos: [...datos.objetos] };
  }

  function guardarEstado({ desbloqueadas, xp, objetos }) {
    datos = { ...datos, desbloqueadas, xp, objetos: [...objetos] };
    persistir();
  }

  function reiniciar() { datos = inicial(); persistir(); }

  // ---------- Notas sobre 20 ----------
  const redondear = (n) => Math.round(n * 10) / 10;
  const promediar = (lista) => {
    const validas = lista.filter((n) => n !== null);
    return validas.length ? redondear(validas.reduce((a, b) => a + b, 0) / validas.length) : null;
  };

  const notaMision = (indice) => datos.notas[indice] ?? null;
  const intentosMision = (indice) => datos.intentos[indice] ?? 0;
  const notasDelTema = (tema) => datos.notas.slice(INICIO_SECTOR[tema], INICIO_SECTOR[tema] + DISTRIBUCION[tema]);
  const promedioTema = (tema) => promediar(notasDelTema(tema));
  const promedioGeneral = () => promediar(datos.notas);   // solo de las misiones ya jugadas
  const calificadas = (tema) => (tema === undefined ? datos.notas : notasDelTema(tema)).filter((n) => n !== null).length;

  /** Peso del tema en la nota final (0–1): proporcional a su número de misiones. */
  const pesoTema = (tema) => DISTRIBUCION[tema] / TOTAL_MISIONES;
  /** Nota final ponderada sobre 20: la suma de (nota del tema × su peso); las misiones sin jugar cuentan 0. */
  const notaFinal = () => redondear(DISTRIBUCION.reduce((suma, _, tema) => {
    const notas = notasDelTema(tema);
    return suma + pesoTema(tema) * (notas.reduce((a, n) => a + (n ?? 0), 0) / notas.length);
  }, 0));

  /** Guarda la nota de una partida (queda la mejor) y dice si fue récord. */
  function registrarNota(indice, nota) {
    if (!Number.isInteger(indice) || indice < 0 || indice >= TOTAL_MISIONES) throw new RangeError(`Misión inválida: ${indice}`);
    const valida = notaValida(nota);
    if (valida === null) throw new RangeError(`Nota fuera de 0–20: ${nota}`);
    const previa = datos.notas[indice];
    const mejor = previa === null ? valida : Math.max(previa, valida);
    datos = {
      ...datos,
      notas: datos.notas.map((n, i) => (i === indice ? mejor : n)),
      intentos: datos.intentos.map((n, i) => (i === indice ? n + 1 : n)),
    };
    persistir();
    return { mejor, esRecord: previa === null || valida > previa };
  }

  // ---------- Historial de errores ----------
  const claveFallo = (f) => `${f.sector}|${f.pregunta}|${f.elegida}`;

  /** Guarda un error. Si es el mismo fallo de antes, solo sube el contador y lo pone primero. */
  function registrarFallo(fallo) {
    const limpio = {
      sector: entero(fallo.sector, 0, 3, 0), mision: entero(fallo.mision, 0, 5, 0), origen: texto(fallo.origen),
      pregunta: texto(fallo.pregunta), elegida: texto(fallo.elegida), correcta: texto(fallo.correcta), porque: texto(fallo.porque),
    };
    const repetido = datos.historial.find((h) => claveFallo(h) === claveFallo(limpio));
    const resto = datos.historial.filter((h) => h !== repetido);
    const nuevo = { ...limpio, veces: (repetido?.veces ?? 0) + 1, fecha: Date.now() };
    datos = { ...datos, historial: [nuevo, ...resto].slice(0, MAX_HISTORIAL) };
    persistir();
  }

  const historial = () => [...datos.historial];
  function borrarHistorial() { datos = { ...datos, historial: [] }; persistir(); }

  // ---------- "¿Por qué no es esa respuesta?" ----------
  const normalizar = (t) => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const raiz = (palabra) => (palabra.length > 5 ? palabra.replace(/(es|s)$/, '') : palabra.replace(/s$/, ''));   // "métodos" ≈ "método"
  const palabrasClave = (t) => new Set(normalizar(t).split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 4 && !PALABRAS_VACIAS.has(w)).map(raiz));

  function recortar(t, max = 260) {
    if (t.length <= max) return t;
    const corte = t.lastIndexOf(' ', max);
    return `${t.slice(0, corte > 0 ? corte : max)}…`;
  }

  /** Busca en la teoría del tema el párrafo que más se parece a la pregunta y su respuesta correcta. */
  function mejorParrafo(tema, consulta) {
    const clave = palabrasClave(consulta);
    const parrafos = MISIONES[tema]?.th ?? [];
    const puntuados = parrafos.map((parrafo) => {
      const limpio = parrafo.replace(/\[\d\]/g, '').trim();
      return { limpio, puntos: [...palabrasClave(limpio)].filter((w) => clave.has(w)).length };
    });
    const mejor = puntuados.reduce((a, b) => (b.puntos > a.puntos ? b : a), { limpio: '', puntos: 0 });
    return mejor.puntos >= 2 ? mejor.limpio : '';
  }

  /** Explicación para aprender: la del autor si existe; si no, el fragmento de teoría más relacionado. */
  function porQue(tema, { enunciado, correcta, explicacion }) {
    if (explicacion) return explicacion;
    const parrafo = mejorParrafo(tema, `${enunciado.replace('___', ' ')} ${correcta}`);
    return parrafo
      ? `Según la teoría: «${recortar(parrafo)}»`
      : `La respuesta correcta es «${correcta}». Repasa la teoría de este tema.`;
  }

  return {
    TOTAL_MISIONES, cargar, guardarEstado, reiniciar,
    notaMision, intentosMision, promedioTema, promedioGeneral, pesoTema, notaFinal, calificadas, registrarNota,
    registrarFallo, historial, borrarHistorial, porQue,
  };
})();
