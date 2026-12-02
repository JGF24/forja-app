// Prueba la «cuenta» de los recordatorios (src/lib/recordatorios-plan.ts): qué
// avisos hay que crear y cuáles cancelar según las reservas. No necesita móvil.
//
// Uso:  node --test herramientas/probar-recordatorios.mjs

import assert from "node:assert/strict";
import { test } from "node:test";
import { identificadorDe, planificar } from "../src/lib/recordatorios-plan.ts";

const AHORA = Date.parse("2026-12-02T10:00:00Z");
const HORA = 3_600_000;
const reserva = (id, dentroDeHoras, clase = "Yoga Flow") => ({ id, clase, empieza: new Date(AHORA + dentroDeHoras * HORA).toISOString() });
const programado = (id, dentroDeHoras) => ({ identificador: identificadorDe(id), cuando: AHORA + dentroDeHoras * HORA });

test("una reserva nueva crea un aviso una hora antes", () => {
  const { crear, cancelar } = planificar([reserva(7, 5)], [], AHORA);
  assert.equal(cancelar.length, 0);
  assert.deepEqual(crear.map((a) => [a.identificador, a.cuando, a.clase]), [["clase-7", AHORA + 4 * HORA, "Yoga Flow"]]);
});

test("si el aviso ya está puesto, no se toca", () => {
  assert.deepEqual(planificar([reserva(7, 5)], [programado(7, 4)], AHORA), { crear: [], cancelar: [] });
});

test("al cancelar la reserva, se quita su aviso", () => {
  assert.deepEqual(planificar([], [programado(7, 4)], AHORA), { crear: [], cancelar: ["clase-7"] });
});

test("si la clase empieza en menos de una hora, no se pone aviso", () => {
  assert.deepEqual(planificar([reserva(7, 0.5)], [], AHORA).crear, []);
});

test("justo a una hora tampoco: el aviso saltaría ahora mismo", () => {
  assert.deepEqual(planificar([reserva(7, 1)], [], AHORA).crear, []);
});

test("si la clase cambia de hora, se quita el aviso viejo y se pone uno nuevo", () => {
  const { crear, cancelar } = planificar([reserva(7, 8)], [programado(7, 4)], AHORA);
  assert.deepEqual(cancelar, ["clase-7"]);
  assert.equal(crear[0].cuando, AHORA + 7 * HORA);
});

test("los avisos que no son de clases no se tocan", () => {
  const { cancelar } = planificar([], [{ identificador: "otra-cosa", cuando: AHORA + HORA }], AHORA);
  assert.deepEqual(cancelar, []);
});

test("varias reservas: solo se crea lo que falta y se quita lo que sobra", () => {
  const { crear, cancelar } = planificar([reserva(1, 3), reserva(2, 30), reserva(3, 50)], [programado(1, 2), programado(9, 20)], AHORA);
  assert.deepEqual(crear.map((a) => a.sesion), [2, 3]);
  assert.deepEqual(cancelar, ["clase-9"]);
});

test("un aviso duplicado se quita", () => {
  const { crear, cancelar } = planificar([reserva(7, 5)], [programado(7, 4), programado(7, 4)], AHORA);
  assert.deepEqual([crear.length, cancelar], [0, ["clase-7"]]);
});

test("un aviso sin fecha apuntada se vuelve a crear", () => {
  const { crear, cancelar } = planificar([reserva(7, 5)], [{ identificador: "clase-7", cuando: null }], AHORA);
  assert.deepEqual([crear.length, cancelar], [1, ["clase-7"]]);
});
