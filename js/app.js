const STORAGE_KEY = "registro_docente_curso_v2";

function fechaHoyISO() {
  const hoy = new Date();
  const anio = hoy.getFullYear();
  const mes = String(hoy.getMonth() + 1).padStart(2, "0");
  const dia = String(hoy.getDate()).padStart(2, "0");
  return `${anio}-${mes}-${dia}`;
}
function crearEstructuraCursoVacio(id, nombre) {
  return {
    id,
    nombre,
    alumnos: [],
    evaluaciones: [
      { id: "e1", titulo: "Práctica 1" },
      { id: "e2", titulo: "Evaluación 1" }
    ],
    notas: {},
    asistenciaPorFecha: {}
  };
}
function datosIniciales() {
  return {
    cursoActivoId: "c1",
    cursos: [
      {
        id: "c1",
        nombre: "3° Año A - Informática",
        alumnos: [],
        evaluaciones: [],
        notas: {},
        asistenciaPorFecha: {}
      }
    ]
  };
}
function cargarEstado() {
  try {
    const crudo = localStorage.getItem(STORAGE_KEY);
    if (!crudo) {
      const inicial = datosIniciales();
      guardarEstado(inicial);
      return inicial;
    }
    return JSON.parse(crudo);
  } catch (e) {
    return datosIniciales();
  }
}
function guardarEstado(estado) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(estado));
}
let estado = cargarEstado();

function obtenerCursoActivo() {
  const encontrado = estado.cursos.find((c) => c.id === estado.cursoActivoId);
  if (encontrado) return encontrado;
  if (estado.cursos.length > 0) {
    estado.cursoActivoId = estado.cursos[0].id;
    return estado.cursos[0];
  }
  const porDefecto = crearEstructuraCursoVacio("c_default", "Curso General");
  estado.cursos.push(porDefecto);
  estado.cursoActivoId = porDefecto.id;
  return porDefecto;
}

// MENÚ DESPLEGABLE DINÁMICO
const btnMenu = document.getElementById("btn-menu");
const menuPrincipal = document.getElementById("menu-principal");

if (btnMenu && menuPrincipal) {
  btnMenu.addEventListener("click", () => {
    const abierto = menuPrincipal.classList.toggle("abierto");
    btnMenu.setAttribute("aria-expanded", String(abierto));
  });
}

// --- PÁGINA 1: PANEL DOCENTE (index.html) ---
const metricaTotalAlumnos = document.getElementById("metrica-total-alumnos");
const metricaPresentes = document.getElementById("metrica-presentes");
const metricaAusentes = document.getElementById("metrica-ausentes");
const metricaPromedio = document.getElementById("metrica-promedio");

function calcularPromedioCurso(curso) {
  const valores = [];
  curso.alumnos.forEach((alumno) => {
    const notasAlumno = curso.notas[alumno.id] || {};
    curso.evaluaciones.forEach((ev) => {
      const n = notasAlumno[ev.id];
      if (typeof n === "number" && !Number.isNaN(n)) {
        valores.push(n);
      }
    });
  });
  if (valores.length === 0) return "0.00";
  const suma = valores.reduce((acc, val) => acc + val, 0);
  return (suma / valores.length).toFixed(2);
}

function actualizarPanel() {
  if (!metricaTotalAlumnos) return;
  const curso = obtenerCursoActivo();
  const hoy = fechaHoyISO();
  const registrosHoy = curso.asistenciaPorFecha[hoy] || {};
  let presentes = 0;
  let ausentes = 0;

  curso.alumnos.forEach((alumno) => {
    const reg = registrosHoy[alumno.id];
    if (reg && reg.estado === "Presente") presentes += 1;
    if (reg && reg.estado === "Ausente") ausentes += 1;
  });

  metricaTotalAlumnos.textContent = String(curso.alumnos.length);
  metricaPresentes.textContent = String(presentes);
  metricaAusentes.textContent = String(ausentes);
  metricaPromedio.textContent = calcularPromedioCurso(curso);
}

const formNuevoCurso = document.getElementById("form-nuevo-curso");
if (formNuevoCurso) {
  const inputNombreCurso = document.getElementById("nombre-curso");
  const errorNombreCurso = document.getElementById("error-nombre-curso");
  const mensajeCurso = document.getElementById("mensaje-curso");

 formNuevoCurso.addEventListener("submit", (evento) => {
    evento.preventDefault();
    if (mensajeCurso) mensajeCurso.textContent = "";
    const nombreCurso = inputNombreCurso.value.trim();

    if (nombreCurso.length < 2) {
      inputNombreCurso.classList.add("invalido");
      errorNombreCurso.textContent = "Ingresa el nombre del curso (mínimo 2 caracteres).";
      return;
    }

    inputNombreCurso.classList.remove("invalido");
    errorNombreCurso.textContent = "";

    const nuevoCursoId = "c_" + Date.now();
    const nuevoCurso = crearEstructuraCursoVacio(nuevoCursoId, nombreCurso);
    estado.cursos.push(nuevoCurso);
    estado.cursoActivoId = nuevoCursoId;
    guardarEstado(estado);

    inputNombreCurso.value = "";
    poblarSelectorCursos();
    actualizarPanel();
    if (mensajeCurso) {
      mensajeCurso.textContent = `Curso "${nombreCurso}" creado y seleccionado como activo.`;
    }
  });
}

const formNuevoAlumno = document.getElementById("form-nuevo-alumno");
if (formNuevoAlumno) {
  const inputNombre = document.getElementById("nombre-alumno");
  const errorNombre = document.getElementById("error-nombre-alumno");
  const mensajeAlumno = document.getElementById("mensaje-alumno");

  formNuevoAlumno.addEventListener("submit", (evento) => {
    evento.preventDefault();
    mensajeAlumno.textContent = "";
    const nombre = inputNombre.value.trim();

    if (nombre.length < 3) {
      inputNombre.classList.add("invalido");
      errorNombre.textContent = "Ingresa el nombre del estudiante (mínimo 3 caracteres).";
      return;
    }

    inputNombre.classList.remove("invalido");
    errorNombre.textContent = "";

    const curso = obtenerCursoActivo();
    const nuevoId = "a_" + Date.now();
    curso.alumnos.push({ id: nuevoId, nombre });
    curso.notas[nuevoId] = {};
    guardarEstado(estado);

    inputNombre.value = "";
    mensajeAlumno.textContent = `Estudiante "${nombre}" agregado a ${curso.nombre}.`;
    actualizarPanel();
  });
}

const btnRestaurarEjemplo = document.getElementById("btn-restaurar-ejemplo");
if (btnRestaurarEjemplo) {
  btnRestaurarEjemplo.addEventListener("click", () => {
    estado = datosIniciales();
    guardarEstado(estado);
    poblarSelectorCursos();
    actualizarPanel();
    const mensajeAlumno = document.getElementById("mensaje-alumno");
    if (mensajeAlumno) {
      mensajeAlumno.textContent = "Se restauraron los cursos y datos de ejemplo.";
    }
  });
}

// --- PÁGINA 2: ASISTENCIA (asistencia.html) ---
const cuerpoAsistencia = document.getElementById("cuerpo-asistencia");
const inputFechaAsistencia = document.getElementById("fecha-asistencia");


function actualizarContadoresAsistencia() {
  const contP = document.getElementById("cont-presentes");
  const contA = document.getElementById("cont-ausentes");
  const contT = document.getElementById("cont-tarde");
  const contJ = document.getElementById("cont-justificadas");
  if (!contP || !cuerpoAsistencia) return;

  let p = 0, a = 0, t = 0, j = 0;
  cuerpoAsistencia.querySelectorAll("select.sel-estado").forEach((sel) => {
    if (sel.value === "Presente") p += 1;
    else if (sel.value === "Ausente") a += 1;
    else if (sel.value === "Tarde") t += 1;
    else if (sel.value === "Justificada") j += 1;
  });

  contP.textContent = String(p);
  contA.textContent = String(a);
  contT.textContent = String(t);
  contJ.textContent = String(j);
}

function renderizarAsistencia() {
  if (!cuerpoAsistencia || !inputFechaAsistencia) return;
  if (!inputFechaAsistencia.value) {
    inputFechaAsistencia.value = fechaHoyISO();
  }

  const curso = obtenerCursoActivo();
  const fecha = inputFechaAsistencia.value;
  const registrosFecha = curso.asistenciaPorFecha[fecha] || {};
  cuerpoAsistencia.innerHTML = "";

  if (curso.alumnos.length === 0) {
    const filaVacia = document.createElement("tr");
    const celda = document.createElement("td");
    celda.colSpan = 3;
    celda.textContent = "Este curso aún no tiene estudiantes cargados. Agrégalos desde el Panel.";
    filaVacia.appendChild(celda);
    cuerpoAsistencia.appendChild(filaVacia);
    actualizarContadoresAsistencia();
    return;
  }

  curso.alumnos.forEach((alumno) => {
    const actual = registrosFecha[alumno.id] || { estado: "Presente", obs: "" };
    const fila = document.createElement("tr");
    fila.dataset.alumnoId = alumno.id;

    const tdNombre = document.createElement("td");
    tdNombre.textContent = alumno.nombre;

    const tdEstado = document.createElement("td");
    const select = document.createElement("select");
    select.className = "sel-estado";
    ["Presente", "Ausente", "Tarde", "Justificada"].forEach((opcion) => {
      const opt = document.createElement("option");
      opt.value = opcion;
      opt.textContent = opcion;
      if (actual.estado === opcion) opt.selected = true;
      select.appendChild(opt);
    });
    select.addEventListener("change", actualizarContadoresAsistencia);
    tdEstado.appendChild(select);

    const tdObs = document.createElement("td");
    const inputObs = document.createElement("input");
    inputObs.type = "text";
    inputObs.className = "input-obs";
    inputObs.placeholder = "Motivo o nota breve...";
    inputObs.value = actual.obs || "";
    tdObs.appendChild(inputObs);

    fila.appendChild(tdNombre);
    fila.appendChild(tdEstado);
    fila.appendChild(tdObs);
    cuerpoAsistencia.appendChild(fila);
  });

  actualizarContadoresAsistencia();
}

if (cuerpoAsistencia && inputFechaAsistencia) {
  inputFechaAsistencia.value = fechaHoyISO();
  inputFechaAsistencia.addEventListener("change", renderizarAsistencia);

  const btnTodosPresentes = document.getElementById("btn-todos-presentes");
  if (btnTodosPresentes) {
    btnTodosPresentes.addEventListener("click", () => {
      cuerpoAsistencia.querySelectorAll("select.sel-estado").forEach((sel) => {
        sel.value = "Presente";
      });
      actualizarContadoresAsistencia();
    });
  }

  const btnGuardarAsistencia = document.getElementById("btn-guardar-asistencia");
  const estadoAsistencia = document.getElementById("estado-asistencia");
  if (btnGuardarAsistencia) {
    btnGuardarAsistencia.addEventListener("click", () => {
      const curso = obtenerCursoActivo();
      const fecha = inputFechaAsistencia.value || fechaHoyISO();
      const nuevoRegistro = {};

      cuerpoAsistencia.querySelectorAll("tr[data-alumno-id]").forEach((fila) => {
        const alumnoId = fila.dataset.alumnoId;
        const estadoSel = fila.querySelector("select.sel-estado").value;
        const obsVal = fila.querySelector("input.input-obs").value.trim();
        nuevoRegistro[alumnoId] = { estado: estadoSel, obs: obsVal };
      });

      curso.asistenciaPorFecha[fecha] = nuevoRegistro;
      guardarEstado(estado);
      if (estadoAsistencia) {
        estadoAsistencia.textContent = `Asistencia de ${curso.nombre} guardada para ${fecha}.`;
      }
    });
  }
}

// --- PÁGINA 3: EVALUACIONES (evaluaciones.html) ---
const cabeceraNotas = document.getElementById("cabecera-notas");
const cuerpoNotas = document.getElementById("cuerpo-notas");



function calcularPromedioFila(fila) {
  const inputs = fila.querySelectorAll("input.input-nota");
  const notasValidas = [];
  inputs.forEach((inp) => {
    if (inp.value !== "") {
      const num = Number(inp.value);
      if (!Number.isNaN(num) && num >= 1 && num <= 10) {
        notasValidas.push(num);
      }
    }
  });

  const celdaProm = fila.querySelector(".celda-promedio");
  const celdaCond = fila.querySelector(".celda-condicion");

  if (notasValidas.length === 0) {
    celdaProm.textContent = "—";
    celdaCond.textContent = "Sin notas";
    celdaCond.className = "celda-condicion estado-pendiente";
    return;
  }

  const prom = notasValidas.reduce((acc, n) => acc + n, 0) / notasValidas.length;
  celdaProm.textContent = prom.toFixed(2);

  if (prom >= 6) {
    celdaCond.textContent = "Aprobado";
    celdaCond.className = "celda-condicion estado-aprobado";
  } else {
    celdaCond.textContent = "En recuperación";
    celdaCond.className = "celda-condicion estado-desaprobado";
  }
}
function renderizarEvaluaciones() {
  if (!cabeceraNotas || !cuerpoNotas) return;
  const curso = obtenerCursoActivo();

  const trHead = document.createElement("tr");
  const thAlumno = document.createElement("th");
  thAlumno.textContent = "Estudiante";
  trHead.appendChild(thAlumno);

  curso.evaluaciones.forEach((ev) => {
    const th = document.createElement("th");
    th.textContent = ev.titulo;
    trHead.appendChild(th);
  });

  const thProm = document.createElement("th");
  thProm.textContent = "Promedio";
  trHead.appendChild(thProm);

  const thCond = document.createElement("th");
  thCond.textContent = "Condición";
  trHead.appendChild(thCond);

  cabeceraNotas.innerHTML = "";
  cabeceraNotas.appendChild(trHead);

  cuerpoNotas.innerHTML = "";
  if (curso.alumnos.length === 0) {
    const filaVacia = document.createElement("tr");
    const celda = document.createElement("td");
    celda.colSpan = curso.evaluaciones.length + 3;
    celda.textContent = "Este curso aún no tiene estudiantes cargados. Agrégalos desde el Panel.";
    filaVacia.appendChild(celda);
    cuerpoNotas.appendChild(filaVacia);
    return;
  }

  curso.alumnos.forEach((alumno) => {
    const fila = document.createElement("tr");
    fila.dataset.alumnoId = alumno.id;

    const tdNombre = document.createElement("td");
    tdNombre.textContent = alumno.nombre;
    fila.appendChild(tdNombre);

    const notasAlumno = curso.notas[alumno.id] || {};

    curso.evaluaciones.forEach((ev) => {
      const td = document.createElement("td");
      const input = document.createElement("input");
      input.type = "number";
      input.min = "1";
      input.max = "10";
      input.step = "0.5";
      input.className = "input-nota";
      input.dataset.evId = ev.id;

      const valorGuardado = notasAlumno[ev.id];
      if (typeof valorGuardado === "number") {
        input.value = String(valorGuardado);
      }

      input.addEventListener("input", () => calcularPromedioFila(fila));
      td.appendChild(input);
      fila.appendChild(td);
    });

    const tdProm = document.createElement("td");
    tdProm.className = "celda-promedio";
    fila.appendChild(tdProm);

    const tdCond = document.createElement("td");
    tdCond.className = "celda-condicion";
    fila.appendChild(tdCond);

    cuerpoNotas.appendChild(fila);
    calcularPromedioFila(fila);
  });
}

if (cabeceraNotas && cuerpoNotas) {
  const formNuevaEval = document.getElementById("form-nueva-evaluacion");
  const estadoEvaluacion = document.getElementById("estado-evaluacion");
  if (formNuevaEval) {
    const inputTituloEval = document.getElementById("titulo-evaluacion");
    const errorEval = document.getElementById("error-evaluacion");

    formNuevaEval.addEventListener("submit", (evento) => {
      evento.preventDefault();
      if (estadoEvaluacion) estadoEvaluacion.textContent = "";

      const titulo = inputTituloEval.value.trim();
      if (titulo.length < 2) {
        inputTituloEval.classList.add("invalido");
        errorEval.textContent = "Escribe el nombre de la evaluación.";
        return;
      }

      inputTituloEval.classList.remove("invalido");
      errorEval.textContent = "";

      const curso = obtenerCursoActivo();
      curso.evaluaciones.push({ id: "e_" + Date.now(), titulo });
      guardarEstado(estado);
      inputTituloEval.value = "";
      renderizarEvaluaciones();
      if (estadoEvaluacion) {
        estadoEvaluacion.textContent = `Evaluación "${titulo}" agregada a ${curso.nombre}.`;
      }
    });
  }

  const btnGuardarNotas = document.getElementById("btn-guardar-notas");
  if (btnGuardarNotas) {
    btnGuardarNotas.addEventListener("click", () => {
      const curso = obtenerCursoActivo();
      cuerpoNotas.querySelectorAll("tr[data-alumno-id]").forEach((fila) => {
        const alumnoId = fila.dataset.alumnoId;
        if (!curso.notas[alumnoId]) curso.notas[alumnoId] = {};

        fila.querySelectorAll("input.input-nota").forEach((inp) => {
          const evId = inp.dataset.evId;
          if (inp.value === "") {
            delete curso.notas[alumnoId][evId];
          } else {
            let num = Number(inp.value);
            if (!Number.isNaN(num)) {
              if (num < 1) num = 1;
              if (num > 10) num = 10;
              inp.value = String(num);
              curso.notas[alumnoId][evId] = num;
            }
          }
        });

        calcularPromedioFila(fila);
      });

      guardarEstado(estado);
      if (estadoEvaluacion) {
        estadoEvaluacion.textContent = `Calificaciones de ${curso.nombre} guardadas correctamente.`;
      }
    });
  }
}

// SELECTOR GLOBAL DE CURSO ACTIVO
const selectorCurso = document.getElementById("selector-curso");

function poblarSelectorCursos() {
  if (!selectorCurso) return;
  const cursoActual = obtenerCursoActivo();
  selectorCurso.innerHTML = "";

  estado.cursos.forEach((curso) => {
    const opt = document.createElement("option");
    opt.value = curso.id;
    opt.textContent = curso.nombre;
    if (curso.id === cursoActual.id) opt.selected = true;
    selectorCurso.appendChild(opt);
  });
}

if (selectorCurso) {
  poblarSelectorCursos();
  selectorCurso.addEventListener("change", () => {
    estado.cursoActivoId = selectorCurso.value;
    guardarEstado(estado);
    actualizarPanel();
    renderizarAsistencia();
    renderizarEvaluaciones();
  });
}
actualizarPanel();
renderizarAsistencia();
renderizarEvaluaciones();