/**
 * Genera el archivo `Plantilla_Importacion_PamelaFashion.xlsx`
 * con todas las columnas que el sistema sabe importar, ejemplos y una
 * hoja de instrucciones.
 *
 * Uso:
 *   npx tsx scripts/generate-template.ts
 */

import * as XLSX from "xlsx";
import path from "node:path";

const OUTPUT = path.resolve(process.cwd(), "Plantilla_Importacion_PamelaFashion.xlsx");

const COLUMNS = [
  "ID Pedido",
  "Fecha",
  "Cliente",
  "Teléfono",
  "Email",
  "Provincia",
  "Municipio",
  "Dirección",
  "Canal",
  "Estado",
  "Producto",
  "Talla",
  "Color",
  "Cantidad",
  "Precio Unitario (RD$)",
  "Costo Unitario (RD$)",
  "Método de Entrega",
  "Método Pago",
  "Banco",
  "Referencia",
  "No. Guía",
  "Notas",
];

// 3 filas de ejemplo: orden con 1 producto, orden con 2 productos
const EXAMPLES = [
  {
    "ID Pedido": "001",
    Fecha: "2026-06-15",
    Cliente: "María Pérez",
    Teléfono: "809-555-0001",
    Email: "maria@ejemplo.com",
    Provincia: "Santo Domingo",
    Municipio: "Naco",
    Dirección: "Av. Ejemplo #123, Edif. Demo, Apto 4B",
    Canal: "Instagram",
    Estado: "Confirmada",
    Producto: "Vestido blanco",
    Talla: "M",
    Color: "Blanco",
    Cantidad: 1,
    "Precio Unitario (RD$)": 2500,
    "Costo Unitario (RD$)": 1200,
    "Método de Entrega": "Vimenpaq",
    "Método Pago": "Transferencia",
    Banco: "Popular",
    Referencia: "20260615001",
    "No. Guía": "VMP-123456",
    Notas: "Cliente pidió empaque de regalo",
  },
  {
    "ID Pedido": "002",
    Fecha: "2026-06-16",
    Cliente: "Ana López",
    Teléfono: "809-555-0002",
    Email: "",
    Provincia: "Santiago",
    Municipio: "Santiago",
    Dirección: "Calle Demo #45",
    Canal: "WhatsApp",
    Estado: "Entregada",
    Producto: "Vestido rojo con cola",
    Talla: "S",
    Color: "Rojo",
    Cantidad: 1,
    "Precio Unitario (RD$)": 2800,
    "Costo Unitario (RD$)": 1400,
    "Método de Entrega": "Caribe Tours",
    "Método Pago": "Transferencia",
    Banco: "BHD",
    Referencia: "20260616-A1",
    "No. Guía": "CT-7890",
    Notas: "",
  },
  {
    "ID Pedido": "002",
    Fecha: "2026-06-16",
    Cliente: "Ana López",
    Teléfono: "809-555-0002",
    Email: "",
    Provincia: "Santiago",
    Municipio: "Santiago",
    Dirección: "Calle Demo #45",
    Canal: "WhatsApp",
    Estado: "Entregada",
    Producto: "Diadema floral",
    Talla: "Único",
    Color: "Rojo",
    Cantidad: 2,
    "Precio Unitario (RD$)": 350,
    "Costo Unitario (RD$)": 120,
    "Método de Entrega": "Caribe Tours",
    "Método Pago": "Transferencia",
    Banco: "BHD",
    Referencia: "20260616-A1",
    "No. Guía": "CT-7890",
    Notas: "",
  },
];

const INSTRUCTIONS = [
  ["GUÍA DE LLENADO — Plantilla de Importación Pamela Fashion"],
  [],
  ["LOS DATOS VAN EN LA HOJA \"Ventas\". UNA FILA = UN PRODUCTO VENDIDO."],
  [],
  ["Columnas y valores aceptados:"],
  [],
  ["ID Pedido", "REQUERIDO. Identificador del pedido. Si una venta tiene varios productos, repite el mismo ID Pedido en cada fila."],
  ["Fecha", "REQUERIDO. Formato: YYYY-MM-DD (ej. 2026-06-15). Es la fecha de la venta."],
  ["Cliente", "REQUERIDO. Nombre completo del cliente."],
  ["Teléfono", "Recomendado. Formato libre (ej. 809-555-0001). Si no lo tienes, déjalo VACÍO (no pongas 'XXX-XXXX')."],
  ["Email", "Opcional. Si lo dejas vacío, queda nulo en el sistema."],
  ["Provincia", "Recomendado. Ej. Santo Domingo, Santiago, La Vega…"],
  ["Municipio", "Opcional. Ciudad o sector específico."],
  ["Dirección", "Opcional. Calle, número, referencia. Si está vacía, se usa Provincia/Municipio."],
  ["Canal", "Valores: Web, Instagram, Facebook, WhatsApp, Otro. Default: Otro."],
  ["Estado", "Valores: Pendiente, Confirmada, Entregada, Cancelada. Default: Confirmada."],
  ["Producto", "REQUERIDO. Nombre del producto. Si dos filas tienen el mismo nombre, se trata como el mismo producto."],
  ["Talla", "Opcional. Ej. S, M, L, XL, 2 años, 6 años, Único. Default: 'Único'."],
  ["Color", "Opcional. Default: 'N/A'."],
  ["Cantidad", "REQUERIDO. Número entero >= 1. Default: 1."],
  ["Precio Unitario (RD$)", "REQUERIDO. Precio por unidad, sin signos (ej. 2500)."],
  ["Costo Unitario (RD$)", "Opcional pero MUY recomendado. Costo del producto. Si lo dejas vacío, se asume 0 (el margen en contabilidad será irreal)."],
  ["Método de Entrega", "Opcional. Aparece en la factura. Ej. Vimenpaq, Caribe Tours, Entrega personal."],
  ["Método Pago", "Opcional. Ej. Transferencia, Efectivo, Tarjeta. Va a las notas."],
  ["Banco", "Opcional. Solo si Método Pago = Transferencia. Va a las notas."],
  ["Referencia", "Opcional. Voucher/referencia de la transferencia. Va a las notas."],
  ["No. Guía", "Opcional. Tracking del envío. Va a las notas."],
  ["Notas", "Opcional. Observaciones adicionales. Se concatenan al final."],
  [],
  ["EJEMPLOS:"],
  [],
  ["1) Cliente compra UN producto → UNA fila."],
  ["2) Cliente compra DOS productos → DOS filas, mismo 'ID Pedido', mismo 'Cliente', distinto 'Producto'."],
  [],
  ["DUPLICADOS:"],
  ["- Si un producto aparece varias veces en distintos pedidos, se reusa (no se crea uno nuevo cada vez)."],
  ["- Si un cliente aparece varias veces con el mismo nombre + teléfono, se reusa."],
  [],
  ["LO QUE SE GENERA AL IMPORTAR:"],
  ["- Una Orden por cada 'ID Pedido' único"],
  ["- Una Factura PDF por cada Orden"],
  ["- Un Cliente por cada combinación nombre + teléfono única"],
  ["- Un Producto por cada nombre único (con su talla/color como variante)"],
];

function main() {
  const wb = XLSX.utils.book_new();

  // Hoja 1: Ventas (con headers + ejemplos)
  const ventasSheet = XLSX.utils.json_to_sheet(EXAMPLES, { header: COLUMNS });

  // Anchos de columna
  ventasSheet["!cols"] = [
    { wch: 10 }, // ID Pedido
    { wch: 12 }, // Fecha
    { wch: 22 }, // Cliente
    { wch: 16 }, // Teléfono
    { wch: 20 }, // Email
    { wch: 16 }, // Provincia
    { wch: 14 }, // Municipio
    { wch: 30 }, // Dirección
    { wch: 12 }, // Canal
    { wch: 12 }, // Estado
    { wch: 26 }, // Producto
    { wch: 10 }, // Talla
    { wch: 12 }, // Color
    { wch: 10 }, // Cantidad
    { wch: 18 }, // Precio
    { wch: 18 }, // Costo
    { wch: 18 }, // Método Entrega
    { wch: 14 }, // Método Pago
    { wch: 14 }, // Banco
    { wch: 14 }, // Referencia
    { wch: 14 }, // No. Guía
    { wch: 30 }, // Notas
  ];

  XLSX.utils.book_append_sheet(wb, ventasSheet, "Ventas");

  // Hoja 2: Instrucciones
  const instructionsSheet = XLSX.utils.aoa_to_sheet(INSTRUCTIONS);
  instructionsSheet["!cols"] = [{ wch: 24 }, { wch: 100 }];
  XLSX.utils.book_append_sheet(wb, instructionsSheet, "Instrucciones");

  XLSX.writeFile(wb, OUTPUT);

  console.log(`✅ Plantilla generada: ${OUTPUT}`);
  console.log(`   ${COLUMNS.length} columnas, ${EXAMPLES.length} filas de ejemplo, 2 hojas`);
}

main();
