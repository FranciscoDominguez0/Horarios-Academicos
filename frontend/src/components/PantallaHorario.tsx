"use client";

import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import CalendarioSemanal, { SesionCalendario, obtenerEstiloMateria } from "./CalendarioSemanal";
import {
  IconoCheck,
  IconoAlerta,
  IconoEstudiante,
  IconoProfesor,
  IconoUbicacion,
  IconoEjecucion,
} from "./Iconos";

export type ModoEjecucion = "GREEDY" | "BACKTRACKING" | "AMBOS";

interface PropiedadesHorario {
  sesionesGreedy: SesionCalendario[];
  sesionesBacktracking: SesionCalendario[];
  infoGreedy: any | null;
  infoBacktracking: any | null;
  totalSesionesRequeridas: number;
  alEjecutar?: (
    modo: ModoEjecucion,
    configuracion: {
      pasoCuadriculaMinutos: number;
      jornadaInicioMinuto: number;
      jornadaFinMinuto: number;
    }
  ) => Promise<void>;
  cargando?: boolean;
}

const ANOS_ACADEMICOS = [
  { clave: "1° Año", codigo: "1ANO", nombre: "1° Año" },
  { clave: "2° Año", codigo: "2ANO", nombre: "2° Año" },
  { clave: "3° Año", codigo: "3ANO", nombre: "3° Año" },
];

export default function PantallaHorario({
  sesionesGreedy,
  sesionesBacktracking,
  infoGreedy,
  infoBacktracking,
  totalSesionesRequeridas,
  alEjecutar,
  cargando = false,
}: PropiedadesHorario) {
  const [algoritmoActivo, setAlgoritmoActivo] = useState<"GREEDY" | "BACKTRACKING">("GREEDY");
  const [anoSeleccionado, setAnoSeleccionado] = useState<string>("1° Año");

  // Estado del Modal de Ejecución
  const [modalAbierto, setModalAbierto] = useState<boolean>(false);
  const [modo, setModo] = useState<ModoEjecucion>("AMBOS");
  const [pasoCuadricula, setPasoCuadricula] = useState<number>(60);
  const [montado, setMontado] = useState<boolean>(false);

  useEffect(() => {
    setMontado(true);
  }, []);

  const sesionesActuales = algoritmoActivo === "GREEDY" ? sesionesGreedy : sesionesBacktracking;
  const infoActual = algoritmoActivo === "GREEDY" ? infoGreedy : infoBacktracking;

  // Solo se computan pendientes si hay una ejecucion activa con sesiones asignadas
  const hayEjecucion = Boolean(infoActual && sesionesActuales.length > 0);
  const pendientes = hayEjecucion ? Math.max(0, totalSesionesRequeridas - sesionesActuales.length) : 0;
  const listaPendientes = (hayEjecucion && pendientes > 0 && Array.isArray(infoActual?.sesionesPendientesDetalle))
    ? infoActual.sesionesPendientesDetalle
    : [];

  // Filtrar sesiones del año seleccionado
  const anoObj = ANOS_ACADEMICOS.find((a) => a.clave === anoSeleccionado);
  const sesionesDelAno = sesionesActuales.filter((s) => {
    return (
      s.grupo.includes(anoSeleccionado) ||
      (anoObj && s.grupoCodigo === anoObj.codigo)
    );
  });

  // Filtrar sesiones pendientes exclusivas del año seleccionado (solo mostrar en el año del fallo)
  const pendientesDelAno = listaPendientes.filter((p: any) => {
    return (
      (p.grupo && p.grupo.includes(anoSeleccionado)) ||
      (anoObj && (p.grupoCodigo === anoObj.codigo || p.grupo?.includes(anoObj.nombre)))
    );
  });

  // Catálogo de asignaturas exclusivas del año seleccionado
  const materiasDelAno = Array.from(
    new Map(
      sesionesDelAno.map((s) => [
        s.asignatura,
        {
          asignatura: s.asignatura,
          docente: s.docente,
          salon: s.salon || "Salón 101",
          totalSesiones: sesionesDelAno.filter((x) => x.asignatura === s.asignatura).length,
        },
      ])
    ).values()
  ).sort((a, b) => a.asignatura.localeCompare(b.asignatura));

  return (
    <div className="space-y-5">
      {/* Barra de Filtros por Año, Conmutador y Botón Modal estilo SaaS */}
      <div className="bg-white dark:bg-[#121214] rounded-2xl p-4 border border-slate-200/80 dark:border-zinc-800 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4 transition-colors">
        {/* Selector de Año Académico */}
        <div className="flex items-center gap-3 flex-wrap">
          <span className="text-xs font-bold text-slate-800 dark:text-zinc-200">Año Académico:</span>
          <div className="flex items-center gap-1.5 flex-wrap">
            {ANOS_ACADEMICOS.map((ano) => {
              const activo = anoSeleccionado === ano.clave;
              const cant = sesionesActuales.filter(
                (s) => s.grupo.includes(ano.clave) || s.grupoCodigo === ano.codigo
              ).length;
              const tieneFallo = listaPendientes.some(
                (p: any) => (p.grupo && p.grupo.includes(ano.clave)) || p.grupoCodigo === ano.codigo
              );

              return (
                <button
                  key={ano.clave}
                  onClick={() => setAnoSeleccionado(ano.clave)}
                  className={`py-1.5 px-4 rounded-full text-xs font-semibold flex items-center gap-2 transition-all ${
                    activo
                      ? "bg-slate-900 dark:bg-white text-white dark:text-black shadow-xs"
                      : "bg-slate-100 dark:bg-zinc-900 text-slate-600 dark:text-zinc-400 hover:bg-slate-200 dark:hover:bg-zinc-800 hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  <IconoEstudiante className="w-3.5 h-3.5" />
                  <span>{ano.nombre}</span>
                  <span
                    className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                      activo
                        ? tieneFallo ? "bg-amber-400 text-slate-950 font-bold" : "bg-white/20 dark:bg-black/20 text-white dark:text-black"
                        : tieneFallo ? "bg-amber-100 dark:bg-amber-950 text-amber-900 dark:text-amber-300 font-bold border border-amber-200 dark:border-amber-800" : "bg-white dark:bg-zinc-800 text-slate-600 dark:text-zinc-400"
                    }`}
                  >
                    {cant}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Grupo de Controles: Conmutador y Botón Modal */}
        <div className="flex items-center gap-3 flex-wrap">
          {/* Conmutador de Algoritmo */}
          <div className="flex bg-slate-100 dark:bg-zinc-900/80 border border-transparent dark:border-zinc-800 p-1 rounded-full">
            <button
              onClick={() => setAlgoritmoActivo("GREEDY")}
              className={`py-1.5 px-3.5 rounded-full text-xs font-semibold transition-all ${
                algoritmoActivo === "GREEDY"
                  ? "bg-white dark:bg-zinc-800 text-slate-900 dark:text-white shadow-xs border border-transparent dark:border-zinc-700"
                  : "text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              Greedy ({sesionesGreedy.length}/{totalSesionesRequeridas})
            </button>
            <button
              onClick={() => setAlgoritmoActivo("BACKTRACKING")}
              className={`py-1.5 px-3.5 rounded-full text-xs font-semibold transition-all ${
                algoritmoActivo === "BACKTRACKING"
                  ? "bg-white dark:bg-zinc-800 text-slate-900 dark:text-white shadow-xs border border-transparent dark:border-zinc-700"
                  : "text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              Backtracking ({sesionesBacktracking.length}/{totalSesionesRequeridas})
            </button>
          </div>

          {/* Botón para Abrir Modal de Ejecución */}
          {alEjecutar && (
            <button
              onClick={() => setModalAbierto(true)}
              className="py-2 px-4 rounded-full bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-zinc-200 text-white dark:text-black text-xs font-semibold flex items-center gap-2 transition-all shadow-xs shrink-0"
            >
              <IconoEjecucion className="w-3.5 h-3.5 text-slate-300 dark:text-zinc-800" />
              <span>Ejecutar Algoritmos</span>
            </button>
          )}
        </div>
      </div>

      {/* Modal Sencillo de Ejecución de Algoritmos montado con createPortal en document.body */}
      {montado && modalAbierto && createPortal(
        <div className="fixed inset-0 top-0 left-0 right-0 bottom-0 z-[99999] w-screen h-screen bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#121214] rounded-2xl sm:rounded-3xl p-6 sm:p-7 max-w-sm w-full shadow-2xl border border-slate-100 dark:border-zinc-800 space-y-4 animate-in zoom-in-95 duration-150 text-slate-900 dark:text-white">
            {/* Cabecera del Modal */}
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-zinc-800 pb-3">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Ejecutar Planificación
              </h3>
              <button
                type="button"
                onClick={() => !cargando && setModalAbierto(false)}
                className="text-slate-400 hover:text-slate-700 dark:hover:text-zinc-200 p-1 transition-colors"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Selector de Algoritmo */}
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-800 dark:text-zinc-200">
                Algoritmo
              </label>
              <div className="space-y-1.5">
                {[
                  { id: "AMBOS", label: "Comparativa (Ambos)" },
                  { id: "BACKTRACKING", label: "Backtracking" },
                  { id: "GREEDY", label: "Greedy" },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setModo(opt.id as ModoEjecucion)}
                    className={`w-full px-3.5 py-2.5 rounded-xl border text-left text-xs transition-all flex items-center justify-between ${
                      modo === opt.id
                        ? "bg-slate-900 dark:bg-white text-white dark:text-black border-slate-900 dark:border-white shadow-2xs font-semibold"
                        : "bg-white dark:bg-zinc-900 hover:bg-slate-50 dark:hover:bg-zinc-800 text-slate-700 dark:text-zinc-300 border-slate-200 dark:border-zinc-700"
                    }`}
                  >
                    <span>{opt.label}</span>
                    {modo === opt.id && <IconoCheck className="w-4 h-4 text-white dark:text-black shrink-0" />}
                  </button>
                ))}
              </div>
            </div>

            {/* Selector de Intervalo de Horarios */}
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-800 dark:text-zinc-200">
                Intervalo de Horarios
              </label>
              <select
                value={pasoCuadricula}
                onChange={(e) => setPasoCuadricula(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 bg-white dark:bg-zinc-900 border border-slate-300 dark:border-zinc-700 hover:border-slate-400 focus:border-slate-800 focus:ring-1 focus:ring-slate-800 rounded-xl text-slate-800 dark:text-zinc-100 text-xs font-medium outline-hidden"
              >
                <option value={60}>Cada 60 minutos</option>
                <option value={30}>Cada 30 minutos</option>
              </select>
            </div>

            {/* Botones de Acción estilo Imagen 2 */}
            <div className="pt-3 flex items-center justify-end gap-2.5 border-t border-slate-100 dark:border-zinc-800">
              <button
                type="button"
                disabled={cargando}
                onClick={() => setModalAbierto(false)}
                className="px-5 py-2.5 bg-white dark:bg-zinc-900 hover:bg-slate-50 dark:hover:bg-zinc-800 text-slate-700 dark:text-zinc-300 rounded-xl font-semibold border border-slate-300 dark:border-zinc-700 transition-all text-xs shadow-2xs disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={cargando}
                onClick={async () => {
                  if (alEjecutar) {
                    await alEjecutar(modo, {
                      pasoCuadriculaMinutos: pasoCuadricula,
                      jornadaInicioMinuto: 480,
                      jornadaFinMinuto: 900,
                    });
                    if (modo === "BACKTRACKING") setAlgoritmoActivo("BACKTRACKING");
                    if (modo === "GREEDY") setAlgoritmoActivo("GREEDY");
                    setModalAbierto(false);
                  }
                }}
                className="px-6 py-2.5 bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-zinc-200 text-white dark:text-black rounded-xl font-semibold transition-all shadow-xs disabled:opacity-50 text-xs flex items-center gap-2"
              >
                {cargando ? <span>Calculando...</span> : <span>Ejecutar</span>}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Resumen de Estado Conciso */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
        <div className="bg-white dark:bg-[#121214] rounded-2xl p-3.5 border border-slate-200/80 dark:border-zinc-800 shadow-xs flex items-center gap-3 transition-colors">
          <div className="w-8 h-8 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <IconoCheck className="w-4 h-4" />
          </div>
          <div>
            <span className="font-semibold text-slate-900 dark:text-white block">Restricciones Validadas</span>
            <span className="text-slate-500 dark:text-zinc-400 text-[11px]">
              {!hayEjecucion
                ? "Sin simulación activa. Esperando ejecución de algoritmo."
                : infoActual?.conflictos === 0
                ? "0 conflictos de docente, grupo o salón."
                : `${infoActual?.conflictos ?? 0} conflicto(s) detectados.`}
            </span>
          </div>
        </div>

        <div className="bg-white dark:bg-[#121214] rounded-2xl p-3.5 border border-slate-200/80 dark:border-zinc-800 shadow-xs flex items-center gap-3 transition-colors">
          <div
            className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
              !hayEjecucion
                ? "bg-slate-100 dark:bg-zinc-800 text-slate-500 dark:text-zinc-400"
                : pendientes === 0
                ? "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400"
                : "bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400"
            }`}
          >
            {!hayEjecucion ? (
              <IconoEjecucion className="w-4 h-4" />
            ) : pendientes === 0 ? (
              <IconoCheck className="w-4 h-4" />
            ) : (
              <IconoAlerta className="w-4 h-4" />
            )}
          </div>
          <div>
            <span className="font-semibold text-slate-900 dark:text-white block">Cobertura de Clases</span>
            <span className="text-slate-500 dark:text-zinc-400 text-[11px]">
              {!hayEjecucion
                ? `Horario listo para planificar (${totalSesionesRequeridas} sesiones requeridas).`
                : pendientes === 0
                ? `100% asignado (${sesionesActuales.length} de ${totalSesionesRequeridas} sesiones).`
                : `${pendientes} ${pendientes === 1 ? "sesión pendiente" : "sesiones pendientes"} en Greedy.`}
            </span>
            {hayEjecucion && pendientesDelAno.length > 0 && (
              <span className="text-[11px] font-bold text-amber-700 dark:text-amber-400 block mt-0.5">
                Falta en {anoSeleccionado}: {pendientesDelAno.map((p: any) => p.asignatura).join(", ")}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Aviso Sencillo de Sesión no Asignada (Sólo visible en el año del fallo) */}
      {hayEjecucion && pendientesDelAno.length > 0 && (
        <div className="bg-amber-50/70 dark:bg-zinc-900/90 border border-amber-200/80 dark:border-amber-800/60 rounded-2xl p-4 shadow-xs space-y-3 transition-colors">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-amber-200/60 dark:border-amber-800/50 pb-2.5">
            <div className="flex items-center gap-2.5">
              <div className="p-1.5 bg-amber-100 dark:bg-amber-900/60 text-amber-800 dark:text-amber-300 rounded-lg shrink-0">
                <IconoAlerta className="w-4 h-4" />
              </div>
              <div>
                <span className="text-xs font-bold text-slate-900 dark:text-white block">
                  {pendientesDelAno.length === 1
                    ? `1 sesión no asignada en ${anoSeleccionado}`
                    : `${pendientesDelAno.length} sesiones no asignadas en ${anoSeleccionado}`}
                </span>
                <span className="text-[11px] text-slate-500 dark:text-zinc-400">
                  Greedy alcanzó un óptimo local por cuellos de botella con docentes compartidos.
                </span>
              </div>
            </div>
            <span className="text-[10px] font-semibold bg-white dark:bg-zinc-800 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-700/60 px-2.5 py-1 rounded-full self-start sm:self-auto">
              Heurística Ávida
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {pendientesDelAno.map((p: any, idx: number) => {
              const estilo = obtenerEstiloMateria(p.asignatura);
              return (
                <div
                  key={p.id || idx}
                  className="bg-white dark:bg-[#18181b] border border-slate-200/80 dark:border-zinc-800 rounded-xl p-3 shadow-2xs space-y-2 text-xs transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${estilo.dot}`} />
                      <span className="font-bold text-slate-900 dark:text-white truncate">{p.asignatura}</span>
                    </div>
                    <span className="text-[10px] font-mono font-semibold bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 px-2 py-0.5 rounded-md border border-slate-200 dark:border-zinc-700 shrink-0">
                      {p.codigoMateria}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-slate-600 dark:text-zinc-300 bg-slate-50 dark:bg-zinc-800/80 px-2.5 py-1.5 rounded-lg border border-slate-100 dark:border-zinc-700/60">
                    <span className="text-slate-700 dark:text-zinc-200 font-medium truncate">{p.docente}</span>
                    <span className="text-slate-500 dark:text-zinc-400 font-mono text-[10px] shrink-0">
                      Sesión {p.numeroSesion ?? 2} ({p.duracionMinutos}m)
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-[11px] pt-0.5">
                    <span className="text-slate-500 dark:text-zinc-400 text-[10px]">Resultado Greedy:</span>
                    <span className="font-semibold text-amber-700 dark:text-amber-400 text-[10px]">Sin espacio libre</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Leyenda de Asignaturas del Año Activo */}
      <div className="bg-white dark:bg-[#121214] rounded-2xl border border-slate-200/80 dark:border-zinc-800 p-4 shadow-xs space-y-2 transition-colors">
        <div className="flex items-center justify-between pb-1">
          <span className="text-xs font-bold text-slate-800 dark:text-zinc-200">
            Asignaturas de {anoSeleccionado} ({materiasDelAno.length})
          </span>
          <span className="text-[11px] text-slate-400 dark:text-zinc-500 font-medium">
            5 materias por año académico
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-2.5 text-xs">
          {materiasDelAno.map((item) => {
            const estilo = obtenerEstiloMateria(item.asignatura);

            return (
              <div
                key={item.asignatura}
                className={`p-3 rounded-2xl border ${estilo.bg} ${estilo.border} flex flex-col justify-between`}
              >
                <div className="flex items-start gap-2">
                  <span className={`w-2.5 h-2.5 rounded-full mt-1 shrink-0 ${estilo.dot}`} />
                  <span className="font-semibold text-slate-900 dark:text-white leading-snug line-clamp-2">
                    {item.asignatura}
                  </span>
                </div>

                <div className="mt-2.5 pt-1.5 border-t border-black/5 dark:border-white/10 flex items-center justify-between text-[11px] text-slate-600 dark:text-zinc-300">
                  <span className="flex items-center gap-1 truncate max-w-[65%]">
                    <IconoProfesor className="w-3 h-3 text-slate-400 dark:text-zinc-500" />
                    <span className="truncate">{item.docente.split(" (")[0]}</span>
                  </span>
                  <span className={`flex items-center gap-0.5 font-semibold text-[10px] px-2 py-0.5 rounded-full border shadow-2xs ${estilo.badge}`}>
                    <IconoUbicacion className="w-2.5 h-2.5 opacity-70" />
                    <span>{item.salon}</span>
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Calendario Semanal */}
      <CalendarioSemanal
        sesiones={sesionesDelAno}
        jornadaInicioMinuto={480}
        jornadaFinMinuto={900}
      />
    </div>
  );
}
