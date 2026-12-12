export type SupportedLocale = "en" | "or" | "hi";

export interface LocaleMeta {
  code: SupportedLocale;
  label: string;
  nativeLabel: string;
}

export const SUPPORTED_LOCALES: LocaleMeta[] = [
  { code: "en", label: "English", nativeLabel: "English" },
  { code: "or", label: "Odia", nativeLabel: "ଓଡ଼ିଆ" },
  { code: "hi", label: "Hindi", nativeLabel: "हिन्दी" },
];

export interface SamagnaMessages {
  brandTagline: string;
  mode: {
    easyLabel: string;
    easyHint: string;
    standardLabel: string;
    standardHint: string;
    languageLabel: string;
  };
  easyCommunity: {
    greeting: string;
    intro: string;
    showGuide: string;
    actionsHeading: string;
    recordTitle: string;
    recordDesc: string;
    pricesTitle: string;
    pricesDesc: string;
    trackTitle: string;
    trackDesc: string;
    paymentsTitle: string;
    paymentsDesc: string;
    recentHeading: string;
    paymentsHeading: string;
    communityHeading: string;
    backToActions: string;
  };
  collectionFlow: {
    heading: string;
    step1: string;
    step2: string;
    step3: string;
    step4: string;
    pickProducePrompt: string;
    quantityLabel: string;
    collectorLabel: string;
    centreLabel: string;
    next: string;
    back: string;
    submit: string;
    submitting: string;
    savedTitle: string;
    savedNote: string;
    addAnother: string;
  };
  guide: {
    skip: string;
    next: string;
    done: string;
    restart: string;
    steps: Array<{ title: string; body: string }>;
  };
  status: {
    approved: string;
    pendingVerification: string;
    qualityChecked: string;
    needsInfo: string;
    rejected: string;
  };
}

export const EN_MESSAGES: SamagnaMessages = {
  brandTagline: "Connecting Forest Communities to Better Markets",
  mode: {
    easyLabel: "Easy Mode",
    easyHint: "Large pictures, simple steps, and fewer buttons.",
    standardLabel: "Standard Mode",
    standardHint: "Full tables, filters, and detailed reports.",
    languageLabel: "Language",
  },
  easyCommunity: {
    greeting: "Welcome to SAMAGNA",
    intro:
      "Here you can record the produce collected by your community, check prices, follow your batches, and see payment status.",
    showGuide: "Show Help Guide",
    actionsHeading: "What would you like to do?",
    recordTitle: "Record Collection",
    recordDesc: "Add the produce you collected today.",
    pricesTitle: "Check Market Prices",
    pricesDesc: "See today's available prices.",
    trackTitle: "Track Produce",
    trackDesc: "Find out where your produce has reached.",
    paymentsTitle: "View Payments",
    paymentsDesc: "Check your payment details.",
    recentHeading: "Recent Collection Records",
    paymentsHeading: "Latest Payment Information",
    communityHeading: "Community Information",
    backToActions: "Back to Easy Home",
  },
  collectionFlow: {
    heading: "Record New Collection",
    step1: "1. Select Produce",
    step2: "2. Enter Quantity",
    step3: "3. Review",
    step4: "4. Submit",
    pickProducePrompt: "Tap the forest produce you collected today:",
    quantityLabel: "Weight in Kilograms (kg)",
    collectorLabel: "Collector or SHG Member Name",
    centreLabel: "Village Collection Centre",
    next: "Next",
    back: "Back",
    submit: "Submit Collection",
    submitting: "Saving...",
    savedTitle: "Collection added to your demo list",
    savedNote:
      "Demo preview only: this record is shown in your browser session and is not written to a live database.",
    addAnother: "Add Another Collection",
  },
  guide: {
    skip: "Skip Guide",
    next: "Next Step",
    done: "Got It",
    restart: "Restart Guide",
    steps: [
      {
        title: "Welcome to SAMAGNA",
        body: "Here you can record the produce collected by your community.",
      },
      {
        title: "Record Collection",
        body: "Tap the Record Collection picture to add produce in 4 easy steps.",
      },
      {
        title: "Check Market Prices",
        body: "Visit Check Market Prices to see available rates per kilogram.",
      },
      {
        title: "Switch Mode Anytime",
        body: "Use Easy Mode or Standard Mode at the top without losing your work.",
      },
    ],
  },
  status: {
    approved: "Approved",
    pendingVerification: "Waiting for Approval",
    qualityChecked: "Quality Checked",
    needsInfo: "More Details Needed",
    rejected: "Not Approved",
  },
};

/**
 * Verified everyday Odia (ଓଡ଼ିଆ) translations for core Easy Mode labels.
 * Any key omitted here falls back cleanly to English.
 */
const OR_OVERRIDES: Partial<{
  mode: Partial<SamagnaMessages["mode"]>;
  easyCommunity: Partial<SamagnaMessages["easyCommunity"]>;
  collectionFlow: Partial<SamagnaMessages["collectionFlow"]>;
  status: Partial<SamagnaMessages["status"]>;
}> = {
  mode: {
    easyLabel: "ସହଜ ମୋଡ୍ (Easy Mode)",
    standardLabel: "ମାନକ ମୋଡ୍ (Standard Mode)",
    languageLabel: "ଭାଷା",
  },
  easyCommunity: {
    greeting: "SAMAGNA କୁ ସ୍ୱାଗତ",
    recordTitle: "ସଂଗ୍ରହ ଲେଖନ୍ତୁ",
    pricesTitle: "ବଜାର ଦର ଦେଖନ୍ତୁ",
    trackTitle: "ଉତ୍ପାଦ ଟ୍ରାକ୍ କରନ୍ତୁ",
    paymentsTitle: "ପେମେଣ୍ଟ ଦେଖନ୍ତୁ",
    backToActions: "ମୁଖ୍ୟ ପୃଷ୍ଠାକୁ ଫେରନ୍ତୁ",
  },
  collectionFlow: {
    next: "ଆଗକୁ",
    back: "ପଛକୁ",
    submit: "ଦାଖଲ କରନ୍ତୁ",
  },
  status: {
    approved: "ଅନୁମୋଦିତ",
    pendingVerification: "ଅନୁମୋଦନ ଅପେକ୍ଷାରେ",
  },
};

/**
 * Verified everyday Hindi (हिन्दी) translations for core Easy Mode labels.
 * Any key omitted here falls back cleanly to English.
 */
const HI_OVERRIDES: Partial<{
  mode: Partial<SamagnaMessages["mode"]>;
  easyCommunity: Partial<SamagnaMessages["easyCommunity"]>;
  collectionFlow: Partial<SamagnaMessages["collectionFlow"]>;
  status: Partial<SamagnaMessages["status"]>;
}> = {
  mode: {
    easyLabel: "आसान मोड (Easy Mode)",
    standardLabel: "सामान्य मोड (Standard Mode)",
    languageLabel: "भाषा",
  },
  easyCommunity: {
    greeting: "SAMAGNA में आपका स्वागत है",
    recordTitle: "संग्रह दर्ज करें",
    pricesTitle: "बाज़ार भाव देखें",
    trackTitle: "उत्पाद ट्रैक करें",
    paymentsTitle: "भुगतान देखें",
    backToActions: "मुख्य पृष्ठ पर वापस जाएँ",
  },
  collectionFlow: {
    next: "आगे",
    back: "पीछे",
    submit: "जमा करें",
  },
  status: {
    approved: "स्वीकृत",
    pendingVerification: "मंज़ूरी की प्रतीक्षा में",
  },
};

export function getMessages(locale: SupportedLocale = "en"): SamagnaMessages {
  if (locale === "or") {
    return {
      ...EN_MESSAGES,
      mode: { ...EN_MESSAGES.mode, ...OR_OVERRIDES.mode },
      easyCommunity: {
        ...EN_MESSAGES.easyCommunity,
        ...OR_OVERRIDES.easyCommunity,
      },
      collectionFlow: {
        ...EN_MESSAGES.collectionFlow,
        ...OR_OVERRIDES.collectionFlow,
      },
      status: { ...EN_MESSAGES.status, ...OR_OVERRIDES.status },
    };
  }
  if (locale === "hi") {
    return {
      ...EN_MESSAGES,
      mode: { ...EN_MESSAGES.mode, ...HI_OVERRIDES.mode },
      easyCommunity: {
        ...EN_MESSAGES.easyCommunity,
        ...HI_OVERRIDES.easyCommunity,
      },
      collectionFlow: {
        ...EN_MESSAGES.collectionFlow,
        ...HI_OVERRIDES.collectionFlow,
      },
      status: { ...EN_MESSAGES.status, ...HI_OVERRIDES.status },
    };
  }
  return EN_MESSAGES;
}
