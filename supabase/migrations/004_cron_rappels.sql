-- ============================================================
-- Yogia : base de données, changement n° 4 — le réveil des rappels
--
-- À lancer APRÈS avoir déployé la fonction « envoyer-rappels » et rangé
-- le secret du réveil dans le coffre-fort de Supabase (Vault), comme
-- expliqué par Claude (le secret n'est jamais écrit dans ce fichier).
--
-- Toutes les 15 minutes, Supabase appelle la fonction « envoyer-rappels ».
-- La fonction regarde, pour chaque personne abonnée, si c'est le bon moment
-- pour un rappel (voir rappels-regles.js) et n'envoie rien sinon.
--   - pg_cron : le réveil (comme une alarme qui sonne toutes les 15 minutes) ;
--   - pg_net  : permet à la base de données d'appeler une adresse web.
-- ============================================================

create extension if not exists pg_cron;
create extension if not exists pg_net;

-- Si le réveil existe déjà (on relance ce fichier), on le retire d'abord.
select cron.unschedule('envoyer-rappels')
where exists (select 1 from cron.job where jobname = 'envoyer-rappels');

select cron.schedule(
    'envoyer-rappels',
    '*/15 * * * *',   -- toutes les 15 minutes
    $$
    select net.http_post(
        url := 'https://hrtwlgufvdohsswjlmje.supabase.co/functions/v1/envoyer-rappels',
        headers := jsonb_build_object(
            'Content-Type', 'application/json',
            -- la clé publique (celle de config.js) : elle laisse passer la porte d'entrée de Supabase
            'apikey', 'sb_publishable_-zcP9PgUT3NHQOO_Svu3Uw_5jTVzOnW',
            -- le secret du réveil, lu dans le coffre-fort : seule la fonction le connaît aussi
            'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'rappels_cron_secret')
        ),
        body := '{"mode": "cron"}'::jsonb
    );
    $$
);
