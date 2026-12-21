/* config-app.js — configuración general y de grados
   Proyecto personal y abierto: el banco trabaja por GRADOS (quinto a once),
   no usa cursos ni grupos, y la institución es opcional (vacía por defecto).
   Todo lo editable está aquí. */
window.SABER11_CONFIG = {
  institucion: "",
  institucionCorta: "",
  municipio: "",
  licenciaPorDefecto: "CC BY-NC-SA 4.0",
  institucionUnica: false,

  /* Prueba que se abre por defecto en editor, banco y simulacro */
  pruebaPorDefecto: "matematicas",

  /* Grados que atiende el banco: quinto a once.
     Cada situación declara el grado del estudiante que puede resolverla. */
  grados: [5, 6, 7, 8, 9, 10, 11],
  gradoPorDefecto: 11
};
