import React, { useState } from 'react';
import { Mail, MessageCircle, Send, CheckCircle2 } from 'lucide-react';
import { InstagramIcon } from '@/components/ui/icons';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/components/ui/use-toast';
import { useAuthStore } from '@/stores/authStore';
import { orderService } from '@/services/orderService';
import { BRAND_IDENTITY } from '@/types/brand';

export const ContactSupportPage: React.FC = () => {
  const { toast } = useToast();
  const user = useAuthStore((s) => s.user);

  const [name, setName] = useState(user?.fullName || '');
  const [email, setEmail] = useState(user?.email || '');
  const [phone, setPhone] = useState('');
  const [orderNumber, setOrderNumber] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await orderService.submitSupportInquiry({
        customer_id: user?.id ?? null,
        name,
        email,
        phone: phone || undefined,
        order_number: orderNumber || undefined,
        subject,
        message,
      });
      setSubmitted(true);
      toast({
        title: 'Inquiry Received',
        description: 'Our boutique concierge will respond shortly.',
        variant: 'success',
      });
    } catch (err) {
      toast({
        title: 'Submission Failed',
        description: err instanceof Error ? err.message : 'Unable to send message.',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="container mx-auto px-4 py-12 max-w-5xl space-y-10">
      <div className="text-center max-w-2xl mx-auto space-y-2">
        <Badge variant="default">Boutique Concierge</Badge>
        <h1 className="font-serif text-3xl sm:text-4xl font-bold text-boutique-text">
          Contact & Support
        </h1>
        <p className="text-xs sm:text-sm text-boutique-muted">
          Questions about custom portraits, bulk gifting, hamper personalization, or manual payment verification? We&apos;re here to help.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5 space-y-4">
          <Card className="p-6 border-flamingo-100 space-y-4">
            <h2 className="font-serif text-xl font-bold text-boutique-text">Direct Channels</h2>
            <a
              href={`mailto:${BRAND_IDENTITY.email}`}
              className="flex items-center gap-3 p-3 rounded-2xl bg-flamingo-50/70 border border-flamingo-100 text-xs hover:border-flamingo-300 transition-colors"
            >
              <Mail className="h-4 w-4 text-rose-accent shrink-0" />
              <div>
                <p className="font-semibold text-boutique-text">Email Support</p>
                <p className="text-boutique-muted">{BRAND_IDENTITY.email}</p>
              </div>
            </a>

            <a
              href={BRAND_IDENTITY.instagram}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-3 p-3 rounded-2xl bg-flamingo-50/70 border border-flamingo-100 text-xs hover:border-flamingo-300 transition-colors"
            >
              <InstagramIcon className="h-4 w-4 text-rose-accent shrink-0" />
              <div>
                <p className="font-semibold text-boutique-text">Instagram</p>
                <p className="text-boutique-muted">@uno_todo_</p>
              </div>
            </a>

            <a
              href={`https://wa.me/918111912582?text=${encodeURIComponent('Hello UNO TODO, I need assistance with my order.')}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-3 p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs hover:bg-emerald-100 transition-colors"
            >
              <MessageCircle className="h-4 w-4 text-emerald-700 shrink-0" />
              <div>
                <p className="font-semibold text-emerald-900">WhatsApp Concierge</p>
                <p className="text-emerald-700">Chat directly with our gifting team</p>
              </div>
            </a>
          </Card>
        </div>

        <div className="lg:col-span-7">
          <Card className="p-6 sm:p-8 border-flamingo-200 shadow-soft">
            {submitted ? (
              <div className="py-10 text-center space-y-3">
                <CheckCircle2 className="h-12 w-12 text-emerald-600 mx-auto" />
                <h3 className="font-serif text-2xl font-bold text-boutique-text">
                  Message Sent!
                </h3>
                <p className="text-xs text-boutique-muted max-w-md mx-auto">
                  Thank you for reaching out. Our team will reply to <strong>{email}</strong> as soon as possible.
                </p>
                <Button variant="outline" size="sm" onClick={() => setSubmitted(false)}>
                  Send Another Inquiry
                </Button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold">Your Name</label>
                    <Input value={name} onChange={(e) => setName(e.target.value)} required />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-semibold">Email Address</label>
                    <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold">Phone (Optional)</label>
                    <Input value={phone} onChange={(e) => setPhone(e.target.value)} />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-semibold">Order Number (Optional)</label>
                    <Input value={orderNumber} onChange={(e) => setOrderNumber(e.target.value)} placeholder="UNO-2026-..." />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold">Subject</label>
                  <Input value={subject} onChange={(e) => setSubject(e.target.value)} required placeholder="Custom portrait, hamper inquiry, payment check..." />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold">Message</label>
                  <textarea
                    rows={4}
                    required
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    className="w-full rounded-2xl border border-flamingo-200 bg-white px-4 py-2.5 text-sm focus:border-flamingo-400 focus:outline-none focus:ring-2 focus:ring-flamingo-400"
                    placeholder="Tell us how we can help..."
                  />
                </div>

                <Button type="submit" variant="luxury" size="lg" disabled={isSubmitting} className="w-full gap-2">
                  <Send className="h-4 w-4" />
                  {isSubmitting ? 'Sending...' : 'Submit Inquiry'}
                </Button>
              </form>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
};
