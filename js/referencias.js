'use strict';
/* Referencias IEEE completas del proyecto: las 4 de datos.js [1]–[4] + las de las diapositivas (sectores 1 y 3) [5]–[11].
   - Solo se afirma contenido de las fuentes que se pudieron leer: [1]–[4], [7] (Bermúdez et al.), [8] (Cisco), [10] (Microsoft) y [11] (Guía de Wireshark).
   - [5], [6] y [9] se listan porque están en las diapositivas, pero no se citan párrafos de ellas (no se pudieron abrir).
   - Cuando falta el enlace directo, se ofrece una búsqueda web del título (se indica en el texto del enlace).
   Se carga después de datos.js y antes de juego.js. */
const REFS_DIAPOS = [
  { ref: 'M. Sánchez García y M. C. Sánchez Romero, “Medición de la calidad en el servicio, como estrategia para la competitividad en las organizaciones,” [Sin revista], 2016.',
    url: 'https://www.google.com/search?q=%22Medici%C3%B3n+de+la+calidad+en+el+servicio%2C+como+estrategia+para+la+competitividad+en+las+organizaciones%22', buscar: true },
  { ref: 'A. Ronquillo y M. Ochoa, “Wireshark,” Sistemas Operativos, 2015.',
    url: 'https://www.google.com/search?q=Ronquillo+Ochoa+Wireshark+Sistemas+Operativos+2015', buscar: true },
  { ref: 'H. F. Bermúdez, J. L. Arciniegas y E. Astaiza, “Estado del arte de los métodos de evaluación de QoE y entornos de emulación para el servicio de video en redes LTE,” Entre Ciencia e Ingeniería, vol. 10, n.º 20, pp. 66–75, 2016.',
    url: 'https://revistas.ucp.edu.co/index.php/entrecienciaeingenieria/article/download/344/348' },
  { ref: 'Cisco, “Capture and Analyze Network Traffic with Wireshark for Diagnostics,” Cisco Support, oct. 2025.',
    url: 'https://www.cisco.com/c/en/us/support/docs/security/umbrella/225250-capture-and-analyze-network-traffic.html' },
  { ref: 'The House of Routing, “Increíblemente Fácil y Rápido ¿Cómo utilizar Wireshark?,” YouTube.',
    url: 'https://www.youtube.com/results?search_query=The+House+of+Routing+C%C3%B3mo+utilizar+Wireshark+Incre%C3%ADblemente+F%C3%A1cil+y+R%C3%A1pido', buscar: true },
  { ref: 'Microsoft, “Solución de problemas de rendimiento en Windows – Windows Server,” Microsoft Learn.',
    url: 'https://learn.microsoft.com/es-es/troubleshoot/windows-server/performance/performance-overview' },
  { ref: 'R. Sharpe, E. Warnicke y U. Lamping, “Wireshark User’s Guide,” versión 5.1.0, Wireshark Foundation.',
    url: 'https://www.wireshark.org/docs/wsug_html_chunked/index.html' },
  // Diapositivas del último sector (solo se listan: no se atribuye contenido que no se pudo leer)
  { ref: 'C. Sanders, Practical Packet Analysis: Using Wireshark to Solve Real-World Network Problems, 2.ª ed. San Francisco, CA: No Starch Press, 2011. ISBN 978-1593272722.',
    url: 'https://www.google.com/search?q=Sanders+Practical+Packet+Analysis+Using+Wireshark+2nd+edition+No+Starch+Press+9781593272722', buscar: true },
  { ref: 'Registro de Laboratorio Local, “Inspección de tráfico de red en vivo: máquina virtual VMware Fusion, Windows 11 (64-bit), adaptador virtual 192.168.54.130/24,” 2026.',
    url: null },
  { ref: 'Wireshark Foundation, “Wireshark User’s Guide for Version 4.x,” 2024.',
    url: 'https://www.google.com/search?q=Wireshark+User%27s+Guide+for+Version+4.x+Wireshark+Foundation', buscar: true },
];

const TODAS_REFS = [...REFERENCIAS, ...REFS_DIAPOS.map((r) => r.ref)];
const TODAS_URLS = [...URLS, ...REFS_DIAPOS.map((r) => r.url)];
const REF_ES_BUSQUEDA = [...URLS.map(() => false), ...REFS_DIAPOS.map((r) => Boolean(r.buscar))];

/** Presentaciones de apoyo (Google Drive) que se muestran como «Más información» en la teoría de cada sector.
    Sectores 1 y 3: según lo indicado por ti. Sector 2: se añade la de monitoreo porque coincide con su tema (semanas 7 y 8).
    Último sector: el PDF «analisis-wireshark-practico-v4» que enviaste. Falta el link del sector 2 con sus propias diapositivas. */
const DRIVE_MONITOREO = { titulo: 'Diapositivas: Análisis y Monitoreo de la Infraestructura de TI (PDF)', url: 'https://drive.google.com/file/d/1Eg6AjL2CSvLlWKCV5EhV7Q2vjte4905x/view?usp=sharing' };
const MAS_INFO = [   // cada sector tiene una LISTA de enlaces (el sector 2 tiene 2 presentaciones)
  [{ titulo: 'Diapositivas: Calidad Integral en Telecomunicaciones (PDF)', url: 'https://drive.google.com/file/d/1rzlQp9IfP41gZFWcBg6kA3pPW3dkTRt7/view?usp=sharing' }],
  [DRIVE_MONITOREO,
   { titulo: 'Diapositivas: Monitoreo de la infraestructura, parte 2', url: 'https://drive.google.com/file/d/1SuJ-gx3Mknrb4aA2AEwlsYJCP8YE1OvX/view?usp=drivesdk' }],
  [{ titulo: 'Diapositivas: Análisis de tráfico con Wireshark', url: 'https://drive.google.com/file/d/1rbWlfhiinRweCTO6yWCEte51s9vLBYuF/view?usp=sharing' }],
  [{ titulo: 'Diapositivas: Análisis práctico con Wireshark (PDF)', url: 'https://drive.google.com/file/d/1198gMe6p4HT8suTS6UAOEwcvUknxlAvQ/view?usp=sharing' }],
];
