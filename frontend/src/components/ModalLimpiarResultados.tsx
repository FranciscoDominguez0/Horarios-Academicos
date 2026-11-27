"use client";

import React, { useEffect } from "react";
import { createPortal } from "react-dom";
import { IconoBasura } from "./Iconos";

interface PropiedadesModalLimpiarResultados {
  abierto: boolean;
  onCerrar: () => void;
  onConfirmar: () => void;
  cargando: boolean;
}

export default function ModalLimpiarResultados({
  abierto,
  onCerrar,
  onConfirmar,
  cargando,
}: PropiedadesModalLimpiarResultados) {
  useEffect(() => {
    function manejarTecla(e: KeyboardEvent) {
      if (e.key === "Escape" && !cargando) {
        onCerrar();
      }
    }
    if (abierto) {
      window.addEventListener("keydown", manejarTecla);
    }
    return () => window.removeEventListener("keydown", manejarTecla);
  }, [abierto, cargando, onCerrar]);

  if (!abierto) return null;

  return createPortal(
    <div
      className="fixed inset-0 top-0 left-0 right-0 bottom-0 z-[99999] w-screen h-screen bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150"
      onClick={(e) => {
        if (e.target === e.currentTarget && !cargando) onCerrar();
      }}
    >
      <div
        className="bg-white dark:bg-[#121214] rounded-2xl p-5 sm:p-6 max-w-sm w-full shadow-2xl border border-slate-200 dark:border-zinc-800 space-y-4 animate-in zoom-in-95 duration-150 transition-colors"
        role="dialog"
        aria-modal="true"
        aria-labelledby="titulo-modal-limpiar"
      >
        {/* Cabecera */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 border border-rose-200/80 dark:border-rose-800/60 flex items-center justify-center shrink-0">
              <IconoBasura className="w-4 h-4 text-rose-600 dark:text-rose-400" />
            </div>
            <h3 id="titulo-modal-limpiar" className="text-sm font-bold text-slate-900 dark:text-white">
              Limpiar Resultados
            </h3>
          </div>
          <button
            type="button"
            onClick={() => !cargando && onCerrar()}
            disabled={cargando}
            className="text-slate-400 hover:text-slate-700 dark:hover:text-zinc-200 p-1 rounded-lg transition-colors disabled:opacity-40"
            title="Cerrar modal"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Mensaje simple */}
        <p className="text-xs text-slate-600 dark:text-zinc-400 leading-relaxed">
          ¿Deseas eliminar las ejecuciones y sesiones planificadas? El catálogo de materias y docentes se mantendrá intacto.
        </p>

        {/* Acciones: Solo Cancelar y Limpiar */}
        <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-zinc-800">
          <button
            type="button"
            onClick={onCerrar}
            disabled={cargando}
            className="px-4 py-2 rounded-xl border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-slate-50 dark:hover:bg-zinc-800 text-slate-700 dark:text-zinc-300 text-xs font-semibold transition-all disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={onConfirmar}
            disabled={cargando}
            className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold flex items-center gap-2 transition-all shadow-xs disabled:opacity-50"
          >
            {cargando ? (
              <>
                <svg className="animate-spin w-3.5 h-3.5 fill-none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                </svg>
                <span>Limpiando...</span>
              </>
            ) : (
              <span>Limpiar</span>
            )}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
