// Cinemática inversa de las patas de la araña: matemática pura, sin Three ni pantalla (se prueba en Node).
// Cada pata del GLB es una cadena de tres giros: coxa (eje Y, abre la pata hacia delante o atrás), fémur
// (eje Z, la levanta) y rodilla (eje Z, la dobla). La coxa se resuelve con un atan2 y el par fémur–rodilla
// con la ley de los cosenos (IK analítico de dos huesos, rodilla hacia arriba como en una araña).

const TAU = Math.PI * 2;
const limitar = (v, a, b) => Math.min(b, Math.max(a, v));
/** Ángulo equivalente en (−π, π]. */
export const envolver = a => a - TAU * Math.floor((a + Math.PI) / TAU);

/**
 * IK de dos huesos en el plano de la pata. El origen es la articulación del fémur; x sale hacia fuera y
 * y sube. Devuelve el giro del fémur (desde +x hacia +y) y el de la rodilla relativo al fémur (negativo:
 * la tibia baja), con la rodilla por encima de la recta cadera–pie.
 * @param {number} l1 largo del fémur
 * @param {number} l2 largo de la tibia hasta el centro del pie
 * @param {number} dx distancia horizontal al pie
 * @param {number} dy altura del pie (negativa si está por debajo)
 */
export function dosHuesos(l1, l2, dx, dy) {
  const distancia = Math.hypot(dx, dy);
  const minimo = Math.abs(l1 - l2) + 1e-4, maximo = l1 + l2 - 1e-4;
  const d = limitar(distancia, minimo, maximo);
  const base = Math.atan2(dy, dx);
  const a = Math.acos(limitar((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1));
  const b = Math.acos(limitar((l1 * l1 + l2 * l2 - d * d) / (2 * l1 * l2), -1, 1));
  return { femur: base + a, rodilla: -(Math.PI - b), alcanza: distancia >= minimo && distancia <= maximo };
}

/** Cinemática directa del par fémur–rodilla: centro del pie en el plano de la pata. */
export function puntaDosHuesos(l1, l2, femur, rodilla) {
  return [l1 * Math.cos(femur) + l2 * Math.cos(femur + rodilla), l1 * Math.sin(femur) + l2 * Math.sin(femur + rodilla)];
}

/**
 * IK completo de una pata en el marco del cuerpo (x a la derecha, y arriba, z atrás; la cabeza mira a −Z).
 * @param {{ cadera: number[], giroReposo: number, desvio: number, l1: number, l2: number, holgura?: number }} pata
 *   cadera: posición de la coxa; giroReposo: su giro Y en reposo; desvio: distancia coxa→fémur a lo largo de la pata;
 *   holgura: cuánto puede abrirse la coxa respecto al reposo (radianes).
 * @param {number[]} objetivo centro del pie en el marco del cuerpo
 * @returns {{ coxa: number, femur: number, rodilla: number, alcanza: boolean }}
 */
export function resolverPata(pata, objetivo) {
  const dx = objetivo[0] - pata.cadera[0], dy = objetivo[1] - pata.cadera[1], dz = objetivo[2] - pata.cadera[2];
  // Un giro θ sobre Y lleva +X a (cos θ, 0, −sin θ).
  const holgura = pata.holgura ?? 1.2;
  const libre = envolver(Math.atan2(-dz, dx) - pata.giroReposo);
  const coxa = pata.giroReposo + limitar(libre, -holgura, holgura);
  // Distancia en el plano de la pata ya girada (si la coxa topa, se proyecta sobre su plano).
  const radial = dx * Math.cos(coxa) - dz * Math.sin(coxa) - pata.desvio;
  const { femur, rodilla, alcanza } = dosHuesos(pata.l1, pata.l2, radial, dy);
  return { coxa, femur, rodilla, alcanza: alcanza && Math.abs(libre) <= holgura };
}

/** Centro del pie en el marco del cuerpo para unos giros dados (cinemática directa, para pruebas y depuración). */
export function puntaPata(pata, { coxa, femur, rodilla }) {
  const [r, y] = puntaDosHuesos(pata.l1, pata.l2, femur, rodilla);
  const radial = pata.desvio + r;
  return [pata.cadera[0] + radial * Math.cos(coxa), pata.cadera[1] + y, pata.cadera[2] - radial * Math.sin(coxa)];
}
