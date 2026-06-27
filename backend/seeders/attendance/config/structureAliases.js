"use strict";

/** CSV / lookup keys → additional match terms for existing DB structure names */
module.exports = {
  ldab: [
    "ldab",
    "central",
    "centeral",
    "aalb",
    "aldab",
    "land development",
    "addis ababa land",
  ],
  central: ["ldab", "central", "centeral"],
  centeral: ["ldab", "central", "centeral"],
  "addis ketema": ["addis ketema", "addis ketema subcity"],
  akaki: ["akaki", "akaki kality"],
  arada: ["arada"],
  bole: ["bole"],
  gulele: ["gulele", "gullele"],
  kirkos: ["kirkos"],
  kolfe: ["kolfe", "kolfe keranio"],
  "lemi kura": ["lemi kura", "lemikura"],
  lideta: ["lideta"],
  yeka: ["yeka"],
};
