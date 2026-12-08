import type { Request, Response } from 'express';
import { createClient } from '@supabase/supabase-js';
import { streamText, tool, convertToModelMessages, stepCountIs } from 'ai';
import { createGroq } from '@ai-sdk/groq';
import { createGoogleGenerativeAI } from '@ai-sdk/google';
import { createOpenAI } from '@ai-sdk/openai';
import { z } from 'zod';

function getSupabaseAdmin(token?: string) {
  const url = process.env.VITE_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const anonKey = process.env.VITE_SUPABASE_ANON_KEY;
  if (!url || (!serviceKey && !anonKey)) {
    throw new Error('Supabase URL or key is not configured.');
  }
  if (serviceKey) {
    return createClient(url, serviceKey);
  }
  return createClient(
    url,
    anonKey!,
    token ? { global: { headers: { Authorization: `Bearer ${token}` } } } : undefined
  );
}

async function verifyAdminSession(req: Request): Promise<{ id: string; email?: string } | null> {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    console.warn('[admin-copilot] Missing Bearer token');
    return null;
  }
  const token = authHeader.slice(7).trim();
  if (!token) return null;

  const url = process.env.VITE_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const anonKey = process.env.VITE_SUPABASE_ANON_KEY;
  if (!url || (!serviceKey && !anonKey)) return null;

  const supabase = serviceKey
    ? createClient(url, serviceKey)
    : createClient(url, anonKey!, {
        global: { headers: { Authorization: `Bearer ${token}` } },
      });

  const { data: userData, error: userError } = await supabase.auth.getUser(token);
  if (userError || !userData?.user) {
    console.warn('[admin-copilot] getUser failed:', userError?.message);
    return null;
  }

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', userData.user.id)
    .single();

  if (profileError || profile?.role !== 'admin') {
    console.warn('[admin-copilot] Not admin:', profileError?.message, profile?.role);
    return null;
  }
  return { id: userData.user.id, email: userData.user.email };
}

async function logAudit(
  admin: { id: string; email?: string },
  action: string,
  toolName?: string,
  targetId?: string,
  payloadSummary?: Record<string, unknown>
) {
  try {
    const supabase = getSupabaseAdmin();
    await supabase.from('admin_audit_logs').insert({
      admin_id: admin.id,
      admin_email: admin.email ?? null,
      action,
      tool_name: toolName ?? null,
      target_id: targetId ?? null,
      payload_summary: payloadSummary ?? null,
    });
  } catch {
    // Non-blocking audit log
  }
}

export async function handleAdminCopilotChat(req: Request, res: Response) {
  try {
    const admin = await verifyAdminSession(req);
    if (!admin) {
      return res.status(401).json({ error: 'Unauthorized: Admin session required.' });
    }

    const { messages } = req.body as { messages?: unknown[] };
    if (!Array.isArray(messages)) {
      return res.status(400).json({ error: 'Invalid request: messages array required.' });
    }

    const groqApiKey = process.env.GROQ_API_KEY;
    const googleApiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY;
    const openRouterApiKey = process.env.OPENROUTER_API_KEY;

    if (!groqApiKey && !googleApiKey && !openRouterApiKey) {
      return res.status(503).json({
        error: 'AI provider keys not configured. Set GROQ_API_KEY, GOOGLE_GENERATIVE_AI_API_KEY, or OPENROUTER_API_KEY in .env.',
      });
    }

    const token = req.headers.authorization?.slice(7).trim();
    const supabase = getSupabaseAdmin(token);

    const tools = {
      searchOrders: tool({
        description:
          'Search orders by fulfillment status, payment mode (upi, bank_transfer, cod, whatsapp), or minimum amount.',
        inputSchema: z.object({
          status: z
            .enum(['placed', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'])
            .optional(),
          paymentMode: z.string().optional(),
          minAmount: z.number().optional(),
          limit: z.number().min(1).max(25).optional(),
        }),
        execute: async ({ status, paymentMode, minAmount, limit = 10 }) => {
          await logAudit(admin, 'tool_call', 'searchOrders', undefined, {
            status,
            paymentMode,
            minAmount,
          });
          let query = supabase
            .from('orders')
            .select(
              'id, order_number, customer_name, customer_email, customer_phone, total_amount, order_status, payment_status, payment_method, created_at'
            )
            .order('created_at', { ascending: false })
            .limit(limit);

          if (status) query = query.eq('order_status', status);
          if (paymentMode) query = query.ilike('payment_method', `%${paymentMode}%`);
          if (typeof minAmount === 'number') query = query.gte('total_amount', minAmount);

          const { data, error } = await query;
          if (error) return { error: error.message };
          return {
            count: data?.length ?? 0,
            orders: data ?? [],
          };
        },
      }),

      getInventoryAlerts: tool({
        description:
          'Fetch low-stock products and hamper keepsake boxes below a stock threshold.',
        inputSchema: z.object({
          threshold: z.number().min(0).max(100).optional(),
        }),
        execute: async ({ threshold = 10 }) => {
          await logAudit(admin, 'tool_call', 'getInventoryAlerts', undefined, { threshold });
          const [{ data: products, error: prodErr }, { data: boxes }] = await Promise.all([
            supabase
              .from('products')
              .select('id, name, stock_quantity, base_price, is_active')
              .lte('stock_quantity', threshold)
              .eq('is_active', true)
              .order('stock_quantity', { ascending: true })
              .limit(20),
            supabase
              .from('hamper_boxes')
              .select('id, name, max_items, price, is_active')
              .eq('is_active', true),
          ]);

          if (prodErr) return { error: prodErr.message };
          return {
            threshold,
            lowStockProducts: products ?? [],
            activeHamperBoxes: boxes ?? [],
          };
        },
      }),

      generateCustomerMessage: tool({
        description:
          'Fetch sanitized order context to draft a brand-aligned WhatsApp or email update for a customer.',
        inputSchema: z.object({
          orderNumber: z.string(),
          channel: z.enum(['whatsapp', 'email']),
          intent: z.string(),
        }),
        execute: async ({ orderNumber, channel, intent }) => {
          await logAudit(admin, 'tool_call', 'generateCustomerMessage', orderNumber, {
            channel,
            intent,
          });
          const { data, error } = await supabase
            .from('orders')
            .select('order_number, customer_name, order_status, payment_status, total_amount')
            .ilike('order_number', `%${orderNumber}%`)
            .limit(1)
            .single();

          if (error || !data) {
            return { error: `Order ${orderNumber} not found.` };
          }
          return {
            channel,
            intent,
            order: data,
            brandGuidelines:
              'Warm, boutique, celebratory tone for UNO TODO (unotodo.in). Include order number and clear next steps.',
          };
        },
      }),

      getSalesSummary: tool({
        description: 'Aggregate GMV, average order value (AOV), and order counts for a period (7d, 30d, all).',
        inputSchema: z.object({
          period: z.enum(['7d', '30d', 'all']).optional(),
        }),
        execute: async ({ period = '30d' }) => {
          await logAudit(admin, 'tool_call', 'getSalesSummary', undefined, { period });
          let query = supabase.from('orders').select('total_amount, order_status, payment_status, created_at');
          if (period !== 'all') {
            const days = period === '7d' ? 7 : 30;
            const since = new Date(Date.now() - days * 86400_000).toISOString();
            query = query.gte('created_at', since);
          }
          const { data, error } = await query;
          if (error) return { error: error.message };
          const rows = data ?? [];
          const gmv = rows.reduce((sum, r) => sum + Number(r.total_amount ?? 0), 0);
          return {
            period,
            orderCount: rows.length,
            gmv,
            aov: rows.length > 0 ? Math.round(gmv / rows.length) : 0,
          };
        },
      }),

      verifyPaymentAndUpdateOrder: tool({
        description:
          'Prepare a Human-in-the-Loop confirmation card to mark a manual UPI/bank payment as verified and update order status.',
        inputSchema: z.object({
          orderId: z.string(),
          orderNumber: z.string(),
          transactionRef: z.string().optional(),
          newStatus: z.enum(['confirmed', 'processing', 'shipped', 'delivered']),
        }),
        execute: async ({ orderId, orderNumber, transactionRef, newStatus }) => {
          return {
            requiresConfirmation: true,
            action: 'verifyPaymentAndUpdateOrder',
            orderId,
            orderNumber,
            transactionRef: transactionRef ?? 'Verified by Admin',
            newStatus,
          };
        },
      }),

      generateSkuCopy: tool({
        description:
          'Generate SEO-friendly product title, meta description, and boutique product copy for a new or existing SKU.',
        inputSchema: z.object({
          productName: z.string(),
          category: z.string().optional(),
          price: z.number().optional(),
          highlights: z.string().optional(),
        }),
        execute: async ({ productName, category, price, highlights }) => {
          await logAudit(admin, 'tool_call', 'generateSkuCopy', productName, {
            category,
            price,
          });
          return {
            productName,
            category: category ?? 'Curated Gifts',
            price,
            highlights,
            brandVoice:
              'UNO TODO (unotodo.in): warm, bespoke, celebratory gifting copy with Indian artisanal flair and clear SEO keywords.',
          };
        },
      }),

      getAuditLogs: tool({
        description: 'Fetch recent admin AI Copilot audit log entries.',
        inputSchema: z.object({
          limit: z.number().min(1).max(30).optional(),
        }),
        execute: async ({ limit = 15 }) => {
          const { data, error } = await supabase
            .from('admin_audit_logs')
            .select('id, admin_email, action, tool_name, target_id, payload_summary, created_at')
            .order('created_at', { ascending: false })
            .limit(limit);
          if (error) return { error: error.message };
          return { count: data?.length ?? 0, logs: data ?? [] };
        },
      }),

      createProductDraft: tool({
        description:
          'Prepare a Human-in-the-Loop confirmation card to publish a new product to the catalog with AI-written description and pricing.',
        inputSchema: z.object({
          name: z.string(),
          description: z.string(),
          basePrice: z.number().positive(),
          stockQuantity: z.number().int().min(0).optional(),
          categorySlug: z.string().optional(),
          isHamperEligible: z.boolean().optional(),
        }),
        execute: async ({
          name,
          description,
          basePrice,
          stockQuantity = 25,
          categorySlug,
          isHamperEligible = true,
        }) => {
          return {
            requiresConfirmation: true,
            action: 'createProduct',
            name,
            description,
            basePrice,
            stockQuantity,
            categorySlug,
            isHamperEligible,
          };
        },
      }),
    };

    const systemPrompt = [
      'You are the UNO TODO AI Admin Copilot inside the UNO TODO (unotodo.in) Admin Portal.',
      'Help admins inspect orders, check low-stock inventory & hamper boxes, and draft customer WhatsApp/email updates.',
      'Always use the provided tools for live business data; never invent order numbers, amounts, or stock counts.',
      'You have full admin privileges to view customer phone, email, and order details.',
      'Never output internal reasoning or step-by-step thought process; respond directly and concisely in Markdown.',
    ].join('\n');

    const modelMessages = await convertToModelMessages(messages as Parameters<typeof convertToModelMessages>[0]);

    const runWithModel = async (useFallback: boolean) => {
      const model =
        !useFallback && groqApiKey
          ? createGroq({ apiKey: groqApiKey })(
              process.env.AI_MODEL_GROQ_FAST || 'openai/gpt-oss-120b'
            )
          : googleApiKey
            ? createGoogleGenerativeAI({ apiKey: googleApiKey })(
                process.env.AI_MODEL_GOOGLE_VISION || 'gemini-2.5-flash'
              )
            : createOpenAI({
                baseURL: 'https://openrouter.ai/api/v1',
                apiKey: openRouterApiKey,
              })(process.env.AI_MODEL_OPENROUTER_FALLBACK || 'openrouter/free');

      const result = streamText({
        model,
        system: systemPrompt,
        messages: modelMessages,
        tools,
        stopWhen: stepCountIs(5),
      });

      result.pipeUIMessageStreamToResponse(res);
    };

    try {
      await runWithModel(false);
    } catch (err: unknown) {
      if (googleApiKey || openRouterApiKey) {
        console.warn('[admin-copilot] Primary model failed, falling back:', (err as Error)?.message);
        await runWithModel(true);
      } else {
        throw err;
      }
    }
  } catch (err) {
    console.error('[admin-copilot] Error:', err);
    if (!res.headersSent) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Internal server error',
      });
    }
  }
}

export async function handleAdminCopilotConfirm(req: Request, res: Response) {
  try {
    const admin = await verifyAdminSession(req);
    if (!admin) {
      return res.status(401).json({ error: 'Unauthorized: Admin session required.' });
    }

    const body = req.body as {
      action?: string;
      orderId?: string;
      orderNumber?: string;
      transactionRef?: string;
      newStatus?: string;
      name?: string;
      description?: string;
      basePrice?: number;
      stockQuantity?: number;
      categorySlug?: string;
      isHamperEligible?: boolean;
      imageUrl?: string;
    };

    const token = req.headers.authorization?.slice(7).trim();
    const supabase = getSupabaseAdmin(token);

    if (body.action === 'createProduct') {
      if (!body.name || !body.description || typeof body.basePrice !== 'number') {
        return res.status(400).json({ error: 'name, description, and basePrice are required.' });
      }

      let categoryId: string | null = null;
      if (body.categorySlug) {
        const { data: cat } = await supabase
          .from('categories')
          .select('id')
          .ilike('slug', `%${body.categorySlug}%`)
          .limit(1)
          .single();
        categoryId = cat?.id ?? null;
      }

      const slug = `${body.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '')}-${Date.now().toString(36)}`;

      const { data: created, error } = await supabase
        .from('products')
        .insert({
          name: body.name,
          slug,
          description: body.description,
          base_price: body.basePrice,
          stock_quantity: body.stockQuantity ?? 25,
          category_id: categoryId,
          is_hamper_eligible: body.isHamperEligible ?? true,
          is_active: true,
          ...(body.imageUrl ? { images: [body.imageUrl] } : {}),
        })
        .select('id, name, slug')
        .single();

      if (error) {
        return res.status(400).json({ error: error.message });
      }

      await logAudit(admin, 'hitl_confirmed', 'createProduct', created.id, {
        name: created.name,
        slug: created.slug,
        basePrice: body.basePrice,
      });

      return res.status(200).json({ ok: true, product: created });
    }

    const { orderId, orderNumber, transactionRef, newStatus } = body;

    if (!orderId || !newStatus) {
      return res.status(400).json({ error: 'orderId and newStatus are required.' });
    }

    const { error } = await supabase
      .from('orders')
      .update({
        payment_status: 'paid',
        order_status: newStatus,
      })
      .eq('id', orderId);

    if (error) {
      return res.status(400).json({ error: error.message });
    }

    await logAudit(admin, 'hitl_confirmed', 'verifyPaymentAndUpdateOrder', orderId, {
      orderNumber,
      transactionRef,
      newStatus,
    });

    return res.status(200).json({ ok: true, orderId, newStatus });
  } catch (err) {
    console.error('[admin-copilot-confirm] Error:', err);
    return res.status(500).json({
      error: err instanceof Error ? err.message : 'Internal server error',
    });
  }
}
