import React from 'react';
import { JsonLd } from '@/components/seo/JsonLd';
import { Card } from '@/components/ui/card';

const FAQ_ITEMS = [
  {
    question: 'What is the typical delivery time for UNO TODO orders?',
    answer:
      'Ready-to-ship items and standard hampers dispatch within 2–3 business days. Personalized items such as custom portraits and embroidered apparel take 4–7 business days to craft, plus 3–5 days for delivery depending on your location in India.',
  },
  {
    question: 'How does the customization process work?',
    answer:
      'On any customizable product page, you can enter your custom text, select preferred colors or variants, and upload reference photos directly. For custom portraits and bespoke hampers, we share a digital preview for your approval before we finalize and ship.',
  },
  {
    question: 'Do you ship across India?',
    answer:
      'Yes, we ship pan-India to all serviceable pin codes. Every order is packed in protective, gift-ready packaging and includes a tracking link once dispatched.',
  },
  {
    question: 'What is your return and replacement policy?',
    answer:
      'Because personalized gifts are custom-made to order, they are not eligible for general returns. However, if your order arrives damaged or with a craftsmanship defect, please contact us within 48 hours of delivery with photos and we will arrange a free replacement.',
  },
];

export const FaqSection: React.FC = () => {
  return (
    <section className="container mx-auto px-4 space-y-8" aria-labelledby="faq-heading">
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: FAQ_ITEMS.map((item) => ({
            '@type': 'Question',
            name: item.question,
            acceptedAnswer: {
              '@type': 'Answer',
              text: item.answer,
            },
          })),
        }}
      />

      <div className="text-center space-y-2 max-w-2xl mx-auto">
        <h2 id="faq-heading" className="font-serif text-3xl sm:text-4xl font-bold text-boutique-text">
          Frequently Asked Questions
        </h2>
        <p className="text-sm text-boutique-muted">
          Everything you need to know about crafting, customization, and delivery across India.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-5xl mx-auto">
        {FAQ_ITEMS.map((item) => (
          <Card key={item.question} className="p-6 space-y-2 border-flamingo-100">
            <h3 className="font-serif text-lg font-semibold text-boutique-text">
              {item.question}
            </h3>
            <p className="text-sm text-boutique-muted leading-relaxed">{item.answer}</p>
          </Card>
        ))}
      </div>
    </section>
  );
};
