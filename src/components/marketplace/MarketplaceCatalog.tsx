"use client";

import { useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { CheckCircle2, MapPin, Send, X } from "lucide-react";
import { ProducePlate } from "@/components/illustrations/ProducePlate";
import { PageContainer } from "@/components/layout/PageContainer";
import { Button, getButtonClasses } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { FormField } from "@/components/ui/FormField";
import { InformationRow } from "@/components/ui/InformationRow";
import { SearchInput } from "@/components/ui/SearchInput";
import { StatusIndicator } from "@/components/ui/StatusIndicator";
import {
  MARKETPLACE_PREVIEW_PRODUCTS,
  type MarketplaceProductItem,
} from "@/data/samagna";

const CATEGORIES = ["All", "Wild Honey", "Tamarind", "Mahua", "Sal Seeds"];

export function MarketplaceCatalog() {
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [enquiryProduct, setEnquiryProduct] =
    useState<MarketplaceProductItem | null>(null);
  const [buyerName, setBuyerName] = useState("");
  const [quantityKg, setQuantityKg] = useState("");
  const [enquiryNote, setEnquiryNote] = useState("");
  const [enquirySent, setEnquirySent] = useState(false);

  const filteredProducts = useMemo(() => {
    const query = search.trim().toLowerCase();
    return MARKETPLACE_PREVIEW_PRODUCTS.filter((item) => {
      const matchesCategory =
        selectedCategory === "All" || item.category === selectedCategory;
      const matchesSearch =
        !query ||
        item.name.toLowerCase().includes(query) ||
        item.localName.toLowerCase().includes(query) ||
        item.originDistrict.toLowerCase().includes(query) ||
        item.shgSource.toLowerCase().includes(query);
      return matchesCategory && matchesSearch;
    });
  }, [search, selectedCategory]);

  const handleEnquirySubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!buyerName.trim() || !quantityKg.trim()) return;
    setEnquirySent(true);
  };

  return (
    <PageContainer spacing="default">
      {/* Header */}
      <div className="border-b border-warm-border pb-6">
        <p className="font-ui-heading text-xs font-bold uppercase tracking-[0.14em] text-canopy-800">
          SAMAGNA Marketplace &bull; Tactile Commerce (Demo Catalog)
        </p>
        <h1 className="mt-2 font-display text-3xl font-normal text-forest-950 sm:text-4xl">
          Verified Forest Produce from Community Collectives
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-earth-700 sm:text-base">
          Browse demonstration produce lots with clear origin, grade, weight,
          and price reference. All listings below use demo data.
        </p>
      </div>

      {/* Filter & Search Bar */}
      <div className="mt-6 flex flex-col gap-4 rounded-lg border border-warm-border bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by produce type">
          {CATEGORIES.map((category) => {
            const active = selectedCategory === category;
            return (
              <button
                key={category}
                type="button"
                onClick={() => setSelectedCategory(category)}
                className={`min-h-[40px] rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? "bg-forest-950 text-ivory-50"
                    : "border border-warm-border bg-ivory-50 text-forest-950 hover:bg-sand-100"
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>

        <div className="w-full sm:w-72">
          <SearchInput
            id="marketplace-search"
            value={search}
            onChange={setSearch}
            placeholder="Search produce, local name, district..."
            label="Search forest produce"
          />
        </div>
      </div>

      {/* Product Grid */}
      {filteredProducts.length === 0 ? (
        <div className="mt-8">
          <EmptyState
            illustration="marketplace"
            title="No produce matches your search"
            description="Try clearing the search box or choosing All produce types."
            action={
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setSelectedCategory("All");
                }}
                className="min-h-[44px] rounded-md bg-forest-950 px-4 py-2 text-sm font-semibold text-ivory-50"
              >
                Show All Produce
              </button>
            }
          />
        </div>
      ) : (
        <div className="mt-8 grid gap-6 md:grid-cols-2">
          {filteredProducts.map((product) => (
            <article
              key={product.id}
              className="flex flex-col overflow-hidden rounded-lg border border-warm-border bg-white"
            >
              <div className="relative aspect-[16/10] w-full border-b border-warm-border bg-ivory-50">
                <ProducePlate
                  produceId={product.visualKey}
                  title={product.name}
                />
              </div>

              <div className="flex flex-1 flex-col justify-between p-6">
                <div>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h2 className="font-display text-2xl font-normal text-forest-950">
                        {product.name}
                      </h2>
                      <p className="mt-0.5 text-sm font-medium text-canopy-800">
                        Local name: {product.localName}
                      </p>
                    </div>
                    <StatusIndicator
                      tone={
                        product.availabilityStatus.includes("Limited")
                          ? "warning"
                          : "success"
                      }
                      label={product.availabilityStatus}
                    />
                  </div>

                  <p className="mt-3 text-sm leading-relaxed text-earth-700">
                    {product.summary}
                  </p>

                  <p className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-earth-700">
                    <MapPin className="h-3.5 w-3.5 text-canopy-800" aria-hidden="true" />
                    {product.originDistrict} &bull; {product.shgSource}
                  </p>

                  {/* Structured Specifications */}
                  <dl className="mt-4 rounded-md border border-warm-border bg-ivory-50 px-4 py-1">
                    <InformationRow label="Quality Grade" value={product.grade} />
                    <InformationRow label="Pack / Unit" value={product.unitWeight} />
                    <InformationRow
                      label="Available Quantity"
                      value={product.availableQuantity}
                    />
                    <InformationRow label="Price Reference" value={product.priceLabel} />
                    <InformationRow label="Batch Code" value={product.batchCode} mono />
                  </dl>
                </div>

                <div className="mt-5 flex flex-wrap items-center gap-3">
                  <Button
                    type="button"
                    variant="primary"
                    size="md"
                    className="flex-1"
                    onClick={() => {
                      setEnquiryProduct(product);
                      setEnquirySent(false);
                      setEnquiryNote("");
                    }}
                  >
                    <Send className="h-4 w-4" aria-hidden="true" />
                    Send Buyer Enquiry (Demo)
                  </Button>
                  <Link
                    href="/public-transparency"
                    className={getButtonClasses("secondary", "md")}
                  >
                    Check Origin Data
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Simple Buyer Enquiry Modal */}
      {enquiryProduct && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="buyer-enquiry-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-forest-950/60 p-4"
        >
          <div className="w-full max-w-lg rounded-lg border border-warm-border bg-white p-6">
            <div className="flex items-start justify-between gap-3 border-b border-warm-border pb-4">
              <div>
                <h2
                  id="buyer-enquiry-title"
                  className="font-ui-heading text-lg font-bold text-forest-950"
                >
                  Buyer Enquiry — {enquiryProduct.name}
                </h2>
                <p className="text-xs text-earth-600">
                  Batch {enquiryProduct.batchCode} &bull; {enquiryProduct.originDistrict}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEnquiryProduct(null)}
                aria-label="Close enquiry dialog"
                className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-warm-border text-earth-700 hover:bg-ivory-50"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {enquirySent ? (
              <div className="mt-5 rounded-md border border-[#A8CBB5] bg-[#E6F1EA] p-4">
                <div className="flex items-start gap-2.5">
                  <CheckCircle2
                    className="mt-0.5 h-5 w-5 shrink-0 text-[#14432C]"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="text-sm font-bold text-[#14432C]">
                      Demo Enquiry Recorded
                    </p>
                    <p className="mt-1 text-xs text-[#14432C]">
                      Your enquiry for {quantityKg} kg of {enquiryProduct.name} from{" "}
                      {buyerName} has been logged in this preview session. No live
                      order or payment was processed.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setEnquiryProduct(null)}
                  className="mt-4 min-h-[44px] rounded-md bg-forest-950 px-4 py-2 text-sm font-semibold text-ivory-50"
                >
                  Close
                </button>
              </div>
            ) : (
              <form onSubmit={handleEnquirySubmit} className="mt-5 space-y-4">
                <FormField
                  id="enquiry-buyer-name"
                  label="Your Name or Organization"
                  required
                >
                  <input
                    id="enquiry-buyer-name"
                    type="text"
                    required
                    value={buyerName}
                    onChange={(e) => setBuyerName(e.target.value)}
                    placeholder="e.g. Kalinga Organic Foods"
                    className="min-h-[44px] w-full rounded-md border border-warm-border bg-white px-3.5 text-sm text-forest-950 focus:border-canopy-800 focus:outline-none"
                  />
                </FormField>

                <FormField
                  id="enquiry-quantity"
                  label="Quantity Needed (kg)"
                  hint={`Available demo stock: ${enquiryProduct.availableQuantity}`}
                  required
                >
                  <input
                    id="enquiry-quantity"
                    type="number"
                    min="1"
                    required
                    value={quantityKg}
                    onChange={(e) => setQuantityKg(e.target.value)}
                    placeholder="e.g. 25"
                    className="min-h-[44px] w-full rounded-md border border-warm-border bg-white px-3.5 text-sm text-forest-950 tabular-nums focus:border-canopy-800 focus:outline-none"
                  />
                </FormField>

                <FormField
                  id="enquiry-note"
                  label="Delivery Location or Question (Optional)"
                >
                  <textarea
                    id="enquiry-note"
                    rows={3}
                    value={enquiryNote}
                    onChange={(e) => setEnquiryNote(e.target.value)}
                    placeholder="Add packaging or delivery notes..."
                    className="w-full rounded-md border border-warm-border bg-white p-3 text-sm text-forest-950 focus:border-canopy-800 focus:outline-none"
                  />
                </FormField>

                <div className="flex justify-end gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setEnquiryProduct(null)}
                    className="min-h-[44px] rounded-md border border-warm-border bg-white px-4 py-2 text-sm font-semibold text-forest-950"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="min-h-[44px] rounded-md bg-forest-950 px-5 py-2 text-sm font-semibold text-ivory-50 hover:bg-canopy-800"
                  >
                    Submit Demo Enquiry
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </PageContainer>
  );
}
