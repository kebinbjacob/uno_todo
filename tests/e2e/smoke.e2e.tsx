import { beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import {
  CART_STORAGE_KEY,
  clearAllStorage,
  createTestImageFile,
  getStoredCart,
  loginAsDevAdmin,
  renderApp,
  resetE2EState,
} from './helpers/e2eHarness';
import {
  findRazorpayIntegrationViolations,
  findRazorpayPackages,
  findRazorpayViolationsInContent,
  listRepoFiles,
  repoFileExists,
} from './helpers/contractHelpers';
import { useAuthStore } from '@/stores/authStore';
import { useCartStore } from '@/stores/cartStore';
import { useUIStore } from '@/stores/uiStore';

describe('EM1 E2E Smoke Suite', () => {
  beforeEach(() => {
    resetE2EState();
  });

  it('renders the UNO TODO storefront home page with brand messaging and seeded collections', async () => {
    renderApp('/');

    expect(
      screen.getByRole('heading', {
        level: 1,
        name: /Everything You Love,\s*All in One Place!/i,
      })
    ).toBeInTheDocument();
    expect(
      await screen.findByText(/Explore Our 15 Collections/i)
    ).toBeInTheDocument();
    expect(
      await screen.findByText(/Welcome to UNO TODO — Bespoke Gifting & Boutique Craft/i)
    ).toBeInTheDocument();
    expect(await screen.findByText(/Flagship Boutique Creations/i)).toBeInTheDocument();
  });

  it('renders the demo catalog at /shop and filters products via user search input', async () => {
    renderApp('/shop');

    expect(await screen.findByText(/All Boutique Creations/i)).toBeInTheDocument();
    expect(await screen.findByText(/10 Creations Found/i)).toBeInTheDocument();
    expect(screen.getByText(/Development Demo Catalog:/i)).toBeInTheDocument();
    expect(
      await screen.findByText(/Artisan Embroidered Linen Tunic & Shirt/i)
    ).toBeInTheDocument();

    const searchInput = screen.getByLabelText('Search products');
    fireEvent.change(searchInput, { target: { value: 'Attar' } });

    expect(
      await screen.findByText(/Royal Oud & Damascus Rose Pure Attar \(12ml\)/i)
    ).toBeInTheDocument();
    await waitFor(() => {
      expect(
        screen.queryByText(/Artisan Embroidered Linen Tunic & Shirt/i)
      ).not.toBeInTheDocument();
    });
  });

  it('redirects unauthenticated /admin access to /admin/login and enters demo admin session on click', async () => {
    renderApp('/admin');

    expect(await screen.findByText(/UNO TODO Admin Portal/i)).toBeInTheDocument();

    const devLoginBtn = screen.getByRole('button', {
      name: /Enter Development Demo Admin Session/i,
    });
    fireEvent.click(devLoginBtn);

    expect(await screen.findByText(/Store Operations Overview/i)).toBeInTheDocument();
    expect(screen.getByText(/Manual Payment Mode/i)).toBeInTheDocument();
  });

  it('allows direct authenticated admin route rendering via loginAsDevAdmin()', async () => {
    const admin = loginAsDevAdmin({ fullName: 'EM1 Smoke Admin' });
    expect(admin.role).toBe('admin');

    renderApp('/admin');

    expect(await screen.findByText(/Store Operations Overview/i)).toBeInTheDocument();
    expect(screen.getByText(/EM1 Smoke Admin/i)).toBeInTheDocument();
  });

  it('isolates state across tests and provides accurate file and cart harness utilities', () => {
    loginAsDevAdmin();
    useUIStore.getState().setIsCartOpen(true);
    useCartStore.getState().addItem({
      id: 'smoke-item-1',
      productId: 'prod-1',
      name: 'Smoke Test Item',
      slug: 'smoke-test-item',
      price: 500,
      imageUrl: '/assets/uno_todo_logo.jpg',
    });

    expect(getStoredCart()).toHaveLength(1);

    // Also verify persisted storage fallback parsing when CART_STORAGE_KEY is populated
    window.localStorage.setItem(
      CART_STORAGE_KEY,
      JSON.stringify({
        state: {
          items: [
            {
              id: 'persisted-1',
              productId: 'prod-2',
              name: 'Persisted Item',
              slug: 'persisted-item',
              price: 999,
              quantity: 2,
              imageUrl: '/assets/uno_todo_logo.jpg',
            },
          ],
        },
        version: 0,
      })
    );
    expect(getStoredCart()).toHaveLength(1);
    expect(getStoredCart()[0].id).toBe('persisted-1');

    resetE2EState();
    expect(useAuthStore.getState().user).toBeNull();
    expect(useAuthStore.getState().initialized).toBe(false);
    expect(useCartStore.getState().items).toHaveLength(0);
    expect(useUIStore.getState().isCartOpen).toBe(false);
    expect(getStoredCart()).toHaveLength(0);

    window.localStorage.setItem('extra_key', '1');
    clearAllStorage();
    expect(window.localStorage.getItem('extra_key')).toBeNull();

    const oversizedFile = createTestImageFile('oversized.png', 'image/png', 6 * 1024 * 1024);
    expect(oversizedFile.name).toBe('oversized.png');
    expect(oversizedFile.type).toBe('image/png');
    expect(oversizedFile.size).toBe(6 * 1024 * 1024);
  });

  it('verifies zero Razorpay dependencies/integrations and baseline Supabase migrations', () => {
    expect(repoFileExists('package.json')).toBe(true);
    expect(repoFileExists('index.html')).toBe(true);

    expect(findRazorpayPackages()).toEqual([]);
    expect(findRazorpayIntegrationViolations()).toEqual([]);
    expect(
      findRazorpayIntegrationViolations([
        'src/pages/AdminDashboard.tsx',
        'src/pages/DesignSystemShowcase.tsx',
        'src/pages/admin/AdminSettingsPage.tsx',
        'supabase/migrations/20261202000001_initial_schema.sql',
        'src/test/BrandDesignSystem.test.tsx',
        'src/test/Phase2CatalogAndAdmin.test.tsx',
      ])
    ).toEqual([]);

    const migrations = listRepoFiles('supabase/migrations', { extensions: ['.sql'] });
    expect(migrations).toContain('supabase/migrations/20261202000001_initial_schema.sql');
    expect(migrations).toContain('supabase/migrations/20261202000002_seed_categories.sql');
    expect(migrations).toContain('supabase/migrations/20261202000003_role_grants.sql');
  });

  it('catches all Razorpay detector bypass vectors without flagging legitimate guardrails', () => {
    // 1. Dynamic import() (single-line and multi-line)
    expect(
      findRazorpayViolationsInContent(
        "const m = await import('razorpay-node');",
        'synthetic-dynamic-import.ts'
      )
    ).toHaveLength(1);
    expect(
      findRazorpayViolationsInContent(
        'const m = await import(\n  `razorpay`\n);',
        'synthetic-dynamic-multiline.ts'
      )
    ).toHaveLength(1);

    // 2. Multi-line static import ... from and export ... from
    const multiLineImport = findRazorpayViolationsInContent(
      "import {\n  create\n} from\n  'razorpay-sdk';",
      'synthetic-multiline-import.ts'
    );
    expect(multiLineImport.length).toBeGreaterThanOrEqual(1);
    expect(multiLineImport[0].line).toBe(1);

    const multiLineExport = findRazorpayViolationsInContent(
      "export {\n  verifyWebhook\n} from\n  'razorpay-webhooks';",
      'synthetic-multiline-export.ts'
    );
    expect(multiLineExport.length).toBeGreaterThanOrEqual(1);
    expect(multiLineExport[0].line).toBe(1);

    // 3. Case-insensitive key, webhook, and payload identifiers
    const identifierViolations = findRazorpayViolationsInContent(
      [
        'const oid = body.razorpay_order_id;',
        'const pid = body.razorpay_payment_id;',
        'const sig = body.razorpay_signature;',
        'const key = config.razorpay_key;',
        'const sec = config.razorpay_secret;',
        "const hdr = req.headers.get('x-razorpay-signature');",
        'const envKey = process.env.VITE_RAZORPAY_KEY;',
        "const liveKey = 'rzp_live_abc123';",
      ].join('\n'),
      'synthetic-identifiers.ts'
    );
    expect(identifierViolations).toHaveLength(8);
    expect(identifierViolations.map((v) => v.line)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);

    // 4. Template literals and relative Razorpay endpoints
    expect(
      findRazorpayViolationsInContent('const method = `razorpay`;', 'synthetic-template.ts')
    ).toHaveLength(1);
    expect(
      findRazorpayViolationsInContent(
        "const res = await fetch('/api/razorpay/orders');",
        'synthetic-endpoint-1.ts'
      )
    ).toHaveLength(1);
    expect(
      findRazorpayViolationsInContent(
        'const url = `/razorpay/${orderId}`;',
        'synthetic-endpoint-2.ts'
      )
    ).toHaveLength(1);

    // 5. No whole-line whitelisting via `'razorpay' in`
    expect(
      findRazorpayViolationsInContent(
        "if ('razorpay' in gateways) { chargeViaGateway('razorpay'); }",
        'synthetic-in-bypass-1.ts'
      )
    ).toHaveLength(1);
    expect(
      findRazorpayViolationsInContent(
        "if ('razorpay' in paymentMethods) { return true; }",
        'synthetic-in-bypass-2.ts'
      )
    ).toHaveLength(1);
    expect(
      findRazorpayViolationsInContent(
        "expect('razorpay' in methods).toBe(false); chargeViaGateway('razorpay');",
        'synthetic-in-bypass-3.ts'
      )
    ).toHaveLength(1);

    // 6. Trailing comment stripping (// and SQL --) preserves URLs and catches bypassed code
    expect(
      findRazorpayViolationsInContent(
        'const pm = { razorpay: { enabled: true } }; // no razorpay',
        'synthetic-comment-bypass.ts'
      )
    ).toHaveLength(1);
    expect(
      findRazorpayViolationsInContent(
        "payment_method text default 'razorpay' -- no razorpay",
        'synthetic-sql-bypass.sql'
      )
    ).toHaveLength(1);
    expect(
      findRazorpayViolationsInContent(
        'const url = "https://checkout.razorpay.com/v1/checkout.js"; // no razorpay',
        'synthetic-url-with-comment.ts'
      )
    ).toHaveLength(1);

    // 7. Legitimate UI guardrail copy, SQL comments, and negative test assertions remain clean
    expect(
      findRazorpayViolationsInContent(
        [
          '// Strict policy: NO Razorpay',
          '<Badge>No Razorpay</Badge>',
          '<h3>Zero Razorpay Dependencies</h3>',
          '<p>Razorpay and automated payment gateways are disabled.</p>',
          "expect('razorpay' in updated.payment_methods).toBe(false);",
          "expect(paymentIds).not.toContain('razorpay');",
        ].join('\n'),
        'synthetic-legit-guardrails.tsx'
      )
    ).toEqual([]);
    expect(
      findRazorpayViolationsInContent(
        '-- Strict Payment Policy: Only cod, manual_upi, bank_transfer, whatsapp supported. NO Razorpay.',
        'synthetic-legit-sql.sql'
      )
    ).toEqual([]);

    // 8. Iteration 2 Challenger & Reviewer bypasses: camelCase, enums, lowercase SDK,
    //    shorthand props, hyphenated strings, relative & multi-line endpoints,
    //    ES2022 string import specifiers, require.resolve, inner expect() calls,
    //    SQL -- scoping, JS/TS regex literals, and JSX apostrophe edge cases
    expect(
      findRazorpayViolationsInContent(
        'const razorpayOrderId = body.razorpayKeyId;\nconst viteRazorpayKey = env.VITE_RAZORPAY;',
        'synthetic-camelcase.ts'
      ).map((v) => v.line)
    ).toEqual([1, 2]);
    expect(
      findRazorpayViolationsInContent(
        'ALTER TABLE orders ADD COLUMN razorpayId text;',
        'synthetic-sql-camelcase.sql'
      )
    ).toHaveLength(1);
    expect(
      findRazorpayViolationsInContent(
        "const gateway = 'razorpay-upi';",
        'synthetic-hyphen-method.ts'
      )
    ).toHaveLength(1);
    expect(
      findRazorpayViolationsInContent(
        "INSERT INTO settings (gateway) VALUES ('razorpay-upi');",
        'synthetic-sql-hyphen.sql'
      )
    ).toHaveLength(1);
    expect(
      findRazorpayViolationsInContent(
        "await fetch('razorpay/orders');",
        'synthetic-relative-no-leading-slash.ts'
      )
    ).toHaveLength(1);
    expect(
      findRazorpayViolationsInContent(
        'const url = `\n  /api/razorpay/orders\n`;',
        'synthetic-multiline-template-url.ts'
      )
    ).toHaveLength(1);
    expect(
      findRazorpayViolationsInContent(
        'const m = PaymentMethod.RAZORPAY;',
        'synthetic-enum.ts'
      )
    ).toHaveLength(1);
    expect(
      findRazorpayViolationsInContent(
        'razorpay.orders.create({ amount: 500 });',
        'synthetic-lowercase-sdk.ts'
      )
    ).toHaveLength(1);
    expect(
      findRazorpayViolationsInContent(
        'const razorpay = initGateway();\nexport default { razorpay };',
        'synthetic-shorthand-single.ts'
      )
    ).toHaveLength(1);
    expect(
      findRazorpayViolationsInContent(
        'export default {\n  a,\n  razorpay,\n  b,\n};',
        'synthetic-shorthand-multi.ts'
      ).map((v) => v.line)
    ).toEqual([3]);
    expect(
      findRazorpayViolationsInContent(
        "import { 'default' as R } from 'razorpay-sdk';",
        'synthetic-es2022-import.ts'
      )
    ).toHaveLength(1);
    expect(
      findRazorpayViolationsInContent(
        "const p = require.resolve('razorpay-sdk');",
        'synthetic-require-resolve.ts'
      )
    ).toHaveLength(1);
    expect(
      findRazorpayViolationsInContent(
        "expect(chargeViaGateway('razorpay')).not.toBe('razorpay');",
        'synthetic-expect-inner-call.ts'
      )
    ).toHaveLength(1);
    expect(
      findRazorpayViolationsInContent(
        "--x; fetch('/api/razorpay/orders');",
        'synthetic-ts-decrement.ts'
      )
    ).toHaveLength(1);
    expect(
      findRazorpayViolationsInContent(
        'const re = /foo/*/g; const pm = { razorpay: { enabled: true } };',
        'synthetic-regex-slash-star.ts'
      )
    ).toHaveLength(1);
    expect(
      findRazorpayViolationsInContent(
        'const re = /http:\\/\\/\\//; const pm = { razorpay: true };',
        'synthetic-regex-escaped-url.ts'
      )
    ).toHaveLength(1);
    expect(
      findRazorpayViolationsInContent(
        'const re = /[/*]/; const pm = { razorpay: true };',
        'synthetic-regex-char-class.ts'
      )
    ).toHaveLength(1);

    // 9. JSX apostrophes, prose commas, and string commas must not trigger false positives
    expect(
      findRazorpayViolationsInContent(
        [
          "<p>Don't pay</p> // https://checkout.razorpay.com/v1/checkout.js",
          '<p>Stripe, Razorpay, and PayPal are disabled.</p>',
          "const obj = { note: 'No, razorpay, here' };",
          'const fn = <T,>(x: T) => x; // https://checkout.razorpay.com/v1/checkout.js',
          'export const Demo = () => (\n  <>\n    <p>It\'s disabled</p>\n  </>\n); // https://checkout.razorpay.com/v1/checkout.js',
        ].join('\n'),
        'synthetic-jsx-apostrophes.tsx'
      )
    ).toEqual([]);
  });
});
