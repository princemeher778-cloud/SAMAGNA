import dotenv from "dotenv";
import path from "node:path";

// Load .env.local first (if present), then .env without failing if missing
dotenv.config({ path: path.resolve(process.cwd(), ".env.local") });
dotenv.config({ path: path.resolve(process.cwd(), ".env") });

import { getSupabaseAdminClient } from "../src/lib/supabase";
import { getDb } from "../src/lib/db";

interface DemoAccountSpec {
  email: string;
  userCode: string;
  username: string;
  fullName: string;
  roleCodes: string[];
  scopeTypes: Array<"DISTRICT" | "COMMUNITY" | "COLLECTION_CENTRE" | "WAREHOUSE">;
}

const DEMO_ACCOUNTS: DemoAccountSpec[] = [
  {
    email: "collector.demo@samagna.in",
    userCode: "USR-DEMO-COL",
    username: "collector.demo",
    fullName: "Ramesh Majhi (Demo Collector)",
    roleCodes: ["COLLECTOR"],
    scopeTypes: ["COMMUNITY", "COLLECTION_CENTRE"],
  },
  {
    email: "centre.demo@samagna.in",
    userCode: "USR-DEMO-CEN",
    username: "centre.demo",
    fullName: "Sita Devi (Demo Centre Manager)",
    roleCodes: ["COLLECTION_MANAGER"],
    scopeTypes: ["COLLECTION_CENTRE", "COMMUNITY", "DISTRICT"],
  },
  {
    email: "warehouse.demo@samagna.in",
    userCode: "USR-DEMO-WH",
    username: "warehouse.demo",
    fullName: "Bikash Mohanty (Demo Warehouse & QC)",
    roleCodes: ["WAREHOUSE_MANAGER", "QUALITY_INSPECTOR"],
    scopeTypes: ["WAREHOUSE", "COLLECTION_CENTRE", "DISTRICT"],
  },
  {
    email: "buyer.demo@samagna.in",
    userCode: "USR-DEMO-BUY",
    username: "buyer.demo",
    fullName: "Odisha Botanicals Buyer (Demo)",
    roleCodes: ["MARKETPLACE_BUYER"],
    scopeTypes: ["DISTRICT"],
  },
  {
    email: "admin.demo@samagna.in",
    userCode: "USR-DEMO-ADM",
    username: "admin.demo",
    fullName: "Ananya Patnaik (Demo Admin & Approver)",
    roleCodes: ["SUPER_ADMIN", "FINANCE_APPROVER", "GRIEVANCE_OFFICER"],
    scopeTypes: ["DISTRICT", "WAREHOUSE", "COLLECTION_CENTRE", "COMMUNITY"],
  },
];

function resolveDemoPassword(): string {
  const configured = process.env.DEMO_SEED_PASSWORD?.trim();
  if (configured && configured.length >= 8) {
    return configured;
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "DEMO_SEED_PASSWORD must be explicitly configured when NODE_ENV=production.",
    );
  }
  console.warn(
    "WARNING: DEMO_SEED_PASSWORD is not set. Using local-only fallback password for development seeding.",
  );
  return "SamagnaDemo#2026";
}

async function ensureSupabaseAuthUser(
  email: string,
  password: string,
  fullName: string,
): Promise<string> {
  const supabase = getSupabaseAdminClient();
  const { data: created, error: createError } =
    await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name: fullName },
    });

  if (!createError && created.user) {
    return created.user.id;
  }

  // Fallback: locate existing user idempotently
  const { data: listed, error: listError } =
    await supabase.auth.admin.listUsers({ page: 1, perPage: 1000 });
  if (listError) {
    throw new Error(
      `Failed to list Supabase Auth users while seeding ${email}: ${listError.message}`,
    );
  }
  const existing = listed.users.find(
    (u) => u.email?.toLowerCase() === email.toLowerCase(),
  );
  if (!existing) {
    throw new Error(
      `Failed to create or locate Supabase Auth user ${email}: ${createError?.message ?? "unknown error"}`,
    );
  }

  await supabase.auth.admin.updateUserById(existing.id, {
    password,
    email_confirm: true,
    user_metadata: { full_name: fullName },
  });

  return existing.id;
}

async function main() {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL must be set to run db:seed:demo.");
  }

  const demoPassword = resolveDemoPassword();
  const db = getDb();

  console.log("Seeding Odisha reference geography & produce catalogue...");

  const district = await db.geoDistrict.upsert({
    where: { districtCode: "OD-MBJ" },
    update: { nameEn: "Mayurbhanj", isActive: true },
    create: {
      districtCode: "OD-MBJ",
      stateCode: "OD",
      nameEn: "Mayurbhanj",
      nameLocal: "ମୟୂରଭଞ୍ଜ",
      isActive: true,
    },
  });

  const block = await db.geoBlock.upsert({
    where: { blockCode: "OD-MBJ-BAR" },
    update: { nameEn: "Baripada", districtId: district.id, isActive: true },
    create: {
      districtId: district.id,
      blockCode: "OD-MBJ-BAR",
      nameEn: "Baripada",
      isActive: true,
    },
  });

  const community = await db.geoCommunity.upsert({
    where: { communityCode: "COM-MBJ-001" },
    update: {
      blockId: block.id,
      gramPanchayat: "Kuchai",
      villageNameEn: "Similipal Foothills",
      isActive: true,
    },
    create: {
      blockId: block.id,
      communityCode: "COM-MBJ-001",
      gramPanchayat: "Kuchai",
      villageNameEn: "Similipal Foothills",
      isActive: true,
    },
  });

  const warehouse = await db.geoWarehouse.upsert({
    where: { warehouseCode: "WH-MBJ-001" },
    update: {
      districtId: district.id,
      blockId: block.id,
      nameEn: "Baripada Regional Forest Depot",
      status: "ACTIVE",
    },
    create: {
      warehouseCode: "WH-MBJ-001",
      districtId: district.id,
      blockId: block.id,
      nameEn: "Baripada Regional Forest Depot",
      address: "Station Road, Baripada, Mayurbhanj, Odisha 757001",
      totalCapacityGrams: BigInt(50_000_000),
      status: "ACTIVE",
    },
  });

  const centre = await db.geoCollectionCentre.upsert({
    where: { centreCode: "CC-MBJ-001" },
    update: {
      blockId: block.id,
      communityId: community.id,
      defaultWarehouseId: warehouse.id,
      nameEn: "Kuchai Van Dhan Kendra",
      status: "ACTIVE",
    },
    create: {
      centreCode: "CC-MBJ-001",
      blockId: block.id,
      communityId: community.id,
      defaultWarehouseId: warehouse.id,
      nameEn: "Kuchai Van Dhan Kendra",
      storageCapacityGrams: BigInt(10_000_000),
      status: "ACTIVE",
    },
  });

  const org = await db.geoOrganisation.upsert({
    where: { orgCode: "ORG-MBJ-SHG" },
    update: {
      legalName: "Similipal Van Dhan SHG Federation",
      displayName: "Similipal Van Dhan SHG",
      verificationStatus: "VERIFIED",
      isActive: true,
    },
    create: {
      orgCode: "ORG-MBJ-SHG",
      legalName: "Similipal Van Dhan SHG Federation",
      displayName: "Similipal Van Dhan SHG",
      orgType: "SHG_FEDERATION",
      verificationStatus: "VERIFIED",
      isActive: true,
    },
  });

  const category = await db.produceCategory.upsert({
    where: { categoryCode: "NTFP-RAW" },
    update: { nameEn: "Non-Timber Forest Produce", isActive: true },
    create: {
      categoryCode: "NTFP-RAW",
      nameEn: "Non-Timber Forest Produce",
      description: "Certified forest produce collected by Odisha tribal SHGs.",
      isActive: true,
    },
  });

  const season = await db.produceSeason.upsert({
    where: { seasonCode: "SEASON-2026" },
    update: { status: "ACTIVE" },
    create: {
      seasonCode: "SEASON-2026",
      name: "Odisha NTFP Harvest Season 2026",
      startDate: new Date("2026-01-01"),
      endDate: new Date("2026-12-31"),
      status: "ACTIVE",
    },
  });

  const productSpecs = [
    {
      productCode: "NTFP-MAHUA",
      slug: "mahua-flower-mayurbhanj",
      nameEn: "Mahua Flower (Dried)",
      nameLocal: "ମହୁଲ ଫୁଲ",
      maxMoistureBps: 1200,
      pricePaisePerKg: BigInt(3200),
    },
    {
      productCode: "NTFP-SAL",
      slug: "sal-seed-mayurbhanj",
      nameEn: "Sal Seed",
      nameLocal: "ଶାଳ ମଞ୍ଜି",
      maxMoistureBps: 1100,
      pricePaisePerKg: BigInt(2400),
    },
    {
      productCode: "NTFP-HONEY",
      slug: "wild-forest-honey-similipal",
      nameEn: "Wild Forest Honey",
      nameLocal: "ଜଙ୍ଗଲୀ ମହୁ",
      maxMoistureBps: 2000,
      pricePaisePerKg: BigInt(28500),
    },
  ];

  const products = [];
  for (const spec of productSpecs) {
    const prod = await db.produceProduct.upsert({
      where: { productCode: spec.productCode },
      update: {
        categoryId: category.id,
        nameEn: spec.nameEn,
        nameLocal: spec.nameLocal,
        isActive: true,
      },
      create: {
        categoryId: category.id,
        productCode: spec.productCode,
        slug: spec.slug,
        nameEn: spec.nameEn,
        nameLocal: spec.nameLocal,
        isActive: true,
      },
    });

    await db.qualityStandard.upsert({
      where: { standardCode: `QS-${spec.productCode}-A` },
      update: { maxMoistureBps: spec.maxMoistureBps, isActive: true },
      create: {
        productId: prod.id,
        standardCode: `QS-${spec.productCode}-A`,
        gradeCode: "GRADE_A",
        maxMoistureBps: spec.maxMoistureBps,
        isActive: true,
      },
    });

    products.push({ prod, pricePaisePerKg: spec.pricePaisePerKg });
  }

  const programme = await db.financeProcurementProgramme.upsert({
    where: { programmeCode: "PROG-OD-MSP-2026" },
    update: { status: "ACTIVE" },
    create: {
      programmeCode: "PROG-OD-MSP-2026",
      name: "Odisha Van Dhan & MFP Procurement 2026",
      sponsoringAgency: "TDCCOL / TRIFED",
      isOfficialGovtScheme: true,
      effectiveFrom: new Date("2026-01-01"),
      status: "ACTIVE",
    },
  });

  const grievanceCategories = [
    { categoryCode: "WEIGHMENT_DISPUTE", name: "Weighment / Scale Discrepancy", slaHours: 48 },
    { categoryCode: "PAYMENT_DELAY", name: "Collector Payout Delay", slaHours: 72 },
    { categoryCode: "QUALITY_GRADING", name: "Quality Grade Appeal", slaHours: 48 },
  ];
  for (const gc of grievanceCategories) {
    await db.grievanceCategory.upsert({
      where: { categoryCode: gc.categoryCode },
      update: { name: gc.name, slaHours: gc.slaHours, isActive: true },
      create: { ...gc, isActive: true },
    });
  }

  const scopeEntityMap: Record<
    "DISTRICT" | "COMMUNITY" | "COLLECTION_CENTRE" | "WAREHOUSE",
    string
  > = {
    DISTRICT: district.id,
    COMMUNITY: community.id,
    COLLECTION_CENTRE: centre.id,
    WAREHOUSE: warehouse.id,
  };

  console.log("Seeding 5 Supabase Auth + IAM demo accounts...");
  let adminUserId = "";

  for (const account of DEMO_ACCOUNTS) {
    const authUserId = await ensureSupabaseAuthUser(
      account.email,
      demoPassword,
      account.fullName,
    );

    const iamUser = await db.iamUser.upsert({
      where: { email: account.email },
      update: {
        fullName: account.fullName,
        accountStatus: "ACTIVE",
        canInteractiveLogin: true,
        emailVerified: new Date(),
      },
      create: {
        userCode: account.userCode,
        identityType: "HUMAN",
        username: account.username,
        email: account.email,
        emailVerified: new Date(),
        fullName: account.fullName,
        accountStatus: "ACTIVE",
        canInteractiveLogin: true,
      },
    });

    if (account.email === "admin.demo@samagna.in") {
      adminUserId = iamUser.id;
    }

    await db.iamAuthAccount.upsert({
      where: {
        provider_providerAccountId: {
          provider: "supabase",
          providerAccountId: authUserId,
        },
      },
      update: { userId: iamUser.id },
      create: {
        userId: iamUser.id,
        type: "oauth",
        provider: "supabase",
        providerAccountId: authUserId,
      },
    });

    for (const roleCode of account.roleCodes) {
      const role = await db.iamRole.findUnique({
        where: { roleCode },
        select: { id: true },
      });
      if (!role) {
        throw new Error(
          `Role ${roleCode} not found in iam_roles. Ensure migration 0012 has been applied.`,
        );
      }

      let assignment = await db.iamUserRoleAssignment.findFirst({
        where: { userId: iamUser.id, roleId: role.id, isActive: true },
      });

      if (!assignment) {
        assignment = await db.iamUserRoleAssignment.create({
          data: {
            userId: iamUser.id,
            roleId: role.id,
            isActive: true,
            assignmentReason: "Innovate Odisha demo seed provisioning",
          },
        });
      }

      for (const scopeType of account.scopeTypes) {
        const scopeEntityId = scopeEntityMap[scopeType];
        await db.iamUserAssignmentScope.upsert({
          where: {
            assignmentId_scopeType_scopeEntityId: {
              assignmentId: assignment.id,
              scopeType,
              scopeEntityId,
            },
          },
          update: { isActive: true },
          create: {
            assignmentId: assignment.id,
            scopeType,
            scopeEntityId,
            isActive: true,
          },
        });
      }
    }

    if (account.email === "collector.demo@samagna.in") {
      await db.communityCollector.upsert({
        where: { collectorCode: "COL-DEMO-001" },
        update: {
          userId: iamUser.id,
          communityId: community.id,
          primaryCentreId: centre.id,
          verificationStatus: "VERIFIED",
          isActive: true,
        },
        create: {
          collectorCode: "COL-DEMO-001",
          userId: iamUser.id,
          communityId: community.id,
          primaryCentreId: centre.id,
          displayAlias: "Ramesh Majhi",
          verificationStatus: "VERIFIED",
          hasBankAccount: true,
          paymentEligibilityStatus: "ELIGIBLE_DBT",
          isActive: true,
        },
      });
    }

    if (account.email === "buyer.demo@samagna.in") {
      await db.marketplaceBuyer.upsert({
        where: { buyerCode: "BUY-DEMO-001" },
        update: {
          userId: iamUser.id,
          verificationStatus: "ACTIVE",
          isActive: true,
        },
        create: {
          buyerCode: "BUY-DEMO-001",
          userId: iamUser.id,
          buyerType: "B2B_INSTITUTIONAL",
          businessName: "Odisha Botanicals Co.",
          verificationStatus: "ACTIVE",
          isActive: true,
        },
      });
    }

    if (account.email === "centre.demo@samagna.in") {
      await db.marketplaceSeller.upsert({
        where: { sellerCode: "SEL-DEMO-001" },
        update: {
          ownerUserId: iamUser.id,
          organisationId: org.id,
          verificationStatus: "VERIFIED",
          isActive: true,
        },
        create: {
          sellerCode: "SEL-DEMO-001",
          organisationId: org.id,
          ownerUserId: iamUser.id,
          sellerCategory: "SHG_FEDERATION",
          verificationStatus: "VERIFIED",
          isActive: true,
        },
      });
    }
  }

  // Ensure procurement prices exist for each seeded product
  for (const { prod, pricePaisePerKg } of products) {
    const existingPrice = await db.financeProcurementPrice.findFirst({
      where: { programmeId: programme.id, productId: prod.id },
    });
    if (!existingPrice) {
      await db.financeProcurementPrice.create({
        data: {
          programmeId: programme.id,
          productId: prod.id,
          pricePaisePerKg,
          sourceNotificationRef: "OD-TDCCOL-2026-DEMO",
          isOfficialVerified: true,
          effectiveFrom: season.startDate,
          approvedByUserId: adminUserId,
        },
      });
    }
  }

  console.log("Demo seed completed successfully for 5 accounts:");
  for (const a of DEMO_ACCOUNTS) {
    console.log(`  - ${a.email} (${a.roleCodes.join(", ")})`);
  }
}

main()
  .catch((err) => {
    console.error("Demo seed failed:", err);
    process.exit(1);
  });
