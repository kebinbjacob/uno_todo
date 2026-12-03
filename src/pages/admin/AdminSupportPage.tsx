import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  MessageSquare,
  Search,
  RefreshCw,
  Mail,
  Phone,
  ShoppingBag,
  Clock,
  CheckCircle2,
  MessageCircle,
} from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/components/ui/use-toast';
import { orderService } from '@/services/orderService';
type SupportInquiry = Awaited<ReturnType<typeof orderService.getSupportInquiries>>[number];

const STATUS_BADGE: Record<
  SupportInquiry['status'],
  { label: string; variant: 'gold' | 'default' | 'success' }
> = {
  open: { label: 'Open', variant: 'gold' },
  in_progress: { label: 'In Progress', variant: 'default' },
  resolved: { label: 'Resolved', variant: 'success' },
};

export const AdminSupportPage: React.FC = () => {
  const { toast } = useToast();
  const [inquiries, setInquiries] = useState<SupportInquiry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | SupportInquiry['status']>('all');
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const loadInquiries = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await orderService.getSupportInquiries();
      setInquiries(data);
    } catch (err) {
      toast({
        title: 'Failed to load support messages',
        description: err instanceof Error ? err.message : 'Unable to fetch inquiries.',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    void loadInquiries();
  }, [loadInquiries]);

  const handleStatusChange = async (id: string, status: SupportInquiry['status']) => {
    setUpdatingId(id);
    try {
      const updated = await orderService.updateSupportInquiryStatus(id, status);
      setInquiries((prev) => prev.map((item) => (item.id === id ? updated : item)));
      toast({
        title: 'Status Updated',
        description: `Inquiry marked as ${STATUS_BADGE[status].label}.`,
        variant: 'success',
      });
    } catch (err) {
      toast({
        title: 'Update Failed',
        description: err instanceof Error ? err.message : 'Could not update status.',
        variant: 'destructive',
      });
    } finally {
      setUpdatingId(null);
    }
  };

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return inquiries.filter((item) => {
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.email.toLowerCase().includes(q) ||
        item.subject.toLowerCase().includes(q) ||
        item.message.toLowerCase().includes(q) ||
        (item.order_number && item.order_number.toLowerCase().includes(q)) ||
        (item.phone && item.phone.toLowerCase().includes(q))
      );
    });
  }, [inquiries, searchQuery, statusFilter]);

  const counts = useMemo(() => {
    return {
      all: inquiries.length,
      open: inquiries.filter((i) => i.status === 'open').length,
      in_progress: inquiries.filter((i) => i.status === 'in_progress').length,
      resolved: inquiries.filter((i) => i.status === 'resolved').length,
    };
  }, [inquiries]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-boutique-text flex items-center gap-2.5">
            <MessageSquare className="h-6 w-6 text-rose-accent" />
            Support Messages
          </h1>
          <p className="text-xs sm:text-sm text-boutique-muted mt-1">
            View and manage customer inquiries submitted from the Contact &amp; Support page.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={loadInquiries}
          disabled={isLoading}
          className="gap-2 self-start sm:self-auto"
        >
          <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      {/* Filters */}
      <Card className="p-4 border-flamingo-100 flex flex-col md:flex-row gap-4 items-stretch md:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-boutique-muted" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by name, email, order #, subject..."
            className="pl-9 text-xs sm:text-sm"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {(
            [
              { key: 'all', label: `All (${counts.all})` },
              { key: 'open', label: `Open (${counts.open})` },
              { key: 'in_progress', label: `In Progress (${counts.in_progress})` },
              { key: 'resolved', label: `Resolved (${counts.resolved})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setStatusFilter(tab.key)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                statusFilter === tab.key
                  ? 'bg-rose-accent text-white shadow-sm'
                  : 'bg-flamingo-50 text-boutique-muted hover:bg-flamingo-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </Card>

      {/* List */}
      {isLoading ? (
        <Card className="p-10 text-center text-sm text-boutique-muted border-flamingo-100">
          Loading support messages...
        </Card>
      ) : filtered.length === 0 ? (
        <Card className="p-10 text-center space-y-2 border-flamingo-100">
          <MessageSquare className="h-8 w-8 text-flamingo-300 mx-auto" />
          <p className="font-serif text-lg font-semibold text-boutique-text">
            No support messages found
          </p>
          <p className="text-xs text-boutique-muted">
            {inquiries.length === 0
              ? 'Customer inquiries submitted via Contact & Support will appear here.'
              : 'Try adjusting your search or status filter.'}
          </p>
        </Card>
      ) : (
        <div className="space-y-4">
          {filtered.map((inquiry) => {
            const badge = STATUS_BADGE[inquiry.status];
            const phoneDigits = inquiry.phone?.replace(/\D/g, '') || '';
            return (
              <Card
                key={inquiry.id}
                className="p-5 border-flamingo-100 space-y-4 hover:border-flamingo-200 transition-colors"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-serif text-base sm:text-lg font-bold text-boutique-text">
                        {inquiry.subject}
                      </h3>
                      <Badge variant={badge.variant}>{badge.label}</Badge>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-boutique-muted">
                      <span className="font-semibold text-boutique-text">{inquiry.name}</span>
                      <a
                        href={`mailto:${inquiry.email}`}
                        className="inline-flex items-center gap-1 hover:text-rose-accent"
                      >
                        <Mail className="h-3.5 w-3.5" />
                        {inquiry.email}
                      </a>
                      {inquiry.phone && (
                        <span className="inline-flex items-center gap-1">
                          <Phone className="h-3.5 w-3.5" />
                          {inquiry.phone}
                        </span>
                      )}
                      {inquiry.order_number && (
                        <span className="inline-flex items-center gap-1 font-mono text-rose-accent">
                          <ShoppingBag className="h-3.5 w-3.5" />
                          {inquiry.order_number}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" />
                        {new Date(inquiry.created_at).toLocaleString()}
                      </span>
                    </div>
                  </div>

                  {/* Quick Reply & Status Actions */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <a
                      href={`mailto:${inquiry.email}?subject=${encodeURIComponent(`Re: ${inquiry.subject}`)}`}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-flamingo-50 text-xs font-semibold text-boutique-text hover:bg-flamingo-100 transition-colors"
                    >
                      <Mail className="h-3.5 w-3.5 text-rose-accent" />
                      Email
                    </a>
                    {phoneDigits && (
                      <a
                        href={`https://wa.me/${phoneDigits}?text=${encodeURIComponent(
                          `Hello ${inquiry.name}, regarding your UNO TODO inquiry "${inquiry.subject}": `
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 transition-colors"
                      >
                        <MessageCircle className="h-3.5 w-3.5 text-emerald-600" />
                        WhatsApp
                      </a>
                    )}
                  </div>
                </div>

                <p className="text-xs sm:text-sm text-boutique-text bg-flamingo-50/50 border border-flamingo-100 rounded-xl p-3.5 whitespace-pre-wrap leading-relaxed">
                  {inquiry.message}
                </p>

                <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                  {(['open', 'in_progress', 'resolved'] as const).map((status) => (
                    <Button
                      key={status}
                      variant={inquiry.status === status ? 'luxury' : 'outline'}
                      size="sm"
                      disabled={updatingId === inquiry.id || inquiry.status === status}
                      onClick={() => handleStatusChange(inquiry.id, status)}
                      className="text-xs gap-1.5 h-8"
                    >
                      {status === 'resolved' && <CheckCircle2 className="h-3.5 w-3.5" />}
                      {STATUS_BADGE[status].label}
                    </Button>
                  ))}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};
