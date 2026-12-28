import { createClient } from "@supabase/supabase-js";
import { getFavoritos, guardarFavoritos } from "./favoritos.js";
import { leerPreferenciasLocales, guardarPreferencias } from "./preferencias.js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);
export const supabase = supabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
    })
  : null;

export async function solicitarEnlaceAcceso(email) {
  if (!supabase) throw new Error("La cuenta todavía no está configurada en esta instalación.");
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: window.location.origin },
  });
  if (error) throw error;
}

export async function sincronizarCuenta(userId) {
  if (!supabase || !userId) return null;

  const [profileResult, favoritesResult] = await Promise.all([
    supabase.from("profiles").select("preferences").eq("user_id", userId).maybeSingle(),
    supabase.from("favorites").select("event_id").eq("user_id", userId),
  ]);
  if (profileResult.error) throw profileResult.error;
  if (favoritesResult.error) throw favoritesResult.error;

  const localPreferences = leerPreferenciasLocales();
  const cloudPreferences = profileResult.data?.preferences || {};
  const mergedPreferences = {
    ...cloudPreferences,
    ...(localPreferences || {}),
  };
  if (localPreferences?.categorias && cloudPreferences.categorias) {
    mergedPreferences.categorias = [...new Set([
      ...cloudPreferences.categorias,
      ...localPreferences.categorias,
    ])];
  }

  const favoriteIds = [...new Set([
    ...getFavoritos(),
    ...(favoritesResult.data || []).map((favorite) => favorite.event_id),
  ])];

  const { error: profileError } = await supabase.from("profiles").upsert({
    user_id: userId,
    preferences: mergedPreferences,
    updated_at: new Date().toISOString(),
  }, { onConflict: "user_id" });
  if (profileError) throw profileError;

  if (favoriteIds.length) {
    const { error: favoritesError } = await supabase.from("favorites").upsert(
      favoriteIds.map((event_id) => ({ user_id: userId, event_id })),
      { onConflict: "user_id,event_id", ignoreDuplicates: true },
    );
    if (favoritesError) throw favoritesError;
  }

  guardarPreferencias(mergedPreferences);
  guardarFavoritos(favoriteIds);
  return { preferences: mergedPreferences, favorites: favoriteIds };
}

export async function guardarPreferenciasCuenta(userId, preferences) {
  if (!supabase || !userId) return;
  const { error } = await supabase.from("profiles").upsert({
    user_id: userId,
    preferences,
    updated_at: new Date().toISOString(),
  }, { onConflict: "user_id" });
  if (error) throw error;
}

export async function guardarFavoritosCuenta(userId, ids) {
  if (!supabase || !userId) return;
  const { data, error: readError } = await supabase
    .from("favorites").select("event_id").eq("user_id", userId);
  if (readError) throw readError;

  const localIds = new Set(ids);
  const cloudIds = new Set((data || []).map((row) => row.event_id));
  const toDelete = [...cloudIds].filter((id) => !localIds.has(id));
  const toInsert = [...localIds].filter((id) => !cloudIds.has(id));

  if (toDelete.length) {
    const { error } = await supabase.from("favorites")
      .delete().eq("user_id", userId).in("event_id", toDelete);
    if (error) throw error;
  }
  if (toInsert.length) {
    const { error } = await supabase.from("favorites").insert(
      toInsert.map((event_id) => ({ user_id: userId, event_id })),
    );
    if (error) throw error;
  }
}
