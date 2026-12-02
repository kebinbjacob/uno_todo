// Supabase Edge Function: signed-upload-url
// Generates authorized signed upload & short-lived signed view URLs for private customer-uploaded images.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
]);

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!;

    const authHeader = req.headers.get('Authorization') || '';
    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const adminClient = createClient(supabaseUrl, serviceRoleKey);

    const { data: userData } = await userClient.auth.getUser();
    const body = await req.json();

    if (body.action === 'create_upload') {
      const contentType = String(body.contentType || '');
      if (!ALLOWED_MIME_TYPES.has(contentType)) {
        return new Response(
          JSON.stringify({ error: 'Only JPEG, PNG, and WebP images are permitted.' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      const ext = contentType === 'image/png' ? 'png' : contentType === 'image/webp' ? 'webp' : 'jpg';
      const ownerScope = userData?.user?.id || 'guest';
      const objectPath = `${ownerScope}/${crypto.randomUUID()}.${ext}`;

      const { data, error } = await adminClient.storage
        .from('customer-customizations')
        .createSignedUploadUrl(objectPath);

      if (error || !data) {
        throw new Error(error?.message || 'Unable to generate upload URL.');
      }

      return new Response(
        JSON.stringify({
          objectPath,
          signedUploadUrl: data.signedUrl,
          token: data.token,
        }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (body.action === 'create_view') {
      const objectPath = String(body.objectPath || '');
      if (!objectPath) {
        return new Response(
          JSON.stringify({ error: 'objectPath is required.' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      // Authorize: must be admin or path owner
      const userId = userData?.user?.id;
      let isAuthorized = false;
      if (userId) {
        if (objectPath.startsWith(`${userId}/`)) {
          isAuthorized = true;
        } else {
          const { data: profile } = await adminClient
            .from('profiles')
            .select('role')
            .eq('id', userId)
            .maybeSingle();
          if (profile?.role === 'admin') {
            isAuthorized = true;
          }
        }
      }

      if (!isAuthorized) {
        return new Response(
          JSON.stringify({ error: 'Unauthorized to access private customization image.' }),
          { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      const { data, error } = await adminClient.storage
        .from('customer-customizations')
        .createSignedUrl(objectPath, 60 * 15); // 15-minute signed URL

      if (error || !data) {
        throw new Error(error?.message || 'Unable to generate signed view URL.');
      }

      return new Response(
        JSON.stringify({ signedUrl: data.signedUrl }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    return new Response(
      JSON.stringify({ error: 'Invalid action.' }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : 'Storage operation failed.' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
