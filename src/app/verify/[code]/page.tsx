import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { CheckCircle2, MapPin, Package, ShieldCheck, XCircle } from "lucide-react";
import { SamagnaLogo } from "@/components/brand/SamagnaLogo";
import { getDb } from "@/lib/db";

export const metadata: Metadata = {
  title: "Verify Batch Traceability | SAMAGNA",
  description:
    "Public privacy-safe forest produce batch verification on SAMAGNA.",
};

async function PublicVerifyContent({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const trimmedCode = code.trim();

  let data: {
    batchCode: string;
    productName: string;
    categoryName: string;
    collectionCentreName: string;
    districtName: string;
    totalNetGrams: number;
    totalBags: number;
    status: string;
    createdAt: string;
    issuedAt: string;
    qualityGrade: string | null;
  } | null = null;

  try {
    const db = getDb();
    const qrRecord = await db.produceBatchQrCode.findUnique({
      where: { qrPayloadToken: trimmedCode },
      include: {
        batch: {
          include: {
            product: {
              select: {
                nameEn: true,
                category: { select: { nameEn: true } },
              },
            },
            centre: {
              select: {
                nameEn: true,
                block: { select: { district: { select: { nameEn: true } } } },
              },
            },
            qualityInspections: {
              orderBy: { inspectedAt: "desc" },
              take: 1,
              select: { overallGrade: true },
            },
          },
        },
      },
    });

    if (qrRecord && qrRecord.status === "ACTIVE") {
      data = {
        batchCode: qrRecord.batch.batchCode,
        productName: qrRecord.batch.product.nameEn,
        categoryName: qrRecord.batch.product.category.nameEn,
        collectionCentreName: qrRecord.batch.centre.nameEn,
        districtName: qrRecord.batch.centre.block.district.nameEn,
        totalNetGrams: Number(qrRecord.batch.totalNetGrams),
        totalBags: qrRecord.batch.totalBags,
        status: qrRecord.batch.status,
        createdAt: qrRecord.batch.createdAt.toISOString(),
        issuedAt: qrRecord.issuedAt.toISOString(),
        qualityGrade: qrRecord.batch.qualityInspections[0]?.overallGrade ?? null,
      };
    }
  } catch {
    data = null;
  }

  if (!data) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-red-200 bg-white p-8 text-center shadow-xs">
        <XCircle className="mx-auto h-10 w-10 text-red-700" />
        <h1 className="mt-4 font-display text-2xl font-semibold text-[#102D20]">
          Batch Tag Not Found
        </h1>
        <p className="mt-2 text-sm text-earth-700">
          This QR verification code is invalid, revoked, or cannot be verified right now.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex rounded-xl bg-[#102D20] px-5 py-2.5 text-xs font-semibold text-[#F6F3EA] hover:bg-[#204B36]"
        >
          Return to SAMAGNA
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="rounded-2xl border border-[#71947B]/40 bg-white p-6 shadow-xs sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E7E0D2] pb-4">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#71947B]/20 px-3 py-1 text-xs font-semibold text-[#102D20]">
            <ShieldCheck className="h-4 w-4 text-[#204B36]" />
            Verified SAMAGNA Batch Record
          </span>
          <span className="font-mono text-xs font-semibold text-[#204B36]">
            {data.batchCode}
          </span>
        </div>

        <h1 className="mt-4 font-display text-3xl font-semibold text-[#102D20]">
          {data.productName}
        </h1>
        <p className="mt-1 text-sm text-earth-700">
          Category: {data.categoryName} &bull; Current Status:{" "}
          <strong className="font-mono text-[#102D20]">{data.status}</strong>
        </p>

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-[#E7E0D2] bg-[#F6F3EA] p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#204B36]">
              <Package className="h-4 w-4" />
              Verified Quantity
            </div>
            <p className="mt-1 font-display text-2xl text-[#102D20]">
              {(data.totalNetGrams / 1000).toFixed(2)} kg
            </p>
            <p className="text-xs text-earth-600">{data.totalBags} sealed bag(s)</p>
          </div>

          <div className="rounded-xl border border-[#E7E0D2] bg-[#F6F3EA] p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#204B36]">
              <MapPin className="h-4 w-4" />
              Origin Centre &amp; District
            </div>
            <p className="mt-1 text-base font-semibold text-[#102D20]">
              {data.collectionCentreName}
            </p>
            <p className="text-xs text-earth-600">{data.districtName} District</p>
          </div>
        </div>

        <div className="mt-6 rounded-xl border border-[#E7E0D2] bg-[#F6F3EA]/60 p-4 text-xs text-earth-700">
          <div className="flex items-center gap-2 font-semibold text-[#102D20]">
            <CheckCircle2 className="h-4 w-4 text-[#204B36]" />
            Privacy-Safe Public Traceability
          </div>
          <p className="mt-1">
            Batch recorded on {new Date(data.createdAt).toLocaleDateString()}. Personal
            collector details and financial settlements are kept private.
          </p>
        </div>
      </div>
    </div>
  );
}

export default function PublicVerifyPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  return (
    <div className="min-h-screen bg-[#F6F3EA]">
      <header className="border-b border-[#E7E0D2] bg-white px-4 py-4 sm:px-8">
        <div className="mx-auto flex max-w-4xl items-center justify-between">
          <SamagnaLogo variant="dark" showSubtitle size="sm" />
          <Link
            href="/public-transparency"
            className="text-xs font-semibold text-[#204B36] hover:text-[#102D20]"
          >
            Public Transparency
          </Link>
        </div>
      </header>

      <main className="px-4 py-10 sm:px-8">
        <Suspense
          fallback={
            <div className="mx-auto max-w-xl rounded-2xl border border-[#E7E0D2] bg-white p-8 text-center text-sm text-earth-700">
              Verifying batch traceability...
            </div>
          }
        >
          <PublicVerifyContent params={params} />
        </Suspense>
      </main>
    </div>
  );
}
