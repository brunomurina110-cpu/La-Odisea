// Supabase Edge Function: send-push
// Envía notificaciones Web Push en segundo plano (incluso con el celular bloqueado o la app cerrada)
// a todos los usuarios suscriptos cuando alguien carga una nueva actividad en LA ODISEA.

import { createClient } from 'npm:@supabase/supabase-js@2';
import webpush from 'npm:web-push@3.6.7';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const ACTIVITY_LABELS: Record<string, string> = {
  gym: 'Gym',
  entreno: 'Entrenamiento',
  correr: 'Correr',
  bici: 'Bici',
  desafio: 'Desafío',
};

interface ActivityPayload {
  id?: string;
  player_id: string;
  type: string;
  distance_km?: number | null;
  points: number;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const vapidPublicKey = Deno.env.get('VAPID_PUBLIC_KEY');
    const vapidPrivateKey = Deno.env.get('VAPID_PRIVATE_KEY');
    const vapidSubject = Deno.env.get('VAPID_SUBJECT') || 'mailto:la-odisea@example.com';

    if (!vapidPublicKey || !vapidPrivateKey) {
      return new Response(
        JSON.stringify({ ok: false, error: 'Faltan VAPID_PUBLIC_KEY o VAPID_PRIVATE_KEY en Secrets.' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    webpush.setVapidDetails(vapidSubject, vapidPublicKey, vapidPrivateKey);

    const body = await req.json();
    // Soporta invocación directa desde la app ({ activity }) o Database Webhook ({ record })
    const activity: ActivityPayload | undefined = body.activity ?? body.record;

    if (!activity || !activity.player_id) {
      return new Response(
        JSON.stringify({ ok: false, error: 'Payload sin activity válida.' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const supabase = createClient(supabaseUrl, serviceRoleKey);

    const [{ data: author }, { data: subscriptions, error: subErr }] = await Promise.all([
      supabase
        .from('players')
        .select('nickname, name')
        .eq('id', activity.player_id)
        .maybeSingle(),
      supabase
        .from('push_subscriptions')
        .select('endpoint, p256dh, auth, player_id')
        .neq('player_id', activity.player_id),
    ]);

    if (subErr) throw subErr;
    if (!subscriptions || subscriptions.length === 0) {
      return new Response(
        JSON.stringify({ ok: true, sent: 0, message: 'No hay otros dispositivos suscriptos aún.' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const authorName = author?.nickname || author?.name || 'Un participante';
    const actLabel = ACTIVITY_LABELS[activity.type] || activity.type;
    const kmText = activity.distance_km ? ` · ${activity.distance_km} km` : '';
    const ptsText = activity.points >= 0 ? `+${activity.points} pts` : `${activity.points} pts`;

    const notificationPayload = JSON.stringify({
      title: `LA ODISEA · ${authorName} (${ptsText})`,
      body: `${actLabel}${kmText} · Tocá para ver la foto en el Feed`,
      tag: activity.id || `odisea-${Date.now()}`,
      url: 'https://brunomurina110-cpu.github.io/La-Odisea/',
    });

    const expiredEndpoints: string[] = [];
    let sent = 0;

    await Promise.all(
      subscriptions.map(async (sub) => {
        try {
          await webpush.sendNotification(
            {
              endpoint: sub.endpoint,
              keys: { p256dh: sub.p256dh, auth: sub.auth },
            },
            notificationPayload
          );
          sent += 1;
        } catch (err: unknown) {
          const statusCode = (err as { statusCode?: number })?.statusCode;
          // 404 / 410 = suscripción expirada o desinstalada -> limpiarla automáticamente
          if (statusCode === 404 || statusCode === 410) {
            expiredEndpoints.push(sub.endpoint);
          }
        }
      })
    );

    if (expiredEndpoints.length > 0) {
      await supabase.from('push_subscriptions').delete().in('endpoint', expiredEndpoints);
    }

    return new Response(
      JSON.stringify({ ok: true, sent, cleaned: expiredEndpoints.length }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ ok: false, error: String(err) }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
