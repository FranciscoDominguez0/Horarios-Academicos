"use client";

import React, { useEffect, useState } from "react";
import PantallaDashboard from "../components/PantallaDashboard";
import PantallaDatosEntrada, { AsignacionDetalle, DocenteDetalle, ItemSimple } from "../components/PantallaDatosEntrada";
import PantallaHorario, { ModoEjecucion } from "../components/PantallaHorario";
import PantallaComparativa from "../components/PantallaComparativa";
import ModalGenerarEscenario from "../components/ModalGenerarEscenario";
import ModalLimpiarResultados from "../components/ModalLimpiarResultados";
import { SesionCalendario } from "../components/CalendarioSemanal";
import { MetricasComparativa } from "../components/ComparativaAlgoritmos";
import {
  IconoDashboard,
  IconoDatosEntrada,
  IconoEjecucion,
  IconoCalendario,
  IconoComparativa,
  IconoSol,
  IconoLuna,
  IconoCheck,
  IconoAlerta,
} from "../components/Iconos";

type PantallaActiva = "dashboard" | "entrada" | "horario" | "comparativa";

export default function PaginaPrincipal() {
  const [pantallaActiva, setPantallaActiva] = useState<PantallaActiva>("dashboard");

  // Estado del período y datos de entrada
  const [periodo, setPeriodo] = useState<{ id: number; name: string; status: string } | null>(null);
  const [asignaciones, setAsignaciones] = useState<AsignacionDetalle[]>([]);
  const [docentes, setDocentes] = useState<DocenteDetalle[]>([]);
  const [materias, setMaterias] = useState<ItemSimple[]>([]);
  const [grupos, setGrupos] = useState<ItemSimple[]>([]);

  // Estado de las ejecuciones
  const [cargando, setCargando] = useState<boolean>(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => {
      setToast(null);
    }, 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  const [idGreedy, setIdGreedy] = useState<string | null>(null);
  const [idBacktracking, setIdBacktracking] = useState<string | null>(null);

  const [infoGreedy, setInfoGreedy] = useState<any | null>(null);
  const [infoBacktracking, setInfoBacktracking] = useState<any | null>(null);

  const [sesionesGreedy, setSesionesGreedy] = useState<SesionCalendario[]>([]);
  const [sesionesBacktracking, setSesionesBacktracking] = useState<SesionCalendario[]>([]);

  const [datosComparativa, setDatosComparativa] = useState<MetricasComparativa | null>(null);
  const [ultimoResumenEjecutado, setUltimoResumenEjecutado] = useState<any | null>(null);

  // Modales de confirmación
  const [modalGenerarAbierto, setModalGenerarAbierto] = useState<boolean>(false);
  const [modalLimpiarAbierto, setModalLimpiarAbierto] = useState<boolean>(false);
  const [montado, setMontado] = useState<boolean>(false);
  const [temaOscuro, setTemaOscuro] = useState<boolean>(true);

  useEffect(() => {
    setMontado(true);
    // Modo oscuro activado por defecto para presentación nocturna
    const guardado = typeof window !== "undefined" ? localStorage.getItem("academic-scheduler-theme") : null;
    if (guardado === "light") {
      setTemaOscuro(false);
      document.documentElement.classList.remove("dark");
    } else {
      setTemaOscuro(true);
      document.documentElement.classList.add("dark");
    }
  }, []);

  function alternarTema() {
    const nuevo = !temaOscuro;
    setTemaOscuro(nuevo);
    if (nuevo) {
      document.documentElement.classList.add("dark");
      localStorage.setItem("academic-scheduler-theme", "dark");
    } else {
      document.documentElement.classList.remove("dark");
      localStorage.setItem("academic-scheduler-theme", "light");
    }
  }

  // Cargar datos al iniciar
  useEffect(() => {
    async function inicializarDatos() {
      try {
        // 1. Cargar período activo
        const respPeriodos = await fetch("/api/periods");
        if (respPeriodos.ok) {
          const listaPeriodos = await respPeriodos.json();
          if (Array.isArray(listaPeriodos) && listaPeriodos.length > 0) {
            const activo = listaPeriodos.find((p) => p.status === "ACTIVE") ?? listaPeriodos[0];
            setPeriodo(activo);

            // 2. Cargar asignaciones del período
            const respAsig = await fetch(`/api/assignments?periodId=${activo.id}`);
            if (respAsig.ok) {
              const listaAsig = await respAsig.json();
              setAsignaciones(listaAsig);
            }

            // 2.1 Cargar ejecuciones previas del período para mostrar resultados de inmediato
            try {
              const respRuns = await fetch(`/api/scheduling/periods/${activo.id}/runs`);
              if (respRuns.ok) {
                const listaRuns = await respRuns.json();
                const ultGreedy = listaRuns.find((r: any) => r.algoritmo === "GREEDY");
                const ultBacktrack = listaRuns.find((r: any) => r.algoritmo === "BACKTRACKING");

                if (ultGreedy) {
                  setIdGreedy(ultGreedy.id);
                  setInfoGreedy(ultGreedy);
                  const sResp = await fetch(`/api/scheduling/runs/${ultGreedy.id}/sessions`);
                  if (sResp.ok) setSesionesGreedy(await sResp.json());
                }
                if (ultBacktrack) {
                  setIdBacktracking(ultBacktrack.id);
                  setInfoBacktracking(ultBacktrack);
                  const sResp = await fetch(`/api/scheduling/runs/${ultBacktrack.id}/sessions`);
                  if (sResp.ok) setSesionesBacktracking(await sResp.json());
                }

                if (ultGreedy && ultBacktrack) {
                  const compResp = await fetch(`/api/analytics/compare?runA=${ultGreedy.id}&runB=${ultBacktrack.id}`);
                  if (compResp.ok) {
                    setDatosComparativa(await compResp.json());
                  }
                }
              }
            } catch (errRuns) {
              console.warn("No se pudieron pre-cargar ejecuciones previas:", errRuns);
            }
          }
        }

        // 3. Cargar docentes con su disponibilidad
        const respDocentes = await fetch("/api/teachers");
        if (respDocentes.ok) {
          const listaDocentes = await respDocentes.json();
          const docentesConDisp = await Promise.all(
            listaDocentes.map(async (doc: any) => {
              const respDisp = await fetch(`/api/teachers/${doc.id}/availability`);
              const disp = respDisp.ok ? await respDisp.json() : [];
              return { ...doc, teacher_availability: disp };
            })
          );
          setDocentes(docentesConDisp);
        }

        // 4. Cargar materias y grupos para el formulario de asignación
        const [respMat, respGrp] = await Promise.all([
          fetch("/api/subjects"),
          fetch("/api/groups"),
        ]);
        if (respMat.ok) setMaterias(await respMat.json());
        if (respGrp.ok) setGrupos(await respGrp.json());
      } catch (err: any) {
        console.error("Error al inicializar datos:", err);
      }
    }

    inicializarDatos();
  }, []);

  async function recargarAsignaciones() {
    if (!periodo) return;
    try {
      const respAsig = await fetch(`/api/assignments?periodId=${periodo.id}`);
      if (respAsig.ok) {
        setAsignaciones(await respAsig.json());
      }
      const respDocentes = await fetch("/api/teachers");
      if (respDocentes.ok) {
        const listaDocentes = await respDocentes.json();
        const docentesConDisp = await Promise.all(
          listaDocentes.map(async (doc: any) => {
            const respDisp = await fetch(`/api/teachers/${doc.id}/availability`);
            const disp = respDisp.ok ? await respDisp.json() : [];
            return { ...doc, teacher_availability: disp };
          })
        );
        setDocentes(docentesConDisp);
      }
      const respMat = await fetch("/api/subjects");
      if (respMat.ok) setMaterias(await respMat.json());
    } catch (e) {
      console.error("Error recargando datos del período:", e);
    }
  }

  // Total de sesiones requeridas
  const totalSesionesRequeridas = asignaciones.reduce((acc, asig) => {
    const sesPorAsig = asig.session_requirements.reduce((sub, r) => sub + r.quantity, 0);
    return acc + sesPorAsig;
  }, 0);

  // Función para ejecutar algoritmos
  async function manejarEjecucion(
    modo: ModoEjecucion,
    config: {
      pasoCuadriculaMinutos: number;
      jornadaInicioMinuto: number;
      jornadaFinMinuto: number;
    }
  ) {
    if (!periodo) {
      setToast("No hay un período académico disponible.");
      return;
    }

    setCargando(true);
    setToast(
      modo === "GREEDY"
        ? "Ejecutando Greedy..."
        : modo === "BACKTRACKING"
        ? "Ejecutando Backtracking..."
        : "Ejecutando ambos algoritmos..."
    );

    try {
      let nuevoIdGreedy = idGreedy;
      let nuevoIdBacktracking = idBacktracking;

      if (modo === "GREEDY" || modo === "AMBOS") {
        const resp = await fetch("/api/scheduling/greedy", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ periodoId: periodo.id, ...config }),
        });

        if (!resp.ok) throw new Error("Error en ejecución de Algoritmos voraces (Greedy)");
        const datos = await resp.json();
        nuevoIdGreedy = datos.ejecucionId;
        setIdGreedy(datos.ejecucionId);

        const [detResp, sesResp] = await Promise.all([
          fetch(`/api/scheduling/runs/${datos.ejecucionId}`),
          fetch(`/api/scheduling/runs/${datos.ejecucionId}/sessions`),
        ]);
        if (detResp.ok) {
          const det = await detResp.json();
          setInfoGreedy(det);
          setUltimoResumenEjecutado(det);
        }
        if (sesResp.ok) {
          setSesionesGreedy(await sesResp.json());
        }
      }

      if (modo === "BACKTRACKING" || modo === "AMBOS") {
        const resp = await fetch("/api/scheduling/backtracking", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ periodoId: periodo.id, ...config }),
        });

        if (!resp.ok) throw new Error("Error en ejecución de Algoritmo de Retroceso (Backtracking)");
        const datos = await resp.json();
        nuevoIdBacktracking = datos.ejecucionId;
        setIdBacktracking(datos.ejecucionId);

        const [detResp, sesResp] = await Promise.all([
          fetch(`/api/scheduling/runs/${datos.ejecucionId}`),
          fetch(`/api/scheduling/runs/${datos.ejecucionId}/sessions`),
        ]);
        if (detResp.ok) {
          const det = await detResp.json();
          setInfoBacktracking(det);
          setUltimoResumenEjecutado(det);
        }
        if (sesResp.ok) {
          setSesionesBacktracking(await sesResp.json());
        }
      }

      if (nuevoIdGreedy && nuevoIdBacktracking) {
        const compResp = await fetch(
          `/api/analytics/compare?runA=${nuevoIdGreedy}&runB=${nuevoIdBacktracking}`
        );
        if (compResp.ok) {
          setDatosComparativa(await compResp.json());
        }
      }

      setToast("Planificación finalizada con éxito.");
    } catch (err: any) {
      setToast(`Error: ${err.message}`);
    } finally {
      setCargando(false);
    }
  }

  const [limpiandoResultados, setLimpiandoResultados] = useState(false);
  const [generandoEscenario, setGenerandoEscenario] = useState(false);
  const [escenarioInfo, setEscenarioInfo] = useState<{ nombre: string; descripcion: string } | null>(null);

  async function confirmarGenerarEscenario() {
    if (!periodo) return;

    setGenerandoEscenario(true);
    setToast("Generando escenario con IA...");
    try {
      const resp = await fetch("/api/scenarios/generate-random", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ periodoId: periodo.id }),
      });

      if (!resp.ok) {
        const errorData = await resp.json().catch(() => ({}));
        throw new Error(errorData.mensaje || "No se pudo generar el nuevo escenario con IA.");
      }

      const datos = await resp.json();

      // Guardar información del escenario activo
      setEscenarioInfo({
        nombre: datos.tema || "Escenario Académico",
        descripcion: datos.descripcion || "Disponibilidad de docentes configurada por la IA.",
      });

      // Limpiar estados de ejecuciones previas para que el horario quede limpio
      setIdGreedy(null);
      setIdBacktracking(null);
      setInfoGreedy(null);
      setInfoBacktracking(null);
      setSesionesGreedy([]);
      setSesionesBacktracking([]);
      setDatosComparativa(null);
      setUltimoResumenEjecutado(null);

      // Recargar catálogo de materias, docentes y asignaciones
      await recargarAsignaciones();

      setModalGenerarAbierto(false);
      setToast(datos.mensaje || "Escenario generado con éxito (15 materias).");
    } catch (err: any) {
      setToast(`Error: ${err.message}`);
    } finally {
      setGenerandoEscenario(false);
    }
  }

  async function confirmarLimpiarResultados() {
    if (!periodo) return;

    setLimpiandoResultados(true);
    try {
      const resp = await fetch(`/api/scheduling/periods/${periodo.id}/runs`, {
        method: "DELETE",
      });
      if (!resp.ok) {
        throw new Error("No se pudieron eliminar los resultados de planificación.");
      }

      setIdGreedy(null);
      setIdBacktracking(null);
      setInfoGreedy(null);
      setInfoBacktracking(null);
      setSesionesGreedy([]);
      setSesionesBacktracking([]);
      setDatosComparativa(null);
      setUltimoResumenEjecutado(null);
      setModalLimpiarAbierto(false);
      setToast("Resultados limpiados con éxito.");
    } catch (err: any) {
      setToast(`Error: ${err.message}`);
    } finally {
      setLimpiandoResultados(false);
    }
  }

  const opcionesPrincipales = [
    {
      id: "dashboard",
      nombre: "Panel General",
      descripcion: "Resumen ejecutivo de asignaciones, estado de los algoritmos y métricas de resolución.",
      icono: IconoDashboard,
    },
    {
      id: "horario",
      nombre: "Horario Semanal",
      descripcion: "Distribución de clases por año académico y horario semanal.",
      icono: IconoCalendario,
      badge: sesionesBacktracking.length > 0 ? `${sesionesBacktracking.length}` : undefined,
    },
    {
      id: "comparativa",
      nombre: "Métricas & Análisis",
      descripcion: "Comparativa experimental entre Algoritmos voraces (Greedy) y Backtracking.",
      icono: IconoComparativa,
    },
  ];

  const opcionesGestion = [
    {
      id: "entrada",
      nombre: "Datos de Entrada",
      descripcion: "Catálogo de asignaturas, docentes y años académicos.",
      icono: IconoDatosEntrada,
    },
  ];

  const todasOpciones = [...opcionesPrincipales, ...opcionesGestion];
  const opcionActivaInfo = todasOpciones.find((o) => o.id === pantallaActiva) ?? opcionesPrincipales[0];
  const IconoActivo = opcionActivaInfo.icono;

  return (
    <div className="min-h-screen bg-[#f1eff7] dark:bg-black text-slate-900 dark:text-zinc-100 flex p-3 md:p-4 gap-3 md:gap-4 font-sans transition-colors duration-200">
      {/* Barra Lateral Izquierda (Dashboard Sidebar estilo SaaS) */}
      <aside className="w-64 bg-[#f1eff7] dark:bg-black flex flex-col justify-between shrink-0 h-[calc(100vh-2rem)] sticky top-4 z-20 transition-colors duration-200">
        <div>
          {/* Cabecera / Marca del Sistema */}
          <div className="p-4 flex items-center gap-3">
            <div className="w-9 h-9 rounded-2xl bg-slate-900 dark:bg-zinc-800 text-white flex items-center justify-center shadow-xs border border-transparent dark:border-zinc-700">
              <IconoCalendario className="w-5 h-5 text-zinc-200" />
            </div>
            <div>
              <h1 className="text-sm font-bold text-slate-900 dark:text-white leading-tight">Academic Scheduler</h1>
              <span className="text-[10px] text-slate-500 dark:text-zinc-400 font-medium">Planificador Universitario</span>
            </div>
          </div>

          {/* Menú de Navegación con Pastillas Redondeadas */}
          <div className="px-2 py-3 space-y-5">
            <div>
              <span className="px-4 text-[10px] font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-wider block mb-2">
                Vistas Principales
              </span>
              <nav className="space-y-1">
                {opcionesPrincipales.map((item) => {
                  const Icono = item.icono;
                  const estaActivo = pantallaActiva === item.id;

                  return (
                    <button
                      key={item.id}
                      onClick={() => setPantallaActiva(item.id as PantallaActiva)}
                      className={`w-full flex items-center justify-between px-4 py-2.5 rounded-full text-xs transition-all ${
                        estaActivo
                          ? "bg-white dark:bg-zinc-900 text-slate-900 dark:text-white font-semibold shadow-xs border border-transparent dark:border-zinc-800"
                          : "text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white hover:bg-white/50 dark:hover:bg-zinc-900/60 font-medium"
                      }`}
                    >
                      <div className="flex items-center gap-3 truncate">
                        <Icono className={`w-4 h-4 ${estaActivo ? "text-slate-900 dark:text-zinc-100" : "text-slate-400 dark:text-zinc-500"}`} />
                        <span className="truncate">{item.nombre}</span>
                      </div>
                      {item.badge && (
                        <span
                          className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                            estaActivo ? "bg-slate-900 dark:bg-zinc-800 text-white dark:text-zinc-200 border border-transparent dark:border-zinc-700" : "bg-slate-200 dark:bg-zinc-900 text-slate-700 dark:text-zinc-400 border border-transparent dark:border-zinc-800"
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </nav>
            </div>

            <div>
              <span className="px-4 text-[10px] font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-wider block mb-2">
                Gestión & Algoritmos
              </span>
              <nav className="space-y-1">
                {opcionesGestion.map((item) => {
                  const Icono = item.icono;
                  const estaActivo = pantallaActiva === item.id;

                  return (
                    <button
                      key={item.id}
                      onClick={() => setPantallaActiva(item.id as PantallaActiva)}
                      className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-full text-xs transition-all ${
                        estaActivo
                          ? "bg-white dark:bg-zinc-900 text-slate-900 dark:text-white font-semibold shadow-xs border border-transparent dark:border-zinc-800"
                          : "text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white hover:bg-white/50 dark:hover:bg-zinc-900/60 font-medium"
                      }`}
                    >
                      <Icono className={`w-4 h-4 ${estaActivo ? "text-slate-900 dark:text-zinc-100" : "text-slate-400 dark:text-zinc-500"}`} />
                      <span className="truncate">{item.nombre}</span>
                    </button>
                  );
                })}
              </nav>
            </div>
          </div>
        </div>

        {/* Pie de Barra Lateral: Selector de Tema */}
        <div className="p-3 border-t border-slate-200/60 dark:border-zinc-800/80">
          <button
            type="button"
            onClick={alternarTema}
            className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-2xl text-xs transition-all bg-white/80 dark:bg-zinc-900 text-slate-700 dark:text-zinc-200 hover:text-slate-900 dark:hover:text-white border border-slate-200/70 dark:border-zinc-800 shadow-2xs hover:shadow-xs"
            title={temaOscuro ? "Cambiar a modo claro" : "Cambiar a modo oscuro"}
          >
            <div className="flex items-center gap-2.5">
              {temaOscuro ? (
                <IconoLuna className="w-4 h-4 text-zinc-300" />
              ) : (
                <IconoSol className="w-4 h-4 text-amber-500" />
              )}
              <span className="font-semibold text-xs">{temaOscuro ? "Modo Oscuro" : "Modo Claro"}</span>
            </div>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300 border border-transparent dark:border-zinc-700">
              {temaOscuro ? "Oscuro" : "Claro"}
            </span>
          </button>
        </div>
      </aside>

      {/* Pantalla Principal */}
      <main className="flex-1 bg-white dark:bg-[#0c0c0e] rounded-3xl border border-slate-200/70 dark:border-zinc-800 shadow-xs flex flex-col min-w-0 h-[calc(100vh-2rem)] overflow-hidden transition-colors duration-200">
        {/* Cabecera Permanente: Solo Migas de Pan (Breadcrumbs) */}
        <header className="px-6 md:px-8 py-3.5 border-b border-slate-100 dark:border-zinc-800/80 bg-white dark:bg-[#0c0c0e] shrink-0 z-20 flex items-center justify-between transition-colors duration-200">
          <div className="flex items-center gap-2 text-xs text-slate-400 dark:text-zinc-500 font-medium">
            <button
              onClick={() => setPantallaActiva("dashboard")}
              className="hover:text-slate-800 dark:hover:text-zinc-200 transition-colors"
            >
              Academic Scheduler
            </button>
            <span className="text-slate-300 dark:text-zinc-600">›</span>
            <span className="text-slate-800 dark:text-zinc-200 font-semibold flex items-center gap-1.5">
              <IconoActivo className="w-3.5 h-3.5 text-slate-600 dark:text-zinc-400" />
              <span>{opcionActivaInfo.nombre}</span>
            </span>
          </div>
        </header>

        {/* Floating Toast Notification - Alta visibilidad arriba a la derecha */}
        {toast && (() => {
          const esError = toast.toLowerCase().includes("error") || toast.toLowerCase().includes("no hay");
          const esCarga = toast.toLowerCase().includes("generando") || toast.toLowerCase().includes("limpiando");

          return (
            <div
              className={`fixed top-5 right-5 z-[999999] flex items-center gap-3 px-4 py-3 rounded-2xl shadow-2xl backdrop-blur-md border text-xs font-medium max-w-sm sm:max-w-md animate-in slide-in-from-top-3 fade-in duration-200 transition-all ${
                esError
                  ? "bg-slate-900/95 dark:bg-[#1c1214] border-rose-500/80 text-rose-100 shadow-rose-950/40 ring-1 ring-rose-500/30"
                  : esCarga
                  ? "bg-slate-900/95 dark:bg-[#121620] border-sky-500/80 text-sky-100 shadow-sky-950/40 ring-1 ring-sky-500/30"
                  : "bg-slate-900/95 dark:bg-[#121814] border-emerald-500/80 text-emerald-100 shadow-emerald-950/40 ring-1 ring-emerald-500/30"
              }`}
            >
              <div className="shrink-0">
                {esError ? (
                  <div className="w-7 h-7 rounded-xl bg-rose-500/20 text-rose-400 border border-rose-500/30 flex items-center justify-center">
                    <IconoAlerta className="w-4 h-4" />
                  </div>
                ) : esCarga ? (
                  <div className="w-7 h-7 rounded-xl bg-sky-500/20 text-sky-400 border border-sky-500/30 flex items-center justify-center">
                    <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                    </svg>
                  </div>
                ) : (
                  <div className="w-7 h-7 rounded-xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center justify-center">
                    <IconoCheck className="w-4 h-4" />
                  </div>
                )}
              </div>

              <div className="flex-1 text-slate-100 dark:text-zinc-100 font-medium leading-snug">
                {toast}
              </div>

              <button
                type="button"
                onClick={() => setToast(null)}
                className="text-slate-400 hover:text-white dark:hover:text-white p-1 rounded-lg hover:bg-white/10 transition-colors shrink-0"
                title="Cerrar notificación"
              >
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          );
        })()}

        {/* Contenido Dinámico de la Pantalla Activa con Scroll Independiente */}
        <div className="p-6 md:p-8 flex-1 overflow-y-auto">
          {pantallaActiva === "dashboard" && (
            <PantallaDashboard
              periodo={periodo}
              totalAsignaciones={asignaciones.length}
              totalSesiones={totalSesionesRequeridas}
              totalDocentes={docentes.length}
              ultimaEjecucionGreedy={infoGreedy}
              ultimaEjecucionBacktracking={infoBacktracking}
              onNavegar={(p) => setPantallaActiva(p as PantallaActiva)}
              onLimpiarResultados={() => setModalLimpiarAbierto(true)}
              limpiandoResultados={limpiandoResultados}
              onGenerarEscenario={() => setModalGenerarAbierto(true)}
              generandoEscenario={generandoEscenario}
              escenarioInfo={escenarioInfo}
            />
          )}

          {pantallaActiva === "entrada" && (
            <PantallaDatosEntrada
              periodoId={periodo?.id ?? 1}
              asignaciones={asignaciones}
              docentes={docentes}
              materias={materias}
              grupos={grupos}
              onAsignacionCreada={recargarAsignaciones}
            />
          )}

          {pantallaActiva === "horario" && (
            <PantallaHorario
              sesionesGreedy={sesionesGreedy}
              sesionesBacktracking={sesionesBacktracking}
              infoGreedy={infoGreedy}
              infoBacktracking={infoBacktracking}
              totalSesionesRequeridas={totalSesionesRequeridas}
              alEjecutar={manejarEjecucion}
              cargando={cargando}
            />
          )}

          {pantallaActiva === "comparativa" && (
            <PantallaComparativa datos={datosComparativa} totalSesiones={totalSesionesRequeridas} />
          )}
        </div>
      </main>

      {/* Modales de Confirmación y Configuración para Generar Escenario y Limpiar Resultados */}
      {montado && (
        <>
          <ModalGenerarEscenario
            abierto={modalGenerarAbierto}
            onCerrar={() => !generandoEscenario && setModalGenerarAbierto(false)}
            onConfirmar={confirmarGenerarEscenario}
            cargando={generandoEscenario}
          />
          <ModalLimpiarResultados
            abierto={modalLimpiarAbierto}
            onCerrar={() => !limpiandoResultados && setModalLimpiarAbierto(false)}
            onConfirmar={confirmarLimpiarResultados}
            cargando={limpiandoResultados}
          />
        </>
      )}
    </div>
  );
}
