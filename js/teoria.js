'use strict';
/* Historia, piezas y teoría de cada misión (12 "briefings").
   - Cada párrafo y cada punto clave lleva su cita IEEE [n] que corresponde a REFERENCIAS (datos.js):
     [1] Quintero y Tovar (monitorización y centros de datos) · [2] Alvernia y Rico (red, sniffers, TCP/IP)
     · [3] Gordillo et al. (plataformas de monitoreo) · [4] Joskowicz y Sotelo (calidad de voz, QoS/QoE).
   - Las figuras son SVG propios; el pie de cada figura también cita su fuente.
   Se usa desde juego.js (mostrarTeoria, ganar, mostrarDesbloqueo) y pantallas.js. */

/** Misiones por sector. El sector 2 (monitoreo, semanas 7 y 8) tiene 6; por eso pesa más en la nota final. */
const DISTRIBUCION = [3, 6, 3, 3];
const INICIO_SECTOR = DISTRIBUCION.map((_, i) => DISTRIBUCION.slice(0, i).reduce((a, b) => a + b, 0));
const TOTAL_MISIONES = DISTRIBUCION.reduce((a, b) => a + b, 0);
const globalDe = (sector, mision) => INICIO_SECTOR[sector] + mision;
const sectorDeMision = (global) => INICIO_SECTOR.reduce((acc, inicio, i) => (global >= inicio ? i : acc), 0);

// ---------- Piezas de misión y objetos de sector (tema: la película) ----------
/** 12 piezas: una por misión. Conseguir la pieza desbloquea la siguiente misión; las 3 de un sector forman su objeto. */
const PIEZAS = [
  { nombre: 'Anillo exterior', icono: '⭕', relato: 'El aro que protege tu identidad en el Grid. Brilla cuando entiendes qué mide la red y qué percibe el usuario.' },
  { nombre: 'Anillo interior', icono: '🔘', relato: 'El segundo aro del disco. Gira cuando sabes puntuar la experiencia de quien usa el servicio.' },
  { nombre: 'Núcleo del disco', icono: '💠', relato: 'El corazón de energía del disco. Solo late si distingues los métodos que miden la calidad.' },
  { nombre: 'Visera de datos', icono: '🥽', relato: 'Un cristal que te deja ver lo que importa. Se enciende cuando entiendes qué es monitorizar y para qué sirve.' },
  { nombre: 'Radar de activos', icono: '🛰️', relato: 'Marca en el mapa qué equipos son críticos. Gira cuando sabes priorizar y evitar el exceso de alertas.' },
  { nombre: 'Prisma de información', icono: '🔷', relato: 'Convierte datos sueltos en información con significado. Brilla cuando distingues dato, información y SIEM.' },
  { nombre: 'Antena de alertas', icono: '📡', relato: 'Capta señales de fallas antes de la crisis. Vibra cuando dominas a Nagios y sus límites.' },
  { nombre: 'Circuito de mando', icono: '🔌', relato: 'El cerebro del casco. Se conecta cuando entiendes agentes, métricas y series de tiempo.' },
  { nombre: 'Cresta de energía', icono: '⚡', relato: 'La cresta que sella el casco. Se carga cuando sabes diseñar un monitoreo seguro y que pueda crecer.' },
  { nombre: 'Mango de cristal', icono: '🔮', relato: 'La empuñadura de la llave. Aparece cuando entiendes cómo un sniffer escucha la red.' },
  { nombre: 'Cuerpo de la llave', icono: '🗝️', relato: 'El tronco de la llave. Se forja cuando filtras el tráfico con Wireshark.' },
  { nombre: 'Dientes de código', icono: '⚙️', relato: 'Los dientes que encajan en la cerradura del Portal. Se tallan con el saludo de tres vías de TCP.' },
  { nombre: 'Gema de la nube', icono: '☁️', relato: 'Una gema azul que refleja la nube. Brilla cuando sabes qué pila de monitoreo elegir.' },
  { nombre: 'Diamante del centro de datos', icono: '💎', relato: 'El diamante más duro del Portal. Resiste porque conoces la infraestructura que lo sostiene.' },
  { nombre: 'Aro de oro', icono: '💍', relato: 'El aro que cierra la corona. Se funde cuando sabes planear el crecimiento del Grid.' },
];

/** Objeto que se forja con las 3 piezas de cada sector (el nombre coincide con SECTORES[i].objeto). */
const OBJETOS_SECTOR = [
  { icono: '💿', llegada: 'El Grid se apaga por zonas. En la Arena de las Motos de Luz las carreras se detienen: los marcadores dicen que todo va bien, pero los programas del público se quejan. Sark, el rival de la moto roja, se burla: «Tu red mide números; yo manipulo percepciones». Para forjar tu Disco de identidad —lo único que el Grid reconoce como tuyo— debes reunir tres piezas.',
    desbloqueo: 'El anillo exterior, el anillo interior y el núcleo se funden: el Disco de identidad gira en tu brazo y las puertas de La Ciudad del Grid se abren ante ti.' },
  { icono: '🪖', llegada: 'La Ciudad del Grid se extiende bajo torres de luz. Allí una caída silenciosa pasó inadvertida hasta convertirse en apagón: nadie vigilaba. Necesitas el Casco de luz, que ve las fallas antes de que ocurran. Es el sector más largo: para forjarlo hay que reunir seis piezas.',
    desbloqueo: 'La visera, el radar, el prisma, la antena, el circuito y la cresta encajan: el Casco de luz se ilumina y te muestra el camino hacia La Torre de E/S.' },
  { icono: '🗝️', llegada: 'En La Torre de E/S el tráfico viaja como haces de luz entre los pisos, y alguien está escuchando. Para llegar al Portal necesitas la Llave del portal; y para forjarla debes aprender a capturar y leer cada paquete.',
    desbloqueo: 'El mango, el cuerpo y los dientes encajan: la Llave del portal gira y abre El Portal, el último sector del Grid.' },
  { icono: '👑', llegada: 'El Portal conecta el Grid con el mundo exterior: salas de servidores, energía, cableado y la nube. Aquí se decide si el Grid sobrevive. Reúne las piezas de la Corona del Grid.',
    desbloqueo: 'La gema, el diamante y el aro forman la Corona del Grid. El Grid vuelve a encenderse: has restaurado su calidad, su vigilancia, su tráfico y su infraestructura.' },
];

// ---------- Ayudas para dibujar las figuras ----------
const FIG = (() => {
  const TEXTO = '#e6fbff', CIAN = '#19e6ff', NARANJA = '#ff8a1f', VERDE = '#3dff9a';
  const txt = (x, y, t, { color = TEXTO, size = 12, anchor = 'middle', peso = 400 } = {}) =>
    `<text x="${x}" y="${y}" fill="${color}" font-size="${size}" font-weight="${peso}" text-anchor="${anchor}" font-family="system-ui,sans-serif">${t}</text>`;
  const caja = (x, y, w, h, texto, color = CIAN, size = 12.5) => {
    const lineas = texto.split('\n');
    const y0 = y + h / 2 - ((lineas.length - 1) * (size + 3)) / 2 + size / 3;
    return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="rgba(4,16,28,.92)" stroke="${color}" stroke-width="2"/>`
      + lineas.map((l, i) => txt(x + w / 2, y0 + i * (size + 3), l, { size })).join('');
  };
  const flecha = (x1, y1, x2, y2, color = NARANJA) => {
    const ang = Math.atan2(y2 - y1, x2 - x1), t = 9;
    const a = [x2 - t * Math.cos(ang - 0.45), y2 - t * Math.sin(ang - 0.45)].map((n) => n.toFixed(1));
    const b = [x2 - t * Math.cos(ang + 0.45), y2 - t * Math.sin(ang + 0.45)].map((n) => n.toFixed(1));
    return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="2.2"/>`
      + `<polygon points="${x2},${y2} ${a[0]},${a[1]} ${b[0]},${b[1]}" fill="${color}"/>`;
  };
  const svg = (contenido, descripcion) =>
    `<svg viewBox="0 0 480 200" role="img" aria-label="${descripcion}" xmlns="http://www.w3.org/2000/svg">${contenido}</svg>`;
  return { txt, caja, flecha, svg, CIAN, NARANJA, VERDE, TEXTO };
})();

const FIGURAS_BASE = (() => {
  const { txt, caja, flecha, svg, CIAN, NARANJA, VERDE } = FIG;
  return [
    // 1 · QoS frente a QoE
    svg(caja(18, 36, 150, 84, 'RED\nQoS', CIAN, 15) + txt(93, 144, 'retardo · jitter · pérdida', { size: 11.5, color: CIAN })
      + flecha(176, 78, 300, 78) + txt(238, 68, 'se percibe', { size: 11, color: NARANJA })
      + caja(308, 36, 154, 84, 'USUARIO\nQoE', NARANJA, 15) + txt(385, 144, 'MOS: de 1 (malo) a 5 (excelente)', { size: 11.5, color: NARANJA })
      + txt(240, 184, 'La QoS describe la red; la QoE, lo que siente quien la usa', { size: 11.5 }), 'La QoS describe la red y la QoE lo que percibe el usuario'),
    // 2 · Escala MOS y modelo E
    svg(['#ff3b5c', '#ff8a1f', '#e6d23d', '#9be84a', '#3dff9a'].map((c, i) =>
      caja(22 + i * 92, 24, 80, 62, ['1\nMalo', '2', '3', '4', '5\nExcelente'][i], c, 13)).join('')
      + txt(240, 108, 'MOS = promedio de las calificaciones de los usuarios', { size: 12, color: CIAN })
      + caja(40, 124, 400, 38, 'Modelo E:  R = (Ro − Is) − Id − Ie-eff + A', NARANJA, 13)
      + txt(240, 184, 'Id: retardo y eco · Ie-eff: códec y pérdida de paquetes · A: ventaja de acceso', { size: 11 }), 'Escala MOS de 1 a 5 y fórmula del modelo E'),
    // 3 · Árbol de métodos
    svg(caja(165, 8, 150, 34, 'Medir la calidad', CIAN) + flecha(215, 44, 120, 80, CIAN) + flecha(265, 44, 365, 80, CIAN)
      + caja(30, 82, 180, 50, 'Subjetivos\nMOS: opinión de usuarios', NARANJA, 12) + caja(270, 82, 190, 50, 'Objetivos\nmiden propiedades de la red', CIAN, 12)
      + flecha(320, 134, 290, 156, CIAN) + flecha(410, 134, 420, 156, CIAN)
      + caja(228, 158, 124, 38, 'Intrusivos\nPESQ (P.862)', VERDE, 11.5) + caja(360, 158, 112, 38, 'No intrusivos\nP.563', VERDE, 11.5), 'Árbol de métodos subjetivos y objetivos'),
    // 4 · Flujo de monitorización
    svg(txt(240, 22, 'Demasiadas alertas terminan ignoradas (falsos positivos)', { size: 11.5, color: NARANJA })
      + caja(8, 50, 104, 58, 'Activos\ncríticos', CIAN) + flecha(114, 79, 138, 79) + caja(140, 50, 104, 58, 'Recolectar\ndatos', CIAN)
      + flecha(246, 79, 270, 79) + caja(272, 50, 104, 58, 'Información\ncon significado', CIAN) + flecha(378, 79, 402, 79)
      + caja(404, 50, 70, 58, 'Alertas', NARANJA) + txt(240, 140, 'Los datos históricos muestran tendencias', { size: 12, color: VERDE })
      + txt(240, 160, 'y permiten planear la renovación de la infraestructura', { size: 12, color: VERDE }), 'Flujo de monitorización: activos críticos, datos, información y alertas'),
    // 5 · Nagios
    svg(caja(10, 62, 118, 70, 'Nagios Core\n(revisiones\nprogramadas)', CIAN, 12) + flecha(130, 85, 188, 52) + flecha(130, 110, 188, 148)
      + caja(190, 28, 104, 46, 'Plugin\nrevisión 1', VERDE) + caja(190, 124, 104, 46, 'Plugin\nrevisión 2', VERDE)
      + flecha(296, 51, 352, 51, VERDE) + flecha(296, 147, 352, 147, VERDE)
      + caja(354, 28, 118, 46, 'Equipo remoto', NARANJA) + caja(354, 124, 118, 46, 'Servicio', NARANJA)
      + txt(70, 150, 'config: archivos de texto', { size: 11, color: CIAN }) + txt(70, 168, 'alertas: SMS · correo', { size: 11, color: CIAN })
      + txt(240, 194, 'Libre y modular: sin descubrimiento automático de dispositivos', { size: 11 }), 'Nagios Core con plugins que revisan equipos remotos'),
    // 6 · Agente, métricas y serie de tiempo
    svg(caja(8, 62, 104, 62, 'Agente\nen el equipo', CIAN) + flecha(114, 93, 140, 93) + caja(142, 62, 104, 62, 'Métricas\n(valor + hora)', CIAN)
      + flecha(248, 93, 276, 93)
      + '<rect x="278" y="22" width="194" height="140" rx="8" fill="rgba(4,16,28,.92)" stroke="#3dff9a" stroke-width="2"/>'
      + '<polyline points="292,140 316,110 340,122 364,84 388,98 412,56 436,70 460,40" fill="none" stroke="#3dff9a" stroke-width="2.5"/>'
      + '<line x1="292" y1="144" x2="462" y2="144" stroke="#7fa8b8"/><line x1="292" y1="144" x2="292" y2="34" stroke="#7fa8b8"/>'
      + txt(375, 30, 'Serie de tiempo', { size: 11.5, color: VERDE }) + txt(375, 158, 'tiempo →', { size: 10.5 })
      + txt(240, 188, 'El agente reporta a intervalos regulares', { size: 11.5 }), 'El agente envía métricas que se guardan como serie de tiempo'),
    // 7 · Sniffer
    svg(caja(6, 56, 104, 64, 'Tarjeta de red\nmodo\npromiscuo', CIAN, 11.5) + flecha(112, 88, 128, 88) + caja(130, 56, 104, 64, 'Controladores\nde captura', CIAN, 11.5)
      + flecha(236, 88, 252, 88) + caja(254, 56, 88, 64, 'Buffer', CIAN) + flecha(344, 88, 360, 88)
      + caja(362, 56, 112, 64, 'Decodificación\ntexto\ndescriptivo', NARANJA, 11.5)
      + txt(240, 150, 'Ethernet envía los paquetes a todos los equipos del segmento;', { size: 11.5 })
      + txt(240, 168, 'en modo promiscuo la tarjeta acepta todos, no solo los suyos', { size: 11.5, color: NARANJA }), 'Componentes de un sniffer'),
    // 8 · Filtros de Wireshark
    svg(caja(6, 66, 70, 54, 'Red', CIAN) + flecha(78, 93, 104, 93) + caja(106, 66, 108, 54, 'Filtro de\ncaptura', NARANJA) + flecha(216, 93, 242, 93)
      + caja(244, 66, 92, 54, 'Paquetes\nguardados', CIAN) + flecha(338, 93, 360, 93) + caja(362, 66, 112, 54, 'Filtro de\nvisualización', NARANJA)
      + txt(160, 142, 'qué paquetes se guardan', { size: 11, color: NARANJA }) + txt(418, 142, 'qué paquetes se ven:', { size: 11, color: NARANJA })
      + txt(418, 158, 'protocolo, campo o valor', { size: 11, color: NARANJA }) + txt(240, 188, 'Wireshark usa un lenguaje de filtro para captura y otro para visualización', { size: 11.5 }), 'Filtros de captura y de visualización'),
    // 9 · Saludo de tres vías TCP
    svg(txt(110, 18, 'Cliente', { size: 13, color: CIAN, peso: 700 }) + txt(370, 18, 'Servidor', { size: 13, color: CIAN, peso: 700 })
      + '<line x1="110" y1="26" x2="110" y2="178" stroke="#19e6ff" stroke-width="2"/><line x1="370" y1="26" x2="370" y2="178" stroke="#19e6ff" stroke-width="2"/>'
      + flecha(112, 56, 368, 56) + txt(240, 48, '1 · SYN', { size: 12.5, color: NARANJA, peso: 700 })
      + flecha(368, 102, 112, 102, VERDE) + txt(240, 94, '2 · SYN + ACK', { size: 12.5, color: VERDE, peso: 700 })
      + flecha(112, 148, 368, 148) + txt(240, 140, '3 · ACK', { size: 12.5, color: NARANJA, peso: 700 })
      + txt(240, 194, 'Conexión establecida', { size: 12, color: VERDE }), 'Saludo de tres vías de TCP'),
    // 10 · Pilas de monitoreo
    svg(caja(8, 8, 108, 30, 'PALG', CIAN) + caja(126, 8, 108, 30, 'TICK', CIAN) + caja(244, 8, 108, 30, 'ELK', NARANJA) + caja(362, 8, 110, 30, 'Azure Monitor', VERDE, 11.5)
      + ['Prometheus|Alertmanager|Grafana', 'Telegraf|InfluxDB|Chronograf|Kapacitor', 'Elasticsearch|Logstash|Kibana', 'Recursos y apps|de la nube|de Azure'].map((l, i) =>
        l.split('|').map((t, j) => txt(62 + i * 118 + (i === 3 ? 1 : 0), 62 + j * 15, t, { size: 11 })).join('')).join('')
      + caja(8, 142, 226, 30, 'Bases de series de tiempo (métricas)', VERDE, 11) + caja(244, 142, 108, 30, 'Documentos JSON', NARANJA, 11)
      + caja(362, 142, 110, 30, 'Nube de Azure', VERDE, 11), 'Cuatro pilas de monitoreo comparadas'),
    // 11 · Centro de datos y fallas
    svg(caja(16, 14, 262, 36, 'Servidores y telecomunicaciones', CIAN) + caja(16, 58, 262, 36, 'Seguridad física y lógica', CIAN)
      + caja(16, 102, 262, 36, 'Sistema eléctrico', CIAN) + caja(16, 146, 262, 36, 'Aire acondicionado', CIAN)
      + '<rect x="300" y="14" width="168" height="168" rx="10" fill="rgba(4,16,28,.92)" stroke="#ff8a1f" stroke-width="2"/>'
      + txt(384, 40, 'Fallas de desempeño', { size: 12.5, color: NARANJA, peso: 700 }) + txt(384, 56, 'de las aplicaciones', { size: 12.5, color: NARANJA, peso: 700 })
      + txt(384, 88, '• algoritmos ineficientes', { size: 11.5 }) + txt(384, 110, '• fugas de memoria', { size: 11.5 })
      + txt(384, 132, '• poco poder de cómputo', { size: 11.5 }) + txt(384, 150, 'del hardware', { size: 11.5 }), 'Infraestructura de un centro de datos y causas de fallas de desempeño'),
    // 12 · Serie de tiempo y tipos de base de datos
    svg('<rect x="14" y="14" width="236" height="172" rx="10" fill="rgba(4,16,28,.92)" stroke="#3dff9a" stroke-width="2"/>'
      + '<line x1="40" y1="160" x2="236" y2="160" stroke="#7fa8b8"/><line x1="40" y1="160" x2="40" y2="44" stroke="#7fa8b8"/>'
      + '<polyline points="46,140 72,112 98,126 124,86 150,102 176,66 202,80 228,52" fill="none" stroke="#3dff9a" stroke-width="2.5"/>'
      + txt(132, 34, 'Serie de tiempo', { size: 12, color: VERDE, peso: 700 }) + txt(132, 176, 'tiempo →', { size: 10.5 })
      + caja(272, 24, 196, 66, 'Series de tiempo (TSDB)\nPrometheus · InfluxDB\nideales para métricas', VERDE, 11.5)
      + caja(272, 110, 196, 66, 'Documentos JSON\nElasticsearch\nmás RAM y disco con métricas', NARANJA, 11.5), 'Serie de tiempo y comparación de tipos de base de datos'),
  ];
})();

// Figuras nuevas del sector 2 (monitoreo ampliado a 6 misiones)
const FIGURAS_S2 = (() => {
  const { txt, caja, flecha, svg, CIAN, NARANJA, VERDE } = FIG;
  return {
    objetivos: svg(txt(240, 18, 'Objetivos de un sistema de monitorización', { size: 12.5, color: NARANJA, peso: 700 })
      + caja(12, 36, 222, 64, 'Disponibilidad\nalertas antes de la crisis', CIAN, 12) + caja(246, 36, 222, 64, 'Utilización de recursos\nvigilar variaciones no deseadas', CIAN, 12)
      + caja(12, 112, 222, 64, 'Tendencias\ndatos históricos y problemas recurrentes', VERDE, 12) + caja(246, 112, 222, 64, 'Planeación\nrenovar o actualizar la infraestructura', VERDE, 12),
      'Cuatro objetivos de un sistema de monitorización'),
    informacion: svg(caja(8, 56, 100, 62, 'Dato\n80 % de CPU', CIAN) + flecha(110, 87, 140, 87) + caja(142, 56, 118, 62, 'Contexto\nlunes 03:00 =\nrespaldo', NARANJA, 12)
      + flecha(262, 87, 292, 87) + caja(294, 56, 178, 62, 'Información\ncon significado: es normal', VERDE, 12)
      + txt(240, 150, 'Un SIEM correlaciona eventos de varias fuentes', { size: 11.5, color: CIAN })
      + txt(240, 170, 'para dar ese contexto cuando una alerta lo pide', { size: 11.5, color: CIAN }), 'Del dato aislado a la información con contexto, y el SIEM'),
    diseno: svg(caja(158, 8, 164, 34, 'Diseñar el monitoreo', CIAN) + flecha(200, 44, 90, 74, CIAN) + flecha(240, 44, 240, 74, CIAN) + flecha(280, 44, 392, 74, CIAN)
      + caja(10, 76, 160, 54, 'Seguridad\nagente con permisos\nmínimos y cifrado', NARANJA, 11.5) + caja(180, 76, 120, 54, 'Ancho de banda\nsin interferir', CIAN, 11.5)
      + caja(310, 76, 160, 54, 'Crecimiento\ndiseño distribuido\ndesde el primer nodo', VERDE, 11.5)
      + txt(240, 164, 'Un proyecto pequeño puede crecer exponencialmente', { size: 11.5 }) + txt(240, 184, 'y terminar en sistemas no coordinados', { size: 11.5 }), 'Seguridad, ancho de banda y crecimiento al diseñar el monitoreo'),
  };
})();

// Figuras en el orden de las 15 misiones (el sector 2 tiene 6)
const FIGURAS = [
  ...FIGURAS_BASE.slice(0, 3),
  FIGURAS_S2.objetivos, FIGURAS_BASE[3], FIGURAS_S2.informacion, FIGURAS_BASE[4], FIGURAS_BASE[5], FIGURAS_S2.diseno,
  ...FIGURAS_BASE.slice(6),
];

// ---------- Briefings: historia, teoría con IEEE, puntos clave ----------
const BRIEFINGS_VIEJOS = [
  { historia: 'Un árbitro veterano detiene la carrera: «Los sensores dicen que la red es perfecta, pero nadie disfruta la pista». Para recuperar tu Anillo exterior debes entender la diferencia entre lo que mide el sistema (QoS) y lo que siente el usuario (QoE).',
    pie: 'Figura 1. La QoS describe el rendimiento técnico de la red; la QoE, la satisfacción del usuario [4].',
    parrafos: [
      'La calidad de servicio (QoS) es la medida técnica del rendimiento de la red y la posibilidad de gestionarla para cumplir las prestaciones que exigen las aplicaciones [4].',
      'La calidad de experiencia (QoE) indica qué tan bien un servicio de red satisface las expectativas y necesidades que percibe el usuario [4]. En otras palabras: la QoS describe la red y la QoE describe lo que siente quien la usa.',
      'Tres degradaciones clásicas son el retardo (que incluye codificación, procesamiento y latencia de red), el jitter (variación del retardo entre paquetes) y la pérdida de paquetes; las tres empeoran la calidad que percibe el usuario [4].',
      'Para medir la experiencia existen métodos subjetivos y objetivos. El MOS (Mean Opinion Score) es el promedio de las calificaciones de los usuarios, de 1 (malo) a 5 (excelente) [4].',
      'Los métodos objetivos estiman esa calidad sin un panel de personas: PESQ (ITU-T P.862) es intrusivo porque inyecta una señal conocida y estudia cómo se degrada, mientras que P.563 es no intrusivo porque no necesita señal de referencia [4].',
    ],
    claves: [
      'QoS = medida técnica de la red; QoE = satisfacción que percibe el usuario [4].',
      'Retardo, jitter y pérdida de paquetes degradan la calidad que percibe el usuario [4].',
      'MOS = promedio de opiniones de 1 a 5. PESQ es intrusivo (señal conocida); P.563 no necesita señal de referencia [4].',
    ] },
  { historia: 'En las gradas, un programa de voz llamado Eco repite tus palabras con retraso y cortes. Nadie sabe calificar su llamada. Para ayudarlo —y ganar el Anillo interior— debes aprender a puntuar la experiencia: con opiniones de usuarios (MOS) y con una fórmula que la estima (modelo E).',
    pie: 'Figura 2. Escala del MOS y fórmula del modelo E (ITU-T G.107) [4].',
    parrafos: [
      'Los métodos subjetivos se basan en la opinión directa de los usuarios. En el método ACR cada persona califica de 1 (malo) a 5 (excelente) y el MOS es el promedio de esas calificaciones (ITU-T P.800) [4].',
      'Su desventaja práctica es que son caros y lentos porque requieren un panel numeroso; además, los resultados dependen del país, el idioma y la experiencia previa de los usuarios [4].',
      'El jitter es la diferencia (variación) entre los retardos con que llegan los paquetes [4].',
      'El modelo E de la ITU-T (G.107) calcula, a partir de parámetros medibles de la red, un valor R mediante R = (Ro − Is) − Id − Ie-eff + A; ese valor R puede relacionarse con el MOS [4].',
      'En esa fórmula, Ro e Is reflejan el ruido y el volumen de la señal; Id agrupa las degradaciones por retardo y eco; Ie-eff, las debidas al códec y a la pérdida de paquetes; y A es un factor de ventaja por facilidad de acceso, por ejemplo en telefonía móvil o satelital [4].',
    ],
    claves: [
      'El MOS usa una escala de 1 a 5 y es un promedio de opiniones de usuarios [4].',
      'Los métodos subjetivos son poco prácticos: caros y lentos, porque requieren un panel numeroso [4].',
      'Jitter = diferencia entre los retardos de los paquetes [4].',
      'El modelo E calcula un parámetro R que se relaciona con el MOS [4].',
    ] },
  { historia: 'Sark lanza interferencias: eco, un códec torpe y paquetes enormes. Dos auditores se ofrecen a ayudarte: uno envía señales de prueba (intrusivo) y otro escucha sin molestar (no intrusivo). Elegir bien decide si recuperas el Núcleo del disco y forjas tu Disco de identidad.',
    pie: 'Figura 3. Clasificación de los métodos para medir la calidad de voz [4].',
    parrafos: [
      'Los métodos objetivos miden propiedades de la red o de la señal para estimar lo que percibiría el usuario, sin necesidad de un panel de personas [4].',
      'Los intrusivos requieren enviar una señal conocida y compararla con la recibida; el ejemplo es PESQ (P.862), con una nota que va de −0,5 a 4,5 (en la práctica, entre 1,0 y 4,5). Los no intrusivos no necesitan señal de referencia; el ejemplo es P.563, pensado para monitorear redes en funcionamiento [4].',
      'Además del retardo, la calidad de la voz depende del códec utilizado, del eco y del tamaño de los paquetes, que está definido por ventanas de 10 a 30 ms de voz [4].',
      'El códec y el tamaño del paquete también fijan el ancho de banda: con G.711 y ventanas de 20 ms, el tráfico en Ethernet ronda los 90,4 kb/s por sentido, frente a los 64 kb/s del audio [4].',
      'Resumen: subjetivo (MOS, opinión de usuarios), objetivo intrusivo (PESQ), objetivo no intrusivo (P.563) y modelo E (calcula R a partir de parámetros de la red) [4].',
    ],
    claves: [
      'Los métodos objetivos miden propiedades de la red para estimar lo que percibiría el usuario [4].',
      'P.563 es un método objetivo no intrusivo; PESQ es objetivo intrusivo [4].',
      'Códec, eco y tamaño de los paquetes influyen en la calidad de voz además del retardo [4].',
    ] },
  { historia: 'Las luces de un distrito parpadean sin avisar. Un guardián te explica lo primero: no se puede vigilar todo, hay que priorizar lo crítico y convertir datos en información. Si lo entiendes, ganas la Visera de datos.',
    pie: 'Figura 4. De los activos críticos a las alertas, con los datos históricos como memoria [1].',
    parrafos: [
      'Un sistema de monitorización es uno o más sistemas que, de forma conjunta dentro de la infraestructura, vigilan la presencia de fallas en otros sistemas [1].',
      'Sus objetivos son: disponibilidad (enviar alertas de patrones establecidos para detectar y resolver problemas antes de una crisis), utilización de recursos (vigilancia constante para identificar variaciones no deseadas), tendencias (analizar datos históricos y problemas recurrentes) y planeación (proyectar la renovación o actualización de la infraestructura) [1].',
      'Priorizar y ordenar los activos (equipos y servicios) es el primer paso: los de mayor criticidad deben monitorearse de forma constante [1].',
      'Un exceso de notificaciones provoca que se ignoren y se traten como falsos positivos, lo que puede ser tan dañino como no tener alertas; por eso conviene programar horarios de revisión y ventanas de mantenimiento [1].',
      'Un dato es un valor; la información es un conjunto de datos con proceso y significado para quien los recibe. Por ejemplo, un servidor al 80 % de CPU el lunes a las 03:00 puede ser normal si ese horario corresponde a un respaldo [1].',
    ],
    claves: [
      'Lo primero al implementar monitorización es priorizar y ordenar los activos críticos [1].',
      'Demasiadas alertas terminan ignoradas y tratadas como falsos positivos [1].',
      'Los datos históricos permiten ver tendencias y planear la actualización de la infraestructura [1].',
      'Información = datos con proceso y significado para el destinatario [1].',
    ] },
  { historia: 'Un viejo centinela llamado Nagios patrulla la ciudad con ayudantes —los plugins— y avisa por mensaje cuando algo falla. Sabe mucho, pero su panel es austero y no descubre solo a los recién llegados. Aprende sus virtudes y sus límites para recibir la Antena de alertas.',
    pie: 'Figura 5. Nagios Core ejecuta plugins que revisan equipos y servicios remotos [1].',
    parrafos: [
      'La función de un sistema de monitorización es vigilar fallas y enviar alertas para detectar problemas antes de que se produzca una crisis [1].',
      'Nagios es un sistema de licencia libre, modular y escalable; su base es Nagios Core y trabaja con plugins [1].',
      'Los plugins son ejecutables que realizan revisiones específicas en equipos remotos (por ejemplo mediante NRPE); los plugins E2E simulan la acción de un usuario [1].',
      'Nagios se configura con archivos de texto: sencillos al comienzo, pero más complejos al crecer, por lo que hay que respaldarlos. Realiza revisiones programadas y envía alertas por SMS, mensajería, redes sociales y correo electrónico [1].',
      'Entre sus limitaciones están una interfaz base simple y poco amigable, una configuración compleja al inicio, la falta de descubrimiento automático de dispositivos, que trata a cualquier equipo como host y que funciona de forma óptima en GNU/Linux y UNIX [1].',
    ],
    claves: [
      'Un sistema de monitorización vigila la presencia de fallas y envía alertas para actuar antes de la crisis [1].',
      'Nagios se configura mediante archivos de texto y trabaja con plugins [1].',
      'Limitación señalada de Nagios: no descubre dispositivos automáticamente [1].',
    ] },
  { historia: 'Un enjambre de alertas falsas satura la ciudad y los guardias dejan de reaccionar. Para ordenar el caos debes distinguir agentes, métricas, series de tiempo y falsos positivos. Si lo logras, obtienes el Circuito de mando.',
    pie: 'Figura 6. El agente capta datos del equipo y los reporta; las métricas se almacenan como series de tiempo [3].',
    parrafos: [
      'Un agente de recolección es un programa que capta datos de las entidades monitoreadas, los encapsula en entradas cuantitativas y los reporta a un sistema de monitoreo a intervalos regulares; esas entradas se convierten en métricas [3].',
      'Se recomienda darle al agente solo los permisos necesarios y cifrar la comunicación con el sistema de monitoreo para reducir la superficie de ataque [1].',
      'Una serie de tiempo es una secuencia de datos u observaciones ordenados cronológicamente; así se almacenan normalmente las métricas recolectadas [3].',
      'La disponibilidad es que el servicio esté operativo cuando se necesita; la utilización es el uso que se hace de los recursos de los equipos; un falso positivo es una alerta que no corresponde a una falla real [1].',
      'Un SIEM (Security Information and Event Management) recopila y correlaciona eventos e incidentes de diversas fuentes para realizar predicciones, y se vincula con la monitorización cuando una alerta requiere información complementaria [1].',
    ],
    claves: [
      'El agente recolecta datos de las entidades y los reporta a intervalos regulares [3].',
      'Las métricas se almacenan como series de tiempo [3].',
      'Los activos críticos se monitorizan con prioridad; el exceso de alertas genera falsos positivos [1].',
      'La información tiene proceso y significado; el dato aislado, no [1].',
    ] },
  { historia: 'Un programa espía copia mensajes que no son suyos. Su truco: poner su tarjeta de red en modo promiscuo. Descubre cómo funciona un sniffer y de qué partes se compone para ganar el Mango de cristal.',
    pie: 'Figura 7. Componentes básicos de un sniffer [2].',
    parrafos: [
      'Un sniffer (analizador de red) es un programa que captura todos los datos que pasan por una tarjeta de red; se apoya en que Ethernet envía los paquetes a todos los equipos del mismo segmento [2].',
      'Normalmente la tarjeta de red descarta los paquetes cuya dirección MAC no corresponde a la suya. En modo promiscuo acepta todos los paquetes que recibe, y eso permite capturarlos [2].',
      'Un sniffer se compone de hardware (casi siempre adaptadores de red estándar), controladores de captura (filtran el tráfico y lo almacenan en un buffer), buffer (guarda los datos capturados) y decodificación [2].',
      'La etapa de decodificación presenta el contenido del tráfico con texto descriptivo para que pueda analizarse [2].',
      'Impresoras, pantallas o teclados no forman parte de un sniffer: sus componentes son hardware, controladores de captura, buffer y decodificación [2].',
    ],
    claves: [
      'Para ver todos los paquetes (no solo los propios) la tarjeta se configura en modo promiscuo [2].',
      'Componentes: hardware, controladores de captura, buffer y decodificación [2].',
      'Un sniffer captura los datos que pasan por una tarjeta de red [2].',
    ] },
  { historia: 'Wireshark te presta sus lentes: reconoce más de mil protocolos y te deja filtrar el ruido para quedarte solo con lo importante. Con ellos encuentras un enlace que se corta a ratos y ganas el Cuerpo de la llave.',
    pie: 'Figura 8. Wireshark separa el filtro de captura (qué se guarda) del filtro de visualización (qué se ve) [2].',
    parrafos: [
      'Wireshark es un analizador de paquetes de software libre que identifica más de mil protocolos y muestra la estructura de cada uno; funciona en Windows, OS X, Linux y UNIX [2].',
      'Ofrece dos lenguajes de filtro: uno para la captura de paquetes (limita qué paquetes se guardan) y otro para la visualización (oculta o muestra paquetes según protocolo, campo o valor) [2].',
      'Analizar el tráfico permite detectar comportamientos anómalos y brechas de seguridad, entender el funcionamiento de las aplicaciones y descubrir problemas como bajo desempeño y conectividad intermitente [2].',
      'Entre las intrusiones de red que un analizador ayuda a investigar están los virus, los gusanos y los accesos no autorizados; en IPv6 se mencionan ataques con tráfico ICMP o multicast que provocan pérdida de servicio y ataques de hombre en el medio [2].',
      'En una conexión TCP, el servidor responde al SYN del cliente con un SYN+ACK; ese intercambio puede verse paquete por paquete en una captura [2].',
    ],
    claves: [
      'Wireshark es de software libre y reconoce más de mil protocolos [2].',
      'Tiene dos lenguajes de filtro: captura y visualización [2].',
      'Sirve para detectar bajo desempeño y conectividad intermitente [2].',
    ] },
  { historia: 'Para cruzar la última puerta de la Torre hay que probar que sabes cómo dos programas se saludan: SYN, SYN+ACK, ACK. Capturas el saludo, lo lees y obtienes los Dientes de código.',
    pie: 'Figura 9. Saludo de tres vías con el que TCP establece una conexión [2].',
    parrafos: [
      'El modelo TCP/IP se desarrolló de forma experimental en una red financiada por DARPA y considera las redes físicas interconectadas como una sola gran red; se describe como una pila de protocolos [2].',
      'En TCP la conexión se establece en tres pasos: el cliente envía un SYN al servidor, el servidor responde con SYN+ACK y el cliente envía un ACK final [2].',
      'SYN significa que el cliente inicia la conexión; SYN+ACK, que el servidor acepta y responde; y ACK, que el cliente confirma y la conexión queda establecida [2].',
      'Un filtro de captura limita qué paquetes se guardan al capturar; un filtro de visualización oculta paquetes ya capturados según protocolo, campo o valor [2].',
      'Para ver todos los paquetes y no solo los propios, el sniffer necesita la tarjeta en modo promiscuo; después, la decodificación muestra el tráfico con texto descriptivo [2].',
    ],
    claves: [
      'Saludo de tres vías de TCP: SYN → SYN+ACK → ACK [2].',
      'El servidor responde al SYN con un SYN+ACK [2].',
      'Filtro de captura = qué se guarda; filtro de visualización = qué se muestra [2].',
    ] },
  { historia: 'Cuatro pilas de monitoreo compiten por vigilar el Portal. Debes saber qué base de datos guarda cada métrica y cuál encaja con la nube de Azure para ganar la Gema de la nube.',
    pie: 'Figura 10. Las cuatro pilas comparadas: PALG, TICK, ELK y Azure Monitor [3].',
    parrafos: [
      'El estudio comparó cuatro pilas: PALG (Prometheus, Alertmanager y Grafana), TICK (Telegraf, InfluxDB, Chronograf y Kapacitor), ELK (Elasticsearch, Logstash y Kibana) y Azure Monitor [3].',
      'Prometheus e InfluxDB son bases de datos de series de tiempo, consideradas óptimas para métricas de servidores. Dentro de esas pilas, Grafana visualiza métricas en tableros y Kapacitor se encarga de alertas y detección de anomalías en TICK [3].',
      'Elasticsearch es una base NoSQL orientada a documentos JSON, sin esquemas predefinidos; resulta menos adecuada para datos numéricos de series de tiempo, donde puede ser más lenta y consumir más memoria (RAM) y disco [3].',
      'Azure Monitor está diseñado principalmente para supervisar aplicaciones y recursos de Azure: es ideal para recursos alojados en la nube de Azure, pero no para la plataforma de monitoreo que proponían los autores [3].',
    ],
    claves: [
      'Pilas comparadas: Prometheus-Grafana, TICK, ELK y Azure Monitor [3].',
      'InfluxDB y Prometheus son bases de series de tiempo; Elasticsearch es orientada a documentos JSON [3].',
      'Elasticsearch puede consumir más memoria y elevar costos con métricas [3].',
      'Azure Monitor es adecuado para monitorear recursos en la nube de Azure [3].',
    ] },
  { historia: 'En el corazón del Portal vive el centro de datos: energía, aire acondicionado, seguridad, servidores y telecomunicaciones. Una prueba de ingesta decide qué base soporta la carga. Si entiendes cómo se sostiene todo, consigues el Diamante del centro de datos.',
    pie: 'Figura 11. Infraestructura de un centro de datos y causas comunes de fallas de desempeño [1][3].',
    parrafos: [
      'La infraestructura de un centro de datos incluye los sistemas eléctrico y de aire acondicionado, la seguridad física y lógica, y equipos como servidores y telecomunicaciones; también la ubicación, los estantes y los organizadores [1].',
      'Al diseñar la monitorización de esa infraestructura hay que considerar los activos críticos, el ancho de banda entre ubicaciones (el monitoreo no debe interferir con las operaciones), los recursos disponibles y el crecimiento futuro [1].',
      'Las causas más comunes de fallas de desempeño de las aplicaciones son los algoritmos ineficientes, las fugas o el mal manejo de memoria y el bajo poder de cómputo del hardware [3].',
      'En la prueba de ingesta de datos, InfluxDB obtuvo los mejores resultados: guardó todas las métricas de forma correcta y fue la más rápida (1.000.000 de registros en 432,10 s). Elastic guardó todos los datos pero fue más lenta; Prometheus y Azure Monitor perdieron información a alta velocidad [3].',
    ],
    claves: [
      'Un centro de datos incluye sistemas eléctrico y de aire acondicionado, seguridad y equipos (servidores y telecomunicaciones) [1].',
      'Un bajo poder de cómputo del hardware puede causar fallas de desempeño [3].',
      'En la prueba de ingesta, InfluxDB logró el mejor resultado [3].',
      'Al monitorear hay que considerar el crecimiento futuro y los recursos disponibles [1].',
    ] },
  { historia: 'Las fallas aparecen en el último aro: un algoritmo ineficiente, una fuga de memoria, un hardware sin fuerza. Los datos se acumulan en series de tiempo y el Grid sigue creciendo. Planifica a futuro para fundir el Aro de oro y completar la Corona del Grid.',
    pie: 'Figura 12. Una serie de tiempo y los dos tipos de base de datos que se compararon [3].',
    parrafos: [
      'Prometheus e InfluxDB son bases de datos de series de tiempo (TSDB), con mayor velocidad y menor consumo de memoria para métricas; Elasticsearch, orientada a documentos JSON, es ideal para documentos pero menos para datos numéricos de series de tiempo [3].',
      'Una serie de tiempo es una secuencia de observaciones ordenadas cronológicamente; las métricas que reportan los agentes se almacenan así [3].',
      'Una fuga de memoria ocurre cuando un programa consume memoria sin liberarla; un algoritmo ineficiente repite cálculos innecesarios en la CPU; ambos degradan el desempeño de una aplicación [3].',
      'Un proyecto de monitoreo pequeño puede crecer exponencialmente y terminar en varios sistemas no coordinados; por eso conviene considerar un diseño distribuido desde el primer nodo [1].',
      'Azure Monitor sirve para vigilar recursos alojados en la nube de Azure [3], y el centro de datos alberga los servidores y las telecomunicaciones que se monitorean [1].',
    ],
    claves: [
      'Las series de tiempo ordenan observaciones cronológicamente; Prometheus e InfluxDB son TSDB [3].',
      'Elasticsearch trabaja con documentos JSON [3].',
      'Fugas de memoria y algoritmos ineficientes degradan el desempeño [3].',
      'Hay que planear el crecimiento futuro desde el diseño [1].',
    ] },
];

// Sector 2 · Monitoreo de infraestructura (semanas 7 y 8 del sílabo): 6 misiones. Solo se usan las referencias [1] y [3].
const BRIEFINGS_S2 = [
  { historia: 'Las luces de un distrito parpadean sin avisar y nadie se entera hasta que es tarde. Un guardián te explica lo básico: monitorizar es vigilar para que las fallas no se conviertan en crisis. Si lo entiendes, ganas la Visera de datos.',
    pie: 'Figura 4. Los cuatro objetivos de un sistema de monitorización [1].',
    parrafos: [
      'Un sistema de monitorización es uno o más sistemas que, de forma conjunta dentro de la infraestructura, vigilan la presencia de fallas en otros sistemas [1].',
      'Sus objetivos son: disponibilidad (enviar alertas de patrones establecidos para detectar y resolver problemas antes de una crisis), utilización de recursos (vigilancia constante para identificar variaciones no deseadas), tendencias (analizar datos históricos y problemas recurrentes) y planeación (proyectar la renovación o actualización de la infraestructura) [1].',
      'Los datos históricos permiten ver tendencias y planear la actualización de la infraestructura [1].',
    ],
    claves: ['Un sistema de monitorización vigila la presencia de fallas y envía alertas antes de la crisis [1].', 'Objetivos: disponibilidad, utilización de recursos, tendencias y planeación [1].', 'Los datos históricos muestran tendencias y ayudan a planear [1].'] },
  { historia: 'Un enjambre de alertas falsas satura la ciudad y los guardias dejan de reaccionar. Para ordenar el caos debes decidir qué vigilar primero y cuántas alertas son demasiadas. Así obtienes el Radar de activos.',
    pie: 'Figura 5. De los activos críticos a las alertas, con los datos históricos como memoria [1].',
    parrafos: [
      'Priorizar y ordenar los activos (equipos y servicios) es el primer paso al implementar la monitorización: los de mayor criticidad deben monitorearse de forma constante [1].',
      'Un exceso de notificaciones provoca que se ignoren y se traten como falsos positivos, lo que puede ser tan dañino como no tener alertas [1].',
      'Un falso positivo es una alerta que no corresponde a una falla real; por eso conviene programar horarios de revisión y ventanas de mantenimiento [1].',
    ],
    claves: ['Lo primero: priorizar y ordenar los activos críticos [1].', 'Demasiadas alertas terminan ignoradas y tratadas como falsos positivos [1].', 'Se programan horarios de revisión y ventanas de mantenimiento [1].'] },
  { historia: 'Los sensores gritan «80 %» pero nadie sabe si es grave. Un analista te enseña que un número aislado no dice nada: hace falta contexto. Con él forjas el Prisma de información.',
    pie: 'Figura 6. El mismo dato cambia de significado según el contexto [1].',
    parrafos: [
      'Un dato es un valor; la información es un conjunto de datos con proceso y significado para quien los recibe [1].',
      'Por ejemplo, un servidor al 80 % de CPU el lunes a las 03:00 puede ser normal si ese horario corresponde a un respaldo [1].',
      'La disponibilidad es que el servicio esté operativo cuando se necesita; la utilización es el uso que se hace de los recursos de los equipos [1].',
      'Un SIEM (Security Information and Event Management) recopila y correlaciona eventos e incidentes de diversas fuentes para realizar predicciones, y se vincula con la monitorización cuando una alerta requiere información complementaria [1].',
    ],
    claves: ['Información = datos con proceso y significado para el destinatario [1].', 'Disponibilidad = servicio operativo; utilización = uso de los recursos [1].', 'El SIEM recopila y correlaciona eventos de varias fuentes [1].'] },
  { historia: 'Un viejo centinela llamado Nagios patrulla la ciudad con ayudantes —los plugins— y avisa por mensaje cuando algo falla. Sabe mucho, pero su panel es austero y no descubre solo a los recién llegados. Aprende sus virtudes y límites para recibir la Antena de alertas.',
    pie: 'Figura 7. Nagios Core ejecuta plugins que revisan equipos y servicios remotos [1].',
    parrafos: [
      'La función de un sistema de monitorización es vigilar fallas y enviar alertas para detectar problemas antes de que se produzca una crisis [1].',
      'Nagios es un sistema de licencia libre, modular y escalable; su base es Nagios Core y trabaja con plugins [1].',
      'Los plugins son ejecutables que realizan revisiones específicas en equipos remotos (por ejemplo mediante NRPE); los plugins E2E simulan la acción de un usuario [1].',
      'Nagios se configura con archivos de texto: sencillos al comienzo, pero más complejos al crecer, por lo que hay que respaldarlos. Realiza revisiones programadas y envía alertas por SMS, mensajería, redes sociales y correo electrónico [1].',
      'Entre sus limitaciones están una interfaz base simple y poco amigable, una configuración compleja al inicio, la falta de descubrimiento automático de dispositivos, que trata a cualquier equipo como host y que funciona de forma óptima en GNU/Linux y UNIX [1].',
    ],
    claves: ['Nagios: licencia libre, modular, trabaja con plugins [1].', 'Se configura mediante archivos de texto [1].', 'Limitación señalada: no descubre dispositivos automáticamente [1].'] },
  { historia: 'Pequeños mensajeros —los agentes— recorren cada equipo y reportan cifras a intervalos regulares. Esas cifras se guardan en el tiempo como una línea que cuenta la historia del Grid. Entiéndelo y tendrás el Circuito de mando.',
    pie: 'Figura 8. El agente capta datos del equipo y los reporta; las métricas se almacenan como series de tiempo [3].',
    parrafos: [
      'Un agente de recolección es un programa que capta datos de las entidades monitoreadas, los encapsula en entradas cuantitativas y los reporta a un sistema de monitoreo a intervalos regulares; esas entradas se convierten en métricas [3].',
      'Una serie de tiempo es una secuencia de datos u observaciones ordenados cronológicamente; así se almacenan normalmente las métricas recolectadas [3].',
      'Las causas más comunes de fallas de desempeño de las aplicaciones son los algoritmos ineficientes, las fugas o el mal manejo de memoria y el bajo poder de cómputo del hardware [3].',
    ],
    claves: ['El agente recolecta datos y los reporta a intervalos regulares [3].', 'Las métricas se almacenan como series de tiempo [3].', 'Fugas de memoria y algoritmos ineficientes degradan el desempeño [3].'] },
  { historia: 'Para cerrar el casco debes diseñar un monitoreo que no se convierta en la puerta de entrada de Sark ni se hunda cuando el Grid crezca. Seguridad, ancho de banda y futuro: resuélvelos y obtienes la Cresta de energía.',
    pie: 'Figura 9. Qué considerar al diseñar el monitoreo: seguridad, ancho de banda y crecimiento [1].',
    parrafos: [
      'Se recomienda darle al agente solo los permisos necesarios y cifrar la comunicación con el sistema de monitoreo para reducir la superficie de ataque [1].',
      'Al diseñar la monitorización hay que considerar los activos críticos, el ancho de banda entre ubicaciones (el monitoreo no debe interferir con las operaciones), los recursos disponibles y el crecimiento futuro [1].',
      'Un proyecto de monitoreo pequeño puede crecer exponencialmente y terminar en varios sistemas no coordinados; por eso conviene considerar un diseño distribuido desde el primer nodo [1].',
    ],
    claves: ['Agente con permisos mínimos y comunicación cifrada [1].', 'El monitoreo no debe interferir con las operaciones: cuida el ancho de banda [1].', 'Planea el crecimiento: diseño distribuido desde el primer nodo [1].'] },
];

const BRIEFINGS_BASE = [...BRIEFINGS_VIEJOS.slice(0, 3), ...BRIEFINGS_S2, ...BRIEFINGS_VIEJOS.slice(6)];

/* Complementos tomados de las referencias de las diapositivas (solo fuentes que se pudieron leer: [7], [8], [10], [11]). */
const EXTRAS_DIAPOS = {
  0: {
    parrafos: [
      'Bermúdez et al. recogen la definición de la UIT: la QoS es un conjunto de características de un servicio de telecomunicaciones enfocadas en la satisfacción del usuario; entre sus parámetros habituales están el ancho de banda, el retardo, el jitter, el throughput y la tasa de pérdida de paquetes [7].',
      'La QoE, en cambio, se describe como una medida subjetiva de la calidad experimentada por el usuario, que se expresa en categorías verbales (excelente, buena, regular o mala), y los autores señalan que no existen métricas de QoE tan bien definidas como las de QoS [7].',
    ],
    claves: ['QoS: parámetros técnicos (ancho de banda, retardo, jitter, throughput, pérdida); QoE: medida subjetiva de la experiencia [7].'],
  },
  1: {
    parrafos: [
      'La relación entre QoS y QoE puede verse en tres regiones: sin perturbaciones la QoE es excelente; cuando aparecen fallas (pérdida de paquetes o retardos) la satisfacción disminuye; y con una degradación fuerte de la QoS el usuario deja de ver el contenido y la QoE es inaceptable [7].',
      'Entre los factores que influyen en la QoE se mencionan el rendimiento tecnológico, la usabilidad, las expectativas y el contexto (por ejemplo, el tamaño de la pantalla, la distancia de visualización y la iluminación) [7].',
    ],
    claves: ['A más degradación de la QoS, menor QoE; si es muy fuerte, la QoE es inaceptable [7].'],
  },
  2: {
    parrafos: [
      'En el servicio de video, los métodos subjetivos usan observadores y no dan mediciones instantáneas: son costosos y lentos. Los objetivos predicen la calidad percibida de forma automática [7].',
      'Los métodos objetivos de video se clasifican según la información de referencia: referencia completa (FR, por ejemplo PSNR o SSIM), referencia reducida (RR) y sin referencia (NR), esta última preferida para tiempo real [7].',
    ],
    claves: ['Métodos objetivos de video: FR (referencia completa), RR (reducida) y NR (sin referencia) [7].'],
  },
  9: {
    parrafos: [
      'Según la guía oficial, Wireshark es un analizador de paquetes de red que presenta los datos capturados con el mayor detalle posible; está disponible para UNIX y Windows [11].',
      'En las opciones de captura se puede activar el modo promiscuo por interfaz, aunque otra aplicación podría anular ese ajuste [11].',
      'Según Cisco, una captura muestra todas las comunicaciones de un adaptador de red a nivel de paquete; el procedimiento básico es elegir el adaptador, iniciar la captura, reproducir el problema, detenerla y guardar el archivo .pcap [8].',
    ],
    claves: ['Wireshark: analizador de paquetes que muestra el detalle de cada protocolo [11].', 'Captura básica: elegir adaptador → capturar → reproducir el problema → guardar .pcap [8].'],
  },
  10: {
    parrafos: [
      'Un filtro de captura limita qué paquetes se guardan y usa el lenguaje de libpcap; por ejemplo, «tcp port 23 and host 10.0.0.5» captura el tráfico telnet desde y hacia ese equipo [11].',
      'Un filtro de visualización controla qué paquetes se muestran: «ip.addr==192.168.0.1» muestra los paquetes desde o hacia esa IP y «http.request», solo las peticiones HTTP [11].',
      'Cisco usa filtros de visualización como «dns», «tcp.port==80 || udp.port==80» o «tcp.flags.reset==1», y advierte que las capturas pueden contener datos personales, por lo que deben compartirse por un medio seguro [8].',
    ],
    claves: ['Filtro de captura (libpcap): «tcp port 23 and host 10.0.0.5» [11].', 'Filtro de visualización: «ip.addr==192.168.0.1» [11].', 'Las capturas pueden contener datos personales: compártelas con cuidado [8].'],
  },
  11: {
    parrafos: [
      'En un filtro de visualización, «tcp.flags & 0x02» muestra los paquetes con el bit SYN activo, es decir, los que inician una conexión TCP [11].',
      'Cisco sugiere revisar los resets de TCP («tcp.flags.reset==1»), que asocia con timeouts, como paso de diagnóstico [8].',
      'Antes de culpar a la red conviene revisar también el rendimiento del servidor: la documentación de Microsoft lo organiza en categorías como «Slow Performance» y «Performance monitoring tools» [10].',
    ],
    claves: ['«tcp.flags & 0x02» muestra los paquetes con SYN [11].', 'Los resets de TCP se asocian con timeouts [8].'],
  },
};

const BRIEFINGS = BRIEFINGS_BASE.map((b, i) => ({
  ...b,
  parrafos: [...b.parrafos, ...(EXTRAS_DIAPOS[i]?.parrafos ?? [])],
  claves: [...b.claves, ...(EXTRAS_DIAPOS[i]?.claves ?? [])],
  figura: FIGURAS[i],
  masInfo: MAS_INFO[sectorDeMision(i)],
}));
