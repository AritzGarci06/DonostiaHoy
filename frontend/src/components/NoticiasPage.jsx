import React from "react";
import { useTranslation } from "react-i18next";
import Noticias from "./Noticias.jsx";

export default function NoticiasPage() {
  const { t } = useTranslation();
  return (
    <div className="space-y-8">
      <div className="border-b border-ink/10 pb-6">
        <p className="text-sm font-semibold text-ria">{t("noticias.subtitulo")}</p>
        <h2 className="mt-2 font-display text-4xl font-extrabold leading-[1.05] text-ink sm:text-5xl">
          {t("noticias.title")}
        </h2>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ink/65">{t("noticias.descripcion")}</p>
      </div>
      <Noticias showAll />
    </div>
  );
}
