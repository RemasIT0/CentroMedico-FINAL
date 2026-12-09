/* Comprobante del turno en PDF (jsPDF) */
import { jsPDF } from 'jspdf';
import logo from '../assets/logo-pdf.png?inline'; // logo en base64 (360 x 349 px)
import { CENTRO } from '../datos/sitio';
import { fechaCorta, fechaLarga } from './fechas';
import { nombreCompleto } from './turnos';
import type { MedicoWeb, Paciente } from '../api/turnos';

// Un color RGB: [rojo, verde, azul]
type Color = [number, number, number];

const AZUL: Color = [0, 149, 218]; // color del logo CMP
const GRIS: Color = [90, 98, 110];
const OSCURO: Color = [33, 37, 41];

export type DatosDelComprobante = { paciente: Paciente; dni: string; especialidad: string; medico: MedicoWeb; fecha: string; hora: string };

export function descargarComprobante({ paciente, dni, especialidad, medico, fecha, hora }: DatosDelComprobante) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const ancho = doc.internal.pageSize.getWidth();
  const alto = doc.internal.pageSize.getHeight();
  const margen = 20;
  const contacto = `Tel.: ${CENTRO.telefono}  ·  ${CENTRO.email}`;

  // Escribe un texto con su estilo en una sola línea
  type Estilo = { tamaño?: number; negrita?: boolean; color?: Color; centrado?: boolean };
  const texto = (contenido: string, x: number, y: number, { tamaño = 10, negrita = false, color = GRIS, centrado = false }: Estilo = {}) => {
    doc.setFont('helvetica', negrita ? 'bold' : 'normal');
    doc.setFontSize(tamaño);
    doc.setTextColor(...color);
    doc.text(contenido, x, y, centrado ? { align: 'center' } : undefined);
  };

  // ---- Encabezado: logo + nombre del centro ----
  const logoAncho = 26;
  const logoAlto = (logoAncho * 349) / 360;
  doc.addImage(logo, 'PNG', margen, 14, logoAncho, logoAlto);
  const x = margen + logoAncho + 6;
  texto(CENTRO.nombre, x, 25, { tamaño: 18, negrita: true, color: AZUL });
  texto(CENTRO.direccion, x, 31.5);
  texto(contacto, x, 36.5);

  const yLinea = Math.max(14 + logoAlto, 40) + 5;
  doc.setDrawColor(...AZUL);
  doc.setLineWidth(0.8);
  doc.line(margen, yLinea, ancho - margen, yLinea);

  // ---- Título ----
  const yTitulo = yLinea + 16;
  texto('COMPROBANTE DE TURNO', ancho / 2, yTitulo, { tamaño: 20, negrita: true, color: OSCURO, centrado: true });
  const hoy = new Date().toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric' });
  texto(`Emitido el ${hoy}`, ancho / 2, yTitulo + 7, { tamaño: 9, centrado: true });

  // ---- Datos del turno ----
  const filas = [
    ['Paciente', `${nombreCompleto(paciente)} (DNI ${dni})`],
    ['Especialidad', especialidad],
    ['Profesional', medico.nombre],
    ['Fecha', `${fechaCorta(fecha)} (${fechaLarga(fecha)})`],
    ['Hora', `${hora} hs`],
    ['Lugar', `${CENTRO.nombre} - ${CENTRO.direccion}`],
  ];
  const altoFila = 11;
  const yCaja = yTitulo + 17;
  const anchoCaja = ancho - margen * 2;
  doc.setFillColor(244, 249, 253);
  doc.setDrawColor(205, 226, 240);
  doc.setLineWidth(0.3);
  doc.roundedRect(margen, yCaja, anchoCaja, filas.length * altoFila + 6, 3, 3, 'FD');

  const xValor = margen + 50;
  filas.forEach(([etiqueta, valor], i) => {
    const yFila = yCaja + 3 + i * altoFila;
    if (i > 0) {
      doc.setDrawColor(220, 232, 242);
      doc.line(margen + 6, yFila, ancho - margen - 6, yFila);
    }
    texto(etiqueta.toUpperCase(), margen + 6, yFila + 7.5);
    // Si el valor es muy largo, se recorta al ancho disponible
    doc.setFontSize(12);
    const recortado = doc.splitTextToSize(String(valor), ancho - margen - 6 - xValor)[0];
    texto(recortado, xValor, yFila + 7.5, { tamaño: 12, negrita: true, color: OSCURO });
  });

  // ---- Aviso ----
  const yAviso = yCaja + filas.length * altoFila + 16;
  doc.setFillColor(230, 244, 252);
  doc.rect(margen, yAviso, anchoCaja, 14, 'F');
  doc.setFillColor(...AZUL);
  doc.rect(margen, yAviso, 1.5, 14, 'F');
  texto('Por favor asistir 10 minutos antes del turno con su DNI.', margen + 7, yAviso + 8.8, { tamaño: 11, color: OSCURO });

  // ---- Pie de página ----
  doc.setDrawColor(...AZUL);
  doc.setLineWidth(0.4);
  doc.line(margen, alto - 30, ancho - margen, alto - 30);
  texto(CENTRO.nombre, ancho / 2, alto - 23, { negrita: true, color: AZUL, centrado: true });
  texto(`${CENTRO.direccion}  ·  ${contacto}`, ancho / 2, alto - 17.5, { tamaño: 9, centrado: true });
  texto('Horario de atención: Lunes a Viernes de 16:00 a 20:30', ancho / 2, alto - 12.5, { tamaño: 9, centrado: true });

  doc.save(`Turno_${dni}.pdf`);
}
