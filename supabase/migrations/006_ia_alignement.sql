-- ============================================================
-- Yogia : base de données, changement n° 6 — les bilans d'alignement par IA (V17)
--
-- À coller dans Supabase → SQL Editor → « New query », puis « Run ».
-- On ne le lance qu'une seule fois (après 001 à 005).
--
-- La table ia_utilisations (créée en 005) comptait seulement les flows créés
-- par IA (type « flow »). Elle compte maintenant aussi les bilans d'alignement
-- (type « alignement »), chacun avec sa propre limite par jour.
-- Comme avant, on n'y garde que qui, quand et quoi : ni les angles, ni la réponse.
-- ============================================================

alter table public.ia_utilisations drop constraint if exists ia_utilisations_type_check;

alter table public.ia_utilisations
    add constraint ia_utilisations_type_check check (type in ('flow', 'alignement'));
