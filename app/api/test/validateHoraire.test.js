import test from "node:test";
import assert from "node:assert/strict";
import { validateHoraire } from "../src/utils/validateHoraire.js";

test("accepts a valid medication reminder", () => {
  assert.deepEqual(validateHoraire({ horaireTitle: "Paracétamol", heures: "08:30" }), {
    data: { horaireTitle: "Paracétamol", heures: "08:30" },
  });
});

test("trims medication name and time", () => {
  assert.deepEqual(validateHoraire({ horaireTitle: "  Vitamine C  ", heures: " 19:05 " }), {
    data: { horaireTitle: "Vitamine C", heures: "19:05" },
  });
});

test("rejects missing or too-short medication names", () => {
  assert.ok(validateHoraire({ horaireTitle: " ", heures: "08:30" }).error);
  assert.ok(validateHoraire({ horaireTitle: "A", heures: "08:30" }).error);
});

test("rejects invalid time formats and out-of-range values", () => {
  for (const heures of ["8:30", "24:00", "12:60", "abc", ""]) {
    assert.ok(validateHoraire({ horaireTitle: "Traitement", heures }).error);
  }
});

test("rejects medication names longer than 120 characters", () => {
  assert.ok(validateHoraire({ horaireTitle: "x".repeat(121), heures: "08:30" }).error);
});
