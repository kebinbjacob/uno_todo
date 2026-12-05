// Supabase Edge Function: signed-upload-url
// Generates authorized signed upload & short-lived signed view URLs for private customer-uploaded images.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Max-Age': '86400',
};

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
]);

const ALLOWED_BUCKETS = new Set([
  'customer-customizations',
  'payment-proofs',
]);

const MAX_UPLOAD_SIZE_BYTES = 5 * 1024 * 1024;

function isValidFileName(fileName: string): boolean {
  if (!fileName || fileName.length > 255) return false;
  if (/[\x00-\x1f\x7f]/.test(fileName)) return false;
  if (fileName.includes('/') || fileName.includes('\\') || fileName.includes('..')) {
    return false;
  }
  return true;
}

function isSafeObjectPath(objectPath: string): boolean {
  if (!objectPath || objectPath.length > 512) return false;
  if (
    objectPath.includes('\0') ||
    objectPath.includes('\\') ||
    objectPath.includes('..') ||
    objectPath.includes('//') ||
    objectPath.startsWith('/') ||
    /%2e|%2f|%5c/i.test(objectPath)
  ) {
    return false;
  }
  if (!/^[a-zA-Z0-9_-]+(?:\/[a-zA-Z0-9._-]+)+$/.test(objectPath)) {
    return false;
  }
  const segments = objectPath.split('/');
  return segments.every((seg) => seg.length > 0 && seg !== '.' && seg !== '..');
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders });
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

    let body: Record<string, unknown>;
    try {
      const parsed = await req.json();
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        return new Response(
          JSON.stringify({ error: 'Invalid request body.' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      body = parsed as Record<string, unknown>;
    } catch {
      return new Response(
        JSON.stringify({ error: 'Invalid request body.' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const bucket = body.bucket ? String(body.bucket) : 'customer-customizations';
    if (!ALLOWED_BUCKETS.has(bucket)) {
      return new Response(
        JSON.stringify({ error: 'Invalid storage bucket.' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (body.action === 'create_upload') {
      const contentType = String(body.contentType || '');
      if (!ALLOWED_MIME_TYPES.has(contentType)) {
        return new Response(
          JSON.stringify({ error: 'Only JPEG, PNG, and WebP images are permitted.' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      if (body.fileName !== undefined && body.fileName !== null) {
        if (!isValidFileName(String(body.fileName))) {
          return new Response(
            JSON.stringify({ error: 'Invalid fileName.' }),
            { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }
      }

      if (body.fileSize !== undefined && body.fileSize !== null) {
        const size = Number(body.fileSize);
        if (!Number.isFinite(size) || size <= 0 || size > MAX_UPLOAD_SIZE_BYTES) {
          return new Response(
            JSON.stringify({ error: 'Image file size must be 5 MB or smaller.' }),
            { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }
      }

      let cleanScope = '';
      if (body.scopePrefix !== undefined && body.scopePrefix !== null && String(body.scopePrefix).length > 0) {
        const rawScope = String(body.scopePrefix);
        if (!/^[a-zA-Z0-9_-]{1,40}$/.test(rawScope)) {
          return new Response(
            JSON.stringify({ error: 'Invalid scopePrefix.' }),
            { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }
        cleanScope = rawScope;
      }

      const ext = contentType === 'image/png' ? 'png' : contentType === 'image/webp' ? 'webp' : 'jpg';
      const ownerScope = userData?.user?.id || 'guest';
      const objectPath = cleanScope
        ? `${ownerScope}/${cleanScope}/${crypto.randomUUID()}.${ext}`
        : `${ownerScope}/${crypto.randomUUID()}.${ext}`;

      const { data, error } = await adminClient.storage
        .from(bucket)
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

      if (!isSafeObjectPath(objectPath)) {
        return new Response(
          JSON.stringify({ error: 'Invalid objectPath.' }),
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
          JSON.stringify({ error: 'Unauthorized to access private asset.' }),
          { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      const { data, error } = await adminClient.storage
        .from(bucket)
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
