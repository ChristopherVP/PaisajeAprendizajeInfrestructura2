'use strict';
/* Banco de preguntas del Sector 2 (Monitoreo), ampliado a 6 misiones × 4 preguntas = 24.
   Reordena las preguntas que ya existían en datos.js y suma 12 nuevas, todas respaldadas por la teoría con cita [1] o [3].
   bancoPreguntas(sector) devuelve el banco ordenado: la misión m usa las posiciones m*4 … m*4+3. */
const BANCO_S2 = (() => {
  const base = MISIONES[1].a, extra = PREGUNTAS_EXTRA[1];
  const nueva = (pregunta, w) => ({ ...pregunta, w });
  return [
    // Misión 1 · Qué es monitorizar
    base[4], extra[0], base[2],
    nueva(Q_('¿Cuál NO es un objetivo de un sistema de monitorización?', 'Reemplazar a los administradores de red', 'Disponibilidad', 'Planeación de la infraestructura'),
      'Sus objetivos son disponibilidad, utilización de recursos, tendencias y planeación; no reemplaza a las personas.'),
    // Misión 2 · Activos críticos y alertas
    base[0], base[1], extra[5],
    nueva(Q_('¿Para qué sirven los horarios de revisión y las ventanas de mantenimiento?', 'Para ordenar cuándo se revisa y evitar alertas innecesarias', 'Para apagar el monitoreo definitivamente', 'Para ocultar los datos históricos'),
      'Programarlos ayuda a no saturar de notificaciones y a no confundir un mantenimiento con una falla.'),
    // Misión 3 · Datos, información y SIEM
    extra[6], base[3],
    nueva(Q_('Un servidor está al 80 % de CPU el lunes a las 03:00, durante un respaldo. ¿Qué conclusión es razonable?', 'Puede ser normal: el contexto le da significado al dato', 'Siempre es una falla grave', 'No se puede interpretar ningún dato'),
      'La información es el dato con proceso y significado; el respaldo explica el 80 %.'),
    nueva(Q_('¿Qué hace un SIEM?', 'Recopila y correlaciona eventos de diversas fuentes', 'Imprime los registros en papel', 'Apaga los servidores con fallas'),
      'Un SIEM correlaciona eventos e incidentes de varias fuentes y se vincula con la monitorización cuando una alerta necesita más información.'),
    // Misión 4 · Nagios y sus límites
    nueva(F_('Nagios es un sistema de licencia ___ y modular.', 'libre', 'privada', 'temporal'), 'Nagios es de licencia libre, modular y escalable; su base es Nagios Core.'),
    extra[1], extra[2],
    nueva(Q_('¿Qué es un plugin en Nagios?', 'Un ejecutable que hace una revisión específica en equipos remotos', 'Una tarjeta de red', 'Un tipo de alerta por correo'),
      'Los plugins son ejecutables que realizan revisiones específicas, por ejemplo mediante NRPE.'),
    // Misión 5 · Agentes, métricas y series de tiempo
    extra[3], extra[4],
    nueva(Q_('¿Cada cuánto reporta un agente de recolección?', 'A intervalos regulares', 'Solo una vez al año', 'Nunca reporta'),
      'El agente capta datos de las entidades monitoreadas y los reporta a intervalos regulares; así nacen las métricas.'),
    nueva(F_('Una serie de tiempo es una secuencia de observaciones ordenadas ___.', 'cronológicamente', 'alfabéticamente', 'al azar'),
      'Las métricas se almacenan como series de tiempo: observaciones ordenadas cronológicamente.'),
    // Misión 6 · Diseñar el monitoreo
    nueva(Q_('¿Qué permisos conviene darle a un agente de monitoreo?', 'Solo los necesarios, con comunicación cifrada', 'Todos los permisos de administrador', 'Ninguna comunicación con el servidor'),
      'Menos permisos y comunicación cifrada reducen la superficie de ataque.'),
    nueva(Q_('Al monitorear entre ubicaciones, ¿qué debe cuidarse del ancho de banda?', 'Que el monitoreo no interfiera con las operaciones', 'Que consuma todo el ancho disponible', 'Que se apague en horario laboral'),
      'Hay que considerar el ancho de banda entre ubicaciones para que el monitoreo no interfiera con las operaciones.'),
    nueva(Q_('¿Por qué conviene un diseño distribuido desde el primer nodo?', 'Porque un proyecto pequeño puede crecer exponencialmente', 'Porque así no se necesitan servidores', 'Porque evita guardar métricas'),
      'Un proyecto pequeño puede terminar en varios sistemas no coordinados si no se planea el crecimiento.'),
    nueva(F_('Una alerta que no corresponde a una falla real es un falso ___.', 'positivo', 'negativo', 'servidor'),
      'Un falso positivo es una alerta sin falla real; demasiados terminan ignorándose.'),
  ];
})();

/** Banco de preguntas de un sector, en el orden de sus misiones. */
function bancoPreguntas(sector) {
  return sector === 1 ? BANCO_S2 : [...MISIONES[sector].a, ...PREGUNTAS_EXTRA[sector]];
}
