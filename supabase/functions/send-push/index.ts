// Supabase Edge Function: send-push
// Envía notificaciones Web Push reales en segundo plano (Android + iPhone PWA)
// con TTL alto, urgency: 'high', limpieza de suscripciones muertas y soporte de prueba por dispositivo.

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
    const supabase = createClient(supabaseUrl, serviceRoleKey);

    // Modo prueba directa para verificar que un dispositivo específico recibe Web Push
    if (body.testEndpoint || body.testSubscription) {
      let sub = body.testSubscription as
        | { endpoint: string; p256dh: string; auth: string }
        | undefined;

      if (!sub && body.testEndpoint) {
        const { data } = await supabase
          .from('push_subscriptions')
          .select('endpoint, p256dh, auth')
          .eq('endpoint', body.testEndpoint)
          .maybeSingle();
        if (data) sub = data;
      }

      if (!sub) {
        return new Response(
          JSON.stringify({
            ok: false,
            error: 'Este celular todavía no figura en push_subscriptions. Tocá Re-vincular.',
          }),
          { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      try {
        await webpush.sendNotification(
          { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
          JSON.stringify({
            title: 'LA ODISEA · Push confirmado',
            body: 'Este celular ya recibe notificaciones incluso bloqueado.',
            tag: `odisea-test-${Date.now()}`,
            url: 'https://brunomurina110-cpu.github.io/La-Odisea/',
          }),
          { TTL: 86400, urgency: 'high' }
        );
        return new Response(JSON.stringify({ ok: true, sent: 1 }), {
          status: 200,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      } catch (err: unknown) {
        const e = err as { statusCode?: number; body?: string; message?: string };
        return new Response(
          JSON.stringify({
            ok: false,
            error: `Push rechazado (${e.statusCode ?? 'err'}): ${e.body || e.message || String(err)}`,
          }),
          { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
    }

    // Soporta invocación directa desde la app ({ activity, senderEndpoint }) o Database Webhook ({ record })
    const activity: ActivityPayload | undefined = body.activity ?? body.record;
    const senderEndpoint: string | undefined = body.senderEndpoint;

    if (!activity || !activity.player_id) {
      return new Response(
        JSON.stringify({ ok: false, error: 'Payload sin activity válida.' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const [{ data: author }, { data: allSubs, error: subErr }] = await Promise.all([
      supabase
        .from('players')
        .select('nickname, name')
        .eq('id', activity.player_id)
        .maybeSingle(),
      supabase
        .from('push_subscriptions')
        .select('endpoint, p256dh, auth, player_id'),
    ]);

    if (subErr) throw subErr;

    // Excluir el dispositivo que acaba de subir (si viene senderEndpoint) o al mismo jugador
    const targets = (allSubs ?? []).filter((sub) =>
      senderEndpoint ? sub.endpoint !== senderEndpoint : sub.player_id !== activity.player_id
    );

    if (targets.length === 0) {
      return new Response(
        JSON.stringify({
          ok: true,
          sent: 0,
          totalSubscriptions: (allSubs ?? []).length,
          message: 'No hay otros dispositivos suscriptos aún.',
        }),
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
      tag: `${activity.id || 'odisea'}-${Date.now()}`,
      url: 'https://brunomurina110-cpu.github.io/La-Odisea/',
    });

    const expiredEndpoints: string[] = [];
    const errors: string[] = [];
    let sent = 0;

    await Promise.all(
      targets.map(async (sub) => {
        try {
          await webpush.sendNotification(
            {
              endpoint: sub.endpoint,
              keys: { p256dh: sub.p256dh, auth: sub.auth },
            },
            notificationPayload,
            { TTL: 86400, urgency: 'high' }
          );
          sent += 1;
        } catch (err: unknown) {
          const e = err as { statusCode?: number; body?: string; message?: string };
          if (e.statusCode === 404 || e.statusCode === 410) {
            expiredEndpoints.push(sub.endpoint);
          } else {
            errors.push(`${sub.player_id}: ${e.statusCode ?? ''} ${e.body || e.message || String(err)}`);
          }
        }
      })
    );

    if (expiredEndpoints.length > 0) {
      await supabase.from('push_subscriptions').delete().in('endpoint', expiredEndpoints);
    }

    return new Response(
      JSON.stringify({
        ok: true,
        sent,
        targets: targets.length,
        cleaned: expiredEndpoints.length,
        errors,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ ok: false, error: String(err) }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
