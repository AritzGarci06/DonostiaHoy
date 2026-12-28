import React from "react";
import { useTranslation } from "react-i18next";
import Noticias from "./Noticias.jsx";

export default function NoticiasPage({ onOpenEvento }) {
  const { t } = useTranslation();
  return (
    <div className="space-y-6">
      <div>
        <p className="text-[10px] font-extrabold uppercase tracking-[.17em] text-orange-600 dark:text-orange-400">{t("noticias.subtitulo")}</p>
        <h2 className="mt-1 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">{t("noticias.title")}</h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{t("noticias.descripcion")}</p>
      </div>
      <Noticias showAll />
    </div>
  );
}